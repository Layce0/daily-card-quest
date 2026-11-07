-- Server-side economy for « Le Défi Plus ou Moins » and the Marché Éphémère.

CREATE TABLE public.challenge_wallets (
  user_id uuid PRIMARY KEY,
  coins integer NOT NULL DEFAULT 0 CHECK (coins >= 0),
  best_streak integer NOT NULL DEFAULT 0 CHECK (best_streak >= 0),
  runs_played integer NOT NULL DEFAULT 0 CHECK (runs_played >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.challenge_wallets TO authenticated;
GRANT ALL ON public.challenge_wallets TO service_role;
ALTER TABLE public.challenge_wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players read their own challenge wallet"
  ON public.challenge_wallets FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Runs hold the hidden next card: only the server (service role) can read them.
CREATE TABLE public.challenge_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'lost', 'cashed', 'won', 'abandoned')),
  streak integer NOT NULL DEFAULT 0 CHECK (streak BETWEEN 0 AND 7),
  current_card_id uuid NOT NULL,
  next_card_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
GRANT ALL ON public.challenge_runs TO service_role;
ALTER TABLE public.challenge_runs ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX challenge_runs_one_active_per_user ON public.challenge_runs (user_id) WHERE status = 'active';
CREATE INDEX challenge_runs_user_created ON public.challenge_runs (user_id, created_at DESC);

CREATE TABLE public.challenge_purchases (
  user_id uuid NOT NULL,
  cycle_id bigint NOT NULL,
  item_id text NOT NULL,
  price integer NOT NULL CHECK (price >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, cycle_id, item_id)
);
GRANT SELECT ON public.challenge_purchases TO authenticated;
GRANT ALL ON public.challenge_purchases TO service_role;
ALTER TABLE public.challenge_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players read their own market purchases"
  ON public.challenge_purchases FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Streak shields bought in the market protect the daily streak once each.
ALTER TABLE public.user_streaks ADD COLUMN IF NOT EXISTS streak_shields integer NOT NULL DEFAULT 0 CHECK (streak_shields >= 0);

-- Credit coins after a cashout or jackpot and keep the best streak.
CREATE OR REPLACE FUNCTION public.challenge_credit(_user_id uuid, _coins integer, _streak integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_coins integer;
BEGIN
  IF _coins < 0 THEN
    RAISE EXCEPTION 'negative credit';
  END IF;
  INSERT INTO public.challenge_wallets (user_id, coins, best_streak)
  VALUES (_user_id, _coins, GREATEST(_streak, 0))
  ON CONFLICT (user_id) DO UPDATE
    SET coins = public.challenge_wallets.coins + EXCLUDED.coins,
        best_streak = GREATEST(public.challenge_wallets.best_streak, EXCLUDED.best_streak),
        updated_at = now()
  RETURNING coins INTO new_coins;
  RETURN new_coins;
END;
$$;

-- Count a finished run (lost, cashed or won) and keep the best streak.
CREATE OR REPLACE FUNCTION public.challenge_record_run(_user_id uuid, _streak integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.challenge_wallets (user_id, runs_played, best_streak)
  VALUES (_user_id, 1, GREATEST(_streak, 0))
  ON CONFLICT (user_id) DO UPDATE
    SET runs_played = public.challenge_wallets.runs_played + 1,
        best_streak = GREATEST(public.challenge_wallets.best_streak, EXCLUDED.best_streak),
        updated_at = now();
END;
$$;

-- Atomically charge a market item once per cycle. Returns 'ok', 'sold' or 'insufficient'.
CREATE OR REPLACE FUNCTION public.challenge_purchase(_user_id uuid, _cycle_id bigint, _item_id text, _price integer)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  balance integer;
BEGIN
  IF _price < 0 THEN
    RAISE EXCEPTION 'negative price';
  END IF;
  INSERT INTO public.challenge_wallets (user_id) VALUES (_user_id) ON CONFLICT (user_id) DO NOTHING;
  SELECT coins INTO balance FROM public.challenge_wallets WHERE user_id = _user_id FOR UPDATE;
  IF EXISTS (SELECT 1 FROM public.challenge_purchases WHERE user_id = _user_id AND cycle_id = _cycle_id AND item_id = _item_id) THEN
    RETURN 'sold';
  END IF;
  IF balance < _price THEN
    RETURN 'insufficient';
  END IF;
  INSERT INTO public.challenge_purchases (user_id, cycle_id, item_id, price) VALUES (_user_id, _cycle_id, _item_id, _price);
  UPDATE public.challenge_wallets SET coins = coins - _price, updated_at = now() WHERE user_id = _user_id;
  RETURN 'ok';
END;
$$;

-- Undo a purchase whose delivery failed.
CREATE OR REPLACE FUNCTION public.challenge_refund(_user_id uuid, _cycle_id bigint, _item_id text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  paid integer;
BEGIN
  DELETE FROM public.challenge_purchases
  WHERE user_id = _user_id AND cycle_id = _cycle_id AND item_id = _item_id
  RETURNING price INTO paid;
  IF paid IS NOT NULL THEN
    UPDATE public.challenge_wallets SET coins = coins + paid, updated_at = now() WHERE user_id = _user_id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.challenge_add_streak_shields(_user_id uuid, _count integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  total integer;
BEGIN
  IF _count <= 0 THEN
    RAISE EXCEPTION 'invalid shield count';
  END IF;
  INSERT INTO public.user_streaks (user_id, streak_shields)
  VALUES (_user_id, _count)
  ON CONFLICT (user_id) DO UPDATE SET streak_shields = public.user_streaks.streak_shields + EXCLUDED.streak_shields
  RETURNING streak_shields INTO total;
  RETURN total;
END;
$$;

REVOKE ALL ON FUNCTION public.challenge_credit(uuid, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.challenge_record_run(uuid, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.challenge_purchase(uuid, bigint, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.challenge_refund(uuid, bigint, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.challenge_add_streak_shields(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.challenge_credit(uuid, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.challenge_record_run(uuid, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.challenge_purchase(uuid, bigint, text, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.challenge_refund(uuid, bigint, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.challenge_add_streak_shields(uuid, integer) TO service_role;