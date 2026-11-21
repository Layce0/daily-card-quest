import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { GameCard } from '@/types/card';
import { ADVENT_REWARDS, getUTCAdventDay, type AdventDoorReward, type AdventClaimReceipt } from '../../supabase/functions/_shared/advent';

export { ADVENT_REWARDS } from '../../supabase/functions/_shared/advent';
export type { AdventDoorReward } from '../../supabase/functions/_shared/advent';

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

function getPreviewOverride(): number | null {
  const value = Number(localStorage.getItem('flipz_advent_day_override'));
  return Number.isInteger(value) && value >= 1 && value <= 25 ? value : null;
}

function isAdventPreview(isAdmin: boolean, isModerator: boolean): boolean {
  return import.meta.env.DEV || ((isAdmin || isModerator) && getPreviewOverride() !== null);
}

export function getTodayAdventDay(allowPreview = import.meta.env.DEV): number | null {
  if (localStorage.getItem('flipz_christmas_active') === 'false') return null;
  if (getEventsConfigChristmasActive() === false) return null;
  if (allowPreview) return getPreviewOverride() ?? getUTCAdventDay() ?? 1;
  return getUTCAdventDay();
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
  if (userId) localStorage.removeItem(`flipz_advent_local_claims_${userId}`);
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

  // Production: Active automatiquement dès le 1er décembre pour tous les comptes
  const now = new Date();
  const month = now.getMonth(); // 11 = Décembre
  const day = now.getDate();
  if (month === 11 && day >= 1) return true;
  if (month === 0 && day <= 6) return true;

  // Configuration distante depuis app_config si forcée par l'admin
  try {
    const remote = localStorage.getItem('flipz_remote_christmas_active');
    if (remote === 'true') return true;
    if (remote === 'false') return false;
  } catch {}

  return false;
}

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

function localClaimsKey(userId?: string) {
  return userId ? `flipz_advent_local_claims_${userId}` : 'flipz_advent_local_claims';
}

function readLocalClaims(userId?: string): number[] {
  try {
    const claims = JSON.parse(localStorage.getItem(localClaimsKey(userId)) || '[]');
    return Array.isArray(claims) ? claims.filter(day => Number.isInteger(day) && day >= 1 && day <= 25) : [];
  } catch {
    return [];
  }
}

export function useAdventCalendar() {
  const { user, isAdmin, isModerator } = useAuth();
  const queryClient = useQueryClient();
  const [, refresh] = useState(0);
  const isPreview = isAdventPreview(isAdmin, isModerator);
  const todayDay = getTodayAdventDay(isPreview);

  useEffect(() => {
    const handler = () => {
      refresh(value => value + 1);
      queryClient.invalidateQueries({ queryKey: ['advent-claims', user?.id] });
    };
    window.addEventListener('flipz_advent_override_changed', handler);
    window.addEventListener('flipz_christmas_changed', handler);
    window.addEventListener('flipz_events_changed', handler);
    return () => {
      window.removeEventListener('flipz_advent_override_changed', handler);
      window.removeEventListener('flipz_christmas_changed', handler);
      window.removeEventListener('flipz_events_changed', handler);
    };
  }, [queryClient, user?.id]);

  // Separate preview and production caches; changing the preview day keeps its local claims.
  const { data: claims = [], isLoading, error } = useQuery({
    queryKey: ['advent-claims', user?.id, isPreview ? 'preview' : 'production'],
    staleTime: 5_000,
    queryFn: async () => {
      if (isPreview) return readLocalClaims(user?.id);
      if (!user) return [];
      const { data, error } = await supabase.from('advent_claims').select('day').eq('user_id', user.id);
      if (error) throw error;
      return (data ?? []).map(row => row.day);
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

  return { doors, claims, isLoading, error, todayDay, isPreview };
}

export function useClaimAdventDoor() {
  const { user, isAdmin, isModerator } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (day: number): Promise<AdventClaimReceipt<GameCard>> => {
      if (!Number.isInteger(day) || !ADVENT_REWARDS[day]) throw new Error('Jour invalide.');
      if (isAdventPreview(isAdmin, isModerator)) {
        const claims = readLocalClaims(user?.id);
        localStorage.setItem(localClaimsKey(user?.id), JSON.stringify(Array.from(new Set([...claims, day]))));
        return { success: true, day, reward: ADVENT_REWARDS[day], cards: [], simulated: true };
      }
      if (!user) throw new Error('Connexion requise.');
      const { data, error } = await supabase.functions.invoke('claim-advent', { body: { day } });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (data?.success !== true || data.day !== day || !data.reward || !Array.isArray(data.cards) || data.simulated) {
        throw new Error('Reçu de Noël invalide.');
      }
      return data;
    },
    onSuccess: (receipt) => {
      queryClient.setQueryData<number[]>(
        ['advent-claims', user?.id, receipt.simulated ? 'preview' : 'production'],
        old => Array.from(new Set([...(old ?? []), receipt.day])),
      );
      queryClient.invalidateQueries({ queryKey: ['advent-claims', user?.id] });
    },
  });
}
