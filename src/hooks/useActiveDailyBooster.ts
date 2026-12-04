import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import { Booster, parseBoosterEventMeta } from './useBoosters';

const db = supabase as any;

const readLocalCache = (): Booster | null => {
  try {
    const raw = localStorage.getItem('flipz_event_daily_booster');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Si le cache date de plus de 1 heure, on ne le considère plus comme actif par défaut
    if (parsed?.savedAt && Date.now() - parsed.savedAt > 60 * 60 * 1000) {
      localStorage.removeItem('flipz_event_daily_booster');
      return null;
    }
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

    // 1. Supabase Realtime : répercussion instantanée des changements d'événements à tous les utilisateurs
    const channel = supabase
      .channel('realtime_active_daily_booster')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'app_config' },
        () => {
          qc.invalidateQueries({ queryKey: ['active-daily-booster'] });
          qc.invalidateQueries({ queryKey: ['events'] });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'boosters' },
        () => {
          qc.invalidateQueries({ queryKey: ['active-daily-booster'] });
          qc.invalidateQueries({ queryKey: ['boosters'] });
        }
      )
      .subscribe();

    // 2. Sur mobile : forcer la vérification immédiate dès que l'app revient au premier plan
    let listenerHandle: any = null;
    if (Capacitor.isNativePlatform()) {
      CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          qc.invalidateQueries({ queryKey: ['active-daily-booster'] });
        }
      }).then(h => {
        listenerHandle = h;
      }).catch(() => {});
    }

    return () => {
      window.removeEventListener('flipz_active_booster_changed', handleChanged);
      supabase.removeChannel(channel);
      if (listenerHandle) listenerHandle.remove().catch(() => {});
    };
  }, [qc]);

  return useQuery({
    queryKey: ['active-daily-booster'],
    staleTime: 2 * 60 * 1000,
    refetchOnMount: true,
    refetchOnWindowFocus: false,
    refetchInterval: 5 * 60 * 1000, // Realtime + appStateChange gèrent les mises à jour instantanées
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
            savedAt: Date.now(),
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
                  savedAt: Date.now(),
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
        // Si l'utilisateur a internet mais que la requête a eu un souci, ne pas forcer un vieil événement
        if (typeof navigator !== 'undefined' && navigator.onLine) {
          return null;
        }
        return readLocalCache();
      }
    },
  });
};
