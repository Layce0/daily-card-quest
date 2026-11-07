import { useState, useEffect, useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { useAllCards, saveCardObtainedAt } from '@/hooks/useCards';
import { useInventory } from '@/hooks/useInventory';
import { useActiveDailyBooster } from '@/hooks/useActiveDailyBooster';
import { supabase } from '@/integrations/supabase/client';
import { GameCard } from '@/types/card';
import { toast } from 'sonner';
import { ShopCatalogItem, getCycleMarketItems } from '@/lib/minigameShopCatalog';

const COINS_KEY = (userId?: string) => `flipz_minigame_coins_${userId || 'anonymous'}`;
const PURCHASES_KEY = (userId?: string, cycleId?: number) => `flipz_minigame_purchases_${userId || 'anonymous'}_${cycleId}`;

// 5 minutes in milliseconds
export const MARKET_CYCLE_DURATION_MS = 5 * 60 * 1000;

export const useMinigame = () => {
  const { user } = useAuth();
  const { data: allCards = [] } = useAllCards();
  const { addPack, addPotion } = useInventory();
  const { data: activeDailyBooster } = useActiveDailyBooster();
  const isHalloweenActive = !!activeDailyBooster?.is_daily_replacement;

  // 1. Coins management
  const coinsKey = useMemo(() => COINS_KEY(user?.id), [user?.id]);
  const [coins, setCoins] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(COINS_KEY(user?.id));
      return saved ? parseInt(saved, 10) || 0 : 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(coinsKey);
      setCoins(saved ? parseInt(saved, 10) || 0 : 0);
    } catch {
      setCoins(0);
    }
  }, [coinsKey]);

  const addCoins = useCallback((amount: number) => {
    setCoins(prev => {
      const next = Math.max(0, prev + amount);
      try {
        localStorage.setItem(coinsKey, next.toString());
      } catch (e) {
        console.warn('Failed to save minigame coins', e);
      }
      return next;
    });
  }, [coinsKey]);

  const spendCoins = useCallback((amount: number): boolean => {
    let success = false;
    setCoins(prev => {
      if (prev >= amount) {
        success = true;
        const next = prev - amount;
        try {
          localStorage.setItem(coinsKey, next.toString());
        } catch (e) {
          console.warn('Failed to save minigame coins', e);
        }
        return next;
      }
      return prev;
    });
    return success;
  }, [coinsKey]);

  // 2. 5-Minute Market Cycle
  const [now, setNow] = useState<number>(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const cycleId = useMemo(() => Math.floor(now / MARKET_CYCLE_DURATION_MS), [now]);
  const msRemainingInCycle = useMemo(() => {
    const nextCycleTimestamp = (cycleId + 1) * MARKET_CYCLE_DURATION_MS;
    return Math.max(0, nextCycleTimestamp - now);
  }, [cycleId, now]);

  const formatCountdown = useMemo(() => {
    const totalSec = Math.floor(msRemainingInCycle / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }, [msRemainingInCycle]);

  // Track purchased item IDs in the current cycle
  const purchasesKey = useMemo(() => PURCHASES_KEY(user?.id, cycleId), [user?.id, cycleId]);
  const [purchasedSlots, setPurchasedSlots] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(purchasesKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(purchasesKey);
      setPurchasedSlots(saved ? JSON.parse(saved) : []);
    } catch {
      setPurchasedSlots([]);
    }
  }, [purchasesKey]);

  // Custom images defined by admins for catalog items (else black square)
  const { data: itemImages = {} } = useQuery({
    queryKey: ['market-item-images'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('market_item_images')
        .select('item_id, image_url');
      if (error) throw error;
      return Object.fromEntries((data || []).map(r => [r.item_id, r.image_url])) as Record<string, string>;
    },
    staleTime: 60_000,
  });

  // Generate 12 items for current 5-min cycle from the 100-item catalog
  const marketItems = useMemo<ShopCatalogItem[]>(() => {
    return getCycleMarketItems(cycleId, isHalloweenActive).map(item =>
      itemImages[item.id] ? { ...item, imageUrl: itemImages[item.id] } : item
    );
  }, [cycleId, isHalloweenActive, itemImages]);

  // Buy item logic
  const buyMarketItem = useCallback(async (
    item: ShopCatalogItem,
    onJokerOpen?: (rarity: 'rare' | 'epic' | 'legendary' | 'event', title: string) => void
  ): Promise<boolean> => {
    if (purchasedSlots.includes(item.id)) {
      toast.error('Cet article est déjà épuisé pour cet arrivage.');
      return false;
    }

    if (coins < item.price) {
      toast.error(`Pièces insuffisantes ! Il vous manque ${(item.price - coins).toLocaleString()} Pièces Défi.`);
      return false;
    }

    const deducted = spendCoins(item.price);
    if (!deducted) return false;

    // Record as purchased in current cycle
    const nextPurchases = [...purchasedSlots, item.id];
    setPurchasedSlots(nextPurchases);
    try {
      localStorage.setItem(purchasesKey, JSON.stringify(nextPurchases));
    } catch (e) {
      console.warn('Failed to save market purchases', e);
    }

    // 1. Pack
    if (item.type === 'pack' && item.packConfig) {
      addPack({
        packId: `market_${item.packConfig.type}_${Date.now()}`,
        packType: item.packConfig.type,
        name: item.packConfig.name,
        cardCount: item.packConfig.cardCount,
        cards: [],
      });
      toast.success(`${item.title} envoyé dans votre inventaire !`);
    }

    // 2. Potion
    else if (item.type === 'potion' && item.potionConfig) {
      addPotion({
        type: item.potionConfig.type,
        name: item.title,
        description: item.description,
        config: item.potionConfig,
      }, 1);
      toast.success(`${item.title} ajoutée à vos potions !`);
    }

    // 3. Bundle (Packs + Potions)
    else if (item.type === 'bundle') {
      if (item.bundlePacks) {
        item.bundlePacks.forEach(bp => {
          addPack({
            packId: `bundle_${bp.type}_${Date.now()}_${Math.random()}`,
            packType: bp.type,
            name: bp.name,
            cardCount: bp.cardCount,
            cards: [],
          });
        });
      }
      if (item.bundlePotions) {
        item.bundlePotions.forEach(bp => {
          addPotion({
            type: bp.type,
            name: bp.name,
            config: { multiplier: bp.multiplier, bonus: bp.bonus },
          }, 1);
        });
      }
      toast.success(`Bundle « ${item.title} » livré dans votre inventaire !`);
    }

    // 4. Random card of given rarity
    else if (item.type === 'card_random' && item.cardRarity) {
      const pool = allCards.filter(c => c.rarity === item.cardRarity);
      const targetCard = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : allCards[0];
      if (targetCard) {
        const nowIso = new Date().toISOString();
        saveCardObtainedAt(user?.id, targetCard.id, nowIso);
        if (user?.id) {
          try {
            await supabase.from('user_cards').insert({
              user_id: user.id,
              card_id: targetCard.id,
              obtained_at: nowIso,
            });
          } catch (e) {
            console.warn('user_cards insert error in market:', e);
          }
        }
        toast.success(`Carte « ${targetCard.title} » ajoutée à votre collection !`);
      }
    }

    // 5. Joker : Pick ANY card of rarity!
    else if (item.type === 'joker_pick') {
      const rarity = item.jokerRarity || 'epic';
      if (onJokerOpen) {
        onJokerOpen(rarity, item.title);
      } else {
        toast.success('Joker activé ! Sélectionnez votre carte.');
      }
    }

    // 6. Daily Reset : Instant recharge of daily draw
    else if (item.type === 'daily_reset') {
      if (user?.id) {
        sessionStorage.removeItem(`flipz_last_drawn_daily_${user.id}`);
      }
      toast.success('⚡ Tirage quotidien instantanément rechargé ! Allez tirer votre carte sur l\'accueil.');
    }

    // 7. Winstreak Shield
    else if (item.type === 'winstreak_shield') {
      toast.success('🛡️ Bouclier de Série activé ! Votre série quotidienne est protégée.');
    }

    return true;
  }, [coins, purchasedSlots, spendCoins, purchasesKey, addPack, addPotion, allCards, user?.id]);

  return {
    coins,
    addCoins,
    spendCoins,
    marketItems,
    purchasedSlots,
    buyMarketItem,
    countdown: formatCountdown,
    secondsRemaining: Math.floor(msRemainingInCycle / 1000),
  };
};
