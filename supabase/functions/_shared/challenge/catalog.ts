export type ChallengePackType = 'standard' | 'lucky' | 'ultra' | 'halloween';
export type ChallengeCardRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type ChallengeJokerRarity = 'rare' | 'epic' | 'legendary' | 'event';
export type ShopItemType = 'potion' | 'pack' | 'card_random' | 'joker_pick' | 'daily_reset' | 'winstreak_shield' | 'bundle';

export interface ChallengePackReward { type: ChallengePackType; name: string; cardCount: number; lucky?: boolean; ultra?: boolean } // halloween odds: lucky = x2 chance table, ultra = x5 chance table
export interface ChallengePotionReward { type: 'boost_luck' | 'boost_pack'; name: string; multiplier?: number; bonus?: number; durationHours: number }
export interface ChallengeCardReward { rarity: ChallengeCardRarity | 'event'; count: number } // random card(s) of that rarity added to the collection
export interface ChallengeJokerReward { rarity: ChallengeJokerRarity; count: number } // the player PICKS that many cards of that rarity
export interface ChallengeReward {
  packs?: ChallengePackReward[];
  potions?: ChallengePotionReward[];
  cards?: ChallengeCardReward[];
  jokers?: ChallengeJokerReward[];
  dailyRecharges?: 1 | 2; // hourly-card recharges: the hourly card has a reserve of max 2 cards, so 1 = one card ready now, 2 = reserve filled
  streakShields?: number; // each shield saves the daily streak once when it would break
}
export interface ShopCatalogItem {
  id: string;
  title: string;
  description: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  price: number;
  type: ShopItemType;
  requiresHalloween?: boolean;
  reward: ChallengeReward;
  imageUrl?: string; // filled client-side from admin uploads
}
export const MARKET_CYCLE_DURATION_MS = 5 * 60 * 1000;
export const MARKET_SLOTS = 12;

