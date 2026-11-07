import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface ActiveBoost {
  id: string;
  source: 'code' | 'winstreak' | 'inventory';
  boost_expires_at: string;
  reward_type: string;
  reward_config: Record<string, any>;
}

export const useActiveBoosts = (userId: string | undefined) => {
  const queryClient = useQueryClient();

  useEffect(() => {
    const handleSync = () => {
      queryClient.invalidateQueries({ queryKey: ['active-boosts', userId] });
    };
    window.addEventListener('flipz:inventory-updated', handleSync);
    return () => window.removeEventListener('flipz:inventory-updated', handleSync);
  }, [userId, queryClient]);

  return useQuery({
    queryKey: ['active-boosts', userId],
    queryFn: async () => {
      if (!userId) return [];

      const boosts: ActiveBoost[] = [];

      // Boosts are managed EXCLUSIVELY via user inventory action (Utiliser maintenant ou Utiliser depuis l'inventaire).
      // This prevents remote server auto-expiry in code_redemptions or winstreak_claims from forcibly activating boosts without user consent!
      try {
        const stored = localStorage.getItem(`flipz_inventory_${userId || 'anonymous'}`);
        if (stored) {
          const parsed = JSON.parse(stored);
          const activePotions = parsed.activePotions || [];
          const nowMs = Date.now();
          for (const ap of activePotions) {
            if (new Date(ap.expiresAt).getTime() > nowMs) {
              boosts.push({
                id: ap.id,
                source: 'inventory',
                boost_expires_at: ap.expiresAt,
                reward_type: ap.type,
                reward_config: ap.config,
              });
            }
          }
        }
      } catch (e) {
        console.warn('Failed to parse local active boosts', e);
      }

      const { data, error } = await supabase.from("challenge_inventory").select("id,payload,expires_at").eq("user_id", userId).eq("kind", "potion").gt("expires_at", new Date().toISOString());
      if (error) throw error;
      for (const entry of data || []) {
        const p = entry.payload as { type: string; config: Record<string, any> };
        if (entry.expires_at) boosts.push({ id: entry.id, source: "inventory", boost_expires_at: entry.expires_at, reward_type: p.type, reward_config: p.config });
      }
      return boosts;
    },
    enabled: !!userId,
    refetchInterval: 30000,
  });
};
