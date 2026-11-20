import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Booster, useBoosters } from './useBoosters';

const db = supabase as any;

export interface GameEvent {
  id: string;
  name: string;
  description: string;
  type: 'halloween' | 'booster_drop' | 'bonus_rates' | 'special';
  is_active: boolean;
  booster_id?: string | null;
  daily_cycle_hours?: number;
  start_at?: string | null;
  end_at?: string | null;
  theme?: string;
  created_at?: string;
  updated_at?: string;
}

const isChristmasEvt = (e: { id?: string; theme?: string; name?: string }) =>
  e.id === 'event-christmas-main' || e.theme === 'christmas' || !!e.name?.toLowerCase().includes('noël');

const STORAGE_KEY = 'flipz_game_events_config';

export const getDefaultHalloweenEvent = (boosters: Booster[] = []): GameEvent => {
  const hwBooster = boosters.find(b => 
    b.is_daily_replacement || 
    b.name.toLowerCase().includes('halloween')
  ) || boosters[0];

  return {
    id: 'event-halloween-main',
    name: '🎃 Événement Halloween',
    description: "Remplace la carte quotidienne par le booster Halloween avec animations citrouilles, toiles d'araignées et compte à rebours dédié.",
    type: 'halloween',
    is_active: false,
    booster_id: hwBooster?.id || null,
    daily_cycle_hours: hwBooster?.daily_cycle_hours || 12,
    theme: 'halloween',
    created_at: new Date().toISOString(),
  };
};

export const getDefaultChristmasEvent = (boosters: Booster[] = []): GameEvent => {
  const xmasBooster = boosters.find(b => 
    b.name?.toLowerCase().includes('noël') || 
    b.name?.toLowerCase().includes('noel')
  ) || boosters[0];

  return {
    id: 'event-christmas-main',
    name: '🎄 Événement Noël',
    description: "Calendrier de l'Avent FLIPZ, boosters festifs, dos de cartes magiques et ambiance hivernale.",
    type: 'special',
    is_active: true,
    booster_id: xmasBooster?.id || null,
    daily_cycle_hours: 12,
    theme: 'christmas',
    created_at: new Date().toISOString(),
  };
};

const getLocalEvents = (boosters: Booster[] = []): GameEvent[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        let merged = [...parsed];
        if (!merged.some(e => e.id === 'event-halloween-main' || e.type === 'halloween')) {
          merged.unshift(getDefaultHalloweenEvent(boosters));
        }
        return merged;
      }
    }
  } catch {}
  return [getDefaultHalloweenEvent(boosters)];
};

