CREATE OR REPLACE FUNCTION public.collect_booster_cards(_user_id uuid, _card_ids uuid[], _cooldown_seconds integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  last_at timestamptz;
  next_at timestamptz;
  stored integer;
  obtained timestamptz := now();
  cooldown interval;
BEGIN
  IF _cooldown_seconds IS NULL OR _cooldown_seconds < 3600 THEN
    RAISE EXCEPTION 'Délai invalide.';
  END IF;
  IF _card_ids IS NULL OR COALESCE(array_length(_card_ids, 1), 0) NOT BETWEEN 1 AND 20 THEN
    RAISE EXCEPTION 'Nombre de cartes invalide.';
  END IF;
  cooldown := make_interval(secs => _cooldown_seconds);

  -- Lock the player's row: concurrent claims wait here and then see the new cooldown.
  SELECT last_daily_card_at INTO last_at FROM public.profiles WHERE id = _user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Profil introuvable.'; END IF;

  stored := CASE WHEN last_at IS NULL THEN 2
    ELSE LEAST(2, GREATEST(0, floor(EXTRACT(EPOCH FROM (obtained - last_at)) / _cooldown_seconds)::integer)) END;
  IF stored <= 0 THEN
    RETURN jsonb_build_object('status', 'cooldown', 'last_daily_card_at', last_at);
  END IF;

  next_at := CASE WHEN stored >= 2 THEN obtained - cooldown ELSE obtained END;

  INSERT INTO public.user_cards(user_id, card_id, obtained_at)
    SELECT _user_id, t.card_id, obtained FROM unnest(_card_ids) WITH ORDINALITY AS t(card_id, ord) ORDER BY t.ord;
  UPDATE public.profiles SET last_daily_card_at = next_at WHERE id = _user_id;

  RETURN jsonb_build_object('status', 'ok', 'obtained_at', obtained, 'last_daily_card_at', next_at);
  -- No exception handler: a failed insert rolls back the cooldown change too.
END;
$function$;

REVOKE ALL ON FUNCTION public.collect_booster_cards(uuid, uuid[], integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.collect_booster_cards(uuid, uuid[], integer) TO service_role;