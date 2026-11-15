import type { TFunction } from 'i18next';
import type { ShopCatalogItem } from '@/lib/minigameShopCatalog';

type CatalogLang = 'fr' | 'en' | 'es';

const EN_TITLES: Record<string, string> = {
  potion_luck_10: 'Minor Luck Potion (+10%)',
  pack_mini_1: 'Booster Sample (1 Card)',
  potion_luck_15: 'Luck Potion (+15%)',
  card_common_random_1: 'Mystery Common Card',
  potion_brew_common: 'Luck Infusion (+12%)',
  potion_luck_20: 'Improved Luck Potion (+20%)',
  pack_mini_2: 'Mini Booster (2 Cards)',
  potion_luck_quick: 'Swift Luck Potion (+18%)',
  card_common_random_2: 'Mystery Commons Duo',
  potion_pack_bonus_1: 'Booster Potion (+1 Card)',
  potion_pack_tiny: 'Extra Potion (+1 Card)',
  potion_luck_25: 'Advanced Luck Potion (+25%)',
  card_common_random_3: 'Mystery Commons Trio',
  pack_standard_3: 'Standard Discovery Booster (3 Cards)',
  potion_luck_30: 'Strong Luck Potion (+30%)',
  potion_pack_plus1: 'Guaranteed Booster Potion (+1 Card)',
  potion_pack_quick: 'Express Booster Potion (+1 Card)',
  pack_standard_5: 'Classic Standard Booster (5 Cards)',
  potion_pack_plus1_b: 'Booster Reinforce Potion (+1 Card)',
  potion_luck_35: 'Great Luck Potion (+35%)',
  potion_luck_spark: 'Shining Spark Potion (+35%)',
  card_rare_random_1: 'Mystery Rare Card',
  pack_lucky_3: 'Compact Lucky Booster (3 Cards)',
  pack_standard_7: 'Standard Plus Booster (7 Cards)',
  potion_luck_40: 'Reinforced Luck Potion (+40%)',
  potion_luck_focus: 'Focused Potion (+45%)',
  potion_pack_plus2: 'Double Booster Potion (+2 Cards)',
  pack_lucky_5: 'Classic Lucky Booster (5 Cards)',
  pack_standard_10: 'Great Standard Booster (10 Cards)',
  potion_luck_50: 'Royal Luck Potion (+50%)',
  card_rare_random_2: 'Mystery Rare Cards Duo',
  pack_lucky_7: 'Lucky Booster Plus (7 Cards)',
  pack_halloween_5: 'Halloween Discovery Booster (5 Cards)',
  pack_ultra_3: 'Mini Ultra Booster (3 Cards)',
  card_rare_random_3: 'Mystery Rare Cards Trio',
  potion_luck_60: 'Mystic Potion (+60%)',
  card_epic_random_1: 'Mystery Epic Card',
  potion_pack_plus2_alt: 'Double Charge Potion (+2 Cards)',
  pack_lucky_10: 'Great Lucky Booster (10 Cards)',
  pack_standard_15: 'Standard Premium Pack (15 Cards)',
  pack_halloween_10: 'Exclusive Halloween Booster (10 Cards)',
  potion_pack_plus3: 'Mega Booster Potion (+3 Cards)',
  pack_ultra_5: 'Lucky Ultra Booster (5 Cards)',
  potion_luck_surge: 'Overcharge Potion (+70%)',
  potion_luck_75: 'Supreme Luck Potion (+75%)',
  card_rare_pack_5: '5 Guaranteed Rares Pack',
  pack_standard_20: 'Mega Standard Booster (20 Cards)',
  potion_luck_80: 'Arcane Potion (+80%)',
  daily_reset_potion: 'Time Sandglass (Draw Recharge)',
  card_epic_random_2: 'Mystery Epic Cards Duo',
  pack_halloween_lucky_10: 'Halloween x2 Luck Booster (10 Cards)',
  winstreak_shield: 'FLIPZ Streak Shield',
  pack_ultra_10: 'Great Ultra Booster (10 Cards)',
  joker_rare: '🃏 Rare Joker (Pick Any)',
  pack_lucky_20: 'Mega Lucky Booster (20 Cards)',
  card_epic_random_3: 'Mystery Epic Cards Trio',
  potion_pack_plus4: 'Giga Booster Potion (+4 Cards)',
  potion_luck_100: 'Divine Luck Potion (x2 Luck)',
  pack_standard_30: 'Giant Standard Pack (30 Cards)',
  card_legendary_random_1: 'Mystery Legendary Card',
  joker_rare_x2: '🃏 Double Rare Joker',
  pack_ultra_15: 'Ultra Prestige Pack (15 Cards)',
  pack_halloween_lucky_20: 'Mega Halloween x2 Booster (20 Cards)',
  potion_bundle_luck_5: 'Pack of 5 Luck Potions (+35%)',
  pack_standard_40: 'Standard Mammoth Pack (40 Cards)',
  pack_ultra_20: 'Mega Ultra Booster (20 Cards)',
  potion_pack_plus5: 'Titan Booster Potion (+5 Cards)',
  pack_lucky_25: 'Lucky Collector Pack (25 Cards)',
  winstreak_immortal: 'Phoenix Amulet (Streak)',
  pack_lucky_30: 'Giant Lucky Pack (30 Cards)',
  pack_halloween_ultra_10: 'Ultra Halloween Booster (10 Cards)',
  pack_bundle_tri_1: 'Trinity Pack Chest',
  joker_rare_trio: '🃏 Rare Jokers Trio',
  potion_luck_120: 'Ambrosia of Luck (x2.2 Luck)',
  card_legendary_random_2: 'Mystery Legendary Cards Duo',
  pack_standard_50: 'The Colossal Standard Chest (50 Cards!)',
  potion_luck_150: 'Astral Potion (x2.5 Luck)',
  joker_epic: '🃏 Epic Joker (Pick Any)',
  potion_pack_colossal: 'Colossal Potion (+8 Cards)',
  card_legendary_trio: 'Mystery Legendaries Trio',
  pack_halloween_50: 'The Halloween Chest (50 Cards!)',
  pack_lucky_50: 'The Colossal Lucky Chest (50 Cards x2)',
  pack_ultra_30: 'Mega Ultra Chest (30 Cards x5)',
  daily_double_pass: 'Solar Pass (Draw Recharges)',
  pack_bundle_master: 'Chest of Masters',
  card_legendary_quad: 'Quadruple Legendary Card',
  pack_halloween_lucky_50: 'The Halloween Chest x2 Luck (50 Cards)',
  pack_ultra_40: 'Imperial Ultra Chest (40 Cards x5)',
  joker_epic_x2: '🃏 Double Epic Joker',
  joker_event: '🃏 Event Joker (Halloween / Christmas)',
  joker_epic_trio: '🃏 Epic Jokers Trio',
  pack_ultra_50: '👑 The Supreme Ultra Chest (50 Cards x5!)',
  potion_godly_luck: '🌌 Elixir of the Gods (x3 Luck / +200%)',
  joker_legendary: '👑 Supreme Legendary Joker',
  pack_bundle_celestial: '🌟 Celestial Chest (100 Cards!)',
  joker_event_duo: '🎄 Event Jokers Duo',
  pack_bundle_ultimate_halloween: '🎃 The Ancestral Tomb (100 Cards + Joker)',
  joker_legendary_x2: '👑 Double Supreme Legendary Joker',
  relic_full_pantheon: '🔱 The Ultimate Pantheon Chest',
  relic_infinity_deck: '💎 The FLIPZ Infinity Artifact',
};

