export interface AdventDoorReward {
  pack?: { type: 'noel_common' | 'noel_rare' | 'noel_epic' | 'noel_legendary'; cardCount: number; luck: number; name: string };
  potion?: { type: 'boost_luck' | 'boost_pack'; multiplier?: number; bonus?: number; durationHours: number; name: string };
  booster?: { type: 'standard' | 'lucky'; count: number; name: string };
  shields?: number;
  badge?: string;
  avatarFrame?: string;
  message?: string;
}

export interface AdventClaimReceipt<Card> {
  success: true;
  day: number;
  reward: AdventDoorReward;
  cards: Card[];
  alreadyClaimed?: boolean;
  simulated?: boolean;
}

export const CHRISTMAS_BOOSTER_ID = 'b0d006d5-69e3-4282-8346-49717b139b44';

/** The production window is always UTC, independent of client clocks/overrides. */
export function getUTCAdventDay(now = new Date()): number | null {
  const day = now.getUTCDate();
  return now.getUTCMonth() === 11 && day >= 1 && day <= 25 ? day : null;
}

// Shared verbatim with the calendar UI: do not maintain a second server schedule.
export const ADVENT_REWARDS: Record<number, AdventDoorReward> = {
  1:  { pack: { type: 'noel_common', cardCount: 5, luck: 1.0, name: 'Booster de Noël' }, message: "🎄 Joyeux 1er Décembre ! Le Calendrier de l'Avent FLIPZ est ouvert !" },
  2:  { pack: { type: 'noel_common', cardCount: 5, luck: 1.2, name: 'Booster de Noël Chanceux' }, message: "✨ Booster de Noël Chanceux pour ce 2ème jour !" },
  3:  { pack: { type: 'noel_common', cardCount: 10, luck: 1.0, name: 'Double Booster de Noël (10 cartes)' }, message: "🎄 Cadeau du 3 Décembre : Double Booster de Noël (10 cartes) !" },
  4:  { pack: { type: 'noel_common', cardCount: 5, luck: 1.2, name: 'Booster de Noël Chanceux' } },
  5:  { pack: { type: 'noel_rare', cardCount: 7, luck: 1.5, name: 'Pack Noël Épique (7 cartes)' } },
  6:  { pack: { type: 'noel_common', cardCount: 5, luck: 1.0, name: 'Booster de Noël' } },
  7:  { pack: { type: 'noel_common', cardCount: 5, luck: 1.3, name: 'Booster de Noël Chanceux' } },
  8:  { pack: { type: 'noel_common', cardCount: 5, luck: 1.0, name: 'Booster de Noël' } },
  9:  { pack: { type: 'noel_common', cardCount: 6, luck: 1.3, name: 'Booster de Noël Chanceux' } },
  10: { pack: { type: 'noel_rare', cardCount: 8, luck: 1.6, name: 'Pack Noël Épique (8 cartes)' } },
  11: { pack: { type: 'noel_common', cardCount: 10, luck: 1.2, name: 'Double Booster de Noël (10 cartes)' } },
  12: { pack: { type: 'noel_rare', cardCount: 8, luck: 1.6, name: 'Pack Noël Rare (8 cartes)' } },
  13: { pack: { type: 'noel_common', cardCount: 5, luck: 1.4, name: 'Booster de Noël Chanceux' } },
  14: { pack: { type: 'noel_common', cardCount: 6, luck: 1.4, name: 'Booster de Noël Chanceux' } },
  15: { pack: { type: 'noel_epic', cardCount: 10, luck: 2.0, name: 'Super Booster de Noël (10 cartes)' } },
  16: { pack: { type: 'noel_common', cardCount: 6, luck: 1.5, name: 'Booster de Noël Chanceux' } },
  17: { pack: { type: 'noel_rare', cardCount: 8, luck: 1.8, name: 'Pack Noël Épique (8 cartes)' } },
  18: { pack: { type: 'noel_epic', cardCount: 10, luck: 2.0, name: 'Super Booster de Noël (10 cartes)' } },
  19: { pack: { type: 'noel_common', cardCount: 7, luck: 1.6, name: 'Booster de Noël Chanceux' } },
  20: { pack: { type: 'noel_epic', cardCount: 12, luck: 2.2, name: 'Super Booster de Noël (12 cartes)' } },
  21: { pack: { type: 'noel_epic', cardCount: 12, luck: 2.4, name: 'Super Booster de Noël (12 cartes)' } },
  22: { pack: { type: 'noel_epic', cardCount: 14, luck: 2.5, name: 'Méga Booster de Noël (14 cartes)' } },
  23: { pack: { type: 'noel_legendary', cardCount: 15, luck: 2.8, name: 'Méga Booster de Noël (15 cartes)' } },
  24: { pack: { type: 'noel_legendary', cardCount: 15, luck: 3.0, name: 'Booster Veille de Noël (15 cartes)' }, message: "✨ Veille de Noël ! Un booster exceptionnel !" },
  25: {
    pack: { type: 'noel_legendary', cardCount: 20, luck: 3.5, name: 'Booster de Noël Légendaire (20 cartes)' },
    badge: 'Père Noël FLIPZ',
    avatarFrame: 'noel_gold',
    message: "🎅 Joyeux Noël ! Merci d'avoir joué chaque jour avec FLIPZ !"
  },
};
