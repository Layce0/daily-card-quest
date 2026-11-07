import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { useAllCards, saveCardObtainedAt } from '@/hooks/useCards';
import { useInventory } from '@/hooks/useInventory';
import { useActiveDailyBooster } from '@/hooks/useActiveDailyBooster';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { ShopCatalogItem, getCycleMarketItems } from '@/lib/minigameShopCatalog';

const COINS_KEY = (userId?: string) => `flipz_minigame_coins_${userId || 'anonymous'}`;
const PURCHASES_KEY = (userId?: string, cycleId?: number) => `flipz_minigame_purchases_${userId || 'anonymous'}_${cycleId}`;

// 5 minutes in milliseconds
export const MARKET_CYCLE_DURATION_MS = 5 * 60 * 1000;

// ============================================================
// Store partagé (module-level) : toutes les instances de
// useMinigame() voient le même solde et les mêmes achats.
// ============================================================
const listeners = new Set<() => void>();
const emitChange = () => listeners.forEach(l => l());
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
};

const coinsCache = new Map<string, number>();
const purchasesCache = new Map<string, string[]>();

const readCoins = (key: string): number => {
  if (!coinsCache.has(key)) {
    try {
      coinsCache.set(key, parseInt(localStorage.getItem(key) || '0', 10) || 0);
    } catch {
      coinsCache.set(key, 0);
    }
  }
  return coinsCache.get(key)!;
};

const writeCoins = (key: string, value: number) => {
  coinsCache.set(key, value);
  try {
    localStorage.setItem(key, value.toString());
  } catch (e) {
    console.warn('Failed to save minigame coins', e);
  }
  emitChange();
};

const readPurchases = (key: string): string[] => {
  if (!purchasesCache.has(key)) {
    try {
      purchasesCache.set(key, JSON.parse(localStorage.getItem(key) || '[]'));
    } catch {
      purchasesCache.set(key, []);
    }
  }
  return purchasesCache.get(key)!;
};

const writePurchases = (key: string, value: string[]) => {
  purchasesCache.set(key, value);
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn('Failed to save market purchases', e);
  }
  emitChange();
};

export const useMinigame = () => {
  const { user } = useAuth();
  const { data: allCards = [] } = useAllCards();
  const { addPack, addPotion } = useInventory();
  const { data: activeDailyBooster } = useActiveDailyBooster();
  const isHalloweenActive = !!activeDailyBooster?.is_daily_replacement;

  // 1. Coins management (shared store)
  const coinsKey = useMemo(() => COINS_KEY(user?.id), [user?.id]);
  const coins = useSyncExternalStore(subscribe, () => readCoins(coinsKey));

  const addCoins = useCallback((amount: number) => {
    writeCoins(coinsKey, Math.max(0, readCoins(coinsKey) + amount));
  }, [coinsKey]);

  const spendCoins = useCallback((amount: number): boolean => {
    const current = readCoins(coinsKey);
    if (current < amount) return false;
    writeCoins(coinsKey, current - amount);
    return true;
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

  // Track purchased item IDs in the current cycle (shared store)
  const purchasesKey = useMemo(() => PURCHASES_KEY(user?.id, cycleId), [user?.id, cycleId]);
  const purchasedSlots = useSyncExternalStore(subscribe, () => readPurchases(purchasesKey));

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
    if (readPurchases(purchasesKey).includes(item.id)) {
      toast.error('Cet article est déjà épuisé pour cet arrivage.');
      return false;
    }

    const currentCoins = readCoins(coinsKey);
    if (currentCoins < item.price) {
      toast.error(`Pièces insuffisantes ! Il vous manque ${(item.price - currentCoins).toLocaleString()} Pièces Défi.`);
      return false;
    }

    const deducted = spendCoins(item.price);
    if (!deducted) return false;

    // Record as purchased in current cycle
    writePurchases(purchasesKey, [...readPurchases(purchasesKey), item.id]);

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
  }, [spendCoins, purchasesKey, coinsKey, addPack, addPotion, allCards, user?.id]);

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
