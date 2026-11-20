DROP POLICY IF EXISTS "Players read market prices" ON public.challenge_market_prices;
CREATE POLICY "Players read market prices" ON public.challenge_market_prices FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
REVOKE SELECT ON public.challenge_market_prices FROM anon;