-- Migration 0010: 10 rounds, revive run RPC, and streak constraint update

-- 1. Permettre un streak jusqu'à 10 dans challenge_runs
ALTER TABLE public.challenge_runs DROP CONSTRAINT IF EXISTS challenge_runs_streak_check;
ALTER TABLE public.challenge_runs ADD CONSTRAINT challenge_runs_streak_check CHECK (streak >= 0 AND streak <= 10);

-- 2. Fonction challenge_commit (10 manches + correctif réserve pleine)
CREATE OR REPLACE FUNCTION public.challenge_commit(_user_id uuid,_request_id uuid,_action text,_input jsonb,_delivery jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.challenge_runs; cached jsonb; balance integer; result jsonb; p jsonb; entry jsonb; inv public.challenge_inventory; last_at timestamptz; recharge integer; new_at timestamptz; win boolean; new_streak integer; ids jsonb := '[]'::jsonb;
BEGIN
 INSERT INTO public.challenge_wallets(user_id) VALUES(_user_id) ON CONFLICT DO NOTHING;
 SELECT coins INTO balance FROM public.challenge_wallets WHERE user_id=_user_id FOR UPDATE;
 SELECT response INTO cached FROM public.challenge_requests WHERE user_id=_user_id AND request_id=_request_id;
 IF FOUND THEN RETURN cached; END IF;
 IF _action='start' THEN
  SELECT * INTO r FROM public.challenge_runs WHERE user_id=_user_id AND status='active';
  IF NOT FOUND THEN
   INSERT INTO public.challenge_runs(user_id,current_card_id,next_card_id) VALUES(_user_id,(_input->>'current')::uuid,(_input->>'next')::uuid) RETURNING * INTO r;
  END IF;
 ELSIF _action IN ('guess','cashout') THEN
  SELECT * INTO r FROM public.challenge_runs WHERE id=(_input->>'runId')::uuid AND user_id=_user_id FOR UPDATE;
  IF NOT FOUND OR r.status<>'active' OR r.streak<>(_input->>'streak')::integer THEN RAISE EXCEPTION 'Partie déjà actualisée. Réessayez.'; END IF;
  IF _action='guess' THEN
   win := COALESCE((_input->>'win')::boolean,false); new_streak:=r.streak+CASE WHEN win THEN 1 ELSE 0 END;
   UPDATE public.challenge_runs SET current_card_id=next_card_id,next_card_id=(_input->>'next')::uuid,streak=new_streak,status=CASE WHEN NOT win THEN 'lost' WHEN new_streak=10 THEN 'won' ELSE 'active' END,updated_at=now(),finished_at=CASE WHEN NOT win OR new_streak=10 THEN now() ELSE NULL END WHERE id=r.id RETURNING * INTO r;
  ELSE
   IF r.streak<1 THEN RAISE EXCEPTION 'Aucun butin à sécuriser.'; END IF;
   UPDATE public.challenge_runs SET status='cashed',finished_at=now(),updated_at=now() WHERE id=r.id RETURNING * INTO r;
  END IF;
  IF r.status<>'active' THEN PERFORM public.challenge_record_run(_user_id,r.streak); END IF;
  IF r.status IN ('cashed','won') THEN balance:=public.challenge_credit(_user_id,(_delivery->>'coins')::integer,r.streak); END IF;
 ELSIF _action='buy' THEN
  IF EXISTS(SELECT 1 FROM public.challenge_purchases WHERE user_id=_user_id AND cycle_id=(_input->>'cycleId')::bigint AND item_id=_input->>'itemId') THEN RAISE EXCEPTION 'Article déjà épuisé.'; END IF;
  IF balance<(_input->>'price')::integer THEN RAISE EXCEPTION 'Pièces insuffisantes.'; END IF;
  INSERT INTO public.challenge_purchases(user_id,cycle_id,item_id,price) VALUES(_user_id,(_input->>'cycleId')::bigint,_input->>'itemId',(_input->>'price')::integer);
  UPDATE public.challenge_wallets SET coins=coins-(_input->>'price')::integer,updated_at=now() WHERE user_id=_user_id RETURNING coins INTO balance;
 ELSIF _action IN ('open','activate') THEN
  SELECT * INTO inv FROM public.challenge_inventory WHERE id=(_input->>'inventoryId')::uuid AND user_id=_user_id FOR UPDATE;
  IF NOT FOUND OR inv.consumed_at IS NOT NULL THEN RAISE EXCEPTION 'Objet déjà utilisé.'; END IF;
  IF _action='open' AND inv.kind='pack' THEN
   FOR entry IN SELECT value FROM jsonb_array_elements(inv.payload->'cards') LOOP INSERT INTO public.user_cards(user_id,card_id) VALUES(_user_id,(entry->>'id')::uuid); END LOOP;
   UPDATE public.challenge_inventory SET consumed_at=now() WHERE id=inv.id;
  ELSIF _action='activate' AND inv.kind='potion' THEN
   SELECT greatest(now(),COALESCE(max(expires_at),now())) INTO new_at FROM public.challenge_inventory WHERE user_id=_user_id AND kind='potion' AND payload->>'type'=inv.payload->>'type' AND consumed_at IS NOT NULL;
   UPDATE public.challenge_inventory SET consumed_at=now(),expires_at=new_at+make_interval(secs=>((inv.payload->'config'->>'duration_hours')::numeric*3600)::integer) WHERE id=inv.id;
  ELSE RAISE EXCEPTION 'Objet incompatible.'; END IF;
  result:=jsonb_build_object('coins',balance,'opened',inv.payload);
  INSERT INTO public.challenge_requests VALUES(_user_id,_request_id,result,now()); RETURN result;
 ELSE RAISE EXCEPTION 'Action inconnue.'; END IF;
 IF _action='buy' OR (_action IN ('guess','cashout') AND r.status IN ('cashed','won')) THEN
  FOR entry IN SELECT value FROM jsonb_array_elements(COALESCE(_delivery->'cards','[]'::jsonb)) LOOP INSERT INTO public.user_cards(user_id,card_id) VALUES(_user_id,(entry->>'id')::uuid); END LOOP;
  FOR entry IN SELECT value FROM jsonb_array_elements(COALESCE(_delivery->'inventory','[]'::jsonb)) LOOP
   INSERT INTO public.challenge_inventory(user_id,kind,payload) VALUES(_user_id,entry->>'kind',entry->'payload') RETURNING * INTO inv;
   ids:=ids||jsonb_build_array(jsonb_build_object('id',inv.id,'kind',inv.kind,'payload',inv.payload));
  END LOOP;
  recharge:=COALESCE((_delivery->>'dailyRecharges')::integer,0);
  IF recharge>0 THEN
   SELECT last_daily_card_at INTO last_at FROM public.profiles WHERE id=_user_id FOR UPDATE;
   IF last_at IS NULL OR last_at<=now()-interval '2 hours' THEN
    UPDATE public.profiles SET last_daily_card_at=now()-interval '1 hour'*recharge WHERE id=_user_id;
   ELSE
    UPDATE public.profiles SET last_daily_card_at=greatest(now()-interval '2 hours',last_at-make_interval(hours=>recharge)) WHERE id=_user_id;
   END IF;
  END IF;
  IF COALESCE((_delivery->>'streakShields')::integer,0)>0 THEN PERFORM public.challenge_add_streak_shields(_user_id,(_delivery->>'streakShields')::integer); END IF;
 END IF;
 result:=jsonb_build_object('coins',balance,'run',CASE WHEN r.id IS NOT NULL THEN jsonb_build_object('id',r.id,'streak',r.streak,'status',r.status,'current_card_id',r.current_card_id) ELSE NULL END,'inventory',ids,'cards',COALESCE(_delivery->'cards','[]'::jsonb));
 INSERT INTO public.challenge_requests VALUES(_user_id,_request_id,result,now()); RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.challenge_commit(uuid,uuid,text,jsonb,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.challenge_commit(uuid,uuid,text,jsonb,jsonb) TO service_role;

-- 3. Fonction challenge_revive_run pour reprendre d'où on était (par pub ou 0.99 €)
CREATE OR REPLACE FUNCTION public.challenge_revive_run(_run_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path=public AS $$
DECLARE
  r public.challenge_runs;
  uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Connexion requise.';
  END IF;

  SELECT * INTO r FROM public.challenge_runs
  WHERE id = _run_id AND user_id = uid FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Partie introuvable.';
  END IF;

  IF r.status <> 'lost' THEN
    RAISE EXCEPTION 'Cette partie ne peut pas être reprise.';
  END IF;

  UPDATE public.challenge_runs
  SET status = 'active', finished_at = NULL, updated_at = now()
  WHERE id = r.id
  RETURNING * INTO r;

  RETURN jsonb_build_object(
    'id', r.id,
    'streak', r.streak,
    'status', r.status,
    'current_card_id', r.current_card_id
  );
END;
$$;
REVOKE ALL ON FUNCTION public.challenge_revive_run(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.challenge_revive_run(uuid) TO authenticated, service_role;
