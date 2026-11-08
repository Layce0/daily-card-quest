-- Calendrier de l'Avent FLIPZ — Noël 2024
-- Exécuter via Supabase SQL Editor

-- Table des claims utilisateurs
CREATE TABLE IF NOT EXISTS public.advent_claims (
  user_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  day        INTEGER NOT NULL CHECK (day >= 1 AND day <= 25),
  claimed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reward     JSONB,
  PRIMARY KEY (user_id, day)
);

-- Index pour les requêtes par user
CREATE INDEX IF NOT EXISTS advent_claims_user_id_idx ON public.advent_claims(user_id);

-- RLS
ALTER TABLE public.advent_claims ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their own advent claims"
  ON public.advent_claims FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Service role can insert advent claims"
  ON public.advent_claims FOR INSERT
  WITH CHECK (true);

GRANT SELECT ON public.advent_claims TO authenticated;
GRANT INSERT, SELECT ON public.advent_claims TO service_role;
