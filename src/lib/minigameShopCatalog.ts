import { GameCard } from '@/types/card';
import { PackType } from '@/types/pack';

export type ShopItemType = 
  | 'potion' 
  | 'pack' 
  | 'card_random' 
  | 'joker_pick' 
  | 'daily_reset' 
  | 'winstreak_shield' 
  | 'bundle';

export interface ShopCatalogItem {
  id: string;
  title: string;
  description: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  tier: 1 | 2 | 3 | 4 | 5 | 6; // 1: 50-250, 2: 300-950, 3: 1000-3200, 4: 3500-9500, 5: 10000-25000, 6: 30000-50000
  price: number;
  type: ShopItemType;
  imageUrl?: string; // Image personnalisée définie (sinon carré noir avec libellé de l'offre)
  requiresHalloween?: boolean; // Apparaît UNIQUEMENT si l'événement Halloween est activé
  requiresChristmas?: boolean; // Apparaît UNIQUEMENT si l'événement Noël est activé
  packConfig?: {
    type: PackType;
    name: string;
    cardCount: number;
  };
  potionConfig?: {
    type: 'boost_luck' | 'boost_pack';
    multiplier?: number;
    bonus?: number;
  };
  cardRarity?: 'common' | 'rare' | 'epic' | 'legendary' | 'event';
  jokerRarity?: 'rare' | 'epic' | 'legendary' | 'event';
  bundlePacks?: { type: PackType; name: string; cardCount: number }[];
  bundlePotions?: { type: 'boost_luck' | 'boost_pack'; multiplier?: number; bonus?: number; name: string }[];
}

