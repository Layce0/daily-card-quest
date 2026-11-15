import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface AdventDoorReward {
  pack?: { type: 'noel_common' | 'noel_rare' | 'noel_epic' | 'noel_legendary'; cardCount: number; luck: number; name: string };
  potion?: { type: 'boost_luck' | 'boost_pack'; multiplier?: number; bonus?: number; durationHours: number; name: string };
  booster?: { type: 'standard' | 'lucky'; count: number; name: string };
  shields?: number;
  badge?: string;
  avatarFrame?: string;
  message?: string;
}

export interface AdventDoor {
  day: number;           // 1–25
  reward: AdventDoorReward;
  claimed: boolean;
  status: 'future' | 'available' | 'claimed' | 'missed';
}

/** Returns which December day today is (1–25), or null if not in event window */
function getEventsConfigChristmasActive(): boolean | null {
  try {
    const rawEvents = localStorage.getItem('flipz_game_events_config');
    if (rawEvents) {
      const parsed = JSON.parse(rawEvents);
      if (Array.isArray(parsed)) {
        const xmasEvt = parsed.find((e: any) => 
          e.id === 'event-christmas-main' || 
          e.theme === 'christmas' ||
          e.name?.toLowerCase().includes('noël') ||
          e.name?.toLowerCase().includes('noel')
        );
        if (xmasEvt && typeof xmasEvt.is_active === 'boolean') {
          return xmasEvt.is_active;
        }
      }
    }
  } catch {}
  return null;
}

export function getTodayAdventDay(): number | null {
  const activeSetting = localStorage.getItem('flipz_christmas_active');
  if (activeSetting === 'false') return null;

  const cfgActive = getEventsConfigChristmasActive();
  if (cfgActive === false) return null;

  const override = localStorage.getItem('flipz_advent_day_override');
  if (override) return parseInt(override, 10);

  const now = new Date();
  const month = now.getMonth(); // 0-indexed, 11 = December
  const day = now.getDate();
  if (month === 11 && day >= 1 && day <= 25) return day;

  // In development, default to Day 1 so the advent calendar can be previewed & tested
  if (import.meta.env.DEV) return 1;
  return null;
}

/** Set dev day override for testing (1..25 or null to reset) */
export function setAdventDayOverride(day: number | null) {
  if (day === null) {
    localStorage.removeItem('flipz_advent_day_override');
  } else {
    localStorage.setItem('flipz_advent_day_override', String(day));
  }
  window.dispatchEvent(new Event('flipz_advent_override_changed'));
}

/** Reset all test claims */
export async function resetAdventTestClaims(userId?: string) {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('flipz_advent_local_claims') || key === 'flipz_advent_day_override')) {
        localStorage.removeItem(key);
      }
    }
  } catch {}

  if (userId) {
    try {
      await supabase.from('advent_claims').delete().eq('user_id', userId);
    } catch (e) {
      console.warn('Failed to delete remote advent_claims:', e);
    }
  }

  localStorage.removeItem('flipz_advent_local_claims');
  localStorage.removeItem('flipz_advent_day_override');
  window.dispatchEvent(new Event('flipz_advent_override_changed'));
}

/** Toggle Christmas event activation */
export function setChristmasEventActive(active: boolean) {
  localStorage.setItem('flipz_christmas_active', active ? 'true' : 'false');
  window.dispatchEvent(new Event('flipz_christmas_changed'));
  window.dispatchEvent(new Event('flipz_events_changed'));
  window.dispatchEvent(new Event('flipz_advent_override_changed'));
  window.dispatchEvent(new Event('flipz_community_event_changed'));
}

/** True when the Christmas event is active */
export function isChristmasEventActive(): boolean {
  const activeSetting = localStorage.getItem('flipz_christmas_active');
  if (activeSetting === 'false') return false;
  if (activeSetting === 'true') return true;

  const cfgActive = getEventsConfigChristmasActive();
  if (cfgActive === false) return false;
  if (cfgActive === true) return true;

  return getTodayAdventDay() !== null;
}

