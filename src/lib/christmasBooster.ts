import christmasCardBack from '@/assets/card-back-noel.png';
import { supabase } from '@/integrations/supabase/client';
import { GameCard } from '@/types/card';
import { Booster } from '@/hooks/useBoosters';

import { CHRISTMAS_BOOSTER_ID } from '../../supabase/functions/_shared/advent';
export { CHRISTMAS_BOOSTER_ID } from '../../supabase/functions/_shared/advent';
export const CHRISTMAS_BOOSTER_IMAGE_URL = 'https://twhykngemnlljngxnxaf.supabase.co/storage/v1/object/public/card-images/ac2362bd-6565-4f98-aedb-07aaa1f41bb8.png';
export const CHRISTMAS_CARD_BACK_URL = christmasCardBack;

let cachedChristmasBooster: Booster | null = null;

export async function getChristmasBooster(): Promise<Booster | null> {
  if (cachedChristmasBooster) return cachedChristmasBooster;

  try {
    const { data } = await (supabase as any)
      .from('boosters')
      .select('*')
      .or(`id.eq.${CHRISTMAS_BOOSTER_ID},name.ilike.%noel%,name.ilike.%noël%`)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (data) {
      cachedChristmasBooster = data as Booster;
      return cachedChristmasBooster;
    }
  } catch (err) {
    console.warn('Error fetching Christmas booster:', err);
  }

  return null;
}

export interface DrawChristmasCardsOptions {
  count?: number;
  luck?: number;
  userId?: string;
  activeBooster?: Booster | null;
}

/**
 * Draws cards from the special Christmas booster created in the admin panel.
 * Enriches all cards with 'Noël' custom rarity, festive styling and Christmas card back.
 */
export async function drawChristmasPackCards({
  count = 5,
  luck = 1,
  userId,
  activeBooster,
}: DrawChristmasCardsOptions): Promise<GameCard[]> {
  const boosterId = activeBooster?.id || CHRISTMAS_BOOSTER_ID;

  // 1. Fetch full booster details if needed
  let booster = activeBooster;
  if (!booster?.card_back_url || !booster?.rarity_colors) {
    const { data: bData, error } = await (supabase as any)
      .from('boosters')
      .select('*')
      .eq('id', boosterId)
      .maybeSingle();
    if (error && userId) throw error;
    if (bData) booster = bData as any;
  }

  if (userId && !booster) throw new Error('Booster de Noël introuvable.');

  // 2. Fetch booster_cards links
  const { data: bcLinks, error: linksError } = await (supabase as any)
    .from('booster_cards')
    .select('card_id, rarity, custom_rarity, drop_rate')
    .eq('booster_id', boosterId);
  if (linksError && userId) throw linksError;

  const bcMap = new Map((bcLinks || []).map((bc: any) => [bc.card_id, bc]));
  const linkedCardIds = (bcLinks || []).map((bc: any) => bc.card_id).filter(Boolean);

  // 3. Fetch cards (both direct booster_id and linked in booster_cards)
  let bQuery = (supabase as any).from('cards').select('*');
  if (linkedCardIds.length > 0) {
    bQuery = bQuery.or(`booster_id.eq.${boosterId},id.in.(${linkedCardIds.join(',')})`);
  } else {
    bQuery = bQuery.eq('booster_id', boosterId);
  }
  const { data: fetchedCards, error: cardsError } = await bQuery.lte('release_date', new Date().toISOString().slice(0, 10));
  if (cardsError && userId) throw cardsError;
  let rawCards: any[] = fetchedCards || [];
  if (userId && rawCards.length === 0) throw new Error('Aucune carte de Noël publiée.');

  // Preview without a user only: never deliver another pool to a real account.
  if (!userId && rawCards.length === 0) {
    try {
      const { data: fallbackCards } = await (supabase as any).from('cards').select('*').limit(20);
      rawCards = fallbackCards || [];
    } catch {}
  }

  if (!userId && rawCards.length === 0) {
    rawCards = [
      { id: 'noel-sample-1', name: 'Étoile de Noël', rarity: 'common', type: 'spell', value: 10, image_url: '/christmas-tree-gifts.jpg' },
      { id: 'noel-sample-2', name: 'Renne Festif', rarity: 'rare', type: 'creature', value: 25, image_url: '/christmas-tree-gifts.jpg' },
      { id: 'noel-sample-3', name: 'Lutin de l’Avent', rarity: 'rare', type: 'creature', value: 30, image_url: '/christmas-tree-gifts.jpg' },
      { id: 'noel-sample-4', name: 'Traineau Magique', rarity: 'epic', type: 'spell', value: 50, image_url: '/christmas-tree-gifts.jpg' },
      { id: 'noel-sample-5', name: 'Père Noël FLIPZ', rarity: 'legendary', type: 'creature', value: 100, image_url: '/christmas-tree-gifts.jpg' },
    ];
  }

  // 4. Enrich each card with custom rarity, colors, icons, and card back
  const rarityColors = (booster?.rarity_colors as Record<string, string>) || {};
  const cardBack = christmasCardBack;

  const enrichedPool: GameCard[] = rawCards.map((c: any) => {
    const bc: any = bcMap.get(c.id);
    const customRarity = bc?.custom_rarity || c.custom_rarity || null;
    const isXmas = typeof customRarity === 'string' && ['noël', 'noel', 'christmas'].includes(customRarity.toLowerCase());
    const customColor = customRarity
      ? (rarityColors[customRarity] || c.custom_rarity_color || (isXmas ? '#dc2626' : null))
      : null;
    const customIcon = customRarity
      ? (rarityColors['__icon_' + customRarity] || c.custom_rarity_icon || (isXmas ? '🎅' : null))
      : null;

    return {
      ...c,
      rarity: bc?.rarity || c.rarity || 'common',
      custom_rarity: customRarity,
      custom_rarity_color: customColor,
      custom_rarity_icon: customIcon,
      card_back_url: cardBack,
    } as GameCard;
  });

  // 5. Weighted draw according to drop_rate and luck multiplier
  const weighted = enrichedPool.map((c) => {
    const bc: any = bcMap.get(c.id);
    let weight = bc?.drop_rate ?? (c.custom_rarity ? 20 : 30);
    if (luck > 1 && (c.custom_rarity || c.rarity === 'legendary' || c.rarity === 'epic')) {
      weight *= luck;
    }
    return { card: c, weight: Math.max(0.0001, Number(weight)) };
  });

  const totalWeight = weighted.reduce((sum, w) => sum + w.weight, 0);

  const selectedCards: GameCard[] = [];
  for (let i = 0; i < count; i++) {
    let roll = Math.random() * totalWeight;
    let picked = enrichedPool[0];
    for (const item of weighted) {
      roll -= item.weight;
      if (roll <= 0) {
        picked = item.card;
        break;
      }
    }
    selectedCards.push(picked);
  }

  // 6. Persist into user_cards in Supabase if userId is provided
  if (userId && selectedCards.length > 0) {
    const rows = selectedCards.map((c) => ({
      user_id: userId,
      card_id: c.id,
      obtained_at: new Date().toISOString(),
    }));

    // One insert avoids partial chunk delivery; rejected RLS writes must not reveal success.
    const { error } = await (supabase as any).from('user_cards').insert(rows);
    if (error) throw error;
  }

  return selectedCards;
}
