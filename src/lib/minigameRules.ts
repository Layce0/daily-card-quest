import type { GameCard } from '@/types/card';

export type RarityGuess = 'higher' | 'lower_or_equal';

export function rarityValue(card: Pick<GameCard, 'rarity' | 'custom_rarity'>): number {
  if (card.custom_rarity) return 5;
  return { common: 1, rare: 2, epic: 3, legendary: 4 }[card.rarity];
}

export function winsRarityGuess(previous: Pick<GameCard, 'rarity' | 'custom_rarity'>, next: Pick<GameCard, 'rarity' | 'custom_rarity'>, guess: RarityGuess): boolean {
  return guess === 'higher' ? rarityValue(next) > rarityValue(previous) : rarityValue(next) <= rarityValue(previous);
}

export function rarityLabel(card: Pick<GameCard, 'rarity' | 'custom_rarity'>): string {
  return card.custom_rarity || { common: 'Commune', rare: 'Rare', epic: 'Épique', legendary: 'Légendaire' }[card.rarity];
}