DROP POLICY IF EXISTS "Anyone can read app config" ON public.app_config;
CREATE POLICY "Public can read min version" ON public.app_config FOR SELECT TO anon USING (key = 'min_version');
CREATE POLICY "Signed-in users can read app config" ON public.app_config FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Anyone can view boosters" ON public.boosters;
CREATE POLICY "Signed-in users can view boosters" ON public.boosters FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Anyone can view booster cards" ON public.booster_cards;
CREATE POLICY "Signed-in users can view booster cards" ON public.booster_cards FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Anyone can read market item images" ON public.market_item_images;
CREATE POLICY "Signed-in users can read market item images" ON public.market_item_images FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated users can view pack probabilities" ON public.pack_probability_tables;
CREATE POLICY "Signed-in users can view pack probabilities" ON public.pack_probability_tables FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);