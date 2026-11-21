import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface FeatureFlags {
  marketplace: boolean;
  p2p_trade: boolean;
  referral: boolean;
}

export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  marketplace: false,
  p2p_trade: false,
  referral: false,
};

const STORAGE_KEY = 'flipz_feature_flags';
const CONFIG_KEY = 'feature_flags';

const readLocalFlags = (): FeatureFlags => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FEATURE_FLAGS;
    const parsed = JSON.parse(raw);
    return {
      marketplace: typeof parsed.marketplace === 'boolean' ? parsed.marketplace : DEFAULT_FEATURE_FLAGS.marketplace,
      p2p_trade: typeof parsed.p2p_trade === 'boolean' ? parsed.p2p_trade : DEFAULT_FEATURE_FLAGS.p2p_trade,
      referral: typeof parsed.referral === 'boolean' ? parsed.referral : DEFAULT_FEATURE_FLAGS.referral,
    };
  } catch {
    return DEFAULT_FEATURE_FLAGS;
  }
};

export const useFeatureFlags = () => {
  const qc = useQueryClient();

  useEffect(() => {
    // 1. Supabase Realtime : répercussion instantanée des changements d'administration à tous les clients
    const channel = supabase
      .channel('realtime_feature_flags')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'app_config' },
        (payload: any) => {
          if (!payload?.new || payload.new.key === CONFIG_KEY) {
            qc.invalidateQueries({ queryKey: ['feature-flags'] });
          }
        }
      )
      .subscribe();

    const handleLocalChange = () => {
      qc.invalidateQueries({ queryKey: ['feature-flags'] });
    };
    window.addEventListener('flipz_feature_flags_changed', handleLocalChange);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener('flipz_feature_flags_changed', handleLocalChange);
    };
  }, [qc]);

  const query = useQuery({
    queryKey: ['feature-flags'],
    initialData: readLocalFlags,
    staleTime: 10 * 1000,
    queryFn: async (): Promise<FeatureFlags> => {
      try {
        const { data, error } = await (supabase as any)
          .from('app_config')
          .select('value')
          .eq('key', CONFIG_KEY)
          .maybeSingle();

        if (error || !data?.value) {
          return readLocalFlags();
        }

        const parsed = JSON.parse(data.value);
        const resolved: FeatureFlags = {
          marketplace: typeof parsed.marketplace === 'boolean' ? parsed.marketplace : DEFAULT_FEATURE_FLAGS.marketplace,
          p2p_trade: typeof parsed.p2p_trade === 'boolean' ? parsed.p2p_trade : DEFAULT_FEATURE_FLAGS.p2p_trade,
          referral: typeof parsed.referral === 'boolean' ? parsed.referral : DEFAULT_FEATURE_FLAGS.referral,
        };

        localStorage.setItem(STORAGE_KEY, JSON.stringify(resolved));
        return resolved;
      } catch (err) {
        console.warn('Failed to fetch feature flags, using cached fallback:', err);
        return readLocalFlags();
      }
    },
  });

  return {
    flags: query.data ?? DEFAULT_FEATURE_FLAGS,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
};

export const useUpdateFeatureFlags = () => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (newFlags: Partial<FeatureFlags>) => {
      const current = readLocalFlags();
      const updated: FeatureFlags = {
        ...current,
        ...newFlags,
      };

      // 1. Sauvegarder dans localStorage immédiatement
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event('flipz_feature_flags_changed'));

      // 2. Persister dans Supabase app_config pour tous les utilisateurs
      const { error } = await (supabase as any)
        .from('app_config')
        .upsert(
          {
            key: CONFIG_KEY,
            value: JSON.stringify(updated),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'key' }
        );

      if (error) {
        console.warn('Could not persist feature flags to Supabase app_config:', error);
        throw error;
      }

      return updated;
    },
    onSuccess: (updated) => {
      qc.setQueryData(['feature-flags'], updated);
      toast.success('Configuration des fonctionnalités enregistrée');
    },
    onError: (err: any) => {
      toast.error('Erreur lors de la sauvegarde : ' + (err?.message || 'Erreur inconnue'));
    },
  });
};
