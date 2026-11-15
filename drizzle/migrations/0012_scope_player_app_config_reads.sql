ALTER POLICY "Signed-in users can read app config"
ON public.app_config
TO authenticated
USING (
  key IN ('min_version', 'community_event', 'event_daily_booster', 'game_events_config')
  OR key = ('referrals_system_data_' || (SELECT auth.uid())::text)
);
COMMENT ON POLICY "Signed-in users can read app config" ON public.app_config IS 'Players can read allowlisted shared display settings and their own referral history only; other settings require administrator access.';