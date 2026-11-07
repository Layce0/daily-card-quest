import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useAllCards, saveCardObtainedAt } from '@/hooks/useCards';
import { useInventory } from '@/hooks/useInventory';
import { supabase } from '@/integrations/supabase/client';
import { GameCard } from '@/types/card';
import { toast } from 'sonner';

export interface MarketItem {
  slotId: number;
  type: 'card' | 'pack' | 'potion';
  title: string;
  description: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  price: number;
  imageUrl?: string;
  cardData?: GameCard;
  packType?: 'pack' | 'pack_lucky' | 'pack_ultra';
  potionConfig?: {
    type: 'boost_luck' | 'boost_pack';
    multiplier?: number;
    bonus?: number;
  };
}

const COINS_KEY = (userId?: string) => `flipz_minigame_coins_${userId || 'anonymous'}`;
const PURCHASES_KEY = (userId?: string, cycleId?: number) => `flipz_minigame_purchases_${userId || 'anonymous'}_${cycleId}`;

// 5 minutes in milliseconds
export const MARKET_CYCLE_DURATION_MS = 5 * 60 * 1000;

// Simple deterministic PRNG based on numeric seed
function seededRandom(seed: number) {
  const x = Math.sin(seed++) * 10000;
  return x - Math.floor(x);
}