const ES_TITLES: Record<string, string> = {
  potion_luck_10: 'Poción de Suerte Menor (+10%)',
  pack_mini_1: 'Muestra de Booster (1 Carta)',
  potion_luck_15: 'Poción de Suerte (+15%)',
  card_common_random_1: 'Carta Común Misteriosa',
  potion_brew_common: 'Infusión de Suerte (+12%)',
  potion_luck_20: 'Poción de Suerte Mejorada (+20%)',
  pack_mini_2: 'Mini Booster (2 Cartas)',
  potion_luck_quick: 'Poción de Suerte Rápida (+18%)',
  card_common_random_2: 'Dúo de Comunes Misteriosas',
  potion_pack_bonus_1: 'Poción Booster (+1 Carta)',
  potion_pack_tiny: 'Poción Extra (+1 Carta)',
  potion_luck_25: 'Poción de Suerte Avanzada (+25%)',
  card_common_random_3: 'Trío de Comunes Misteriosas',
  pack_standard_3: 'Booster Estándar Descubrimiento (3 Cartas)',
  potion_luck_30: 'Poción de Suerte Fuerte (+30%)',
  potion_pack_plus1: 'Poción Booster Garantizada (+1 Carta)',
  potion_pack_quick: 'Poción Booster Exprés (+1 Carta)',
  pack_standard_5: 'Booster Estándar Clásico (5 Cartas)',
  potion_pack_plus1_b: 'Poción Refuerzo Booster (+1 Carta)',
  potion_luck_35: 'Gran Poción de Suerte (+35%)',
  potion_luck_spark: 'Poción Chispa Brillante (+35%)',
  card_rare_random_1: 'Carta Rara Misteriosa',
  pack_lucky_3: 'Booster Suertudo Compacto (3 Cartas)',
  pack_standard_7: 'Booster Estándar Plus (7 Cartas)',
  potion_luck_40: 'Poción de Suerte Reforzada (+40%)',
  potion_luck_focus: 'Poción Enfocada (+45%)',
  potion_pack_plus2: 'Poción Doble Booster (+2 Cartas)',
  pack_lucky_5: 'Booster Suertudo Clásico (5 Cartas)',
  pack_standard_10: 'Gran Booster Estándar (10 Cartas)',
  potion_luck_50: 'Poción Real de Suerte (+50%)',
  card_rare_random_2: 'Dúo de Cartas Raras Misteriosas',
  pack_lucky_7: 'Booster Suertudo Plus (7 Cartas)',
  pack_halloween_5: 'Booster Halloween Descubrimiento (5 Cartas)',
  pack_ultra_3: 'Mini Booster Ultra (3 Cartas)',
  card_rare_random_3: 'Trío de Cartas Raras Misteriosas',
  potion_luck_60: 'Poción Mística (+60%)',
  card_epic_random_1: 'Carta Épica Misteriosa',
  potion_pack_plus2_alt: 'Poción Doble Carga (+2 Cartas)',
  pack_lucky_10: 'Gran Booster Suertudo (10 Cartas)',
  pack_standard_15: 'Pack Estándar Premium (15 Cartas)',
  pack_halloween_10: 'Booster Halloween Exclusivo (10 Cartas)',
  potion_pack_plus3: 'Poción Mega Booster (+3 Cartas)',
  pack_ultra_5: 'Booster Ultra Suertudo (5 Cartas)',
  potion_luck_surge: 'Poción de Sobrecarga (+70%)',
  potion_luck_75: 'Poción Suprema de Suerte (+75%)',
  card_rare_pack_5: 'Sobre de 5 Raras Garantizadas',
  pack_standard_20: 'Mega Booster Estándar (20 Cartas)',
  potion_luck_80: 'Poción Arcana (+80%)',
  daily_reset_potion: 'Reloj de Arena Temporal (Recarga de Tirada)',
  card_epic_random_2: 'Dúo de Cartas Épicas Misteriosas',
  pack_halloween_lucky_10: 'Booster Halloween x2 Suerte (10 Cartas)',
  winstreak_shield: 'Escudo de Racha FLIPZ',
  pack_ultra_10: 'Gran Booster Ultra (10 Cartas)',
  joker_rare: '🃏 Comodín Raro (Elige el Tuyo)',
  pack_lucky_20: 'Mega Booster Suertudo (20 Cartas)',
  card_epic_random_3: 'Trío de Cartas Épicas Misteriosas',
  potion_pack_plus4: 'Poción Giga Booster (+4 Cartas)',
  potion_luck_100: 'Poción Divina de Suerte (x2 Suerte)',
  pack_standard_30: 'Pack Gigante Estándar (30 Cartas)',
  card_legendary_random_1: 'Carta Legendaria Misteriosa',
  joker_rare_x2: '🃏 Comodín Raro Doble',
  pack_ultra_15: 'Pack Ultra Prestigio (15 Cartas)',
  pack_halloween_lucky_20: 'Mega Booster Halloween x2 (20 Cartas)',
  potion_bundle_luck_5: 'Pack de 5 Pociones de Suerte (+35%)',
  pack_standard_40: 'Pack Mastodonte Estándar (40 Cartas)',
  pack_ultra_20: 'Mega Booster Ultra (20 Cartas)',
  potion_pack_plus5: 'Poción Titán de Booster (+5 Cartas)',
  pack_lucky_25: 'Pack Coleccionista Suertudo (25 Cartas)',
  winstreak_immortal: 'Amuleto del Fénix (Racha)',
  pack_lucky_30: 'Pack Gigante Suertudo (30 Cartas)',
  pack_halloween_ultra_10: 'Booster Halloween Ultra (10 Cartas)',
  pack_bundle_tri_1: 'Cofre Tríada de Packs',
  joker_rare_trio: '🃏 Trío de Comodines Raros',
  potion_luck_120: 'Ambrosía de Suerte (x2.2 Suerte)',
  card_legendary_random_2: 'Dúo de Cartas Legendarias Misteriosas',
  pack_standard_50: 'El Cofre Colosal Estándar (¡50 Cartas!)',
  potion_luck_150: 'Poción Astral (x2.5 Suerte)',
  joker_epic: '🃏 Comodín Épico (Elige el Tuyo)',
  potion_pack_colossal: 'Poción Colosal (+8 Cartas)',
  card_legendary_trio: 'Trío de Legendarias Misteriosas',
  pack_halloween_50: 'El Cofre de Halloween (¡50 Cartas!)',
  pack_lucky_50: 'El Cofre Colosal Suertudo (50 Cartas x2)',
  pack_ultra_30: 'Mega Cofre Ultra (30 Cartas x5)',
  daily_double_pass: 'Pase Solar (Recargas de Tirada)',
  pack_bundle_master: 'Cofre de los Maestros',
  card_legendary_quad: 'Carta Legendaria Cuádruple',
  pack_halloween_lucky_50: 'El Cofre de Halloween x2 Suerte (50 Cartas)',
  pack_ultra_40: 'Cofre Ultra Imperial (40 Cartas x5)',
  joker_epic_x2: '🃏 Comodín Épico Doble',
  joker_event: '🃏 Comodín de Evento (Halloween / Navidad)',
  joker_epic_trio: '🃏 Trío de Comodines Épicos',
  pack_ultra_50: '👑 El Cofre Supremo Ultra (¡50 Cartas x5!)',
  potion_godly_luck: '🌌 El Elixir de los Dioses (x3 Suerte / +200%)',
  joker_legendary: '👑 Comodín Legendario Supremo',
  pack_bundle_celestial: '🌟 Cofre Celestial (¡100 Cartas!)',
  joker_event_duo: '🎄 Dúo de Comodines de Evento',
  pack_bundle_ultimate_halloween: '🎃 La Tumba Ancestral (100 Cartas + Comodín)',
  joker_legendary_x2: '👑 Comodín Legendario Supremo Doble',
  relic_full_pantheon: '🔱 El Cofre Panteón Definitivo',
  relic_infinity_deck: '💎 El Artefacto de Infinidad FLIPZ',
};

