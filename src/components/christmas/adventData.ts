import { GiftBoxColor } from './AdventGiftBox3D';

export interface AdventReward {
  day: number;
  title: string;
  subtitle: string;
  icon: string;
  type: 'card' | 'booster' | 'potion' | 'luck' | 'grand_gift';
  color?: GiftBoxColor;
  highlight?: boolean;
  packConfig?: {
    packType: 'standard' | 'lucky' | 'ultra' | 'custom';
    cardCount: number;
    boosterId?: string;
    boosterName?: string;
  };
  potionConfig?: {
    type: 'boost_luck' | 'boost_pack';
    name: string;
    description: string;
    config: Record<string, any>;
    quantity?: number;
  };
}

export const ADVENT_REWARDS: AdventReward[] = [
  { 
    day: 1, 
    title: 'Bienvenue en Décembre !', 
    subtitle: '1x Potion Sauve-Streak', 
    icon: '🧪', 
    type: 'potion',
    color: 'red',
    potionConfig: {
      type: 'boost_luck',
      name: 'Potion de Sauve-Streak',
      description: 'Protège votre streak quotidienne contre une interruption.',
      config: { duration_hours: 24, bonus: 1 },
      quantity: 1,
    }
  },
  { 
    day: 2, 
    title: 'Chaussette Surprise', 
    subtitle: '1x Booster Standard (5 Cartes)', 
    icon: '🧦', 
    type: 'booster',
    color: 'green',
    packConfig: {
      packType: 'standard',
      cardCount: 5,
      boosterName: 'Booster Surprise Standard',
    }
  },
  { 
    day: 3, 
    title: 'Poussière d’Étoiles', 
    subtitle: 'Boost Luck x2 (1 heure)', 
    icon: '✨', 
    type: 'luck',
    color: 'blue',
    potionConfig: {
      type: 'boost_luck',
      name: 'Poussière d’Étoiles Festives',
      description: 'Double vos chances de cartes légendaires pendant 1 heure.',
      config: { multiplier: 2, duration_hours: 1 },
      quantity: 1,
    }
  },
  { 
    day: 4, 
    title: 'Sucre d’Orge', 
    subtitle: '1x Booster Chanceux (5 Cartes)', 
    icon: '🍭', 
    type: 'booster',
    color: 'red',
    packConfig: {
      packType: 'lucky',
      cardCount: 5,
      boosterName: 'Booster Sucre d’Orge',
    }
  },
  { 
    day: 5, 
    title: '⭐ Palier 5 Jours : Week-end Givré', 
    subtitle: 'Boost Pack +2 Cartes (2 heures)', 
    icon: '⚡', 
    type: 'luck', 
    color: 'gold',
    highlight: true,
    potionConfig: {
      type: 'boost_pack',
      name: 'Élixir Polaire',
      description: 'Ajoute +2 cartes gratuites à chaque booster ouvert pendant 2h !',
      config: { bonus: 2, duration_hours: 2 },
      quantity: 1,
    }
  },
  { 
    day: 6, 
    title: 'Saint-Nicolas Féerique', 
    subtitle: '1x Booster de Noël Exclusif (5 Cartes)', 
    icon: '🎁', 
    type: 'booster',
    color: 'green',
    highlight: true,
    packConfig: {
      packType: 'custom',
      cardCount: 5,
      boosterId: 'christmas',
      boosterName: 'Booster Saint-Nicolas de Noël',
    }
  },
  { 
    day: 7, 
    title: 'Flocon Cristallin', 
    subtitle: '1x Potion Sauve-Streak', 
    icon: '❄️', 
    type: 'potion',
    color: 'blue',
    potionConfig: {
      type: 'boost_luck',
      name: 'Flocon Protecteur',
      description: 'Sauvegarde votre winstreak lors des grands froids.',
      config: { duration_hours: 24 },
      quantity: 1,
    }
  },
  { 
    day: 8, 
    title: 'Clochette Dorée', 
    subtitle: '1x Booster Standard (10 Cartes)', 
    icon: '🔔', 
    type: 'booster',
    color: 'red',
    packConfig: {
      packType: 'standard',
      cardCount: 10,
      boosterName: 'Booster Clochette Dorée (10 cartes)',
    }
  },
  { 
    day: 9, 
    title: 'Pain d’Épices Croustillant', 
    subtitle: 'Boost Luck x3 (1 heure)', 
    icon: '🍪', 
    type: 'luck',
    color: 'green',
    potionConfig: {
      type: 'boost_luck',
      name: 'Essence de Pain d’Épices',
      description: 'Multiplie par 3 votre chance de trouver des cartes ultra rares.',
      config: { multiplier: 3, duration_hours: 1 },
      quantity: 1,
    }
  },
  { 
    day: 10, 
    title: '⭐ Palier 10 Jours : Le Traîneau Décolle', 
    subtitle: '1x Booster Noël Chanceux (10 Cartes)', 
    icon: '🛷', 
    type: 'booster', 
    color: 'gold',
    highlight: true,
    packConfig: {
      packType: 'lucky',
      cardCount: 10,
      boosterId: 'christmas',
      boosterName: 'Pack Traîneau de Noël (10 Cartes)',
    }
  },
  { 
    day: 11, 
    title: 'Lueur Boréale', 
    subtitle: '1x Booster Standard (5 Cartes) + Potion', 
    icon: '🌌', 
    type: 'booster',
    color: 'blue',
    packConfig: {
      packType: 'standard',
      cardCount: 5,
      boosterName: 'Booster Lueur Boréale',
    }
  },
  { 
    day: 12, 
    title: 'Chocolat Chaud Gourmand', 
    subtitle: '1x Potion Sauve-Streak Réconfortante', 
    icon: '☕', 
    type: 'potion',
    color: 'red',
    potionConfig: {
      type: 'boost_luck',
      name: 'Potion Chocolat Chaud',
      description: 'Garde votre flamme de winstreak allumée toute la journée.',
      config: { duration_hours: 24 },
      quantity: 1,
    }
  },
  { 
    day: 13, 
    title: 'Lanterne des Lutins', 
    subtitle: '1x Booster Chanceux (10 Cartes)', 
    icon: '🏮', 
    type: 'booster',
    color: 'green',
    packConfig: {
      packType: 'lucky',
      cardCount: 10,
      boosterName: 'Booster Lanterne des Lutins',
    }
  },
  { 
    day: 14, 
    title: 'Étoile du Berger', 
    subtitle: 'Boost Pack Multiplicateur x2 (1h)', 
    icon: '⭐', 
    type: 'luck',
    color: 'blue',
    potionConfig: {
      type: 'boost_pack',
      name: 'Bénédiction de l’Étoile',
      description: 'Double le contenu de chaque booster ouvert !',
      config: { multiplier: 2, duration_hours: 1 },
      quantity: 1,
    }
  },
  { 
    day: 15, 
    title: '⭐ Palier 15 Jours : Mi-Parcours Royal', 
    subtitle: '1x Pack Ultra Légendaire (5 Cartes)', 
    icon: '🔥', 
    type: 'booster', 
    color: 'gold',
    highlight: true,
    packConfig: {
      packType: 'ultra',
      cardCount: 5,
      boosterName: 'Pack Ultra de Mi-Décembre',
    }
  },
  { 
    day: 16, 
    title: 'Guirlande Scintillante', 
    subtitle: '1x Potion Sauve-Streak', 
    icon: '🎀', 
    type: 'potion',
    color: 'red',
    potionConfig: {
      type: 'boost_luck',
      name: 'Ruban Protecteur',
      description: 'Sauvegarde de streak instantanée.',
      config: { duration_hours: 24 },
      quantity: 1,
    }
  },
  { 
    day: 17, 
    title: 'Bonnet Polaire du Père Noël', 
    subtitle: '1x Booster Noël (5 Cartes)', 
    icon: '🧣', 
    type: 'booster',
    color: 'green',
    packConfig: {
      packType: 'custom',
      cardCount: 5,
      boosterId: 'christmas',
      boosterName: 'Booster Bonnet Polaire',
    }
  },
  { 
    day: 18, 
    title: 'Boule à Neige Magique', 
    subtitle: 'Boost Luck x4 Légendaire (1h)', 
    icon: '🔮', 
    type: 'luck',
    color: 'blue',
    potionConfig: {
      type: 'boost_luck',
      name: 'Élixir de la Boule à Neige',
      description: 'Multiplie par 4 vos chances d’obtenir des cartes Légendaires.',
      config: { multiplier: 4, duration_hours: 1 },
      quantity: 1,
    }
  },
  { 
    day: 19, 
    title: 'Renne au Nez Rouge', 
    subtitle: '1x Potion Sauve-Streak Ultime', 
    icon: '🦌', 
    type: 'potion',
    color: 'red',
    potionConfig: {
      type: 'boost_luck',
      name: 'Étoile de Rudolph',
      description: 'Assure votre streak jusqu’au grand jour de Noël.',
      config: { duration_hours: 48 },
      quantity: 1,
    }
  },
  { 
    day: 20, 
    title: '⭐ Palier 20 Jours : Dernière Ligne Droite', 
    subtitle: '1x Méga Booster Noël (15 Cartes)', 
    icon: '🎁', 
    type: 'booster', 
    color: 'gold',
    highlight: true,
    packConfig: {
      packType: 'custom',
      cardCount: 15,
      boosterId: 'christmas',
      boosterName: 'Méga Pack Noël 15 Cartes',
    }
  },
  { 
    day: 21, 
    title: 'Solstice d’Hiver Éternel', 
    subtitle: '1x Booster Ultra (10 Cartes)', 
    icon: '❄️', 
    type: 'booster',
    color: 'blue',
    packConfig: {
      packType: 'ultra',
      cardCount: 10,
      boosterName: 'Booster Solstice d’Hiver',
    }
  },
  { 
    day: 22, 
    title: 'Couronne de Sapin Dorée', 
    subtitle: 'Boost Pack +3 Cartes (2h)', 
    icon: '🌲', 
    type: 'luck',
    color: 'green',
    potionConfig: {
      type: 'boost_pack',
      name: 'Sève de Sapin Magique',
      description: 'Ajoute +3 cartes gratuites dans chaque booster pendant 2 heures.',
      config: { bonus: 3, duration_hours: 2 },
      quantity: 1,
    }
  },
  { 
    day: 23, 
    title: 'La Veille du Réveillon', 
    subtitle: 'Boost Luck x5 Suprême (2h)', 
    icon: '✨', 
    type: 'luck',
    color: 'blue',
    potionConfig: {
      type: 'boost_luck',
      name: 'Larmes d’Étoile de Noël',
      description: 'Chance décuplée x5 pour décrocher les cartes les plus rares de Flipz.',
      config: { multiplier: 5, duration_hours: 2 },
      quantity: 1,
    }
  },
  { 
    day: 24, 
    title: '🌟 Le Réveillon de Noël !', 
    subtitle: '1x Booster Spécial Noël (20 Cartes Exclusives)', 
    icon: '🌟', 
    type: 'booster', 
    color: 'red',
    highlight: true,
    packConfig: {
      packType: 'custom',
      cardCount: 20,
      boosterId: 'christmas',
      boosterName: 'Grand Pack Réveillon de Noël (20 Cartes)',
    }
  },
  { 
    day: 25, 
    title: '🎄🎅 JOYEUX NOËL : LE GRAND CADEAU ULTIME', 
    subtitle: 'Coffre Suprême du Père Noël (Pack 20 Cartes + Pack Ultra + Potions Divines)', 
    icon: '🎄', 
    type: 'grand_gift', 
    color: 'gold',
    highlight: true,
    packConfig: {
      packType: 'ultra',
      cardCount: 20,
      boosterId: 'christmas',
      boosterName: 'Coffre Suprême du Père Noël',
    },
    potionConfig: {
      type: 'boost_luck',
      name: 'Miracle de Noël Suprême',
      description: 'Boost Luck x5 & Pack Bonus pendant tout le jour de Noël.',
      config: { multiplier: 5, duration_hours: 24 },
      quantity: 2,
    }
  },
];
