-- Configuration par défaut des Feature Flags et de l'événement Noël 2026

CREATE TABLE IF NOT EXISTS public.app_config (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Active RLS sur app_config si ce n'est pas déjà fait
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;

-- Politique de lecture publique
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'app_config' AND policyname = 'Allow public read access to app_config'
  ) THEN
    CREATE POLICY "Allow public read access to app_config"
      ON public.app_config FOR SELECT
      USING (true);
  END IF;
END $$;

-- Insertion des flags par défaut : Marketplace off, P2P off, Referral off
INSERT INTO public.app_config (key, value)
VALUES ('feature_flags', '{"marketplace":false,"p2p_trade":false,"referral":false}')
ON CONFLICT (key) DO NOTHING;

-- Date de lancement automatique de l'événement Noël (1er décembre)
INSERT INTO public.app_config (key, value)
VALUES ('christmas_event_start_date', '2026-12-01T00:00:00.000Z')
ON CONFLICT (key) DO NOTHING;
