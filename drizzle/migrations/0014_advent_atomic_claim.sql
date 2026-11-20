BEGIN;

ALTER TABLE public.advent_claims ADD COLUMN IF NOT EXISTS receipt jsonb;

CREATE FUNCTION public.advent_claim_commit(_user_id uuid, _day integer, _reward jsonb, _cards jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  existing public.advent_claims%ROWTYPE;
  entry jsonb;
  delivered jsonb := '[]'::jsonb;
  result jsonb;
  inventory_id uuid;
  obtained timestamptz;
  today date := (now() AT TIME ZONE 'UTC')::date;
BEGIN
  -- Lock the stable parent row, even when no claim exists yet.
  PERFORM 1 FROM public.profiles WHERE id = _user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Profil introuvable.'; END IF;

  SELECT * INTO existing FROM public.advent_claims WHERE user_id = _user_id AND day = _day;
  IF FOUND THEN
    IF existing.receipt IS NOT NULL THEN RETURN existing.receipt; END IF;
    -- Legacy rewards must never be delivered a second time.
    RETURN jsonb_build_object('success', true, 'day', _day, 'reward', COALESCE(existing.reward, '{}'::jsonb),
      'alreadyClaimed', true, 'cards', '[]'::jsonb);
  END IF;

  IF _day IS NULL OR _day NOT BETWEEN 1 AND 25 OR EXTRACT(MONTH FROM today) <> 12
    OR EXTRACT(DAY FROM today) <> _day THEN
    RAISE EXCEPTION 'Cadeau indisponible aujourd''hui (UTC).';
  END IF;
  IF jsonb_typeof(_reward) IS DISTINCT FROM 'object'
    OR jsonb_typeof(_cards) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Récompense invalide.';
  END IF;
  IF jsonb_array_length(_cards) NOT BETWEEN 1 AND 20
    OR jsonb_array_length(_cards) IS DISTINCT FROM (_reward->'pack'->>'cardCount')::integer THEN
    RAISE EXCEPTION 'Nombre de cartes invalide.';
  END IF;

  FOR entry IN SELECT value FROM jsonb_array_elements(_cards) LOOP
    -- Recheck membership/publication inside the transaction, never accept another pool.
    IF NOT EXISTS (
      SELECT 1 FROM public.cards c
      WHERE c.id = (entry->>'id')::uuid AND c.release_date <= today
        AND (c.booster_id = 'b0d006d5-69e3-4282-8346-49717b139b44'::uuid
          OR EXISTS (SELECT 1 FROM public.booster_cards bc
            WHERE bc.card_id = c.id AND bc.booster_id = 'b0d006d5-69e3-4282-8346-49717b139b44'::uuid))
    ) THEN RAISE EXCEPTION 'Carte de Noël non publiée ou introuvable.'; END IF;

    INSERT INTO public.user_cards(user_id, card_id)
      VALUES (_user_id, (entry->>'id')::uuid)
      RETURNING id, obtained_at INTO inventory_id, obtained;
    delivered := delivered || jsonb_build_array(entry || jsonb_build_object(
      'user_card_id', inventory_id, 'obtained_at', obtained));
  END LOOP;

  -- Badge/frame remain represented by day 25; no unrelated inventory or shield credits.
  result := jsonb_build_object('success', true, 'day', _day, 'reward', _reward, 'cards', delivered);
  INSERT INTO public.advent_claims(user_id, day, reward, receipt)
    VALUES (_user_id, _day, _reward, result);
  RETURN result;
  -- No exception handler: any failed insert/constraint rolls back the entire delivery.
END;
$$;

REVOKE ALL ON FUNCTION public.advent_claim_commit(uuid, integer, jsonb, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.advent_claim_commit(uuid, integer, jsonb, jsonb) TO service_role;

COMMIT;
