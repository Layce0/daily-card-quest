import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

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

const DEFAULT_CONFIG: CommunityEventConfig = {
  is_active: false,
  name: 'Événement Communautaire',
  description: 'Aidez FLIPZ à grandir ! Chaque téléchargement rapproche la communauté de récompenses exclusives.',
  current_downloads: 0,
  milestones: [],
};

const CONFIG_KEY = 'community_event';
const LOCAL_STORAGE_KEY = 'flipz_community_event_config';

const getLocalConfig = (): CommunityEventConfig => {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
    }
  } catch {}
  return DEFAULT_CONFIG;
};

export const useCommunityEvent = () => {
  return useQuery({
    queryKey: ['community-event'],
    staleTime: 30 * 1000,
    queryFn: async (): Promise<CommunityEventConfig> => {
      try {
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
            const merged = { ...DEFAULT_CONFIG, ...parsed } as CommunityEventConfig;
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
