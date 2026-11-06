import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { invokeEdgeFunction } from '@/lib/edgeFunctions';
import { GameCard, Rarity } from '@/types/card';

// Fetch all profiles (admin - to give cards)
export const useAllProfiles = () => {
  return useQuery({
    queryKey: ['profiles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, created_at')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as { id: string; email: string; created_at: string }[];
    },
  });
};

// Give a card to a user (admin)
export const useGiveCard = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ userId, cardId }: { userId: string; cardId: string }) => {
      const { error } = await supabase
        .from('user_cards')
        .insert({ user_id: userId, card_id: cardId });
      
      if (error) throw error;

      // Also insert into pending_gifts so recipient sees a reveal popup
      await supabase
        .from('pending_gifts')
        .insert({ user_id: userId, card_id: cardId, gifted_by: (await supabase.auth.getUser()).data.user?.id });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-cards'] });
    },
  });
};

// Fetch all cards
export const useAllCards = () => {
  return useQuery({
    queryKey: ['cards'],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cards')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      if (!data) return [];

      try {
        const [bcRes, bRes] = await Promise.all([
          supabase.from('booster_cards').select('card_id, booster_id, custom_rarity'),
          supabase.from('boosters').select('id, rarity_colors, card_back_url'),
        ]);

        const boosterMap = new Map((bRes.data || []).map((b: any) => [b.id, b]));
        const bcMap = new Map(
          (bcRes.data || [])
            .filter((bc: any) => bc.custom_rarity)
            .map((bc: any) => [bc.card_id, bc])
        );

        return data.map((c: any) => {
          const bc = bcMap.get(c.id);
          const boosterId = bc?.booster_id || c.booster_id;
          const booster = boosterId ? boosterMap.get(boosterId) : null;
          const customRarity = bc?.custom_rarity || c.custom_rarity || null;
          const customColor = customRarity && booster?.rarity_colors?.[customRarity] 
            ? booster.rarity_colors[customRarity] 
            : c.custom_rarity_color || null;
          const customIcon = customRarity && booster?.rarity_colors?.['__icon_' + customRarity]
            ? booster.rarity_colors['__icon_' + customRarity]
            : c.custom_rarity_icon || null;

          return {
            ...c,
            custom_rarity: customRarity,
            custom_rarity_color: customColor,
            custom_rarity_icon: customIcon,
            card_back_url: booster?.card_back_url || c.card_back_url || null,
          } as GameCard;
        });
      } catch (err) {
        return data as GameCard[];
      }
    },
  });
};

export const compareObtainedAtDesc = (a?: string | null, b?: string | null) => {
  const tA = a ? Date.parse(a) : NaN;
  const tB = b ? Date.parse(b) : NaN;
  const nA = Number.isFinite(tA) ? tA : 0;
  const nB = Number.isFinite(tB) ? tB : 0;
  return nB - nA;
};

const CARD_DELTAS_KEY = (userId?: string) => `flipz_user_cards_deltas_${userId || 'anonymous'}`;

