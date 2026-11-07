CREATE TABLE public.native_oauth_handoffs (
  id text PRIMARY KEY CHECK (id ~ '^[a-f0-9]{64}$'),
  challenge text NOT NULL CHECK (challenge ~ '^[A-Za-z0-9_-]{43}$'),
  access_token text NOT NULL,
  refresh_token text NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '5 minutes')
);
GRANT ALL ON public.native_oauth_handoffs TO service_role;
REVOKE ALL ON public.native_oauth_handoffs FROM anon, authenticated;
ALTER TABLE public.native_oauth_handoffs ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.native_oauth_handoffs IS 'Service-only, short-lived native OAuth handoffs; consumed atomically with a device-held SHA-256 verifier.';
CREATE INDEX native_oauth_handoffs_expiry ON public.native_oauth_handoffs (expires_at);