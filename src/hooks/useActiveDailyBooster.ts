import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Booster, parseBoosterEventMeta } from './useBoosters';

const db = supabase as any;

const readLocalCache = (): Booster | null => {
  try {
    const raw = localStorage.getItem('flipz_event_daily_booster');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.isDailyReplacement && parsed?.booster) {
      return parsed.booster as Booster;
    }
  } catch {}
  return null;
};

export const useActiveDailyBooster = () => {
  const qc = useQueryClient();

  useEffect(() => {
    const handleChanged = () => {
      qc.invalidateQueries({ queryKey: ['active-daily-booster'] });
    };
    window.addEventListener('flipz_active_booster_changed', handleChanged);
    return () => {
      window.removeEventListener('flipz_active_booster_changed', handleChanged);
    };
  }, [qc]);

  return useQuery({
    queryKey: ['active-daily-booster'],
    staleTime: 5 * 1000,
    initialData: readLocalCache() ?? undefined,
    queryFn: async (): Promise<Booster | null> => {
      try {
        // 1. Vérifier app_config d'abord pour savoir si l'événement / remplacement est expressément désactivé
        const { data: configData } = await db
          .from('app_config')
          .select('value')
          .eq('key', 'event_daily_booster')
          .maybeSingle();

        if (configData?.value) {
          try {
            const configMeta = JSON.parse(configData.value);
            if (configMeta?.isDailyReplacement === false) {
              localStorage.removeItem('flipz_event_daily_booster');
              return null;
            }
          } catch {}
        }

        // 2. Fetch all boosters
        const { data: boostersData, error } = await db
          .from('boosters')
          .select('*')
          .order('created_at', { ascending: false });

        if (error || !boostersData || boostersData.length === 0) {
          return readLocalCache();
        }

        const allBoosters: Booster[] = boostersData.map(parseBoosterEventMeta);

        // 3. Chercher d'abord le booster avec __event_replacement === true
        const activeReplacement = allBoosters.find(b => b.is_daily_replacement);
        if (activeReplacement) {
          localStorage.setItem('flipz_event_daily_booster', JSON.stringify({
            isDailyReplacement: true,
            booster: activeReplacement,
            boosterId: activeReplacement.id,
            dailyCycleHours: activeReplacement.daily_cycle_hours || 12,
          }));
          return activeReplacement;
        }

        // 4. Si configuré via app_config avec un boosterId précis
        if (configData?.value) {
          try {
            const configMeta = JSON.parse(configData.value);
            if (configMeta?.boosterId && configMeta?.isDailyReplacement) {
              const matched = allBoosters.find(b => b.id === configMeta.boosterId);
              if (matched) {
                const enriched: Booster = {
                  ...matched,
                  is_daily_replacement: true,
                  daily_cycle_hours: configMeta.dailyCycleHours || matched.daily_cycle_hours || 12,
                };
                localStorage.setItem('flipz_event_daily_booster', JSON.stringify({
                  isDailyReplacement: true,
                  booster: enriched,
                  boosterId: enriched.id,
                  dailyCycleHours: enriched.daily_cycle_hours,
                }));
                return enriched;
              }
            }
          } catch {}
        }

        // Si aucun remplacement actif n'est trouvé, nettoyer le cache
        localStorage.removeItem('flipz_event_daily_booster');
        return null;
      } catch (err) {
        console.warn('Error reading active daily booster:', err);
        return readLocalCache();
      }
    },
  });
};