export const catalogTitle = (item: ShopCatalogItem, lang: string): string => {
  if (lang.startsWith('en')) return EN_TITLES[item.id] ?? item.title;
  if (lang.startsWith('es')) return ES_TITLES[item.id] ?? item.title;
  return item.title;
};

export const catalogDescription = (
  item: ShopCatalogItem,
  lang: string,
  t: TFunction,
): string => {
  if (!lang.startsWith('en') && !lang.startsWith('es')) return item.description;

  const reward = item.reward;
  const rarity = (value: string, count = 1) => t(`rarity.${value}`, { count }).toLowerCase();

  if (reward.potions?.length) {
    const potion = reward.potions[0];
    if (potion.type === 'boost_luck') {
      const percent = Math.round(((potion.multiplier ?? 1) - 1) * 100);
      return t('catalog.luck', { percent, hours: potion.durationHours });
    }
    return t('catalog.packBonus', { count: potion.bonus ?? 1, hours: potion.durationHours });
  }

  if (reward.packs?.length) {
    if (item.type === 'bundle') {
      const cards = reward.packs.reduce((sum, pack) => sum + pack.cardCount, 0);
      return t('catalog.bundle', { cards, count: reward.packs.length });
    }
    const pack = reward.packs[0];
    const key =
      pack.type === 'lucky'
        ? 'luckyPack'
        : pack.type === 'ultra'
          ? 'ultraPack'
          : pack.type === 'halloween'
            ? 'halloweenPack'
            : 'standardPack';
    return t(`catalog.${key}`, { count: pack.cardCount });
  }

  if (reward.cards?.length) {
    const card = reward.cards[0];
    return t('catalog.cards', { count: card.count, rarity: rarity(card.rarity, card.count) });
  }

  if (reward.jokers?.length) {
    const joker = reward.jokers[0];
    return t('catalog.joker', { count: joker.count, rarity: rarity(joker.rarity, joker.count) });
  }

  if (reward.dailyRecharges) return t('catalog.recharge', { count: reward.dailyRecharges });
  if (reward.streakShields) return t('catalog.shield', { count: reward.streakShields });

  return item.description;
};