// Barème : 1 partie du Défi rapporte ~6 000 éclats en moyenne.
// T1 ≈ 2 parties, T2 ≈ 10, T3 ≈ 50, T4 ≈ 150, T5 ≈ 400, T6 ≈ 1 000.
// Le marché est volontairement cher pour rester un bonus mineur du mini-jeu.
export const MINIGAME_SHOP_CATALOG: ShopCatalogItem[] = [
  {
    "id": "potion_luck_10",
    "title": "Potion de Chance Mineure (+10%)",
    "description": "+10 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "common",
    "tier": 1,
    "price": 10000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 1.1,
          "name": "Potion de Chance Mineure (+10%)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "pack_mini_1",
    "title": "Échantillon Booster (1 Carte)",
    "description": "Pack de 1 carte à ouvrir dans ton inventaire",
    "rarity": "common",
    "tier": 1,
    "price": 10500,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "standard",
          "name": "Échantillon 1 Carte",
          "cardCount": 1
        }
      ]
    }
  },
  {
    "id": "potion_luck_15",
    "title": "Potion de Chance (+15%)",
    "description": "+15 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "common",
    "tier": 1,
    "price": 11500,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 1.15,
          "name": "Potion de Chance (+15%)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "card_common_random_1",
    "title": "Carte Commune Mystère",
    "description": "1 carte commune garantie ajoutée directement à votre collection",
    "rarity": "common",
    "tier": 1,
    "price": 12000,
    "type": "card_random",
    "reward": {
      "cards": [
        {
          "rarity": "common",
          "count": 1
        }
      ]
    }
  },
  {
    "id": "potion_brew_common",
    "title": "Infusion de Chance (+12%)",
    "description": "+12 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "common",
    "tier": 1,
    "price": 13500,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 1.12,
          "name": "Infusion de Chance (+12%)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "potion_luck_20",
    "title": "Potion de Chance Améliorée (+20%)",
    "description": "+20 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "common",
    "tier": 1,
    "price": 14500,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 1.2,
          "name": "Potion de Chance Améliorée (+20%)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "pack_mini_2",
    "title": "Mini Booster (2 Cartes)",
    "description": "Pack de 2 cartes à ouvrir dans votre inventaire",
    "rarity": "common",
    "tier": 1,
    "price": 16500,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "standard",
          "name": "Mini Booster 2 Cartes",
          "cardCount": 2
        }
      ]
    }
  },
  {
    "id": "potion_luck_quick",
    "title": "Potion de Chance Rapide (+18%)",
    "description": "+18 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "common",
    "tier": 1,
    "price": 13000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 1.18,
          "name": "Potion de Chance Rapide (+18%)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "card_common_random_2",
    "title": "Duo de Communes Mystères",
    "description": "2 cartes communes garanties ajoutées à votre collection",
    "rarity": "common",
    "tier": 1,
    "price": 15000,
    "type": "card_random",
    "reward": {
      "cards": [
        {
          "rarity": "common",
          "count": 2
        }
      ]
    }
  },
  {
    "id": "potion_pack_bonus_1",
    "title": "Potion Booster (+1 Carte)",
    "description": "+1 carte par pack pendant 1 h",
    "rarity": "common",
    "tier": 1,
    "price": 15500,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_pack",
          "bonus": 1,
          "name": "Potion Booster (+1 Carte)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "potion_pack_tiny",
    "title": "Potion Supplément (+1 Carte)",
    "description": "+1 carte par pack pendant 1 h",
    "rarity": "common",
    "tier": 1,
    "price": 17000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_pack",
          "bonus": 1,
          "name": "Potion Supplément (+1 Carte)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "potion_luck_25",
    "title": "Potion de Chance Avancée (+25%)",
    "description": "+25 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "common",
    "tier": 1,
    "price": 18000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 1.25,
          "name": "Potion de Chance Avancée (+25%)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "card_common_random_3",
    "title": "Trio de Communes Mystères",
    "description": "3 cartes communes aléatoires ajoutées à votre collection",
    "rarity": "common",
    "tier": 1,
    "price": 18500,
    "type": "card_random",
    "reward": {
      "cards": [
        {
          "rarity": "common",
          "count": 3
        }
      ]
    }
  },
  {
    "id": "pack_standard_3",
    "title": "Booster Standard Découverte (3 Cartes)",
    "description": "Booster de base de 3 cartes prêt à ouvrir",
    "rarity": "common",
    "tier": 1,
    "price": 19500,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "standard",
          "name": "Booster Standard (3 cartes)",
          "cardCount": 3
        }
      ]
    }
  },
  {
    "id": "potion_luck_30",
    "title": "Potion de Chance Forte (+30%)",
    "description": "+30 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "common",
    "tier": 1,
    "price": 20000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 1.3,
          "name": "Potion de Chance Forte (+30%)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "potion_pack_plus1",
    "title": "Potion Booster Garantie (+1 Carte)",
    "description": "+1 carte par pack pendant 1 h",
    "rarity": "rare",
    "tier": 2,
    "price": 50000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_pack",
          "bonus": 1,
          "name": "Potion Booster Garantie (+1 Carte)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "potion_pack_quick",
    "title": "Potion Booster Express (+1 Carte)",
    "description": "+1 carte par pack pendant 1 h",
    "rarity": "rare",
    "tier": 2,
    "price": 52000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_pack",
          "bonus": 1,
          "name": "Potion Booster Express (+1 Carte)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "pack_standard_5",
    "title": "Booster Standard Classique (5 Cartes)",
    "description": "Le format classique de 5 cartes prêt à être ouvert",
    "rarity": "rare",
    "tier": 2,
    "price": 53000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "standard",
          "name": "Pack Standard (5 cartes)",
          "cardCount": 5
        }
      ]
    }
  },
  {
    "id": "potion_pack_plus1_b",
    "title": "Potion Renfort Booster (+1 Carte)",
    "description": "+1 carte par pack pendant 1 h",
    "rarity": "rare",
    "tier": 2,
    "price": 55000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_pack",
          "bonus": 1,
          "name": "Potion Renfort Booster (+1 Carte)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "potion_luck_35",
    "title": "Grande Potion de Chance (+35%)",
    "description": "+35 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "rare",
    "tier": 2,
    "price": 56000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 1.35,
          "name": "Grande Potion de Chance (+35%)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "potion_luck_spark",
    "title": "Potion Étincelle Lumineuse (+35%)",
    "description": "+35 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "rare",
    "tier": 2,
    "price": 58000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 1.35,
          "name": "Potion Étincelle Lumineuse (+35%)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "card_rare_random_1",
    "title": "Carte Rare Mystère",
    "description": "1 carte de rareté Rare garantie ajoutée à votre collection",
    "rarity": "rare",
    "tier": 2,
    "price": 59000,
    "type": "card_random",
    "reward": {
      "cards": [
        {
          "rarity": "rare",
          "count": 1
        }
      ]
    }
  },
  {
    "id": "pack_lucky_3",
    "title": "Booster Chanceux Compact (3 Cartes)",
    "description": "Pack de 3 cartes avec chances de rareté doublées (x2)",
    "rarity": "rare",
    "tier": 2,
    "price": 61000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "lucky",
          "name": "Pack Chanceux (3 cartes)",
          "cardCount": 3
        }
      ]
    }
  },
  {
    "id": "pack_standard_7",
    "title": "Booster Standard Plus (7 Cartes)",
    "description": "Pack étendu de 7 cartes pour enrichir votre album",
    "rarity": "rare",
    "tier": 2,
    "price": 63000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "standard",
          "name": "Booster Standard (7 cartes)",
          "cardCount": 7
        }
      ]
    }
  },
  {
    "id": "potion_luck_40",
    "title": "Potion de Chance Renforcée (+40%)",
    "description": "+40 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "rare",
    "tier": 2,
    "price": 64000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 1.4,
          "name": "Potion de Chance Renforcée (+40%)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "potion_luck_focus",
    "title": "Potion Focalisée (+45%)",
    "description": "+45 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "rare",
    "tier": 2,
    "price": 66000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 1.45,
          "name": "Potion Focalisée (+45%)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "potion_pack_plus2",
    "title": "Potion Double Booster (+2 Cartes)",
    "description": "+2 cartes par pack pendant 1 h",
    "rarity": "rare",
    "tier": 2,
    "price": 67000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_pack",
          "bonus": 2,
          "name": "Potion Double Booster (+2 Cartes)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "pack_lucky_5",
    "title": "Booster Chanceux Classique (5 Cartes)",
    "description": "5 cartes avec taux Épique et Légendaire multipliés par 2",
    "rarity": "rare",
    "tier": 2,
    "price": 69000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "lucky",
          "name": "Pack Chanceux (5 cartes)",
          "cardCount": 5
        }
      ]
    }
  },
  {
    "id": "pack_standard_10",
    "title": "Grand Booster Standard (10 Cartes)",
    "description": "10 cartes standards prêtes pour de multiples tirages",
    "rarity": "rare",
    "tier": 2,
    "price": 71000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "standard",
          "name": "Pack Standard (10 cartes)",
          "cardCount": 10
        }
      ]
    }
  },
  {
    "id": "potion_luck_50",
    "title": "Potion Royale de Chance (+50%)",
    "description": "+50 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "rare",
    "tier": 2,
    "price": 72000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 1.5,
          "name": "Potion Royale de Chance (+50%)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "card_rare_random_2",
    "title": "Duo de Cartes Rares Mystères",
    "description": "2 cartes Rares garanties pour compléter votre classeur",
    "rarity": "rare",
    "tier": 2,
    "price": 74000,
    "type": "card_random",
    "reward": {
      "cards": [
        {
          "rarity": "rare",
          "count": 2
        }
      ]
    }
  },
  {
    "id": "pack_lucky_7",
    "title": "Booster Chanceux Plus (7 Cartes)",
    "description": "7 cartes avec probabilités x2 pour les cartes rares",
    "rarity": "rare",
    "tier": 2,
    "price": 75000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "lucky",
          "name": "Pack Chanceux (7 cartes)",
          "cardCount": 7
        }
      ]
    }
  },
  {
    "id": "pack_halloween_5",
    "title": "Booster Halloween Découverte (5 Cartes)",
    "description": "5 cartes exclusives issues de l'événement Halloween",
    "rarity": "rare",
    "tier": 2,
    "price": 77000,
    "type": "pack",
    "requiresHalloween": true,
    "reward": {
      "packs": [
        {
          "type": "halloween",
          "name": "Booster Halloween (5 cartes)",
          "cardCount": 5
        }
      ]
    }
  },
  {
    "id": "pack_ultra_3",
    "title": "Mini Booster Ultra (3 Cartes)",
    "description": "3 cartes avec taux x5 pour Épiques et Légendaires",
    "rarity": "rare",
    "tier": 2,
    "price": 78000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "ultra",
          "name": "Mini Pack Ultra (3 cartes)",
          "cardCount": 3
        }
      ]
    }
  },
  {
    "id": "card_rare_random_3",
    "title": "Trio de Cartes Rares Mystères",
    "description": "3 cartes Rares garanties ajoutées à votre collection",
    "rarity": "rare",
    "tier": 2,
    "price": 80000,
    "type": "card_random",
    "reward": {
      "cards": [
        {
          "rarity": "rare",
          "count": 3
        }
      ]
    }
  },
  {
    "id": "potion_luck_60",
    "title": "Potion Mystique (+60%)",
    "description": "+60 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "epic",
    "tier": 3,
    "price": 250000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 1.6,
          "name": "Potion Mystique (+60%)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "card_epic_random_1",
    "title": "Carte Épique Mystère",
    "description": "1 carte Épique garantie ajoutée directement à votre collection",
    "rarity": "epic",
    "tier": 3,
    "price": 260000,
    "type": "card_random",
    "reward": {
      "cards": [
        {
          "rarity": "epic",
          "count": 1
        }
      ]
    }
  },
  {
    "id": "potion_pack_plus2_alt",
    "title": "Potion Double Charge (+2 Cartes)",
    "description": "+2 cartes par pack pendant 1 h",
    "rarity": "epic",
    "tier": 3,
    "price": 265000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_pack",
          "bonus": 2,
          "name": "Potion Double Charge (+2 Cartes)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "pack_lucky_10",
    "title": "Grand Booster Chanceux (10 Cartes)",
    "description": "10 cartes avec chances de rareté doublées (x2)",
    "rarity": "epic",
    "tier": 3,
    "price": 275000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "lucky",
          "name": "Pack Chanceux (10 cartes)",
          "cardCount": 10
        }
      ]
    }
  },
  {
    "id": "pack_standard_15",
    "title": "Pack Standard Premium (15 Cartes)",
    "description": "15 cartes standards pour un tirage volumineux",
    "rarity": "epic",
    "tier": 3,
    "price": 280000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "standard",
          "name": "Pack Standard (15 cartes)",
          "cardCount": 15
        }
      ]
    }
  },
  {
    "id": "pack_halloween_10",
    "title": "Booster Halloween Exclusif (10 Cartes)",
    "description": "10 cartes thématiques exclusives de l'événement Halloween",
    "rarity": "epic",
    "tier": 3,
    "price": 290000,
    "type": "pack",
    "requiresHalloween": true,
    "reward": {
      "packs": [
        {
          "type": "halloween",
          "name": "Booster Halloween (10 cartes)",
          "cardCount": 10
        }
      ]
    }
  },
  {
    "id": "potion_pack_plus3",
    "title": "Potion Méga Booster (+3 Cartes)",
    "description": "+3 cartes par pack pendant 1 h",
    "rarity": "epic",
    "tier": 3,
    "price": 295000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_pack",
          "bonus": 3,
          "name": "Potion Méga Booster (+3 Cartes)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "pack_ultra_5",
    "title": "Booster Ultra Chanceux (5 Cartes)",
    "description": "5 cartes avec chances x5 d'obtenir Épique ou Légendaire",
    "rarity": "epic",
    "tier": 3,
    "price": 305000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "ultra",
          "name": "Pack Ultra (5 cartes)",
          "cardCount": 5
        }
      ]
    }
  },
  {
    "id": "potion_luck_surge",
    "title": "Potion de Surtension (+70%)",
    "description": "+70 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "epic",
    "tier": 3,
    "price": 315000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 1.7,
          "name": "Potion de Surtension (+70%)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "potion_luck_75",
    "title": "Potion Suprême de Chance (+75%)",
    "description": "+75 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "epic",
    "tier": 3,
    "price": 320000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 1.75,
          "name": "Potion Suprême de Chance (+75%)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "card_rare_pack_5",
    "title": "Pochette 5 Rares Garanties",
    "description": "Lot direct de 5 cartes Rares distribuées dans votre collection",
    "rarity": "epic",
    "tier": 3,
    "price": 330000,
    "type": "card_random",
    "reward": {
      "cards": [
        {
          "rarity": "rare",
          "count": 5
        }
      ]
    }
  },
  {
    "id": "pack_standard_20",
    "title": "Méga Booster Standard (20 Cartes)",
    "description": "20 cartes prêtes à l'ouverture dans votre inventaire",
    "rarity": "epic",
    "tier": 3,
    "price": 335000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "standard",
          "name": "Pack Standard (20 cartes)",
          "cardCount": 20
        }
      ]
    }
  },
  {
    "id": "potion_luck_80",
    "title": "Potion Arcanique (+80%)",
    "description": "+80 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "epic",
    "tier": 3,
    "price": 345000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 1.8,
          "name": "Potion Arcanique (+80%)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "daily_reset_potion",
    "title": "Sablier Temporel (Recharge Tirage)",
    "description": "1 carte de l'heure disponible immédiatement",
    "rarity": "epic",
    "tier": 3,
    "price": 355000,
    "type": "daily_reset",
    "reward": {
      "dailyRecharges": 1
    }
  },
  {
    "id": "card_epic_random_2",
    "title": "Duo de Cartes Épiques Mystères",
    "description": "2 cartes Épiques garanties ajoutées à votre collection",
    "rarity": "epic",
    "tier": 3,
    "price": 360000,
    "type": "card_random",
    "reward": {
      "cards": [
        {
          "rarity": "epic",
          "count": 2
        }
      ]
    }
  },
  {
    "id": "pack_halloween_lucky_10",
    "title": "Booster Halloween x2 Chance (10 Cartes)",
    "description": "10 cartes Halloween avec probabilités doublées",
    "rarity": "epic",
    "tier": 3,
    "price": 370000,
    "type": "pack",
    "requiresHalloween": true,
    "reward": {
      "packs": [
        {
          "type": "halloween",
          "name": "Booster Halloween x2 (10 cartes)",
          "cardCount": 10,
          "lucky": true
        }
      ]
    }
  },
  {
    "id": "winstreak_shield",
    "title": "Bouclier de Série FLIPZ",
    "description": "Protège ta série quotidienne une fois si tu oublies un jour",
    "rarity": "epic",
    "tier": 3,
    "price": 375000,
    "type": "winstreak_shield",
    "reward": {
      "streakShields": 1
    }
  },
  {
    "id": "pack_ultra_10",
    "title": "Grand Booster Ultra (10 Cartes)",
    "description": "10 cartes avec chances x5 d'obtenir les plus belles raretés",
    "rarity": "epic",
    "tier": 3,
    "price": 385000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "ultra",
          "name": "Pack Ultra (10 cartes)",
          "cardCount": 10
        }
      ]
    }
  },
  {
    "id": "joker_rare",
    "title": "🃏 Joker Rare (Choix au Choix)",
    "description": "Choisissez n'importe quelle Carte Rare du jeu pour votre collection !",
    "rarity": "epic",
    "tier": 3,
    "price": 390000,
    "type": "joker_pick",
    "reward": {
      "jokers": [
        {
          "rarity": "rare",
          "count": 1
        }
      ]
    }
  },
  {
    "id": "pack_lucky_20",
    "title": "Méga Booster Chanceux (20 Cartes)",
    "description": "20 cartes avec taux de rareté x2",
    "rarity": "epic",
    "tier": 3,
    "price": 400000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "lucky",
          "name": "Pack Chanceux (20 cartes)",
          "cardCount": 20
        }
      ]
    }
  },
  {
    "id": "card_epic_random_3",
    "title": "Trio de Cartes Épiques Mystères",
    "description": "3 cartes Épiques garanties ajoutées à votre collection",
    "rarity": "legendary",
    "tier": 4,
    "price": 800000,
    "type": "card_random",
    "reward": {
      "cards": [
        {
          "rarity": "epic",
          "count": 3
        }
      ]
    }
  },
  {
    "id": "potion_pack_plus4",
    "title": "Potion Giga Booster (+4 Cartes)",
    "description": "+4 cartes par pack pendant 1 h",
    "rarity": "legendary",
    "tier": 4,
    "price": 820000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_pack",
          "bonus": 4,
          "name": "Potion Giga Booster (+4 Cartes)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "potion_luck_100",
    "title": "Potion Divine de Chance (x2 Chance)",
    "description": "+100 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "legendary",
    "tier": 4,
    "price": 840000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 2,
          "name": "Potion Divine de Chance (x2 Chance)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "pack_standard_30",
    "title": "Pack Géant Standard (30 Cartes)",
    "description": "30 cartes standards prêtes dans votre inventaire",
    "rarity": "legendary",
    "tier": 4,
    "price": 860000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "standard",
          "name": "Pack Standard (30 cartes)",
          "cardCount": 30
        }
      ]
    }
  },
  {
    "id": "card_legendary_random_1",
    "title": "Carte Légendaire Mystère",
    "description": "1 carte Légendaire garantie directement dans votre collection !",
    "rarity": "legendary",
    "tier": 4,
    "price": 880000,
    "type": "card_random",
    "reward": {
      "cards": [
        {
          "rarity": "legendary",
          "count": 1
        }
      ]
    }
  },
  {
    "id": "joker_rare_x2",
    "title": "🃏 Double Joker Rare",
    "description": "Choisissez 2 Cartes Rares au choix dans tout le catalogue",
    "rarity": "legendary",
    "tier": 4,
    "price": 910000,
    "type": "joker_pick",
    "reward": {
      "jokers": [
        {
          "rarity": "rare",
          "count": 2
        }
      ]
    }
  },
  {
    "id": "pack_ultra_15",
    "title": "Pack Ultra Prestige (15 Cartes)",
    "description": "15 cartes de haute volée avec chances x5",
    "rarity": "legendary",
    "tier": 4,
    "price": 930000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "ultra",
          "name": "Pack Ultra (15 cartes)",
          "cardCount": 15
        }
      ]
    }
  },
  {
    "id": "pack_halloween_lucky_20",
    "title": "Méga Booster Halloween x2 (20 Cartes)",
    "description": "20 cartes exclusives d'Halloween avec taux x2",
    "rarity": "legendary",
    "tier": 4,
    "price": 950000,
    "type": "pack",
    "requiresHalloween": true,
    "reward": {
      "packs": [
        {
          "type": "halloween",
          "name": "Booster Halloween x2 (20 cartes)",
          "cardCount": 20,
          "lucky": true
        }
      ]
    }
  },
  {
    "id": "potion_bundle_luck_5",
    "title": "Pack de 5 Potions de Chance (+35%)",
    "description": "5 potions : +35 % de chance de rareté supérieure pendant 1 h sur tes packs chacune",
    "rarity": "legendary",
    "tier": 4,
    "price": 970000,
    "type": "bundle",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 1.35,
          "name": "Grande Potion de Chance (+35%)",
          "durationHours": 1
        },
        {
          "type": "boost_luck",
          "multiplier": 1.35,
          "name": "Grande Potion de Chance (+35%)",
          "durationHours": 1
        },
        {
          "type": "boost_luck",
          "multiplier": 1.35,
          "name": "Grande Potion de Chance (+35%)",
          "durationHours": 1
        },
        {
          "type": "boost_luck",
          "multiplier": 1.35,
          "name": "Grande Potion de Chance (+35%)",
          "durationHours": 1
        },
        {
          "type": "boost_luck",
          "multiplier": 1.35,
          "name": "Grande Potion de Chance (+35%)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "pack_standard_40",
    "title": "Pack Mastodonte Standard (40 Cartes)",
    "description": "40 cartes à déballer tranquillement dans l'inventaire",
    "rarity": "legendary",
    "tier": 4,
    "price": 990000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "standard",
          "name": "Pack Standard (40 cartes)",
          "cardCount": 40
        }
      ]
    }
  },
  {
    "id": "pack_ultra_20",
    "title": "Méga Booster Ultra (20 Cartes)",
    "description": "20 cartes avec chances x5 d'Épiques et Légendaires",
    "rarity": "legendary",
    "tier": 4,
    "price": 1010000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "ultra",
          "name": "Pack Ultra (20 cartes)",
          "cardCount": 20
        }
      ]
    }
  },
  {
    "id": "potion_pack_plus5",
    "title": "Potion Titan de Booster (+5 Cartes)",
    "description": "+5 cartes par pack pendant 1 h",
    "rarity": "legendary",
    "tier": 4,
    "price": 1030000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_pack",
          "bonus": 5,
          "name": "Potion Titan de Booster (+5 Cartes)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "pack_lucky_25",
    "title": "Pack Collector Chanceux (25 Cartes)",
    "description": "25 cartes avec chances x2",
    "rarity": "legendary",
    "tier": 4,
    "price": 1050000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "lucky",
          "name": "Pack Chanceux (25 cartes)",
          "cardCount": 25
        }
      ]
    }
  },
  {
    "id": "winstreak_immortal",
    "title": "Amulette du Phénix (Série)",
    "description": "Protège ta série quotidienne 3 fois si tu oublies un jour",
    "rarity": "legendary",
    "tier": 4,
    "price": 1070000,
    "type": "winstreak_shield",
    "reward": {
      "streakShields": 3
    }
  },
  {
    "id": "pack_lucky_30",
    "title": "Pack Géant Chanceux (30 Cartes)",
    "description": "30 cartes avec probabilités x2",
    "rarity": "legendary",
    "tier": 4,
    "price": 1090000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "lucky",
          "name": "Pack Chanceux (30 cartes)",
          "cardCount": 30
        }
      ]
    }
  },
  {
    "id": "pack_halloween_ultra_10",
    "title": "Booster Halloween Ultra (10 Cartes)",
    "description": "Pack Halloween de 10 cartes avec chances x5",
    "rarity": "legendary",
    "tier": 4,
    "price": 1120000,
    "type": "pack",
    "requiresHalloween": true,
    "reward": {
      "packs": [
        {
          "type": "halloween",
          "name": "Booster Halloween Ultra (10 cartes)",
          "cardCount": 10,
          "ultra": true
        }
      ]
    }
  },
  {
    "id": "pack_bundle_tri_1",
    "title": "Coffret Trinité des Packs",
    "description": "Bundle spécial : 1 Standard 10 + 1 Lucky 10 + 1 Ultra 5",
    "rarity": "legendary",
    "tier": 4,
    "price": 1140000,
    "type": "bundle",
    "reward": {
      "packs": [
        {
          "type": "standard",
          "name": "Pack Standard (10 cartes)",
          "cardCount": 10
        },
        {
          "type": "lucky",
          "name": "Pack Chanceux (10 cartes)",
          "cardCount": 10
        },
        {
          "type": "ultra",
          "name": "Pack Ultra (5 cartes)",
          "cardCount": 5
        }
      ]
    }
  },
  {
    "id": "joker_rare_trio",
    "title": "🃏 Trio de Jokers Rares",
    "description": "Choisissez 3 Cartes Rares de votre choix dans le catalogue",
    "rarity": "legendary",
    "tier": 4,
    "price": 1160000,
    "type": "joker_pick",
    "reward": {
      "jokers": [
        {
          "rarity": "rare",
          "count": 3
        }
      ]
    }
  },
  {
    "id": "potion_luck_120",
    "title": "Ambrosie de Chance (x2.2 Chance)",
    "description": "+120 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "legendary",
    "tier": 4,
    "price": 1180000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 2.2,
          "name": "Ambrosie de Chance (x2.2 Chance)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "card_legendary_random_2",
    "title": "Duo de Cartes Légendaires Mystères",
    "description": "2 cartes Légendaires garanties ajoutées à votre collection !",
    "rarity": "legendary",
    "tier": 4,
    "price": 1200000,
    "type": "card_random",
    "reward": {
      "cards": [
        {
          "rarity": "legendary",
          "count": 2
        }
      ]
    }
  },
  {
    "id": "pack_standard_50",
    "title": "Le Coffre Colossal Standard (50 Cartes !)",
    "description": "Un arrivage massif de 50 cartes standards dans votre inventaire",
    "rarity": "legendary",
    "tier": 5,
    "price": 2575000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "standard",
          "name": "Coffre Standard (50 cartes)",
          "cardCount": 50
        }
      ]
    }
  },
  {
    "id": "potion_luck_150",
    "title": "Potion Astrale (x2.5 Chance)",
    "description": "+150 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "legendary",
    "tier": 5,
    "price": 2075000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 2.5,
          "name": "Potion Astrale (x2.5 Chance)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "joker_epic",
    "title": "🃏 Joker Épique (Choix au Choix)",
    "description": "Choisissez la Carte Épique exacte de votre choix dans tout le catalogue FLIPZ !",
    "rarity": "legendary",
    "tier": 5,
    "price": 2000000,
    "type": "joker_pick",
    "reward": {
      "jokers": [
        {
          "rarity": "epic",
          "count": 1
        }
      ]
    }
  },
  {
    "id": "potion_pack_colossal",
    "title": "Potion Colossale (+8 Cartes)",
    "description": "+8 cartes par pack pendant 1 h",
    "rarity": "legendary",
    "tier": 5,
    "price": 2650000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_pack",
          "bonus": 8,
          "name": "Potion Colossale (+8 Cartes)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "card_legendary_trio",
    "title": "Trio de Légendaires Mystères",
    "description": "3 cartes Légendaires garanties ajoutées directement à votre collection",
    "rarity": "legendary",
    "tier": 5,
    "price": 2775000,
    "type": "card_random",
    "reward": {
      "cards": [
        {
          "rarity": "legendary",
          "count": 3
        }
      ]
    }
  },
  {
    "id": "pack_halloween_50",
    "title": "Le Coffre Halloween (50 Cartes !)",
    "description": "50 cartes exclusives de la collection Halloween",
    "rarity": "legendary",
    "tier": 5,
    "price": 2150000,
    "type": "pack",
    "requiresHalloween": true,
    "reward": {
      "packs": [
        {
          "type": "halloween",
          "name": "Coffre Halloween (50 cartes)",
          "cardCount": 50
        }
      ]
    }
  },
  {
    "id": "pack_lucky_50",
    "title": "Le Coffre Colossal Chanceux (50 Cartes x2)",
    "description": "50 cartes avec toutes les probabilités doublées (x2)",
    "rarity": "legendary",
    "tier": 5,
    "price": 2225000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "lucky",
          "name": "Coffre Chanceux (50 cartes)",
          "cardCount": 50
        }
      ]
    }
  },
  {
    "id": "pack_ultra_30",
    "title": "Méga Coffre Ultra (30 Cartes x5)",
    "description": "30 cartes avec probabilités x5 d'Épiques et Légendaires",
    "rarity": "legendary",
    "tier": 5,
    "price": 2275000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "ultra",
          "name": "Coffre Ultra (30 cartes)",
          "cardCount": 30
        }
      ]
    }
  },
  {
    "id": "daily_double_pass",
    "title": "Pass Solaire (Recharges Tirage)",
    "description": "Remplit ta réserve : 2 cartes de l'heure prêtes",
    "rarity": "legendary",
    "tier": 5,
    "price": 2350000,
    "type": "daily_reset",
    "reward": {
      "dailyRecharges": 2
    }
  },
  {
    "id": "pack_bundle_master",
    "title": "Coffret des Maîtres",
    "description": "Bundle d'élite : 1 Lucky 20 + 1 Ultra 20 + 2 Jokers Rares",
    "rarity": "legendary",
    "tier": 5,
    "price": 2425000,
    "type": "bundle",
    "reward": {
      "packs": [
        {
          "type": "lucky",
          "name": "Pack Chanceux (20 cartes)",
          "cardCount": 20
        },
        {
          "type": "ultra",
          "name": "Pack Ultra (20 cartes)",
          "cardCount": 20
        }
      ],
      "jokers": [
        {
          "rarity": "rare",
          "count": 2
        }
      ]
    }
  },
  {
    "id": "card_legendary_quad",
    "title": "Quadruple Carte Légendaire",
    "description": "4 cartes Légendaires directes ajoutées à votre collection",
    "rarity": "legendary",
    "tier": 5,
    "price": 2725000,
    "type": "card_random",
    "reward": {
      "cards": [
        {
          "rarity": "legendary",
          "count": 4
        }
      ]
    }
  },
  {
    "id": "pack_halloween_lucky_50",
    "title": "Le Coffre Halloween x2 Chance (50 Cartes)",
    "description": "50 cartes Halloween avec chances doublées pour les cartes rares",
    "rarity": "legendary",
    "tier": 5,
    "price": 2500000,
    "type": "pack",
    "requiresHalloween": true,
    "reward": {
      "packs": [
        {
          "type": "halloween",
          "name": "Coffre Halloween x2 (50 cartes)",
          "cardCount": 50,
          "lucky": true
        }
      ]
    }
  },
  {
    "id": "pack_ultra_40",
    "title": "Coffre Ultra Impérial (40 Cartes x5)",
    "description": "40 cartes d'exception avec chances x5 d'Épique et Légendaire",
    "rarity": "legendary",
    "tier": 5,
    "price": 2850000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "ultra",
          "name": "Coffre Ultra (40 cartes)",
          "cardCount": 40
        }
      ]
    }
  },
  {
    "id": "joker_epic_x2",
    "title": "🃏 Double Joker Épique",
    "description": "Choisissez 2 Cartes Épiques de votre choix dans tout le catalogue !",
    "rarity": "legendary",
    "tier": 5,
    "price": 2925000,
    "type": "joker_pick",
    "reward": {
      "jokers": [
        {
          "rarity": "epic",
          "count": 2
        }
      ]
    }
  },
  {
    "id": "joker_event",
    "title": "🃏 Joker d'Événement (Halloween / Noël)",
    "description": "Choisissez n'importe quelle Carte Spéciale de Noël ou d'Halloween au choix !",
    "rarity": "legendary",
    "tier": 5,
    "price": 3000000,
    "type": "joker_pick",
    "requiresHalloween": true,
    "reward": {
      "jokers": [
        {
          "rarity": "event",
          "count": 1
        }
      ]
    }
  },
  {
    "id": "joker_epic_trio",
    "title": "🃏 Trio de Jokers Épiques",
    "description": "Choisissez 3 Cartes Épiques de votre choix dans le catalogue !",
    "rarity": "legendary",
    "tier": 6,
    "price": 5000000,
    "type": "joker_pick",
    "reward": {
      "jokers": [
        {
          "rarity": "epic",
          "count": 3
        }
      ]
    }
  },
  {
    "id": "pack_ultra_50",
    "title": "👑 Le Coffre Suprême Ultra (50 Cartes x5 !)",
    "description": "Le plus gros booster de FLIPZ : 50 cartes Ultra avec chances maximales",
    "rarity": "legendary",
    "tier": 6,
    "price": 5350000,
    "type": "pack",
    "reward": {
      "packs": [
        {
          "type": "ultra",
          "name": "Coffre Suprême Ultra (50 cartes)",
          "cardCount": 50
        }
      ]
    }
  },
  {
    "id": "potion_godly_luck",
    "title": "🌌 L'Élixir des Dieux (x3 Chance / +200%)",
    "description": "+200 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "legendary",
    "tier": 6,
    "price": 6350000,
    "type": "potion",
    "reward": {
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 3,
          "name": "🌌 L'Élixir des Dieux (x3 Chance / +200%)",
          "durationHours": 1
        }
      ]
    }
  },
  {
    "id": "joker_legendary",
    "title": "👑 Joker Légendaire Suprême",
    "description": "Choisissez N'IMPORTE QUELLE Carte Légendaire du jeu pour votre collection !",
    "rarity": "legendary",
    "tier": 6,
    "price": 6650000,
    "type": "joker_pick",
    "reward": {
      "jokers": [
        {
          "rarity": "legendary",
          "count": 1
        }
      ]
    }
  },
  {
    "id": "pack_bundle_celestial",
    "title": "🌟 Coffre Céleste (100 Cartes !)",
    "description": "Méga bundle contenant 1 Pack Ultra 50 Cartes + 1 Pack Chanceux 50 Cartes",
    "rarity": "legendary",
    "tier": 6,
    "price": 5650000,
    "type": "bundle",
    "reward": {
      "packs": [
        {
          "type": "ultra",
          "name": "Coffre Suprême Ultra (50 cartes)",
          "cardCount": 50
        },
        {
          "type": "lucky",
          "name": "Coffre Chanceux (50 cartes)",
          "cardCount": 50
        }
      ]
    }
  },
  {
    "id": "joker_event_duo",
    "title": "🎄 Duo de Jokers Événement",
    "description": "Choisissez 2 Cartes exclusives de Noël ou d'Halloween au choix !",
    "rarity": "legendary",
    "tier": 6,
    "price": 6000000,
    "type": "joker_pick",
    "requiresHalloween": true,
    "reward": {
      "jokers": [
        {
          "rarity": "event",
          "count": 2
        }
      ]
    }
  },
  {
    "id": "pack_bundle_ultimate_halloween",
    "title": "🎃 Le Tombeau Ancestral (100 Cartes + Joker)",
    "description": "1 Halloween 50 + 1 Halloween Lucky 50 + 1 Joker Événement",
    "rarity": "legendary",
    "tier": 6,
    "price": 7000000,
    "type": "bundle",
    "requiresHalloween": true,
    "reward": {
      "packs": [
        {
          "type": "halloween",
          "name": "Coffre Halloween (50 cartes)",
          "cardCount": 50
        },
        {
          "type": "halloween",
          "name": "Coffre Halloween x2 (50 cartes)",
          "cardCount": 50,
          "lucky": true
        }
      ],
      "jokers": [
        {
          "rarity": "event",
          "count": 1
        }
      ]
    }
  },
  {
    "id": "joker_legendary_x2",
    "title": "👑 Double Joker Légendaire Suprême",
    "description": "Choisissez 2 Cartes Légendaires au choix dans tout le catalogue !",
    "rarity": "legendary",
    "tier": 6,
    "price": 7350000,
    "type": "joker_pick",
    "reward": {
      "jokers": [
        {
          "rarity": "legendary",
          "count": 2
        }
      ]
    }
  },
  {
    "id": "relic_full_pantheon",
    "title": "🔱 Le Coffret Panthéon Ultime",
    "description": "Le Graal : 1 Coffre Ultra 50 + 1 Joker Épique + 1 Joker Légendaire",
    "rarity": "legendary",
    "tier": 6,
    "price": 7650000,
    "type": "bundle",
    "reward": {
      "packs": [
        {
          "type": "ultra",
          "name": "Coffre Suprême Ultra (50 cartes)",
          "cardCount": 50
        }
      ],
      "jokers": [
        {
          "rarity": "epic",
          "count": 1
        },
        {
          "rarity": "legendary",
          "count": 1
        }
      ]
    }
  },
  {
    "id": "relic_infinity_deck",
    "title": "💎 L'Artefact d'Infinité FLIPZ",
    "description": "1 Coffre Ultra 50 + 2 Légendaires directes + 1 potion : +200 % de chance de rareté supérieure pendant 1 h sur tes packs",
    "rarity": "legendary",
    "tier": 6,
    "price": 8000000,
    "type": "bundle",
    "reward": {
      "packs": [
        {
          "type": "ultra",
          "name": "Coffre Suprême Ultra (50 cartes)",
          "cardCount": 50
        }
      ],
      "potions": [
        {
          "type": "boost_luck",
          "multiplier": 3,
          "name": "Élixir Divin (x3 Chance)",
          "durationHours": 1
        }
      ],
      "cards": [
        {
          "rarity": "legendary",
          "count": 2
        }
      ]
    }
  }
];