export const useMinigame = () => {
  const { user } = useAuth();
  const { allCards } = useAllCards();
  const { addPack, addPotion } = useInventory();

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

  // Track purchased slot IDs in the current cycle
  const purchasesKey = useMemo(() => PURCHASES_KEY(user?.id, cycleId), [user?.id, cycleId]);
  const [purchasedSlots, setPurchasedSlots] = useState<number[]>(() => {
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

  // Generate 12 deterministic items for the current 5-min cycle
  const marketItems = useMemo<MarketItem[]>(() => {
    const items: MarketItem[] = [];
    const cardsByRarity: Record<string, GameCard[]> = {
      common: [],
      rare: [],
      epic: [],
      legendary: [],
    };

    allCards.forEach(c => {
      const r = (c.rarity || 'common').toLowerCase();
      if (cardsByRarity[r]) cardsByRarity[r].push(c);
      else cardsByRarity.common.push(c);
    });

    for (let slot = 0; slot < 12; slot++) {
      let seed = cycleId * 100 + slot * 17;
      const rollRarity = seededRandom(seed++);
      
      let rarity: 'common' | 'rare' | 'epic' | 'legendary' = 'common';
      let price = 75;

      if (rollRarity < 0.05) {
        // 5% Legendary
        rarity = 'legendary';
        price = 2200;
      } else if (rollRarity < 0.20) {
        // 15% Epic
        rarity = 'epic';
        price = 750;
      } else if (rollRarity < 0.50) {
        // 30% Rare
        rarity = 'rare';
        price = 300;
      } else {
        // 50% Common
        rarity = 'common';
        price = 90;
      }

      const rollType = seededRandom(seed++);
      if (rarity === 'legendary') {
        if (rollType < 0.5 && cardsByRarity.legendary.length > 0) {
          const cardIdx = Math.floor(seededRandom(seed++) * cardsByRarity.legendary.length);
          const c = cardsByRarity.legendary[cardIdx];
          items.push({
            slotId: slot,
            type: 'card',
            title: c.title,
            description: 'Carte Légendaire exclusive pour ta collection',
            rarity: 'legendary',
            price,
            imageUrl: c.image_url,
            cardData: c,
          });
        } else {
          items.push({
            slotId: slot,
            type: 'pack',
            title: 'Pack Ultra',
            description: '5 cartes avec rareté supérieure garantie',
            rarity: 'legendary',
            price: 2500,
            packType: 'pack_ultra',
          });
        }
      } else if (rarity === 'epic') {
        if (rollType < 0.4 && cardsByRarity.epic.length > 0) {
          const cardIdx = Math.floor(seededRandom(seed++) * cardsByRarity.epic.length);
          const c = cardsByRarity.epic[cardIdx];
          items.push({
            slotId: slot,
            type: 'card',
            title: c.title,
            description: 'Carte Épique prête pour ta collection',
            rarity: 'epic',
            price,
            imageUrl: c.image_url,
            cardData: c,
          });
        } else if (rollType < 0.7) {
          items.push({
            slotId: slot,
            type: 'pack',
            title: 'Booster Chanceux',
            description: 'Pack Lucky de 4 cartes avec taux boostés',
            rarity: 'epic',
            price,
            packType: 'pack_lucky',
          });
        } else {
          items.push({
            slotId: slot,
            type: 'potion',
            title: 'Potion Royale de Chance',
            description: '+50% de chance d\'avoir une carte rare au prochain tirage',
            rarity: 'epic',
            price: 650,
            potionConfig: { type: 'boost_luck', multiplier: 1.5 },
          });
        }
      } else if (rarity === 'rare') {
        if (rollType < 0.4 && cardsByRarity.rare.length > 0) {
          const cardIdx = Math.floor(seededRandom(seed++) * cardsByRarity.rare.length);
          const c = cardsByRarity.rare[cardIdx];
          items.push({
            slotId: slot,
            type: 'card',
            title: c.title,
            description: 'Carte Rare à ajouter directement à ta collection',
            rarity: 'rare',
            price,
            imageUrl: c.image_url,
            cardData: c,
          });
        } else if (rollType < 0.7) {
          items.push({
            slotId: slot,
            type: 'pack',
            title: 'Booster Standard',
            description: 'Booster de 3 cartes prêt à ouvrir',
            rarity: 'rare',
            price: 350,
            packType: 'pack',
          });
        } else {
          items.push({
            slotId: slot,
            type: 'potion',
            title: 'Potion Booster',
            description: '+1 carte supplémentaire dans le prochain pack ouvert',
            rarity: 'rare',
            price: 280,
            potionConfig: { type: 'boost_pack', bonus: 1 },
          });
        }
      } else {
        // Common
        if (rollType < 0.4 && cardsByRarity.common.length > 0) {
          const cardIdx = Math.floor(seededRandom(seed++) * cardsByRarity.common.length);
          const c = cardsByRarity.common[cardIdx];
          items.push({
            slotId: slot,
            type: 'card',
            title: c.title,
            description: 'Carte Commune pour compléter ta collection',
            rarity: 'common',
            price,
            imageUrl: c.image_url,
            cardData: c,
          });
        } else {
          items.push({
            slotId: slot,
            type: 'potion',
            title: 'Potion de Chance Mineure',
            description: '+15% de chance de rareté supérieure',
            rarity: 'common',
            price: 80,
            potionConfig: { type: 'boost_luck', multiplier: 1.15 },
          });
        }
      }
    }

    return items;
  }, [cycleId, allCards]);

  // Buy item logic
  const buyMarketItem = useCallback(async (item: MarketItem): Promise<boolean> => {
    if (purchasedSlots.includes(item.slotId)) {
      toast.error('Cet article est déjà épuisé pour cet arrivage.');
      return false;
    }

    if (coins < item.price) {
      toast.error(`Pièces insuffisantes ! Il vous manque ${item.price - coins} Pièces Défi.`);
      return false;
    }

    const deducted = spendCoins(item.price);
    if (!deducted) return false;

    // Record as purchased in current cycle
    const nextPurchases = [...purchasedSlots, item.slotId];
    setPurchasedSlots(nextPurchases);
    try {
      localStorage.setItem(purchasesKey, JSON.stringify(nextPurchases));
    } catch (e) {
      console.warn('Failed to save market purchases', e);
    }

    // Deliver reward to inventory / collection
    if (item.type === 'pack' && item.packType) {
      const cardCount = item.packType === 'pack_ultra' ? 5 : item.packType === 'pack_lucky' ? 4 : 3;
      addPack({
        packId: `market_${item.packType}_${Date.now()}`,
        packType: item.packType,
        name: item.title,
        cardCount,
        cards: [],
      });
      toast.success(`${item.title} envoyé dans votre inventaire !`);
    } else if (item.type === 'potion' && item.potionConfig) {
      addPotion({
        type: item.potionConfig.type,
        name: item.title,
        description: item.description,
        config: item.potionConfig,
      }, 1);
      toast.success(`${item.title} ajoutée à vos potions !`);
    } else if (item.type === 'card' && item.cardData) {
      const targetCard = item.cardData;
      const nowIso = new Date().toISOString();
      saveCardObtainedAt(user?.id, targetCard.id, nowIso);

      if (user?.id) {
        try {
          const { error: insErr } = await supabase
            .from('user_cards')
            .insert({ user_id: user.id, card_id: targetCard.id, obtained_at: nowIso });
          if (insErr && insErr.code === '23505') {
            await supabase
              .from('user_cards')
              .update({ obtained_at: nowIso })
              .eq('user_id', user.id)
              .eq('card_id', targetCard.id);
          }
        } catch (e) {
          console.warn('Error saving purchased card in Supabase:', e);
        }
      }
      toast.success(`Carte « ${targetCard.title} » ajoutée à votre collection !`);
    }

    return true;
  }, [coins, purchasedSlots, spendCoins, purchasesKey, addPack, addPotion, user?.id]);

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