// Static reward definitions for all 25 days
export const ADVENT_REWARDS: Record<number, AdventDoorReward> = {
  1:  { pack: { type: 'noel_common', cardCount: 5, luck: 1.0, name: 'Booster de Noël' }, message: "🎄 Joyeux 1er Décembre ! Le Calendrier de l'Avent FLIPZ est ouvert !" },
  2:  { pack: { type: 'noel_common', cardCount: 5, luck: 1.2, name: 'Booster de Noël Chanceux' }, message: "✨ Booster de Noël Chanceux pour ce 2ème jour !" },
  3:  { pack: { type: 'noel_common', cardCount: 10, luck: 1.0, name: 'Double Booster de Noël (10 cartes)' }, message: "🎄 Cadeau du 3 Décembre : Double Booster de Noël (10 cartes) !" },
  4:  { pack: { type: 'noel_common', cardCount: 5, luck: 1.2, name: 'Booster de Noël Chanceux' } },
  5:  { pack: { type: 'noel_rare', cardCount: 7, luck: 1.5, name: 'Pack Noël Épique (7 cartes)' } },
  6:  { pack: { type: 'noel_common', cardCount: 5, luck: 1.0, name: 'Booster de Noël' } },
  7:  { pack: { type: 'noel_common', cardCount: 5, luck: 1.3, name: 'Booster de Noël Chanceux' } },
  8:  { pack: { type: 'noel_common', cardCount: 5, luck: 1.0, name: 'Booster de Noël' } },
  9:  { pack: { type: 'noel_common', cardCount: 6, luck: 1.3, name: 'Booster de Noël Chanceux' } },
  10: { pack: { type: 'noel_rare', cardCount: 8, luck: 1.6, name: 'Pack Noël Épique (8 cartes)' } },
  11: { pack: { type: 'noel_common', cardCount: 10, luck: 1.2, name: 'Double Booster de Noël (10 cartes)' } },
  12: { pack: { type: 'noel_rare', cardCount: 8, luck: 1.6, name: 'Pack Noël Rare (8 cartes)' } },
  13: { pack: { type: 'noel_common', cardCount: 5, luck: 1.4, name: 'Booster de Noël Chanceux' } },
  14: { pack: { type: 'noel_common', cardCount: 6, luck: 1.4, name: 'Booster de Noël Chanceux' } },
  15: { pack: { type: 'noel_epic', cardCount: 10, luck: 2.0, name: 'Super Booster de Noël (10 cartes)' } },
  16: { pack: { type: 'noel_common', cardCount: 6, luck: 1.5, name: 'Booster de Noël Chanceux' } },
  17: { pack: { type: 'noel_rare', cardCount: 8, luck: 1.8, name: 'Pack Noël Épique (8 cartes)' } },
  18: { pack: { type: 'noel_epic', cardCount: 10, luck: 2.0, name: 'Super Booster de Noël (10 cartes)' } },
  19: { pack: { type: 'noel_common', cardCount: 7, luck: 1.6, name: 'Booster de Noël Chanceux' } },
  20: { pack: { type: 'noel_epic', cardCount: 12, luck: 2.2, name: 'Super Booster de Noël (12 cartes)' } },
  21: { pack: { type: 'noel_epic', cardCount: 12, luck: 2.4, name: 'Super Booster de Noël (12 cartes)' } },
  22: { pack: { type: 'noel_epic', cardCount: 14, luck: 2.5, name: 'Méga Booster de Noël (14 cartes)' } },
  23: { pack: { type: 'noel_legendary', cardCount: 15, luck: 2.8, name: 'Méga Booster de Noël (15 cartes)' } },
  24: { pack: { type: 'noel_legendary', cardCount: 15, luck: 3.0, name: 'Booster Veille de Noël (15 cartes)' }, message: "✨ Veille de Noël ! Un booster exceptionnel !" },
  25: {
    pack: { type: 'noel_legendary', cardCount: 20, luck: 3.5, name: 'Booster de Noël Légendaire (20 cartes)' },
    badge: 'Père Noël FLIPZ',
    avatarFrame: 'noel_gold',
    message: "🎅 Joyeux Noël ! Merci d'avoir joué chaque jour avec FLIPZ !"
  },
};

export function getRewardLabel(reward: AdventDoorReward): string {
  if (reward.pack) return reward.pack.name;
  if (reward.booster) return reward.booster.name;
  if (reward.potion) return reward.potion.name;
  if (reward.shields) return `${reward.shields} Bouclier${reward.shields > 1 ? 's' : ''}`;
  if (reward.badge) return '🏅 Badge Noël Exclusif';
  return 'Récompense';
}