// Integer PRNG (mulberry32): identical results in every JavaScript engine
// (browser, iOS WebView, Deno), so the client and the server always agree on
// the 12 items of a cycle.
function createCycleRandom(cycleId: number) {
  let state = (Math.imul(cycleId | 0, 2654435761) ^ 0x9e3779b9) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Returns 12 items for any given 5-minute cycle from the catalog.
 * If isHalloweenActive is false, Halloween items are strictly filtered out.
 */
export function getCycleMarketItems(cycleId: number, isHalloweenActive: boolean = false): ShopCatalogItem[] {
  // Filter out Halloween items if event is not active
  const pool = MINIGAME_SHOP_CATALOG.filter(item => {
    if (item.requiresHalloween && !isHalloweenActive) return false;
    return true;
  });

  const tier1 = pool.filter(i => i.tier === 1);
  const tier2 = pool.filter(i => i.tier === 2);
  const tier3 = pool.filter(i => i.tier === 3);
  const tier4 = pool.filter(i => i.tier === 4);
  const tier56 = pool.filter(i => i.tier === 5 || i.tier === 6);

  const selected: ShopCatalogItem[] = [];
  const random = createCycleRandom(cycleId);

  const pickFrom = (subPool: ShopCatalogItem[], count: number) => {
    const copy = [...subPool];
    for (let c = 0; c < count && copy.length > 0; c++) {
      const idx = Math.floor(random() * copy.length);
      selected.push(copy.splice(idx, 1)[0]);
    }
  };

  // 4 from Tier 1 (10 000 - 20 000)
  pickFrom(tier1, 4);

  // 4 from Tier 2 (50 000 - 80 000)
  pickFrom(tier2, 4);

  // 2 from Tier 3 (250 000 - 400 000)
  pickFrom(tier3, 2);

  // 1 from Tier 4 (800 000 - 1 200 000)
  pickFrom(tier4, 1);

  // 1 from Tier 5 & 6 (2 000 000 - 8 000 000)
  pickFrom(tier56, 1);

  return selected;
}

export function getCycleId(nowMs: number): number {
  return Math.floor(nowMs / MARKET_CYCLE_DURATION_MS);
}

export function findCatalogItem(id: string): ShopCatalogItem | undefined {
  return MINIGAME_SHOP_CATALOG.find(item => item.id === id);
}