export const useEvents = () => {
  const qc = useQueryClient();
  const { data: boosters = [] } = useBoosters();

  const query = useQuery({
    queryKey: ['events'],
    staleTime: 10 * 1000,
    initialData: () => getLocalEvents(boosters),
    queryFn: async (): Promise<GameEvent[]> => {
      try {
        // 1. Lire depuis app_config
        const { data: configRow } = await db
          .from('app_config')
          .select('value')
          .eq('key', 'game_events_config')
          .maybeSingle();

        let eventsList: GameEvent[] = [];

        if (configRow?.value) {
          try {
            const parsed = JSON.parse(configRow.value);
            if (Array.isArray(parsed) && parsed.length > 0) {
              eventsList = parsed;
            }
          } catch {}
        }

        // Si aucun événement stocké dans app_config, charger depuis le cache local ou le défaut
        if (eventsList.length === 0) {
          eventsList = getLocalEvents(boosters);
        }

        // S'assurer que les événements officiels Halloween et Noël sont TOUJOURS disponibles
        let merged = [...eventsList];
        if (!merged.some(e => e.id === 'event-halloween-main' || e.type === 'halloween')) {
          merged.unshift(getDefaultHalloweenEvent(boosters));
        }
        eventsList = merged;

        // Synchroniser l'état du booster quotidien si un événement actif est présent
        const activeEvt = eventsList.find(e => e.is_active && (e.type === 'halloween' || !!e.booster_id));
        if (activeEvt) {
          // Vérifier app_config pour savoir si l'événement est expressément désactivé
          const { data: cfgRow } = await db
            .from('app_config')
            .select('value')
            .eq('key', 'event_daily_booster')
            .maybeSingle();

          if (cfgRow?.value) {
            try {
              const parsed = JSON.parse(cfgRow.value);
              if (parsed?.isDailyReplacement === false) {
                activeEvt.is_active = false;
              } else if (parsed?.isDailyReplacement === true && parsed?.boosterId) {
                activeEvt.is_active = true;
                activeEvt.booster_id = parsed.boosterId;
                if (parsed.dailyCycleHours) activeEvt.daily_cycle_hours = parsed.dailyCycleHours;
              }
            } catch {}
          }
        }

        localStorage.setItem(STORAGE_KEY, JSON.stringify(eventsList));
        return eventsList;
      } catch (err) {
        console.warn('Failed to load events from supabase:', err);
        return getLocalEvents(boosters);
      }
    },
  });

  // Sauvegarder la liste des événements et synchroniser l'activation du booster quotidien
  const saveEventsList = async (newList: GameEvent[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newList));
    const xmasEvt = newList.find(e => e.id === 'event-christmas-main' || e.theme === 'christmas' || e.name?.toLowerCase().includes('noël'));
    if (xmasEvt) {
      localStorage.setItem('flipz_christmas_active', xmasEvt.is_active ? 'true' : 'false');
      window.dispatchEvent(new Event('flipz_christmas_changed'));
    }

    // Mettre à jour app_config
    try {
      await db.from('app_config').upsert({
        key: 'game_events_config',
        // Christmas is never activated through shared settings (test-only on device).
        value: JSON.stringify(newList.map(e => isChristmasEvt(e) ? { ...e, is_active: false } : e)),
      }, { onConflict: 'key' });
    } catch (e) {
      console.warn('Could not save game_events_config to app_config:', e);
    }

    // Gérer l'événement actif qui remplace le tirage quotidien (Noël, Halloween, etc.)
    const activeEvent = newList.find(e => !isChristmasEvt(e) && e.is_active && (e.type === 'halloween' || !!e.booster_id));
    const boosterId = activeEvent?.booster_id;
    const isReplacementActive = !!activeEvent?.is_active && !!boosterId;
    const cycleHours = activeEvent?.daily_cycle_hours || 12;

    if (isReplacementActive && boosterId) {
      // Activer sur le booster
      try {
        // Trouver le booster en question
        const { data: boosterData } = await db.from('boosters').select('*').eq('id', boosterId).maybeSingle();
        if (boosterData) {
          const colors = boosterData.rarity_colors || {};
          colors.__event_replacement = 'true';
          colors.__daily_cycle_hours = String(cycleHours);
          colors.__event_theme = activeEvent.type === 'halloween' ? 'halloween' : 'default';
          await db.from('boosters').update({ rarity_colors: colors }).eq('id', boosterId);
        }

        // Désactiver sur les autres boosters
        for (const b of boosters) {
          if (b.id !== boosterId && b.rarity_colors?.__event_replacement === 'true') {
            const cleanColors = { ...b.rarity_colors, __event_replacement: 'false' };
            await db.from('boosters').update({ rarity_colors: cleanColors }).eq('id', b.id);
          }
        }
      } catch (e) {
        console.warn('Could not update booster rarity_colors:', e);
      }

      // Mettre à jour app_config event_daily_booster
      try {
        await db.from('app_config').upsert({
          key: 'event_daily_booster',
          value: JSON.stringify({
            boosterId,
            isDailyReplacement: true,
            dailyCycleHours: cycleHours,
            eventId: activeEvent.id,
            eventName: activeEvent.name,
            eventTheme: activeEvent.theme || activeEvent.type,
          }),
        }, { onConflict: 'key' });
      } catch {}

      // Mettre à jour localStorage
      const targetBooster = boosters.find(b => b.id === boosterId);
      if (targetBooster) {
        localStorage.setItem('flipz_event_daily_booster', JSON.stringify({
          isDailyReplacement: true,
          booster: {
            ...targetBooster,
            is_daily_replacement: true,
            daily_cycle_hours: cycleHours,
          },
          boosterId,
          dailyCycleHours: cycleHours,
          eventTheme: activeEvent.theme || activeEvent.type,
        }));
      }
    } else {
      // Désactiver le remplacement quotidien
      try {
        // Mettre à jour tous les boosters en base ayant le flag __event_replacement
        const { data: dbBoosters } = await db.from('boosters').select('id, rarity_colors');
        if (dbBoosters && dbBoosters.length > 0) {
          for (const b of dbBoosters) {
            const colors = b.rarity_colors || {};
            if (colors.__event_replacement === 'true' || colors.__event_replacement === true) {
              const cleanColors = { ...colors, __event_replacement: 'false' };
              await db.from('boosters').update({ rarity_colors: cleanColors }).eq('id', b.id);
            }
          }
        }
      } catch (e) {
        console.warn('Could not reset booster rarity_colors:', e);
      }

      try {
        await db.from('app_config').upsert({
          key: 'event_daily_booster',
          value: JSON.stringify({
            boosterId: null,
            isDailyReplacement: false,
          }),
        }, { onConflict: 'key' });
      } catch (e) {
        console.warn('Could not reset app_config event_daily_booster:', e);
      }

      localStorage.removeItem('flipz_event_daily_booster');
      localStorage.removeItem('flipz_game_events_config');
    }

    // Invalider les queries
    qc.invalidateQueries({ queryKey: ['events'] });
    qc.invalidateQueries({ queryKey: ['boosters'] });
    qc.invalidateQueries({ queryKey: ['active-daily-booster'] });

    // Émettre les événements globaux pour rafraîchir l'UI sans recharger la page
    window.dispatchEvent(new CustomEvent('flipz_active_booster_changed'));
    window.dispatchEvent(new CustomEvent('flipz_events_changed'));
  };

  const toggleEventActive = useMutation({
    mutationFn: async ({ eventId, isActive }: { eventId: string; isActive: boolean }) => {
      const currentList = query.data || getLocalEvents(boosters);
      const updated = currentList.map(e => {
        if (e.id === eventId) {
          return { ...e, is_active: isActive, updated_at: new Date().toISOString() };
        }
        return e;
      });
      await saveEventsList(updated);
      return updated;
    },
  });

  const saveEvent = useMutation({
    mutationFn: async (event: GameEvent) => {
      const currentList = query.data || getLocalEvents(boosters);
      const exists = currentList.some(e => e.id === event.id);
      let updated: GameEvent[];
      if (exists) {
        updated = currentList.map(e => e.id === event.id ? { ...event, updated_at: new Date().toISOString() } : e);
      } else {
        updated = [...currentList, { ...event, created_at: new Date().toISOString() }];
      }
      await saveEventsList(updated);
      return updated;
    },
  });

  const deleteEvent = useMutation({
    mutationFn: async (eventId: string) => {
      const currentList = query.data || getLocalEvents(boosters);
      const updated = currentList.filter(e => e.id !== eventId);
      await saveEventsList(updated);
      return updated;
    },
  });

  return {
    events: query.data || getLocalEvents(boosters),
    isLoading: query.isLoading,
    toggleEventActive,
    saveEvent,
    deleteEvent,
    refetch: query.refetch,
  };
};