export const MINIGAME_SHOP_CATALOG: ShopCatalogItem[] = [
  // ==========================================
  // TIER 1 : Budget (50 à 250 pièces) - 15 items
  // ==========================================
  {
    id: 'potion_luck_10',
    title: 'Potion de Chance Mineure (+10%)',
    description: '+10% de chance d\'obtenir une carte de rareté supérieure au prochain tirage',
    rarity: 'common',
    tier: 1,
    price: 50,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 1.10 },
  },
  {
    id: 'pack_mini_1',
    title: 'Échantillon Booster (1 Carte)',
    description: 'Une carte aléatoire livrée directement dans votre inventaire',
    rarity: 'common',
    tier: 1,
    price: 60,
    type: 'pack',
    packConfig: { type: 'standard', name: 'Échantillon 1 Carte', cardCount: 1 },
  },
  {
    id: 'potion_luck_15',
    title: 'Potion de Chance (+15%)',
    description: '+15% de chance de rareté supérieure au prochain tirage',
    rarity: 'common',
    tier: 1,
    price: 75,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 1.15 },
  },
  {
    id: 'card_common_random_1',
    title: 'Carte Commune Mystère',
    description: '1 carte commune garantie ajoutée directement à votre collection',
    rarity: 'common',
    tier: 1,
    price: 80,
    type: 'card_random',
    cardRarity: 'common',
  },
  {
    id: 'potion_brew_common',
    title: 'Infusion de Chance (+12%)',
    description: 'Léger bonus de chance (+12%) pour vos tirages de cartes',
    rarity: 'common',
    tier: 1,
    price: 90,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 1.12 },
  },
  {
    id: 'potion_luck_20',
    title: 'Potion de Chance Améliorée (+20%)',
    description: '+20% de chance sur vos tirages de rareté',
    rarity: 'common',
    tier: 1,
    price: 100,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 1.20 },
  },
  {
    id: 'pack_mini_2',
    title: 'Mini Booster (2 Cartes)',
    description: 'Pack de 2 cartes à ouvrir dans votre inventaire',
    rarity: 'common',
    tier: 1,
    price: 110,
    type: 'pack',
    packConfig: { type: 'standard', name: 'Mini Booster 2 Cartes', cardCount: 2 },
  },
  {
    id: 'potion_luck_quick',
    title: 'Potion de Chance Rapide (+18%)',
    description: 'Élixir vif augmentant les probabilités de vos cartes de +18%',
    rarity: 'common',
    tier: 1,
    price: 120,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 1.18 },
  },
  {
    id: 'card_common_random_2',
    title: 'Duo de Communes Mystères',
    description: '2 cartes communes garanties ajoutées à votre collection',
    rarity: 'common',
    tier: 1,
    price: 150,
    type: 'card_random',
    cardRarity: 'common',
  },
  {
    id: 'potion_pack_bonus_1',
    title: 'Potion Booster (+1 Carte)',
    description: '+1 carte supplémentaire offerte dans le prochain pack ouvert',
    rarity: 'common',
    tier: 1,
    price: 160,
    type: 'potion',
    potionConfig: { type: 'boost_pack', bonus: 1 },
  },
  {
    id: 'potion_pack_tiny',
    title: 'Potion Supplément (+1 Carte)',
    description: 'Ajoute 1 carte bonus lors de la prochaine ouverture de booster',
    rarity: 'common',
    tier: 1,
    price: 170,
    type: 'potion',
    potionConfig: { type: 'boost_pack', bonus: 1 },
  },
  {
    id: 'potion_luck_25',
    title: 'Potion de Chance Avancée (+25%)',
    description: '+25% de probabilité de toucher Rare, Épique ou Légendaire',
    rarity: 'common',
    tier: 1,
    price: 180,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 1.25 },
  },
  {
    id: 'card_common_random_3',
    title: 'Trio de Communes Mystères',
    description: '3 cartes communes aléatoires ajoutées à votre collection',
    rarity: 'common',
    tier: 1,
    price: 210,
    type: 'card_random',
    cardRarity: 'common',
  },
  {
    id: 'pack_standard_3',
    title: 'Booster Standard Découverte (3 Cartes)',
    description: 'Booster de base de 3 cartes prêt à ouvrir',
    rarity: 'common',
    tier: 1,
    price: 220,
    type: 'pack',
    packConfig: { type: 'standard', name: 'Booster Standard (3 cartes)', cardCount: 3 },
  },
  {
    id: 'potion_luck_30',
    title: 'Potion de Chance Forte (+30%)',
    description: '+30% de chance sur votre prochain tirage',
    rarity: 'common',
    tier: 1,
    price: 240,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 1.30 },
  },

  // ==========================================
  // TIER 2 : Intermédiaire (300 à 950 pièces) - 20 items
  // ==========================================
  {
    id: 'potion_pack_plus1',
    title: 'Potion Booster Garantie (+1 Carte)',
    description: 'Offre 1 carte supplémentaire garantie sur votre prochain pack',
    rarity: 'rare',
    tier: 2,
    price: 300,
    type: 'potion',
    potionConfig: { type: 'boost_pack', bonus: 1 },
  },
  {
    id: 'potion_pack_quick',
    title: 'Potion Booster Express (+1 Carte)',
    description: '+1 carte supplémentaire ajoutée au pack',
    rarity: 'rare',
    tier: 2,
    price: 320,
    type: 'potion',
    potionConfig: { type: 'boost_pack', bonus: 1 },
  },
  {
    id: 'pack_standard_5',
    title: 'Booster Standard Classique (5 Cartes)',
    description: 'Le format classique de 5 cartes prêt à être ouvert',
    rarity: 'rare',
    tier: 2,
    price: 350,
    type: 'pack',
    packConfig: { type: 'standard', name: 'Pack Standard (5 cartes)', cardCount: 5 },
  },
  {
    id: 'potion_pack_plus1_b',
    title: 'Potion Renfort Booster (+1 Carte)',
    description: 'Ajoute 1 carte en extra au prochain déballage',
    rarity: 'rare',
    tier: 2,
    price: 360,
    type: 'potion',
    potionConfig: { type: 'boost_pack', bonus: 1 },
  },
  {
    id: 'potion_luck_35',
    title: 'Grande Potion de Chance (+35%)',
    description: '+35% de chance de trouver des cartes rares ou épiques',
    rarity: 'rare',
    tier: 2,
    price: 380,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 1.35 },
  },
  {
    id: 'potion_luck_spark',
    title: 'Potion Étincelle Lumineuse (+35%)',
    description: 'Une étincelle magique qui bonifie les tirages de +35%',
    rarity: 'rare',
    tier: 2,
    price: 390,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 1.35 },
  },
  {
    id: 'card_rare_random_1',
    title: 'Carte Rare Mystère',
    description: '1 carte de rareté Rare garantie ajoutée à votre collection',
    rarity: 'rare',
    tier: 2,
    price: 400,
    type: 'card_random',
    cardRarity: 'rare',
  },
  {
    id: 'pack_lucky_3',
    title: 'Booster Chanceux Compact (3 Cartes)',
    description: 'Pack de 3 cartes avec chances de rareté doublées (x2)',
    rarity: 'rare',
    tier: 2,
    price: 450,
    type: 'pack',
    packConfig: { type: 'lucky', name: 'Pack Chanceux (3 cartes)', cardCount: 3 },
  },
  {
    id: 'pack_standard_7',
    title: 'Booster Standard Plus (7 Cartes)',
    description: 'Pack étendu de 7 cartes pour enrichir votre album',
    rarity: 'rare',
    tier: 2,
    price: 480,
    type: 'pack',
    packConfig: { type: 'standard', name: 'Booster Standard (7 cartes)', cardCount: 7 },
  },
  {
    id: 'potion_luck_40',
    title: 'Potion de Chance Renforcée (+40%)',
    description: '+40% de chance pour débusquer des cartes de haute volée',
    rarity: 'rare',
    tier: 2,
    price: 500,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 1.40 },
  },
  {
    id: 'potion_luck_focus',
    title: 'Potion Focalisée (+45%)',
    description: '+45% de probabilité de cartes rares et supérieures',
    rarity: 'rare',
    tier: 2,
    price: 550,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 1.45 },
  },
  {
    id: 'potion_pack_plus2',
    title: 'Potion Double Booster (+2 Cartes)',
    description: '+2 cartes offertes dans le prochain booster que vous ouvrez',
    rarity: 'rare',
    tier: 2,
    price: 580,
    type: 'potion',
    potionConfig: { type: 'boost_pack', bonus: 2 },
  },
  {
    id: 'pack_lucky_5',
    title: 'Booster Chanceux Classique (5 Cartes)',
    description: '5 cartes avec taux Épique et Légendaire multipliés par 2',
    rarity: 'rare',
    tier: 2,
    price: 600,
    type: 'pack',
    packConfig: { type: 'lucky', name: 'Pack Chanceux (5 cartes)', cardCount: 5 },
  },
  {
    id: 'pack_standard_10',
    title: 'Grand Booster Standard (10 Cartes)',
    description: '10 cartes standards prêtes pour de multiples tirages',
    rarity: 'rare',
    tier: 2,
    price: 650,
    type: 'pack',
    packConfig: { type: 'standard', name: 'Pack Standard (10 cartes)', cardCount: 10 },
  },
  {
    id: 'potion_luck_50',
    title: 'Potion Royale de Chance (+50%)',
    description: '+50% de chance d\'obtenir des cartes d\'exception',
    rarity: 'rare',
    tier: 2,
    price: 700,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 1.50 },
  },
  {
    id: 'card_rare_random_2',
    title: 'Duo de Cartes Rares Mystères',
    description: '2 cartes Rares garanties pour compléter votre classeur',
    rarity: 'rare',
    tier: 2,
    price: 750,
    type: 'card_random',
    cardRarity: 'rare',
  },
  {
    id: 'pack_lucky_7',
    title: 'Booster Chanceux Plus (7 Cartes)',
    description: '7 cartes avec probabilités x2 pour les cartes rares',
    rarity: 'rare',
    tier: 2,
    price: 780,
    type: 'pack',
    packConfig: { type: 'lucky', name: 'Pack Chanceux (7 cartes)', cardCount: 7 },
  },
  {
    id: 'pack_halloween_5',
    title: 'Booster Halloween Découverte (5 Cartes)',
    description: '5 cartes exclusives issues de l\'événement Halloween',
    rarity: 'rare',
    tier: 2,
    price: 800,
    type: 'pack',
    requiresHalloween: true, // Visible UNIQUEMENT si Halloween actif
    packConfig: { type: 'halloween', name: 'Booster Halloween (5 cartes)', cardCount: 5 },
  },
  {
    id: 'pack_ultra_3',
    title: 'Mini Booster Ultra (3 Cartes)',
    description: '3 cartes avec taux x5 pour Épiques et Légendaires',
    rarity: 'rare',
    tier: 2,
    price: 850,
    type: 'pack',
    packConfig: { type: 'ultra', name: 'Mini Pack Ultra (3 cartes)', cardCount: 3 },
  },
  {
    id: 'card_rare_random_3',
    title: 'Trio de Cartes Rares Mystères',
    description: '3 cartes Rares garanties ajoutées à votre collection',
    rarity: 'rare',
    tier: 2,
    price: 950,
    type: 'card_random',
    cardRarity: 'rare',
  },

  // ==========================================
  // TIER 3 : Avancé (1 000 à 3 200 pièces) - 20 items
  // ==========================================
  {
    id: 'potion_luck_60',
    title: 'Potion Mystique (+60%)',
    description: '+60% de chance sur le prochain tirage de carte',
    rarity: 'epic',
    tier: 3,
    price: 1100,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 1.60 },
  },
  {
    id: 'card_epic_random_1',
    title: 'Carte Épique Mystère',
    description: '1 carte Épique garantie ajoutée directement à votre collection',
    rarity: 'epic',
    tier: 3,
    price: 1200,
    type: 'card_random',
    cardRarity: 'epic',
  },
  {
    id: 'potion_pack_plus2_alt',
    title: 'Potion Double Charge (+2 Cartes)',
    description: '+2 cartes supplémentaires sur le prochain pack',
    rarity: 'epic',
    tier: 3,
    price: 1250,
    type: 'potion',
    potionConfig: { type: 'boost_pack', bonus: 2 },
  },
  {
    id: 'pack_lucky_10',
    title: 'Grand Booster Chanceux (10 Cartes)',
    description: '10 cartes avec chances de rareté doublées (x2)',
    rarity: 'epic',
    tier: 3,
    price: 1300,
    type: 'pack',
    packConfig: { type: 'lucky', name: 'Pack Chanceux (10 cartes)', cardCount: 10 },
  },
  {
    id: 'pack_standard_15',
    title: 'Pack Standard Premium (15 Cartes)',
    description: '15 cartes standards pour un tirage volumineux',
    rarity: 'epic',
    tier: 3,
    price: 1350,
    type: 'pack',
    packConfig: { type: 'standard', name: 'Pack Standard (15 cartes)', cardCount: 15 },
  },
  {
    id: 'pack_halloween_10',
    title: 'Booster Halloween Exclusif (10 Cartes)',
    description: '10 cartes thématiques exclusives de l\'événement Halloween',
    rarity: 'epic',
    tier: 3,
    price: 1400,
    type: 'pack',
    requiresHalloween: true, // Visible UNIQUEMENT si Halloween actif
    packConfig: { type: 'halloween', name: 'Booster Halloween (10 cartes)', cardCount: 10 },
  },
  {
    id: 'potion_pack_plus3',
    title: 'Potion Méga Booster (+3 Cartes)',
    description: '+3 cartes gratuites injectées dans votre prochain pack ouvert',
    rarity: 'epic',
    tier: 3,
    price: 1450,
    type: 'potion',
    potionConfig: { type: 'boost_pack', bonus: 3 },
  },
  {
    id: 'pack_ultra_5',
    title: 'Booster Ultra Chanceux (5 Cartes)',
    description: '5 cartes avec chances x5 d\'obtenir Épique ou Légendaire',
    rarity: 'epic',
    tier: 3,
    price: 1500,
    type: 'pack',
    packConfig: { type: 'ultra', name: 'Pack Ultra (5 cartes)', cardCount: 5 },
  },
  {
    id: 'potion_luck_surge',
    title: 'Potion de Surtension (+70%)',
    description: 'Une déferlante d\'énergie apportant +70% de chance',
    rarity: 'epic',
    tier: 3,
    price: 1550,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 1.70 },
  },
  {
    id: 'potion_luck_75',
    title: 'Potion Suprême de Chance (+75%)',
    description: '+75% de chance de tomber sur du lourd au tirage',
    rarity: 'epic',
    tier: 3,
    price: 1600,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 1.75 },
  },
  {
    id: 'card_rare_pack_5',
    title: 'Pochette 5 Rares Garanties',
    description: 'Lot direct de 5 cartes Rares distribuées dans votre collection',
    rarity: 'epic',
    tier: 3,
    price: 1750,
    type: 'card_random',
    cardRarity: 'rare',
  },
  {
    id: 'pack_standard_20',
    title: 'Méga Booster Standard (20 Cartes)',
    description: '20 cartes prêtes à l\'ouverture dans votre inventaire',
    rarity: 'epic',
    tier: 3,
    price: 1800,
    type: 'pack',
    packConfig: { type: 'standard', name: 'Pack Standard (20 cartes)', cardCount: 20 },
  },
  {
    id: 'potion_luck_80',
    title: 'Potion Arcanique (+80%)',
    description: 'Magie ancienne accordant +80% de chance',
    rarity: 'epic',
    tier: 3,
    price: 1850,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 1.80 },
  },
  {
    id: 'daily_reset_potion',
    title: 'Sablier Temporel (Recharge Tirage)',
    description: 'Recharge immédiatement votre tirage quotidien de carte gratuit',
    rarity: 'epic',
    tier: 3,
    price: 2000,
    type: 'daily_reset',
  },
  {
    id: 'card_epic_random_2',
    title: 'Duo de Cartes Épiques Mystères',
    description: '2 cartes Épiques garanties ajoutées à votre collection',
    rarity: 'epic',
    tier: 3,
    price: 2200,
    type: 'card_random',
    cardRarity: 'epic',
  },
  {
    id: 'pack_halloween_lucky_10',
    title: 'Booster Halloween x2 Chance (10 Cartes)',
    description: '10 cartes Halloween avec probabilités doublées',
    rarity: 'epic',
    tier: 3,
    price: 2400,
    type: 'pack',
    requiresHalloween: true, // Visible UNIQUEMENT si Halloween actif
    packConfig: { type: 'halloween', name: 'Booster Halloween x2 (10 cartes)', cardCount: 10 },
  },
  {
    id: 'winstreak_shield',
    title: 'Bouclier de Série FLIPZ',
    description: 'Restaure ou protège votre série quotidienne (Winstreak) en cas d\'oubli',
    rarity: 'epic',
    tier: 3,
    price: 2500,
    type: 'winstreak_shield',
  },
  {
    id: 'pack_ultra_10',
    title: 'Grand Booster Ultra (10 Cartes)',
    description: '10 cartes avec chances x5 d\'obtenir les plus belles raretés',
    rarity: 'epic',
    tier: 3,
    price: 2600,
    type: 'pack',
    packConfig: { type: 'ultra', name: 'Pack Ultra (10 cartes)', cardCount: 10 },
  },
  {
    id: 'joker_rare',
    title: '🃏 Joker Rare (Choix au Choix)',
    description: 'Choisissez n\'importe quelle Carte Rare du jeu pour votre collection !',
    rarity: 'epic',
    tier: 3,
    price: 2800,
    type: 'joker_pick',
    jokerRarity: 'rare',
  },
  {
    id: 'pack_lucky_20',
    title: 'Méga Booster Chanceux (20 Cartes)',
    description: '20 cartes avec taux de rareté x2',
    rarity: 'epic',
    tier: 3,
    price: 2900,
    type: 'pack',
    packConfig: { type: 'lucky', name: 'Pack Chanceux (20 cartes)', cardCount: 20 },
  },

  // ==========================================
  // TIER 4 : Maître (3 500 à 9 500 pièces) - 20 items
  // ==========================================
  {
    id: 'card_epic_random_3',
    title: 'Trio de Cartes Épiques Mystères',
    description: '3 cartes Épiques garanties ajoutées à votre collection',
    rarity: 'legendary',
    tier: 4,
    price: 3600,
    type: 'card_random',
    cardRarity: 'epic',
  },
  {
    id: 'potion_pack_plus4',
    title: 'Potion Giga Booster (+4 Cartes)',
    description: '+4 cartes supplémentaires sur le prochain booster ouvert',
    rarity: 'legendary',
    tier: 4,
    price: 3800,
    type: 'potion',
    potionConfig: { type: 'boost_pack', bonus: 4 },
  },
  {
    id: 'potion_luck_100',
    title: 'Potion Divine de Chance (x2 Chance)',
    description: '+100% de chance (taux doublé) sur votre tirage',
    rarity: 'legendary',
    tier: 4,
    price: 4000,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 2.0 },
  },
  {
    id: 'pack_standard_30',
    title: 'Pack Géant Standard (30 Cartes)',
    description: '30 cartes standards prêtes dans votre inventaire',
    rarity: 'legendary',
    tier: 4,
    price: 4200,
    type: 'pack',
    packConfig: { type: 'standard', name: 'Pack Standard (30 cartes)', cardCount: 30 },
  },
  {
    id: 'card_legendary_random_1',
    title: 'Carte Légendaire Mystère',
    description: '1 carte Légendaire garantie directement dans votre collection !',
    rarity: 'legendary',
    tier: 4,
    price: 4500,
    type: 'card_random',
    cardRarity: 'legendary',
  },
  {
    id: 'joker_rare_x2',
    title: '🃏 Double Joker Rare',
    description: 'Choisissez 2 Cartes Rares au choix dans tout le catalogue',
    rarity: 'legendary',
    tier: 4,
    price: 4800,
    type: 'joker_pick',
    jokerRarity: 'rare',
  },
  {
    id: 'pack_ultra_15',
    title: 'Pack Ultra Prestige (15 Cartes)',
    description: '15 cartes de haute volée avec chances x5',
    rarity: 'legendary',
    tier: 4,
    price: 4900,
    type: 'pack',
    packConfig: { type: 'ultra', name: 'Pack Ultra (15 cartes)', cardCount: 15 },
  },
  {
    id: 'pack_halloween_lucky_20',
    title: 'Méga Booster Halloween x2 (20 Cartes)',
    description: '20 cartes exclusives d\'Halloween avec taux x2',
    rarity: 'legendary',
    tier: 4,
    price: 5000,
    type: 'pack',
    requiresHalloween: true, // Visible UNIQUEMENT si Halloween actif
    packConfig: { type: 'halloween', name: 'Booster Halloween x2 (20 cartes)', cardCount: 20 },
  },
  {
    id: 'potion_bundle_luck_5',
    title: 'Pack de 5 Potions de Chance (+35%)',
    description: '5 Grandes Potions de Chance stockées prêtes à l\'emploi dans l\'inventaire',
    rarity: 'legendary',
    tier: 4,
    price: 5200,
    type: 'bundle',
    bundlePotions: [
      { type: 'boost_luck', multiplier: 1.35, name: 'Grande Potion de Chance (+35%)' },
      { type: 'boost_luck', multiplier: 1.35, name: 'Grande Potion de Chance (+35%)' },
      { type: 'boost_luck', multiplier: 1.35, name: 'Grande Potion de Chance (+35%)' },
      { type: 'boost_luck', multiplier: 1.35, name: 'Grande Potion de Chance (+35%)' },
      { type: 'boost_luck', multiplier: 1.35, name: 'Grande Potion de Chance (+35%)' },
    ],
  },
  {
    id: 'pack_standard_40',
    title: 'Pack Mastodonte Standard (40 Cartes)',
    description: '40 cartes à déballer tranquillement dans l\'inventaire',
    rarity: 'legendary',
    tier: 4,
    price: 5400,
    type: 'pack',
    packConfig: { type: 'standard', name: 'Pack Standard (40 cartes)', cardCount: 40 },
  },
  {
    id: 'pack_ultra_20',
    title: 'Méga Booster Ultra (20 Cartes)',
    description: '20 cartes avec chances x5 d\'Épiques et Légendaires',
    rarity: 'legendary',
    tier: 4,
    price: 5500,
    type: 'pack',
    packConfig: { type: 'ultra', name: 'Pack Ultra (20 cartes)', cardCount: 20 },
  },
  {
    id: 'potion_pack_plus5',
    title: 'Potion Titan de Booster (+5 Cartes)',
    description: '+5 cartes offertes dans le prochain pack ouvert !',
    rarity: 'legendary',
    tier: 4,
    price: 5500,
    type: 'potion',
    potionConfig: { type: 'boost_pack', bonus: 5 },
  },
  {
    id: 'pack_lucky_25',
    title: 'Pack Collector Chanceux (25 Cartes)',
    description: '25 cartes avec chances x2',
    rarity: 'legendary',
    tier: 4,
    price: 5800,
    type: 'pack',
    packConfig: { type: 'lucky', name: 'Pack Chanceux (25 cartes)', cardCount: 25 },
  },
  {
    id: 'winstreak_immortal',
    title: 'Amulette du Phénix (Série)',
    description: 'Restaure et renforce immédiatement votre série quotidienne',
    rarity: 'legendary',
    tier: 4,
    price: 6000,
    type: 'winstreak_shield',
  },
  {
    id: 'pack_lucky_30',
    title: 'Pack Géant Chanceux (30 Cartes)',
    description: '30 cartes avec probabilités x2',
    rarity: 'legendary',
    tier: 4,
    price: 6200,
    type: 'pack',
    packConfig: { type: 'lucky', name: 'Pack Chanceux (30 cartes)', cardCount: 30 },
  },
  {
    id: 'pack_halloween_ultra_10',
    title: 'Booster Halloween Ultra (10 Cartes)',
    description: '10 cartes Halloween avec chances x5',
    rarity: 'legendary',
    tier: 4,
    price: 6500,
    type: 'pack',
    requiresHalloween: true, // Visible UNIQUEMENT si Halloween actif
    packConfig: { type: 'halloween', name: 'Booster Halloween Ultra (10 cartes)', cardCount: 10 },
  },
  {
    id: 'pack_bundle_tri_1',
    title: 'Coffret Trinité des Packs',
    description: 'Bundle spécial : 1 Standard 10 + 1 Lucky 10 + 1 Ultra 5',
    rarity: 'legendary',
    tier: 4,
    price: 6800,
    type: 'bundle',
    bundlePacks: [
      { type: 'standard', name: 'Pack Standard (10 cartes)', cardCount: 10 },
      { type: 'lucky', name: 'Pack Chanceux (10 cartes)', cardCount: 10 },
      { type: 'ultra', name: 'Pack Ultra (5 cartes)', cardCount: 5 },
    ],
  },
  {
    id: 'joker_rare_trio',
    title: '🃏 Trio de Jokers Rares',
    description: 'Choisissez 3 Cartes Rares de votre choix dans le catalogue',
    rarity: 'legendary',
    tier: 4,
    price: 6900,
    type: 'joker_pick',
    jokerRarity: 'rare',
  },
  {
    id: 'potion_luck_120',
    title: 'Ambrosie de Chance (x2.2 Chance)',
    description: '+120% de probabilité de cartes rares et légendaires',
    rarity: 'legendary',
    tier: 4,
    price: 7200,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 2.2 },
  },
  {
    id: 'card_legendary_random_2',
    title: 'Duo de Cartes Légendaires Mystères',
    description: '2 cartes Légendaires garanties ajoutées à votre collection !',
    rarity: 'legendary',
    tier: 4,
    price: 8500,
    type: 'card_random',
    cardRarity: 'legendary',
  },

  // ==========================================
  // TIER 5 : Trésors Légendaires (10 000 à 25 000 pièces) - 15 items
  // ==========================================
  {
    id: 'pack_standard_50',
    title: 'Le Coffre Colossal Standard (50 Cartes !)',
    description: 'Un arrivage massif de 50 cartes standards dans votre inventaire',
    rarity: 'legendary',
    tier: 5,
    price: 21500,
    type: 'pack',
    packConfig: { type: 'standard', name: 'Coffre Standard (50 cartes)', cardCount: 50 },
  },
  {
    id: 'potion_luck_150',
    title: 'Potion Astrale (x2.5 Chance)',
    description: '+150% de chance d\'obtenir les plus hauts paliers',
    rarity: 'legendary',
    tier: 5,
    price: 13000,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 2.5 },
  },
  {
    id: 'joker_epic',
    title: '🃏 Joker Épique (Choix au Choix)',
    description: 'Choisissez la Carte Épique exacte de votre choix dans tout le catalogue FLIPZ !',
    rarity: 'legendary',
    tier: 5,
    price: 12000,
    type: 'joker_pick',
    jokerRarity: 'epic',
  },
  {
    id: 'potion_pack_colossal',
    title: 'Potion Colossale (+8 Cartes)',
    description: '+8 cartes supplémentaires dans le prochain pack ouvert !',
    rarity: 'legendary',
    tier: 5,
    price: 23000,
    type: 'potion',
    potionConfig: { type: 'boost_pack', bonus: 8 },
  },
  {
    id: 'card_legendary_trio',
    title: 'Trio de Légendaires Mystères',
    description: '3 cartes Légendaires garanties ajoutées directement à votre collection',
    rarity: 'legendary',
    tier: 5,
    price: 26000,
    type: 'card_random',
    cardRarity: 'legendary',
  },
  {
    id: 'pack_halloween_50',
    title: 'Le Coffre Halloween (50 Cartes !)',
    description: '50 cartes exclusives de la collection Halloween',
    rarity: 'legendary',
    tier: 5,
    price: 14000,
    type: 'pack',
    requiresHalloween: true, // Visible UNIQUEMENT si Halloween actif
    packConfig: { type: 'halloween', name: 'Coffre Halloween (50 cartes)', cardCount: 50 },
  },
  {
    id: 'pack_lucky_50',
    title: 'Le Coffre Colossal Chanceux (50 Cartes x2)',
    description: '50 cartes avec toutes les probabilités doublées (x2)',
    rarity: 'legendary',
    tier: 5,
    price: 15000,
    type: 'pack',
    packConfig: { type: 'lucky', name: 'Coffre Chanceux (50 cartes)', cardCount: 50 },
  },
  {
    id: 'pack_ultra_30',
    title: 'Méga Coffre Ultra (30 Cartes x5)',
    description: '30 cartes avec probabilités x5 d\'Épiques et Légendaires',
    rarity: 'legendary',
    tier: 5,
    price: 16500,
    type: 'pack',
    packConfig: { type: 'ultra', name: 'Coffre Ultra (30 cartes)', cardCount: 30 },
  },
  {
    id: 'daily_double_pass',
    title: 'Pass Solaire (3 Recharges Tirage)',
    description: 'Permet de débloquer immédiatement 3 tirages de cartes supplémentaires',
    rarity: 'legendary',
    tier: 5,
    price: 17500,
    type: 'daily_reset',
  },
  {
    id: 'pack_bundle_master',
    title: 'Coffret des Maîtres',
    description: 'Bundle d\'élite : 1 Lucky 20 + 1 Ultra 20 + 2 Jokers Rares',
    rarity: 'legendary',
    tier: 5,
    price: 18500,
    type: 'bundle',
    bundlePacks: [
      { type: 'lucky', name: 'Pack Chanceux (20 cartes)', cardCount: 20 },
      { type: 'ultra', name: 'Pack Ultra (20 cartes)', cardCount: 20 },
    ],
  },
  {
    id: 'card_legendary_quad',
    title: 'Quadruple Carte Légendaire',
    description: '4 cartes Légendaires directes ajoutées à votre collection',
    rarity: 'legendary',
    tier: 5,
    price: 24500,
    type: 'card_random',
    cardRarity: 'legendary',
  },
  {
    id: 'pack_halloween_lucky_50',
    title: 'Le Coffre Halloween x2 Chance (50 Cartes)',
    description: '50 cartes Halloween avec chances doublées pour les cartes rares',
    rarity: 'legendary',
    tier: 5,
    price: 20000,
    type: 'pack',
    requiresHalloween: true, // Visible UNIQUEMENT si Halloween actif
    packConfig: { type: 'halloween', name: 'Coffre Halloween x2 (50 cartes)', cardCount: 50 },
  },
  {
    id: 'pack_ultra_40',
    title: 'Coffre Ultra Impérial (40 Cartes x5)',
    description: '40 cartes d\'exception avec chances x5 d\'Épique et Légendaire',
    rarity: 'legendary',
    tier: 5,
    price: 27500,
    type: 'pack',
    packConfig: { type: 'ultra', name: 'Coffre Ultra (40 cartes)', cardCount: 40 },
  },
  {
    id: 'joker_epic_x2',
    title: '🃏 Double Joker Épique',
    description: 'Choisissez 2 Cartes Épiques de votre choix dans tout le catalogue !',
    rarity: 'legendary',
    tier: 5,
    price: 29000,
    type: 'joker_pick',
    jokerRarity: 'epic',
  },
  {
    id: 'joker_event',
    title: '🃏 Joker d\'Événement (Halloween / Noël)',
    description: 'Choisissez n\'importe quelle Carte Spéciale de Noël ou d\'Halloween au choix !',
    rarity: 'legendary',
    tier: 5,
    price: 31000,
    type: 'joker_pick',
    jokerRarity: 'event',
  },

  // ==========================================
  // TIER 6 : Reliques Suprêmes (30 000 à 50 000 pièces) - 10 items
  // ==========================================
  {
    id: 'joker_epic_trio',
    title: '🃏 Trio de Jokers Épiques',
    description: 'Choisissez 3 Cartes Épiques de votre choix dans le catalogue !',
    rarity: 'legendary',
    tier: 6,
    price: 36000,
    type: 'joker_pick',
    jokerRarity: 'epic',
  },
  {
    id: 'pack_ultra_50',
    title: '👑 Le Coffre Suprême Ultra (50 Cartes x5 !)',
    description: 'Le plus gros booster de FLIPZ : 50 cartes Ultra avec chances maximales',
    rarity: 'legendary',
    tier: 6,
    price: 40000,
    type: 'pack',
    packConfig: { type: 'ultra', name: 'Coffre Suprême Ultra (50 cartes)', cardCount: 50 },
  },
  {
    id: 'potion_godly_luck',
    title: '🌌 L\'Élixir des Dieux (x3 Chance / +200%)',
    description: 'La potion ultime qui triple vos chances d\'obtenir Légendaires et Épiques',
    rarity: 'legendary',
    tier: 6,
    price: 50000,
    type: 'potion',
    potionConfig: { type: 'boost_luck', multiplier: 3.0 },
  },
  {
    id: 'joker_legendary',
    title: '👑 Joker Légendaire Suprême',
    description: 'Choisissez N\'IMPORTE QUELLE Carte Légendaire du jeu pour votre collection !',
    rarity: 'legendary',
    tier: 6,
    price: 52000,
    type: 'joker_pick',
    jokerRarity: 'legendary',
  },
  {
    id: 'pack_bundle_celestial',
    title: '🌟 Coffre Céleste (100 Cartes !)',
    description: 'Méga bundle contenant 1 Pack Ultra 50 Cartes + 1 Pack Chanceux 50 Cartes',
    rarity: 'legendary',
    tier: 6,
    price: 42000,
    type: 'bundle',
    bundlePacks: [
      { type: 'ultra', name: 'Coffre Suprême Ultra (50 cartes)', cardCount: 50 },
      { type: 'lucky', name: 'Coffre Chanceux (50 cartes)', cardCount: 50 },
    ],
  },
  {
    id: 'joker_event_duo',
    title: '🎄 Duo de Jokers Événement',
    description: 'Choisissez 2 Cartes exclusives de Noël ou d\'Halloween au choix !',
    rarity: 'legendary',
    tier: 6,
    price: 45000,
    type: 'joker_pick',
    jokerRarity: 'event',
  },
  {
    id: 'pack_bundle_ultimate_halloween',
    title: '🎃 Le Tombeau Ancestral (100 Cartes + Joker)',
    description: '1 Halloween 50 + 1 Halloween Lucky 50 + 1 Joker Événement',
    rarity: 'legendary',
    tier: 6,
    price: 55000,
    type: 'bundle',
    requiresHalloween: true, // Visible UNIQUEMENT si Halloween actif
    bundlePacks: [
      { type: 'halloween', name: 'Coffre Halloween (50 cartes)', cardCount: 50 },
      { type: 'halloween', name: 'Coffre Halloween x2 (50 cartes)', cardCount: 50 },
    ],
  },
  {
    id: 'joker_legendary_x2',
    title: '👑 Double Joker Légendaire Suprême',
    description: 'Choisissez 2 Cartes Légendaires au choix dans tout le catalogue !',
    rarity: 'legendary',
    tier: 6,
    price: 58000,
    type: 'joker_pick',
    jokerRarity: 'legendary',
  },
  {
    id: 'relic_full_pantheon',
    title: '🔱 Le Coffret Panthéon Ultime',
    description: 'Le Graal : 1 Coffre Ultra 50 + 1 Joker Épique + 1 Joker Légendaire',
    rarity: 'legendary',
    tier: 6,
    price: 60000,
    type: 'bundle',
    bundlePacks: [
      { type: 'ultra', name: 'Coffre Suprême Ultra (50 cartes)', cardCount: 50 },
    ],
  },
  {
    id: 'relic_infinity_deck',
    title: '💎 L\'Artefact d\'Infinité FLIPZ',
    description: '1 Coffre Ultra 50 + 2 Légendaires directes + Élixir Divin (x3 Chance)',
    rarity: 'legendary',
    tier: 6,
    price: 60000,
    type: 'bundle',
    bundlePacks: [
      { type: 'ultra', name: 'Coffre Suprême Ultra (50 cartes)', cardCount: 50 },
    ],
    bundlePotions: [
      { type: 'boost_luck', multiplier: 3.0, name: 'Élixir Divin (x3 Chance)' },
    ],
  },
];

// Simple deterministic PRNG based on numeric seed
function seededRandom(seed: number) {
  const x = Math.sin(seed++) * 10000;
  return x - Math.floor(x);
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
  let seed = cycleId * 1000;

  const pickFrom = (subPool: ShopCatalogItem[], count: number) => {
    const copy = [...subPool];
    for (let c = 0; c < count && copy.length > 0; c++) {
      const idx = Math.floor(seededRandom(seed++) * copy.length);
      selected.push(copy.splice(idx, 1)[0]);
    }
  };

  // 4 from Tier 1 (50 - 250)
  pickFrom(tier1, 4);

  // 4 from Tier 2 (300 - 950)
  pickFrom(tier2, 4);

  // 2 from Tier 3 (1000 - 3200)
  pickFrom(tier3, 2);

  // 1 from Tier 4 (3500 - 9500)
  pickFrom(tier4, 1);

  // 1 from Tier 5 & 6 (10000 - 50000)
  pickFrom(tier56, 1);

  return selected;
}
