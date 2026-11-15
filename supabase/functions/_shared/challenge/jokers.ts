import type { ChallengeReward } from './catalog.ts';

// Resolve each selection once, not once per candidate examined in the pool.
export function resolveJokerCards<T extends { id: string }>(
  reward: ChallengeReward,
  selectedCardIds: string[],
  poolFor: (rarity: string) => T[],
): T[] {
  const rarities = (reward.jokers ?? []).flatMap(joker =>
    Array.from({ length: joker.count }, () => joker.rarity),
  );
  if (selectedCardIds.length !== rarities.length) {
    throw new Error('Choisissez toutes les cartes du joker avant l’achat.');
  }
  return rarities.map((rarity, index) => {
    const selectedId = selectedCardIds[index];
    const card = poolFor(rarity).find(candidate => candidate.id === selectedId);
    if (!card) throw new Error('Choisissez une carte disponible de la rareté demandée.');
    return card;
  });
}