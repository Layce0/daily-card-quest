import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Rarity } from '@/types/card';

export interface Booster {
  id: string;
  name: string;
  image_url: string | null;
  card_back_url: string | null;
  rarity_colors: Record<string, string>;
  card_count: number;
  custom_rarities: string[];
  is_active: boolean;
  created_at: string;
  // Propriétés virtuelles calculées
  is_daily_replacement?: boolean;
  daily_cycle_hours?: number;
}

export interface BoosterCard {
  id: string;
  booster_id: string;
  card_id: string;
  rarity: Rarity;
  drop_rate: number;
  custom_rarity: string | null;
}

const db = supabase as any;

export const parseBoosterEventMeta = (b: any): Booster => {
  if (!b) return b;
  const colors = b.rarity_colors || {};
  const isReplacement = colors.__event_replacement === 'true' || b.is_daily_replacement === true;
  const cycleHours = parseInt(colors.__daily_cycle_hours || b.daily_cycle_hours || '12', 10);
  return {
    ...b,
    is_daily_replacement: isReplacement,
    daily_cycle_hours: isNaN(cycleHours) || cycleHours < 1 ? 12 : cycleHours,
  };
};

export const useBoosters = () =>
  useQuery({
    queryKey: ['boosters'],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await db.from('boosters').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map(parseBoosterEventMeta) as Booster[];
    },
  });

export const useBoosterCards = () =>
  useQuery({
    queryKey: ['booster-cards'],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await db.from('booster_cards').select('id, booster_id, card_id, rarity, drop_rate, custom_rarity');
      if (error) throw error;
      return (data || []) as BoosterCard[];
    },
  });