const PACK_PATTERNS: Array<{ pattern: RegExp; key: string; count?: boolean; rank?: boolean }> = [
  { pattern: /^Échantillon 1 Carte$/, key: 'sample1' },
  { pattern: /^Mini Booster \((\d+) Cartes?\)$/, key: 'miniBooster', count: true },
  { pattern: /^Mini Booster (\d+) Cartes?$/, key: 'miniBooster', count: true },
  { pattern: /^Booster Standard \((\d+) cartes?\)$/, key: 'standardBooster', count: true },
  { pattern: /^Pack Standard \((\d+) cartes?\)$/, key: 'standardPack', count: true },
  { pattern: /^Booster Chanceux$/, key: 'luckyBooster' },
  { pattern: /^Pack Chanceux \((\d+) cartes?\)$/, key: 'luckyPack', count: true },
  { pattern: /^Pack Ultra Rang (\d+)$/, key: 'ultraRank', rank: true },
  { pattern: /^Pack Ultra \((\d+) cartes?\)$/, key: 'ultraPack', count: true },
  { pattern: /^Pack Ultra$/, key: 'ultra' },
  { pattern: /^Coffre Suprême$/, key: 'supremeChest' },
  { pattern: /^Booster Halloween x2[^()]*\((\d+) cartes?\)$/, key: 'halloweenLuckyBooster', count: true },
  { pattern: /^Booster Halloween[^()]*\((\d+) cartes?\)$/, key: 'halloweenBooster', count: true },
  { pattern: /^Coffre Halloween x2[^()]*\((\d+) cartes?\)$/, key: 'halloweenLuckyChest', count: true },
  { pattern: /^Coffre Halloween[^()]*\((\d+) cartes?\)$/, key: 'halloweenChest', count: true },
  { pattern: /^Coffre Standard \((\d+) cartes?\)$/, key: 'standardChest', count: true },
  { pattern: /^Coffre Chanceux \((\d+) cartes?\)$/, key: 'luckyChest', count: true },
  { pattern: /^Coffre Suprême Ultra \((\d+) cartes?\)$/, key: 'supremeUltraChest', count: true },
  { pattern: /^Coffre Ultra \((\d+) cartes?\)$/, key: 'ultraChest', count: true },
  { pattern: /^Booster de Noël Chanceux$/, key: 'noelLucky' },
  { pattern: /^Booster de Noël Super Chanceux$/, key: 'noelSuperLucky' },
  { pattern: /^Double Booster de Noël \((\d+) cartes?\)$/, key: 'noelDouble', count: true },
  { pattern: /^Super Booster de Noël \((\d+) cartes?\)$/, key: 'noelSuper', count: true },
  { pattern: /^Méga Booster de Noël \((\d+) cartes?\)$/, key: 'noelMega', count: true },
  { pattern: /^Booster Veille de Noël \((\d+) cartes?\)$/, key: 'noelEve', count: true },
  { pattern: /^Booster de Noël Légendaire \((\d+) cartes?\)$/, key: 'noelLegendary', count: true },
  { pattern: /^Pack Noël Épique \((\d+) cartes?\)$/, key: 'noelEpic', count: true },
  { pattern: /^Pack Noël Rare \((\d+) cartes?\)$/, key: 'noelRare', count: true },
  { pattern: /^Booster de Noël$/, key: 'noel' },
];

