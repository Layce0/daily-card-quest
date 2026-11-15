CREATE TABLE public.challenge_market_prices (
 item_id text PRIMARY KEY,
 price integer NOT NULL CHECK (price >= 0),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.challenge_market_prices TO authenticated;
GRANT ALL ON public.challenge_market_prices TO service_role;
ALTER TABLE public.challenge_market_prices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players read market prices" ON public.challenge_market_prices FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage market prices" ON public.challenge_market_prices FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