export const getCardTradeDeltas = (userId?: string): Record<string, number> => {
  try {
    const raw = localStorage.getItem(CARD_DELTAS_KEY(userId));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

export const applyUserCardTradeDelta = (userId: string | undefined, deltas: Record<string, number>) => {
  try {
    const current = getCardTradeDeltas(userId);
    for (const [cardId, change] of Object.entries(deltas)) {
      current[cardId] = (current[cardId] || 0) + change;
    }
    localStorage.setItem(CARD_DELTAS_KEY(userId), JSON.stringify(current));
    window.dispatchEvent(new CustomEvent('flipz_cards_updated'));
  } catch (e) {
    console.error('Failed to save card trade deltas:', e);
  }
};

const CARD_OBTAINED_KEY = (userId?: string) => `flipz_user_cards_obtained_${userId || 'anonymous'}`;

export const getCardObtainedMap = (userId?: string): Record<string, string> => {
  try {
    const raw = localStorage.getItem(CARD_OBTAINED_KEY(userId));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

export const saveCardObtainedAt = (userId: string | undefined, cardId: string, isoDate?: string) => {
  try {
    const current = getCardObtainedMap(userId);
    current[cardId] = isoDate || new Date().toISOString();
    localStorage.setItem(CARD_OBTAINED_KEY(userId), JSON.stringify(current));
  } catch (e) {
    console.error('Failed to save card obtained date:', e);
  }
};

// Fetch user's collected cards with stacking (count duplicates)
export const useUserCards = (userId: string | undefined) => {
  const queryClient = useQueryClient();

  React.useEffect(() => {
    const handleCardsUpdated = () => {
      queryClient.invalidateQueries({ queryKey: ['user-cards'] });
      queryClient.invalidateQueries({ queryKey: ['user-card-stats'] });
    };
    window.addEventListener('flipz_cards_updated', handleCardsUpdated);
    window.addEventListener('storage', handleCardsUpdated);
    return () => {
      window.removeEventListener('flipz_cards_updated', handleCardsUpdated);
      window.removeEventListener('storage', handleCardsUpdated);
    };
  }, [queryClient]);

  return useQuery({
    queryKey: ['user-cards', userId],
    staleTime: 5 * 60 * 1000,
    refetchOnMount: 'always',
    queryFn: async () => {
      // Fetch all user cards in batches to support up to 10000 cards
      let allData: any[] = [];
      if (userId) {
        let from = 0;
        const batchSize = 1000;
        
        while (true) {
          const { data: batch, error: batchError } = await supabase
            .from('user_cards')
            .select(`
              id,
              obtained_at,
              card_id,
              cards (*)
            `)
            .eq('user_id', userId)
            .order('obtained_at', { ascending: false })
            .range(from, from + batchSize - 1);
          
          if (batchError) break;
          if (!batch || batch.length === 0) break;
          
          allData = allData.concat(batch);
          if (batch.length < batchSize) break;
          from += batchSize;
        }
      }
      
      const data = allData;
      
      // Group cards by card_id and count duplicates
      const cardCountMap = new Map<string, { card: GameCard; count: number; obtained_at: string }>();
      const localObtainedMap = getCardObtainedMap(userId);
      
      data.forEach(uc => {
        const cardId = uc.card_id;
        if (!uc.cards) return;

        let cardObtainedAt = uc.obtained_at;
        const localDate = localObtainedMap[cardId];
        if (localDate && (!cardObtainedAt || compareObtainedAtDesc(localDate, cardObtainedAt) < 0)) {
          cardObtainedAt = localDate;
        }

        const existing = cardCountMap.get(cardId);
        if (existing) {
          existing.count += 1;
          if (cardObtainedAt && compareObtainedAtDesc(cardObtainedAt, existing.obtained_at) < 0) {
            existing.obtained_at = cardObtainedAt;
          }
        } else {
          cardCountMap.set(cardId, {
            card: uc.cards as unknown as GameCard,
            count: 1,
            obtained_at: cardObtainedAt,
          });
        }
      });

      // Apply persistent trade deltas (deductions & additions from P2P exchanges)
      const deltas = getCardTradeDeltas(userId);
      const deltaEntries = Object.entries(deltas);

      if (deltaEntries.length > 0 || !userId) {
        let catalogMap = new Map<string, GameCard>();
        try {
          const { data: catalog } = await supabase.from('cards').select('*');
          if (catalog) {
            catalog.forEach((c: any) => catalogMap.set(c.id, c as GameCard));
          }
        } catch {}

        for (const [cardId, change] of deltaEntries) {
          if (change === 0) continue;
          const existing = cardCountMap.get(cardId);
          const localDate = localObtainedMap[cardId] || catalogMap.get(cardId)?.created_at || '2026-01-01T00:00:00.000Z';
          if (existing) {
            existing.count += change;
            if (existing.count <= 0) {
              cardCountMap.delete(cardId);
            } else if (change > 0 && localObtainedMap[cardId] && compareObtainedAtDesc(localObtainedMap[cardId], existing.obtained_at) < 0) {
              existing.obtained_at = localObtainedMap[cardId];
            }
          } else if (change > 0 && catalogMap.has(cardId)) {
            cardCountMap.set(cardId, {
              card: catalogMap.get(cardId)!,
              count: change,
              obtained_at: localDate,
            });
          }
        }
      }
      
      
      // Enrich user cards with booster custom rarities and colors
      try {
        const [bcRes, bRes] = await Promise.all([
          supabase.from('booster_cards').select('card_id, booster_id, custom_rarity'),
          supabase.from('boosters').select('id, rarity_colors, card_back_url'),
        ]);

        const boosterMap = new Map((bRes.data || []).map((b: any) => [b.id, b]));
        const bcMap = new Map(
          (bcRes.data || [])
            .filter((bc: any) => bc.custom_rarity)
            .map((bc: any) => [bc.card_id, bc])
        );

        for (const item of cardCountMap.values()) {
          const bc = bcMap.get(item.card.id);
          const boosterId = bc?.booster_id || (item.card as any).booster_id;
          const booster = boosterId ? boosterMap.get(boosterId) : null;
          const customRarity = bc?.custom_rarity || item.card.custom_rarity || null;
          if (customRarity) {
            item.card.custom_rarity = customRarity;
            item.card.custom_rarity_color = booster?.rarity_colors?.[customRarity] || item.card.custom_rarity_color || null;
            item.card.custom_rarity_icon = booster?.rarity_colors?.['__icon_' + customRarity] || (item.card as any).custom_rarity_icon || null;
            item.card.card_back_url = booster?.card_back_url || item.card.card_back_url || null;
          }
        }
      } catch {}

      return Array.from(cardCountMap.values())
        .map(({ card, count, obtained_at }) => ({
          ...card,
          count,
          obtained_at,
        }))
        .sort((a, b) => {
          const byDate = compareObtainedAtDesc(a.obtained_at, b.obtained_at);
          if (byDate !== 0) return byDate;
          return a.id.localeCompare(b.id);
        });
    },
    enabled: true,
  });
};

export type UserCardWithCount = GameCard & { obtained_at: string; count: number };

// Helper function to check if a card is new (not in user's collection)
export const isCardNew = (
  cardId: string,
  userCards: UserCardWithCount[]
): boolean => {
  const existingCard = userCards.find(uc => uc.id === cardId);
  // Card is new if not found OR if count is 0 (shouldn't happen but safety check)
  return !existingCard || existingCard.count === 0;
};

// Fetch user card stats (derived from useUserCards to avoid duplicate request)
export const useUserCardStats = (userId: string | undefined) => {
  const { data: userCards, isLoading } = useUserCards(userId);

  const stats = React.useMemo(() => {
    const s = { total: 0, common: 0, rare: 0, epic: 0, legendary: 0 };
    if (!userCards) return s;
    
    userCards.forEach((card) => {
      s.total += card.count;
      const rarity = card.rarity as Rarity;
      if (rarity && rarity in s) {
        s[rarity] += card.count;
      }
    });
    
    return s;
  }, [userCards]);

  return { data: stats, isLoading };
};


// Get today's card - random per user based on date + userId + 1h UTC period.
// While cooldown is active (0 stored cards left), we keep the card from the last collect.
export const useTodayCard = (userId: string | undefined) => {
  return useQuery({
    queryKey: ['today-card', userId],
    queryFn: async () => {
      let lastCollectedAt: Date | null = null;
      if (userId) {
        const { data } = await supabase
          .from('profiles')
          .select('last_daily_card_at')
          .eq('id', userId)
          .single();
        if (data?.last_daily_card_at) lastCollectedAt = new Date(data.last_daily_card_at);
      }

      const now = new Date();
      const cooldownMs = 1 * 60 * 60 * 1000; // 1h
      const elapsed = lastCollectedAt ? now.getTime() - lastCollectedAt.getTime() : cooldownMs * 2;
      const storedCards = Math.min(2, Math.max(0, Math.floor(elapsed / cooldownMs)));
      const stillOnCooldown = storedCards === 0 && !!lastCollectedAt;

      // Anchor seed to the ref date
      const refDate = stillOnCooldown ? lastCollectedAt! : now;
      const today = refDate.toISOString().split('T')[0];
      const period = refDate.getUTCHours(); // Hourly period 0-23

      // Get all available cards
      const { data: cards, error } = await supabase
        .from('cards')
        .select('*')
        .is('booster_id', null)
        .lte('release_date', today)
        .order('id');
      
      if (error) throw error;
      if (!cards || cards.length === 0) return null;
      
      // Seeded random: date + period + userId — 1h window
      const seed = `${today}-${period}-${userId || 'anonymous'}`;
      let hash = 0;
      for (let i = 0; i < seed.length; i++) {
        hash = ((hash << 5) - hash) + seed.charCodeAt(i);
        hash |= 0; // force 32-bit
      }
      const index = Math.abs(hash) % cards.length;
      
      return cards[index] as GameCard;
    },
    enabled: true,
  });
};

// Get random cards for pack opening (trade flow) with unified active boosts
export const useRandomCards = () => {
  return useMutation({
    mutationFn: async ({ count, userId, rarityMultiplier = 1, packType = 'standard' }: { count: number; userId?: string; rarityMultiplier?: number; packType?: string }) => {
      // Fetch cards and active boosts (code + winstreak) in parallel
      const nowIso = new Date().toISOString();
      const codeBoostsPromise = userId
        ? supabase
            .from('code_redemptions')
            .select('code_id, boost_expires_at')
            .eq('user_id', userId)
            .gt('boost_expires_at', nowIso)
        : Promise.resolve({ data: [] as any[], error: null });

      const winstreakBoostsPromise = userId
        ? supabase
            .from('winstreak_claims')
            .select('reward_id, boost_expires_at')
            .eq('user_id', userId)
            .gt('boost_expires_at', nowIso)
        : Promise.resolve({ data: [] as any[], error: null });

      const [cardsResult, codeBoostsResult, winstreakBoostsResult] = await Promise.all([
        supabase.from('cards').select('*').is('booster_id', null),
        codeBoostsPromise,
        winstreakBoostsPromise,
      ]);

      if (cardsResult.error) throw cardsResult.error;
      if (codeBoostsResult.error) throw codeBoostsResult.error;
      if (winstreakBoostsResult.error) throw winstreakBoostsResult.error;

      const cards = cardsResult.data || [];
      if (cards.length === 0) return [];

      // Check for active boosts
      let luckMultiplier = 1;
      let packBonusCards = 0;
      let packMultiplier = 1;

      const applyBoost = (rewardType: string, config: Record<string, any>) => {
        if (rewardType === 'boost_luck' && config?.multiplier) {
          luckMultiplier = Math.max(luckMultiplier, Number(config.multiplier));
        }
        if (rewardType === 'boost_pack') {
          if (config?.bonus) packBonusCards = Math.max(packBonusCards, Number(config.bonus));
          if (config?.multiplier) packMultiplier = Math.max(packMultiplier, Number(config.multiplier));
        }
      };

      const codeIds = (codeBoostsResult.data || []).map((r: any) => r.code_id);
      const rewardIds = (winstreakBoostsResult.data || []).map((r: any) => r.reward_id);

      const [codesResult, rewardsResult] = await Promise.all([
        codeIds.length > 0
          ? supabase
              .from('reward_codes')
              .select('id, reward_type, reward_config')
              .in('id', codeIds)
          : Promise.resolve({ data: [] as any[], error: null }),
        rewardIds.length > 0
          ? supabase
              .from('winstreak_rewards')
              .select('id, reward_type, reward_config')
              .in('id', rewardIds)
          : Promise.resolve({ data: [] as any[], error: null }),
      ]);

      if (codesResult.error) throw codesResult.error;
      if (rewardsResult.error) throw rewardsResult.error;

      (codesResult.data || []).forEach((code: any) => {
        applyBoost(code.reward_type, (code.reward_config as Record<string, any>) || {});
      });

      (rewardsResult.data || []).forEach((reward: any) => {
        applyBoost(reward.reward_type, (reward.reward_config as Record<string, any>) || {});
      });

      // Fetch probability tables from database
      const { data: probRows, error: probError } = await supabase
        .from('pack_probability_tables')
        .select('*');

      if (probError) throw probError;

      // Build lookup: { pack_type: { luck_multiplier: { rarity: rate } } }
      const allTables: Record<string, Record<number, Record<string, number>>> = {};
      ((probRows || []) as any[]).forEach((row: any) => {
        if (!allTables[row.pack_type]) allTables[row.pack_type] = {};
        allTables[row.pack_type][Number(row.luck_multiplier)] = {
          common: Number(row.common_rate),
          rare: Number(row.rare_rate),
          epic: Number(row.epic_rate),
          legendary: Number(row.legendary_rate),
        };
      });

      // Fallback hardcoded table in case DB is empty
      const FALLBACK: Record<string, number> = { common: 60, rare: 25, epic: 12, legendary: 3 };
      const effectiveLuck = luckMultiplier > 1 ? luckMultiplier : 1;

      // Map packType to database pack_type key
      // Client-side useRandomCards is used for trades, which use "free" rates by default
      let tableKey = 'free';
      if (packType === 'standard') tableKey = 'free';
      else if (packType === 'lucky') tableKey = 'free';
      else if (packType === 'ultra_lucky' || packType === 'ultra') tableKey = 'free';
      // Paid/code/winstreak packs use edge functions, not this client-side code

      const tableSet = allTables[tableKey] || {};
      const adjustedWeights: Record<string, number> = tableSet[effectiveLuck]
        ?? tableSet[1]
        ?? FALLBACK;

      // Generate cards by rarity weights (rarity chance independent from card catalog size)
      const cardsByRarity = cards.reduce((acc, card) => {
        const rarity = card.rarity as string;
        if (!acc[rarity]) acc[rarity] = [];
        acc[rarity].push(card as GameCard);
        return acc;
      }, {} as Record<string, GameCard[]>);

      const rarityOrder = ['common', 'rare', 'epic', 'legendary'];
      const effectiveWeights = rarityOrder.reduce((acc, rarity) => {
        acc[rarity] = cardsByRarity[rarity]?.length ? Math.max(0, Number(adjustedWeights[rarity] ?? 0)) : 0;
        return acc;
      }, {} as Record<string, number>);

      let totalWeight = rarityOrder.reduce((sum, rarity) => sum + effectiveWeights[rarity], 0);
      if (totalWeight <= 0) {
        rarityOrder.forEach((rarity) => {
          if (cardsByRarity[rarity]?.length) effectiveWeights[rarity] = 1;
        });
        totalWeight = rarityOrder.reduce((sum, rarity) => sum + effectiveWeights[rarity], 0);
      }

      const pickRarity = () => {
        let roll = Math.random() * totalWeight;
        for (const rarity of rarityOrder) {
          roll -= effectiveWeights[rarity];
          if (roll <= 0) return rarity;
        }
        return 'common';
      };

      // Apply pack bonuses to card count
      const finalCount = Math.max(1, Math.round(count * packMultiplier) + packBonusCards);

      const result: GameCard[] = [];
      for (let i = 0; i < finalCount; i++) {
        const rarity = pickRarity();
        const pool = cardsByRarity[rarity] ?? cards;
        const randomIndex = Math.floor(Math.random() * pool.length);
        result.push(pool[randomIndex]);
      }

      return result;
    },
  });
};

// Delete user cards (for trading)
export const useDeleteUserCards = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ userId, cardId, count }: { userId: string; cardId: string; count: number }) => {
      // Fetch the user's cards with this card_id
      const { data: userCards, error: fetchError } = await supabase
        .from('user_cards')
        .select('id')
        .eq('user_id', userId)
        .eq('card_id', cardId)
        .limit(count);
      
      if (fetchError) throw fetchError;
      if (!userCards || userCards.length < count) {
        throw new Error('Not enough cards to trade');
      }
      
      // Delete the specified number of cards
      const idsToDelete = userCards.slice(0, count).map(uc => uc.id);
      const { error: deleteError } = await supabase
        .from('user_cards')
        .delete()
        .in('id', idsToDelete);
      
      if (deleteError) throw deleteError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-cards'] });
      queryClient.invalidateQueries({ queryKey: ['user-card-stats'] });
    },
  });
};

