import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { GameCard } from '@/types/card';
import { Booster } from './useBoosters';

// Helper to save revealed cards directly into user_cards in supabase
export const saveCardsToUserCollection = async (userId: string, cards: GameCard[], queryClient: any) => {
  if (!userId || !cards.length) return;

  try {
    const rows = cards.map(c => ({
      user_id: userId,
      card_id: c.id,
      obtained_at: new Date().toISOString(),
    }));

    await supabase.from('user_cards').insert(rows);
    queryClient.invalidateQueries({ queryKey: ['user-cards'] });
    queryClient.invalidateQueries({ queryKey: ['user-card-stats'] });
  } catch (err) {
    console.error('Failed to save booster cards to user collection:', err);
  }
};

// Helper to update the client-side cooldown timestamp when pulling a booster
export const consumeDailyTimerCooldown = (userId: string, cycleHours: number = 12) => {
  const cooldownMs = Math.max(1, cycleHours) * 60 * 60 * 1000;
  const now = Date.now();

  // Lire le dernier timestamp (même clé que useLastDailyCardAt)
  const storageKey = `flipz_last_daily_card_${userId}`;
  const localStored = localStorage.getItem(storageKey);
  const lastAt = localStored ? new Date(localStored).getTime() : null;
  const elapsed = lastAt ? now - lastAt : cooldownMs * 2;
  const storedCards = Math.min(2, Math.max(0, Math.floor(elapsed / cooldownMs)));

  // Si 2 packs en stock, on consomme 1 → nouveau lastAt = now - 1 cycle (il reste 1 en stock)
  // Si 1 pack en stock, on consomme le dernier → lastAt = now (cooldown repart de 0)
  const newLastAt = storedCards >= 2
    ? new Date(now - cooldownMs).toISOString()
    : new Date(now).toISOString();

  try {
    // Écrire dans la même clé lue par useLastDailyCardAt
    localStorage.setItem(storageKey, newLastAt);

    // Mettre à jour Supabase profiles de façon asynchrone
    supabase
      .from('profiles')
      .update({ last_daily_card_at: newLastAt })
      .eq('id', userId)
      .then(() => {})
      .catch(() => {});
  } catch (e) {
    console.warn('Could not persist daily timer update:', e);
  }

  // Émettre un événement pour synchroniser les timers immédiatement
  window.dispatchEvent(new CustomEvent('flipz_daily_timer_reset', {
    detail: { lastCollectedAt: newLastAt, cycleHours }
  }));

  return newLastAt;
};

// Generates a full pack of cards for the active booster
export const useGenerateBoosterPack = (booster?: Booster | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId }: { userId: string }): Promise<{ cards: GameCard[]; booster: Booster; lastCollectedAt: string }> => {
      if (!userId) throw new Error("Utilisateur non connecté");
      if (!booster) throw new Error("Aucun booster événementiel actif");

      const cycleHours = Math.max(1, booster.daily_cycle_hours || 12);
      const cardCount = Math.max(1, booster.card_count || 5);

      // 1. Fetch cards linked to this booster
      const { data: bcLinks } = await supabase
        .from('booster_cards')
        .select('card_id, rarity, custom_rarity, drop_rate')
        .eq('booster_id', booster.id);

      const bcMap = new Map((bcLinks || []).map((bc: any) => [bc.card_id, bc]));
      const cardIds = (bcLinks || []).map((bc: any) => bc.card_id).filter(Boolean);

      let boosterCards: GameCard[] = [];
      if (cardIds.length > 0) {
        const { data: fetchedCards } = await supabase
          .from('cards')
          .select('*')
          .or(`booster_id.eq.${booster.id},id.in.(${cardIds.join(',')})`);
        boosterCards = (fetchedCards || []) as GameCard[];
      } else {
        const { data: fetchedCards } = await supabase
          .from('cards')
          .select('*')
          .eq('booster_id', booster.id);
        boosterCards = (fetchedCards || []) as GameCard[];
      }

      // If no cards found in booster, fallback to general catalog
      let pool = boosterCards;
      if (!pool || pool.length === 0) {
        const { data: generalCards } = await supabase
          .from('cards')
          .select('*')
          .is('booster_id', null);
        pool = (generalCards || []) as GameCard[];
      }

      if (!pool || pool.length === 0) {
        throw new Error("Aucune carte disponible dans ce booster");
      }

      // Enrich all cards in pool with custom_rarity, custom_rarity_color & card_back_url
      const enrichedPool: GameCard[] = pool.map((c: any) => {
        const bc = bcMap.get(c.id);
        const customRarity = bc?.custom_rarity || c.custom_rarity || null;
        const customColor = customRarity && booster.rarity_colors?.[customRarity] 
          ? booster.rarity_colors[customRarity] 
          : c.custom_rarity_color || null;
        const customIcon = customRarity && booster.rarity_colors?.['__icon_' + customRarity]
          ? booster.rarity_colors['__icon_' + customRarity]
          : c.custom_rarity_icon || null;

        return {
          ...c,
          custom_rarity: customRarity,
          custom_rarity_color: customColor,
          custom_rarity_icon: customIcon,
          card_back_url: booster.card_back_url || c.card_back_url || null,
        } as GameCard;
      });

      // 2. Pick cardCount cards from pool
      const selectedCards: GameCard[] = [];
      for (let i = 0; i < cardCount; i++) {
        const randomCard = enrichedPool[Math.floor(Math.random() * enrichedPool.length)];
        selectedCards.push(randomCard);
      }

      // 3. Advance the timer cooldown
      const lastCollectedAt = consumeDailyTimerCooldown(userId, cycleHours);

      return {
        cards: selectedCards,
        booster,
        lastCollectedAt,
      };
    },
    onSuccess: (result, { userId }) => {
      // Mettre à jour directement le cache React Query avec la nouvelle valeur
      // pour éviter que localStorage (déjà mis à jour) soit relu comme "ancienne" valeur
      const newLastAt = new Date(result.lastCollectedAt ?? Date.now());
      if (!isNaN(newLastAt.getTime())) {
        queryClient.setQueryData(['last-daily-card-at', userId], newLastAt);
      }
      queryClient.invalidateQueries({ queryKey: ['last-daily-card-at'], refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ['user-cards'], refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ['user-card-stats'], refetchType: 'all' });
    },
  });
};

// Legacy single card collector (for backward compatibility)
export const useCollectBoosterDailyCard = (booster?: Booster | null) => {
  const generatePack = useGenerateBoosterPack(booster);

  return useMutation({
    mutationFn: async ({ userId }: { userId: string }): Promise<GameCard> => {
      const result = await generatePack.mutateAsync({ userId });
      if (!result.cards.length) throw new Error("Aucune carte trouvée");
      return result.cards[0];
    },
  });
};
