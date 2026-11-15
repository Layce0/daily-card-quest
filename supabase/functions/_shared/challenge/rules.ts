// Shared rules of « Le Défi Plus ou Moins ».
// Imported by the challenge edge function (Deno) and by the React app (Vite):
// keep this file free of imports.

export type ChallengeRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type RarityGuess = 'higher' | 'lower_or_equal';
export type ChallengeRunStatus = 'active' | 'lost' | 'cashed' | 'won' | 'abandoned';

export const CHALLENGE_RARITIES: ChallengeRarity[] = ['common', 'rare', 'epic', 'legendary'];
export const CHALLENGE_MAX_STREAK = 20;

export interface ChallengeTier {
  level: number;
  coins: number;
  potion?: {
    type: 'boost_luck' | 'boost_pack';
    multiplier?: number;
    bonus?: number;
    durationHours: number;
    name: string;
  };
  pack?: { type: 'standard' | 'lucky' | 'ultra'; name: string; cardCount: number };
  cardRarity?: 'epic' | 'legendary';
}

// 20 paliers : chaque nouveau palier paie plus que le précédent pour que
// continuer reste toujours rentable, mais boucler la série devient bien plus
// rare. Jackpot ×10 pour un gain attendu par partie du même ordre de grandeur.
// Récompense unique : des pièces, aucun booster ni potion.
export const CHALLENGE_TIERS: ChallengeTier[] = [
  { level: 1, coins: 15 },
  { level: 2, coins: 40 },
  { level: 3, coins: 100 },
  { level: 4, coins: 220 },
  { level: 5, coins: 450 },
  { level: 6, coins: 850 },
  { level: 7, coins: 1600 },
  { level: 8, coins: 3000 },
  { level: 9, coins: 5500 },
  { level: 10, coins: 10000 },
  { level: 11, coins: 15000 },
  { level: 12, coins: 22000 },
  { level: 13, coins: 33000 },
  { level: 14, coins: 48000 },
  { level: 15, coins: 70000 },
  { level: 16, coins: 100000 },
  { level: 17, coins: 145000 },
  { level: 18, coins: 210000 },
  { level: 19, coins: 300000 },
  { level: 20, coins: 500000 },
];

export function tierForStreak(streak: number): ChallengeTier | null {
  if (streak < 1) return null;
  return CHALLENGE_TIERS[Math.min(streak, CHALLENGE_MAX_STREAK) - 1];
}

export function rarityValue(rarity: string): number {
  const index = CHALLENGE_RARITIES.indexOf(rarity as ChallengeRarity);
  return index === -1 ? 1 : index + 1;
}

/** Wins when the newly flipped card is strictly rarer ("higher") or not rarer ("lower_or_equal") than the previous one. */
export function winsRarityGuess(previousRarity: string, nextRarity: string, guess: RarityGuess): boolean {
  const previous = rarityValue(previousRarity);
  const next = rarityValue(nextRarity);
  return guess === 'higher' ? next > previous : next <= previous;
}

export type RarityCounts = Record<ChallengeRarity, number>;

/**
 * Chance of each guess, given how many cards of each rarity the draw pool holds.
 * The previous card itself is never drawn again, so it is removed from the pool.
 */
export function guessOdds(previousRarity: string, counts: RarityCounts): { higher: number; lowerOrEqual: number } {
  const remaining: RarityCounts = { ...counts };
  const previousKey = CHALLENGE_RARITIES[rarityValue(previousRarity) - 1];
  remaining[previousKey] = Math.max(0, remaining[previousKey] - 1);
  const total = CHALLENGE_RARITIES.reduce((sum, rarity) => sum + remaining[rarity], 0);
  if (total <= 0) return { higher: 0, lowerOrEqual: 1 };
  const previous = rarityValue(previousRarity);
  const higher = CHALLENGE_RARITIES.reduce((sum, rarity) => (rarityValue(rarity) > previous ? sum + remaining[rarity] : sum), 0);
  return { higher: higher / total, lowerOrEqual: (total - higher) / total };
}

export function rarityLabelFr(rarity: string, customRarity?: string | null): string {
  if (customRarity) return customRarity;
  return ({ common: 'Commune', rare: 'Rare', epic: 'Épique', legendary: 'Légendaire' } as Record<string, string>)[rarity] ?? 'Commune';
}