// Fetch the last time the user collected a daily card
export const useLastDailyCardAt = (userId: string | undefined) => {
  return useQuery({
    queryKey: ['last-daily-card-at', userId],
    queryFn: async () => {
      if (!userId) return null;

      // Check local storage first
      const localStored = localStorage.getItem(`flipz_last_daily_card_${userId}`);
      if (localStored) {
        const parsed = new Date(localStored);
        if (!isNaN(parsed.getTime())) return parsed;
      }

      // Database fallback
      const { data } = await supabase
        .from('profiles')
        .select('last_daily_card_at')
        .eq('id', userId)
        .maybeSingle();
      
      if (data?.last_daily_card_at) {
        const dbDate = new Date(data.last_daily_card_at);
        localStorage.setItem(`flipz_last_daily_card_${userId}`, dbDate.toISOString());
        return dbDate;
      }

      return null;
    },
    enabled: !!userId,
  });
};

// Check if user has collected a card in the last 1 hour (with max 2 banked cards)
export const useHasCollectedToday = (userId: string | undefined, cardId?: string | undefined, cooldownHours: number = 1) => {
  const query = useLastDailyCardAt(userId);

  let hasCollected: boolean | undefined;
  let storedCards = 0;

  if (query.isLoading || (query.data === undefined && !query.isFetched)) {
    hasCollected = undefined;
    storedCards = 0;
  } else if (query.data) {
    const cooldownMs = 1 * 60 * 60 * 1000; // 1h
    const elapsed = Date.now() - query.data.getTime();
    storedCards = Math.min(2, Math.max(0, Math.floor(elapsed / cooldownMs)));
    hasCollected = storedCards === 0;
  } else {
    // New user or no collect record yet -> 2 cards available
    hasCollected = false;
    storedCards = 2;
  }

  return {
    ...query,
    data: hasCollected,
    storedCards,
  };
};

