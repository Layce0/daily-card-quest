DROP POLICY IF EXISTS "Signed-in players view winstreak rewards" ON public.winstreak_rewards;

CREATE OR REPLACE FUNCTION public.get_winstreak_rewards()
RETURNS TABLE(id uuid, day_number integer, reward_type text, reward_config jsonb, icon_url text, created_at timestamptz, updated_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT r.id, r.day_number, r.reward_type, r.reward_config, r.icon_url, r.created_at, r.updated_at
  FROM public.winstreak_rewards r
  WHERE auth.uid() IS NOT NULL
  ORDER BY r.day_number;
$$;

REVOKE ALL ON FUNCTION public.get_winstreak_rewards() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_winstreak_rewards() TO authenticated, service_role;