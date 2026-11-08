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
export function resetAdventTestClaims(userId?: string) {
  if (userId) {
    localStorage.removeItem(`flipz_advent_local_claims_${userId}`);
  }
  localStorage.removeItem('flipz_advent_local_claims');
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
  1:  { booster: { type: 'standard', count: 1, name: 'Booster Standard' }, message: "🎄 Joyeux 1er Décembre ! Le Calendrier de l'Avent FLIPZ est ouvert !" },
  2:  { potion: { type: 'boost_luck', multiplier: 1.2, durationHours: 1, name: 'Potion de Chance' } },
  3:  { booster: { type: 'standard', count: 1, name: 'Booster Standard' } },
  4:  { potion: { type: 'boost_pack', bonus: 1, durationHours: 24, name: 'Potion de Packs' } },
  5:  { pack: { type: 'noel_common', cardCount: 5, luck: 1, name: 'Pack Noël Commun' } },
  6:  { booster: { type: 'standard', count: 1, name: 'Booster Standard' }, potion: { type: 'boost_luck', multiplier: 1.2, durationHours: 1, name: 'Potion de Chance' } },
  7:  { shields: 1 },
  8:  { booster: { type: 'lucky', count: 1, name: 'Booster Chanceux' } },
  9:  { booster: { type: 'standard', count: 1, name: 'Booster Standard' }, potion: { type: 'boost_pack', bonus: 1, durationHours: 24, name: 'Potion de Packs' } },
  10: { potion: { type: 'boost_luck', multiplier: 1.35, durationHours: 2, name: 'Grande Potion de Chance' } },
  11: { booster: { type: 'standard', count: 2, name: '2× Boosters Standards' } },
  12: { pack: { type: 'noel_rare', cardCount: 10, luck: 1.5, name: 'Pack Noël Rare' } },
  13: { booster: { type: 'lucky', count: 1, name: 'Booster Chanceux' }, potion: { type: 'boost_luck', multiplier: 1.2, durationHours: 1, name: 'Potion de Chance' } },
  14: { booster: { type: 'lucky', count: 1, name: 'Booster Chanceux' }, shields: 1 },
  15: { booster: { type: 'lucky', count: 1, name: 'Pack Ultra' } },
  16: { potion: { type: 'boost_luck', multiplier: 1.35, durationHours: 2, name: 'Grande Potion de Chance' }, potion2: { type: 'boost_pack', bonus: 1, durationHours: 24, name: 'Potion de Packs' } } as any,
  17: { pack: { type: 'noel_epic', cardCount: 15, luck: 2, name: 'Pack Noël Épique' } },
  18: { booster: { type: 'lucky', count: 2, name: 'Pack Ultra + Booster Chanceux' } },
  19: { shields: 2, potion: { type: 'boost_luck', multiplier: 1.35, durationHours: 2, name: 'Grande Potion' } },
  20: { booster: { type: 'lucky', count: 1, name: 'Pack Ultra' }, pack: { type: 'noel_rare', cardCount: 10, luck: 1.5, name: 'Pack Noël Rare' } },
  21: { pack: { type: 'noel_epic', cardCount: 15, luck: 2, name: 'Pack Noël Épique' }, booster: { type: 'lucky', count: 1, name: 'Booster Chanceux' } },
  22: { booster: { type: 'lucky', count: 1, name: 'Pack Ultra (7 cartes)' }, potion: { type: 'boost_luck', multiplier: 1.35, durationHours: 2, name: 'Grande Potion' } },
  23: { pack: { type: 'noel_legendary', cardCount: 20, luck: 3, name: 'Pack Noël Légendaire' }, booster: { type: 'lucky', count: 1, name: 'Pack Ultra' } },
  24: { booster: { type: 'lucky', count: 1, name: 'Pack Ultra' }, shields: 3, potion: { type: 'boost_luck', multiplier: 1.35, durationHours: 2, name: 'Grande Potion' } },
  25: {
    pack: { type: 'noel_legendary', cardCount: 20, luck: 3, name: 'Pack Noël Légendaire' },
    booster: { type: 'lucky', count: 2, name: '2× Boosters Chanceux' },
    shields: 3,
    badge: 'Père Noël FLIPZ — Noël 2024',
    avatarFrame: 'noel_gold_2024',
    message: '🎅 Joyeux Noël ! Merci d\'avoir joué chaque jour avec FLIPZ !'
  },
};

export function getRewardLabel(reward: AdventDoorReward): string {
  if (reward.pack) return reward.pack.name;
  if (reward.booster) return reward.booster.name;
  if (reward.potion) return reward.potion.name;
  if (reward.shields) return `${reward.shields} Bouclier${reward.shields > 1 ? 's' : ''}`;
  if (reward.badge) return '🏅 Badge Noël 2024';
  return 'Récompense';
}

export function getRewardEmoji(reward: AdventDoorReward): string {
  if (reward.day === 25) return '🎅';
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

  // Listen for dev day change
  useQuery({
    queryKey: ['advent-override-listener'],
    queryFn: () => {
      const handler = () => {
        queryClient.invalidateQueries({ queryKey: ['advent-claims'] });
      };
      window.addEventListener('flipz_advent_override_changed', handler);
      window.addEventListener('flipz_christmas_changed', handler);
      window.addEventListener('flipz_events_changed', handler);
      return () => window.removeEventListener('flipz_advent_override_changed', handler);
    },
    staleTime: Infinity,
  });

  const { data: claims = [], isLoading } = useQuery({
    queryKey: ['advent-claims', user?.id, todayDay],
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

  return { doors, isLoading, todayDay };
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
      };

      if (!user) {
        saveLocalClaim();
        return { success: true, day, reward, simulated: true };
      }

      try {
        const { data, error } = await supabase.functions.invoke('claim-advent', {
          body: { day },
          headers: {
            'x-advent-day-override': String(getTodayAdventDay() || day),
          },
        });
        if (error) throw error;
        saveLocalClaim();
        return data;
      } catch (err) {
        console.warn('Edge function claim-advent fallback to local:', err);
        saveLocalClaim();
        return { success: true, day, reward, simulated: true };
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['advent-claims'] });
    },
  });
}