export const localizePackName = (name: string, t: TFunction): string => {
  if (!name) return name;
  for (const { pattern, key, count, rank } of PACK_PATTERNS) {
    const match = name.match(pattern);
    if (!match) continue;
    if (count) return t(`packNames.${key}`, { count: Number(match[1]) });
    if (rank) return t(`packNames.${key}`, { rank: match[1] });
    return t(`packNames.${key}`);
  }
  return name;
};

export const localizePotionName = (name: string, t: TFunction): string => {
  if (!name) return name;
  if (/Élixir des Dieux/i.test(name)) return t('inventory.potionElixir');
  const percent = name.match(/\(\+\s*(\d+)\s*%\)/);
  if (percent) return t('inventory.potionLuckPct', { percent: percent[1] });
  const bonusCards = name.match(/\(\+\s*(\d+)\s*cartes?\)/i);
  if (bonusCards) return t('inventory.potionAbundanceCards', { count: Number(bonusCards[1]) });
  if (/Abondance.*x\s*([\d.]+)/i.test(name)) {
    const multiplier = name.match(/Abondance.*x\s*([\d.]+)/i);
    return t('inventory.potionAbundanceMultiplier', { multiplier: multiplier?.[1] ?? '2' });
  }
  const multiplier = name.match(/\(x\s*([\d.]+)/i);
  if (multiplier) {
    if (/Noël/i.test(name)) return t('inventory.potionChristmasLuck');
    return t('inventory.potionLuck', { multiplier: multiplier[1] });
  }
  if (/Noël/i.test(name)) return t('inventory.potionChristmasLuck');
  if (/Boost Pack/i.test(name)) return t('inventory.potionBoostPack');
  if (/Mystique/i.test(name)) return t('inventory.potionMystic');
  return name;
};

const CHRISTMAS_MESSAGES: Record<string, string> = {
  "🎄 Joyeux 1er Décembre ! Le Calendrier de l'Avent FLIPZ est ouvert !": 'christmasMessage.day1',
  '✨ Booster de Noël Chanceux pour ce 2ème jour !': 'christmasMessage.day2',
  '🎄 Cadeau du 3 Décembre : Double Booster de Noël (10 cartes) !': 'christmasMessage.day3',
  '✨ Veille de Noël ! Un booster exceptionnel !': 'christmasMessage.day24',
  "🎅 Joyeux Noël ! Merci d'avoir joué chaque jour avec FLIPZ !": 'christmasMessage.day25',
};

export const localizeChristmasMessage = (message: string | undefined, t: TFunction): string | undefined => {
  if (!message) return message;
  const key = CHRISTMAS_MESSAGES[message];
  if (key) return t(key);

  const lucky = message.match(/^✨ Booster de Noël Chanceux pour ce (\d+)(?:er|ème) jour !$/);
  if (lucky) return t('christmasMessage.luckyDay', { day: lucky[1] });
  const superLucky = message.match(/^🔥 Booster Super Chanceux pour ce (\d+)(?:er|ème) jour !$/);
  if (superLucky) return t('christmasMessage.superLuckyDay', { day: superLucky[1] });
  const ultraLucky = message.match(/^🌟 Booster Ultra Chanceux pour ce (\d+)(?:er|ème) jour !$/);
  if (ultraLucky) return t('christmasMessage.ultraLuckyDay', { day: ultraLucky[1] });

  return message;
};

export const isFrenchCatalogLang = (lang: string): boolean => !lang.startsWith('en') && !lang.startsWith('es');

const EVENT_NAMES: Record<string, string> = {
  'Événement Communautaire de Noël': 'communityEvent.eventName',
};

const EVENT_DESCRIPTIONS: Record<string, string> = {
  'Célébrons Noël ensemble ! Chaque téléchargement rapproche la communauté de récompenses festives exclusives.':
    'communityEvent.eventDesc',
};

const MILESTONE_REWARDS: Record<string, string> = {
  'noel-milestone-1': 'communityEvent.rewardTier1',
  'noel-milestone-2': 'communityEvent.rewardTier2',
  'noel-milestone-3': 'communityEvent.rewardTier3',
  'noel-milestone-4': 'communityEvent.rewardTier4',
  'noel-milestone-5': 'communityEvent.rewardTier5',
};

export const localizeEventName = (name: string, t: TFunction): string =>
  name && EVENT_NAMES[name] ? t(EVENT_NAMES[name]) : name;

export const localizeEventDescription = (description: string, t: TFunction): string =>
  description && EVENT_DESCRIPTIONS[description] ? t(EVENT_DESCRIPTIONS[description]) : description;

export const localizeMilestoneTitle = (title: string, t: TFunction): string => {
  const match = title?.match(/^Palier\s+(\d+)$/);
  if (match) return t('communityEvent.milestone', { n: match[1] });
  return title;
};

export const localizeMilestoneReward = (id: string, reward: string, t: TFunction): string => {
  const key = MILESTONE_REWARDS[id];
  if (key) return t(key);
  const pack = localizePackName(reward, t);
  return pack !== reward ? pack : localizePotionName(reward, t);
};

export type { CatalogLang };