// Collect a card (daily card handled 100% locally with random card selection)
export const useCollectCard = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ userId }: { userId: string; cardId?: string }) => {
      if (!userId) throw new Error("Utilisateur non connecté");

      // 1. Fetch available cards from catalog
      const { data: allCards, error: cardErr } = await supabase
        .from('cards')
        .select('*')
        .is('booster_id', null);

      if (cardErr || !allCards || allCards.length === 0) throw new Error("Aucune carte disponible");

      // 2. Pick a random card weighted by rarity (Common: 60%, Rare: 25%, Epic: 12%, Legendary: 3%)
      const rarityWeights: Record<string, number> = { common: 60, rare: 25, epic: 12, legendary: 3 };
      const cardsByRarity = allCards.reduce((acc: Record<string, GameCard[]>, card: any) => {
        const rarity = card.rarity || 'common';
        if (!acc[rarity]) acc[rarity] = [];
        acc[rarity].push(card as GameCard);
        return acc;
      }, {});

      const rand = Math.random() * 100;
      let selectedRarity = 'common';
      if (rand < 3) selectedRarity = 'legendary';
      else if (rand < 15) selectedRarity = 'epic';
      else if (rand < 40) selectedRarity = 'rare';

      const pool = cardsByRarity[selectedRarity]?.length ? cardsByRarity[selectedRarity] : allCards;
      const targetCard = pool[Math.floor(Math.random() * pool.length)];

      // 3. Save to local storage immediately so it is 100% recorded in the client collection
      const nowIso = new Date().toISOString();
      let finalObtainedAt = nowIso;
      saveCardObtainedAt(userId, targetCard.id, nowIso);

      // 4. Insert or update in Supabase user_cards
      try {
        const { data: inserted, error: insertErr } = await supabase
          .from('user_cards')
          .insert({ user_id: userId, card_id: targetCard.id, obtained_at: nowIso })
          .select('obtained_at')
          .maybeSingle();

        if (insertErr) {
          if (insertErr.code === '23505') {
            // Duplicate card: update obtained_at so it is marked as freshly obtained in DB!
            const { data: updated } = await supabase
              .from('user_cards')
              .update({ obtained_at: nowIso })
              .eq('user_id', userId)
              .eq('card_id', targetCard.id)
              .select('obtained_at')
              .maybeSingle();
            if (updated?.obtained_at) finalObtainedAt = updated.obtained_at;
          } else {
            console.warn('user_cards insert warning:', insertErr);
          }
        } else if (inserted?.obtained_at) {
          finalObtainedAt = inserted.obtained_at;
        }
      } catch (dbErr) {
        console.warn('Supabase user_cards write error bypassed:', dbErr);
      }

      // 5. Compute new last_daily_card_at date according to current stored claims
      const localStored = localStorage.getItem(`flipz_last_daily_card_${userId}`);
      let lastAt = localStored ? new Date(localStored) : null;
      
      const cooldownMs = 1 * 60 * 60 * 1000; // 1h
      const now = new Date();
      const elapsed = lastAt ? now.getTime() - lastAt.getTime() : cooldownMs * 2;
      const storedCards = Math.min(2, Math.max(0, Math.floor(elapsed / cooldownMs)));

      // If user had 2 banked claims, consuming 1 sets new lastAt to (now - 1h) so 1 remains in stock
      const newLastAt = storedCards >= 2 ? new Date(now.getTime() - cooldownMs) : now;

      // Update local storage
      localStorage.setItem(`flipz_last_daily_card_${userId}`, newLastAt.toISOString());

      // Update profiles asynchronously
      supabase
        .from('profiles')
        .update({ last_daily_card_at: newLastAt.toISOString() })
        .eq('id', userId)
        .then();

      return {
        success: true,
        card: targetCard as GameCard,
        obtained_at: finalObtainedAt,
      };
    },
    onSuccess: (result, { userId }) => {
      const obtainedAt = result.obtained_at || new Date().toISOString();
      queryClient.setQueryData(['user-cards', userId], (old: UserCardWithCount[] | undefined) => {
        const list = old ? [...old] : [];
        const existingIndex = list.findIndex((c) => c.id === result.card.id);
        if (existingIndex >= 0) {
          const existing = list[existingIndex];
          list.splice(existingIndex, 1);
          list.unshift({ ...existing, count: existing.count + 1, obtained_at: obtainedAt });
        } else {
          list.unshift({ ...result.card, count: 1, obtained_at: obtainedAt });
        }
        return list;
      });
      window.dispatchEvent(new CustomEvent('flipz_cards_updated'));
      queryClient.invalidateQueries({ queryKey: ['user-cards'], refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ['last-daily-card-at'], refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ['user-card-stats'], refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ['user-streak'], refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ['winstreak-claims'], refetchType: 'all' });
    },
  });
};

