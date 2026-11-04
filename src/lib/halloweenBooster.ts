import { supabase } from '@/integrations/supabase/client';
import { GameCard } from '@/types/card';
import { Booster } from '@/hooks/useBoosters';

export const drawHalloweenPackCards = async (
  packId: string,
  userId: string,
  activeBooster?: Booster | null
): Promise<GameCard[]> => {
  const boosterId = activeBooster?.id || '1bfc9845-e8b0-43eb-9657-9a09483e172c';

  // Fetch full booster details if missing
  let booster = activeBooster;
  if (!booster?.card_back_url || !booster?.rarity_colors) {
    const { data: bData } = await (supabase as any)
      .from('boosters')
      .select('*')
      .eq('id', boosterId)
      .maybeSingle();
    if (bData) booster = bData as any;
  }

  // 1. Fetch booster_cards links
  const { data: bcLinks } = await (supabase as any)
    .from('booster_cards')
    .select('card_id, rarity, custom_rarity, drop_rate')
    .eq('booster_id', boosterId);

  const bcMap = new Map((bcLinks || []).map((bc: any) => [bc.card_id, bc]));
  const linkedCardIds = (bcLinks || []).map((bc: any) => bc.card_id).filter(Boolean);

  // 2. Fetch cards (both direct booster_id and linked)
  let bQuery = (supabase as any).from('cards').select('*');
  if (linkedCardIds.length > 0) {
    bQuery = bQuery.or(`booster_id.eq.${boosterId},id.in.(${linkedCardIds.join(',')})`);
  } else {
    bQuery = bQuery.eq('booster_id', boosterId);
  }
  const { data: fetchedCards } = await bQuery;
  const rawCards = fetchedCards || [];

  if (rawCards.length === 0) {
    throw new Error('Aucune carte trouvée dans le booster Halloween');
  }

  // 3. Enrich each card with custom rarity, custom colors, icons, and card back
  const rarityColors = (booster?.rarity_colors as Record<string, string>) || {};
  const cardBack = booster?.card_back_url || null;

  const enrichedPool: GameCard[] = rawCards.map((c: any) => {
    const bc: any = bcMap.get(c.id);
    const customRarity = bc?.custom_rarity || c.custom_rarity || null;
    const customColor = customRarity && rarityColors[customRarity]
      ? rarityColors[customRarity]
      : (customRarity ? (c.custom_rarity_color || '#c24e00') : null);
    const customIcon = customRarity && rarityColors['__icon_' + customRarity]
      ? rarityColors['__icon_' + customRarity]
      : (customRarity ? (c.custom_rarity_icon || '🎃') : null);

    return {
      ...c,
      rarity: bc?.rarity || c.rarity,
      custom_rarity: customRarity,
      custom_rarity_color: customColor,
      custom_rarity_icon: customIcon,
      card_back_url: cardBack || c.card_back_url || null,
    } as GameCard;
  });

  // 4. Determine count & luck
  const is50 = packId.endsWith('_50');
  const cardCount = is50 ? 50 : 10;
  const isLucky = packId.includes('lucky');

  // Weighted draw according to drop_rate
  const weighted = enrichedPool.map((c) => {
    const bc: any = bcMap.get(c.id);
    let weight = bc?.drop_rate ?? (c.custom_rarity ? 10 : 30);
    if (isLucky && (c.custom_rarity || c.rarity === 'legendary' || c.rarity === 'epic')) {
      weight *= 2.5;
    }
    return { card: c, weight: Math.max(0.0001, Number(weight)) };
  });

  const totalWeight = weighted.reduce((sum, w) => sum + w.weight, 0);

  const selectedCards: GameCard[] = [];
  for (let i = 0; i < cardCount; i++) {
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

  // 5. Persist into user_cards in Supabase
  if (userId && selectedCards.length > 0) {
    const rows = selectedCards.map((c) => ({
      user_id: userId,
      card_id: c.id,
      obtained_at: new Date().toISOString(),
    }));

    const CHUNK_SIZE = 50;
    for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
      const chunk = rows.slice(i, i + CHUNK_SIZE);
      await (supabase as any).from('user_cards').insert(chunk);
    }
  }

  return selectedCards;
};
