DROP POLICY IF EXISTS "Players read market prices" ON public.challenge_market_prices;
DROP POLICY IF EXISTS "Anyone can view winstreak rewards" ON public.winstreak_rewards;
CREATE POLICY "Signed-in players view winstreak rewards" ON public.winstreak_rewards FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
REVOKE SELECT ON public.winstreak_rewards FROM anon;