// Trade cards via secure edge function
export const useTradeCards = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ cardId, rarity }: { cardId: string; rarity: string }) => {
      const { data, error } = await invokeEdgeFunction('trade-cards', {
        body: { cardId, rarity },
      });
      
      if (error) {
        const message = (error as any)?.parsed?.error || (error as any)?.message || "Erreur lors de l'échange";
        throw new Error(message);
      }
      if (data?.error) throw new Error(data.error);
      return data as { success: boolean; cards: GameCard[]; deletedCount: number; rewardCount: number };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-cards'] });
      queryClient.invalidateQueries({ queryKey: ['user-card-stats'] });
    },
  });
};


// Bulk trade cards (all at once, single edge function call — no race conditions)
export const useTradeCardsBulk = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ plan }: { plan: { cardId: string; rarity: string }[] }) => {
      const { data, error } = await invokeEdgeFunction('trade-cards-bulk', {
        body: { plan },
      });
      
      if (error) {
        const message = (error as any)?.parsed?.error || (error as any)?.message || "Erreur lors de l'échange groupé";
        throw new Error(message);
      }
      if (data?.error) throw new Error(data.error);
      return data as { success: boolean; cards: GameCard[]; deletedCount: number; rewardCount: number };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-cards'] });
      queryClient.invalidateQueries({ queryKey: ['user-card-stats'] });
    },
  });
};

