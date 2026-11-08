import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { isChristmasEventActive } from './useAdventCalendar';

export interface CommunityMilestone {
  id: string;
  downloads: number;
  title: string;
  reward: string;
  icon: string;
  reward_code?: string;
}

export interface CommunityEventConfig {
  is_active: boolean;
  name: string;
  description: string;
  current_downloads: number;
  milestones: CommunityMilestone[];
}

export const CHRISTMAS_COMMUNITY_MILESTONES: CommunityMilestone[] = [
  {
    id: 'noel-milestone-1',
    downloads: 10,
    title: 'Palier 1',
    reward: '1x Booster de Noël (5 cartes)',
    icon: '🎄',
    reward_code: '10+',
  },
  {
    id: 'noel-milestone-2',
    downloads: 20,
    title: 'Palier 2',
    reward: 'Potion de Chance de Noël (luck x2)',
    icon: '⚗️',
    reward_code: '20+',
  },
  {
    id: 'noel-milestone-3',
    downloads: 30,
    title: 'Palier 3',
    reward: 'Booster Chanceux de Noël (10 cartes)',
    icon: '🎁',
    reward_code: '30+',
  },
  {
    id: 'noel-milestone-4',
    downloads: 40,
    title: 'Palier 4',
    reward: 'Pack Fêtes Épique (15 cartes)',
    icon: '✨',
    reward_code: '40+',
  },
  {
    id: 'noel-milestone-5',
    downloads: 50,
    title: 'Palier 5',
    reward: 'Pack Légendaire de Noël (20 cartes) + 3 Boucliers',
    icon: '👑',
    reward_code: '+50',
  },
];

const DEFAULT_CONFIG: CommunityEventConfig = {
  is_active: true,
  name: 'Événement Communautaire de Noël',
  description: 'Célébrons Noël ensemble ! Chaque téléchargement rapproche la communauté de récompenses festives exclusives.',
  current_downloads: 0,
  milestones: CHRISTMAS_COMMUNITY_MILESTONES,
};

const CONFIG_KEY = 'community_event';
const LOCAL_STORAGE_KEY = 'flipz_community_event_config';

const getLocalConfig = (): CommunityEventConfig => {
  const isChristmas = isChristmasEventActive();
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isChristmas && parsed?.milestones?.some((m: any) => m.reward?.toLowerCase().includes('halloween'))) {
        parsed.name = DEFAULT_CONFIG.name;
        parsed.description = DEFAULT_CONFIG.description;
        parsed.milestones = CHRISTMAS_COMMUNITY_MILESTONES;
      }
      return {
        ...DEFAULT_CONFIG,
        ...parsed,
        is_active: isChristmas && (parsed.is_active ?? true),
      };
    }
  } catch {}
  return {
    ...DEFAULT_CONFIG,
    is_active: isChristmas,
  };
};

export const useCommunityEvent = () => {
  return useQuery({
    queryKey: ['community-event'],
    staleTime: 30 * 1000,
    queryFn: async (): Promise<CommunityEventConfig> => {
      try {
        const isChristmas = isChristmasEventActive();
        if (!isChristmas) {
          const cfg = getLocalConfig();
          return { ...cfg, is_active: false };
        }

        const { data, error } = await (supabase as any)
          .from('app_config')
          .select('value')
          .eq('key', CONFIG_KEY)
          .maybeSingle();

        if (error) {
          console.warn('Error reading community_event from app_config:', error);
          return getLocalConfig();
        }

        if (data?.value) {
          let parsed = data.value;
          if (typeof parsed === 'string') {
            try {
              parsed = JSON.parse(parsed);
            } catch {}
          }
          if (typeof parsed === 'object' && parsed !== null) {
            // Adaptation automatique pour l'événement de Noël si les valeurs sont encore Halloween
            if (isChristmas && (parsed.milestones?.some((m: any) => m.reward?.toLowerCase().includes('halloween')) || !parsed.name?.includes('Noël'))) {
              parsed.name = DEFAULT_CONFIG.name;
              parsed.description = DEFAULT_CONFIG.description;
              parsed.milestones = CHRISTMAS_COMMUNITY_MILESTONES;
            }

            const merged = { ...DEFAULT_CONFIG, ...parsed } as CommunityEventConfig;
            // Règle stricte: inactif si l'événement Noël n'est pas actif
            merged.is_active = isChristmas && (parsed.is_active ?? true);
            try {
              localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
            } catch {}
            return merged;
          }
        }
      } catch (err) {
        console.warn('Failed to load community event config:', err);
      }
      return getLocalConfig();
    },
  });
};

export const useUpdateCommunityEvent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (config: CommunityEventConfig) => {
      const stringified = JSON.stringify(config);
      
      // Mise en cache locale instantanée
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, stringified);
      } catch {}

      // Enregistrement dans app_config Supabase
      const { error } = await (supabase as any)
        .from('app_config')
        .upsert(
          {
            key: CONFIG_KEY,
            value: stringified,
          },
          { onConflict: 'key' }
        );

      if (error) {
        console.error('Supabase app_config upsert error:', error);
        throw error;
      }

      window.dispatchEvent(new CustomEvent('flipz_community_event_changed', { detail: config }));
    },
    onSuccess: (data, variables) => {
      queryClient.setQueryData(['community-event'], variables);
      queryClient.invalidateQueries({ queryKey: ['community-event'] });
    },
  });
};
