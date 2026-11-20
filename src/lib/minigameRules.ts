import type { GameCard } from '@/types/card';
import { winsRarityGuess as compareRarities, rarityValue as value, rarityLabelFr } from '../../supabase/functions/_shared/challenge/rules.ts';

export type RarityGuess = 'higher' | 'lower_or_equal';

export function rarityValue(card: Pick<GameCard, 'rarity' | 'custom_rarity'>): number {
  if (card.custom_rarity) return 5;
  return value(card.rarity);
}

export function winsRarityGuess(previous: Pick<GameCard, 'rarity' | 'custom_rarity'>, next: Pick<GameCard, 'rarity' | 'custom_rarity'>, guess: RarityGuess): boolean {
  return previous.custom_rarity || next.custom_rarity ? guess === 'higher' ? rarityValue(next) > rarityValue(previous) : rarityValue(next) <= rarityValue(previous) : compareRarities(previous.rarity, next.rarity, guess);
}

export function rarityLabel(card: Pick<GameCard, 'rarity' | 'custom_rarity'>): string {
  return rarityLabelFr(card.rarity, card.custom_rarity);
}