// Create a card (admin)
export const useCreateCard = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (card: Omit<GameCard, 'id' | 'created_at'>) => {
      const { data, error } = await supabase
        .from('cards')
        .insert(card)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cards'] });
    },
  });
};

// Delete a card (admin)
export const useDeleteCard = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (cardId: string) => {
      const { error } = await supabase
        .from('cards')
        .delete()
        .eq('id', cardId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cards'] });
    },
  });
};

// Upload card image
export const useUploadCardImage = () => {
  return useMutation({
    mutationFn: async (file: File) => {
      const fileExt = file.name.split('.').pop();
      const fileName = `${crypto.randomUUID()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('card-images')
        .upload(fileName, file);
      
      if (uploadError) throw uploadError;
      
      const { data: { publicUrl } } = supabase.storage
        .from('card-images')
        .getPublicUrl(fileName);
      
      return publicUrl;
    },
  });
};

export const useClaimMilestone = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (milestoneKey?: string) => {
      const { data, error } = await invokeEdgeFunction('claim-milestone', {
        body: milestoneKey ? { milestoneKey } : {}
      });

      if (error) {
         let message = 'Erreur serveur';
         try {
           const body = await (error as unknown as { context?: { text: () => Promise<string> } })?.context?.text();
           if (body) {
             const parsed = JSON.parse(body);
             if (parsed.error) message = parsed.error;
           }
         } catch(e) {
           console.error(e);
         }
         throw new Error(message);
      }
      if (data?.error) throw new Error(data.error);

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-cards'] });
    },
  });
};