export function getRewardEmoji(reward: AdventDoorReward, day?: number): string {
  if (day === 25) return '🎅';
  if (reward.pack?.type === 'noel_legendary') return '👑';
  if (reward.pack?.type === 'noel_epic') return '✨';
  if (reward.pack?.type === 'noel_rare') return '💎';
  if (reward.pack?.type === 'noel_common') return '🎄';
  if (reward.booster?.type === 'lucky') return '🌟';
  if (reward.booster) return '📦';
  if (reward.potion) return '⚗️';
  if (reward.shields) return '🛡️';
  return '🎁';
}

export function useAdventCalendar() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const todayDay = getTodayAdventDay();

  // Listen for dev day change — on invalide TOUTES les queries advent-claims
  // (peu importe userId/todayDay dans la clé) pour forcer le re-fetch
  useEffect(() => {
    const handler = () => {
      queryClient.invalidateQueries({ queryKey: ['advent-claims'] });
    };
    window.addEventListener('flipz_advent_override_changed', handler);
    window.addEventListener('flipz_christmas_changed', handler);
    window.addEventListener('flipz_events_changed', handler);
    return () => {
      window.removeEventListener('flipz_advent_override_changed', handler);
      window.removeEventListener('flipz_christmas_changed', handler);
      window.removeEventListener('flipz_events_changed', handler);
    };
  }, [queryClient]);

  // La queryKey n'inclut PAS todayDay pour que les claims ne soient PAS
  // perdus quand le jour de test change (évite la race condition J4 -> J5)
  const { data: claims = [], isLoading } = useQuery({
    queryKey: ['advent-claims', user?.id],
    staleTime: 5_000,
    queryFn: async () => {
      let remoteClaims: number[] = [];
      if (user) {
        try {
          const { data, error } = await supabase
            .from('advent_claims')
            .select('day')
            .eq('user_id', user.id);
          if (!error && data) {
            remoteClaims = data.map((r: any) => r.day as number);
          }
        } catch {
          // table may not exist yet in local development
        }
      }
      const localKey = user ? `flipz_advent_local_claims_${user.id}` : 'flipz_advent_local_claims';
      const localClaims: number[] = JSON.parse(localStorage.getItem(localKey) || '[]');
      return Array.from(new Set([...remoteClaims, ...localClaims]));
    },
  });

  const doors: AdventDoor[] = Array.from({ length: 25 }, (_, i) => {
    const day = i + 1;
    const claimed = claims.includes(day);
    let status: AdventDoor['status'];
    if (claimed) status = 'claimed';
    else if (todayDay === null || day > todayDay) status = 'future';
    else if (day === todayDay) status = 'available';
    else status = 'missed';

    return { day, reward: ADVENT_REWARDS[day] ?? {}, claimed, status };
  });

  return { doors, claims, isLoading, todayDay };
}

export function useClaimAdventDoor() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (day: number) => {
      const reward = ADVENT_REWARDS[day] ?? {};
      const localKey = user ? `flipz_advent_local_claims_${user.id}` : 'flipz_advent_local_claims';

      const saveLocalClaim = () => {
        const localClaims: number[] = JSON.parse(localStorage.getItem(localKey) || '[]');
        if (!localClaims.includes(day)) {
          localClaims.push(day);
          localStorage.setItem(localKey, JSON.stringify(localClaims));
        }
        // NE PAS dispatcher flipz_advent_override_changed ici :
        // onSuccess gère la mise à jour du cache (optimiste + invalidation différée)
      };

      if (!user) {
        saveLocalClaim();
        return { success: true, day, reward, simulated: true };
      }

      try {
        const { data, error } = await supabase.functions.invoke('claim-advent', {
          body: {
            day,
            dayOverride: day,
          },
        });
        if (error) throw error;
        saveLocalClaim();
        return data;
      } catch (err) {
        console.warn('Edge function claim-advent failed, fallback local in dev:', err);
        if (import.meta.env.DEV) {
          saveLocalClaim();
          return { success: true, day, reward, simulated: true };
        }
        throw err instanceof Error ? err : new Error('claim-advent failed');
      }
    },
    onSuccess: (_data, day) => {
      // Mise à jour optimiste immédiate du cache (pour TOUTES les clés advent-claims)
      queryClient.setQueriesData({ queryKey: ['advent-claims'] }, (old: any) => {
        const arr = Array.isArray(old) ? old : [];
        return Array.from(new Set([...arr, day]));
      });
      // Invalide après 300ms (laisse le cache optimiste s'afficher d'abord,
      // puis refetch silencieusement pour confirmer avec localStorage/remote)
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['advent-claims'] });
      }, 300);
    },
  });
}
