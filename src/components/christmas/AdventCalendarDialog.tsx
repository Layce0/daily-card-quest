import { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { 
  Gift, Lock, Check, Sparkles, Play, Star, Calendar, 
  Clock, X, ChevronRight, Award, Trophy, Package, Eye, LayoutGrid, Home
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useSfx } from '@/hooks/useSfx';
import { useAdMob } from '@/hooks/useAdMob';
import { useInventory } from '@/hooks/useInventory';
import { AdventGiftBox3D, GiftBoxColor } from './AdventGiftBox3D';
import advent3dSceneImg from '@/assets/advent-3d-scene.jpg';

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

const STORAGE_KEY = 'flipz_advent_claimed_days';

// BOUTON 3D CARTOON "OUVRIR LE CADEAU !" AVEC NEIGE ONDULÉE (Fidèle à l'image fournie)
interface Christmas3DButtonProps {
  onClick?: () => void;
  disabled?: boolean;
  label?: string;
  sublabel?: string;
}

const Christmas3DButton = memo(({ onClick, disabled = false, label = "OUVRIR LE CADEAU !", sublabel }: Christmas3DButtonProps) => {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "relative group cursor-pointer select-none transition-all duration-200 outline-none max-w-md w-full",
        disabled ? "opacity-75 cursor-not-allowed" : "hover:scale-[1.03] active:translate-y-1 active:scale-[0.99]"
      )}
    >
      {/* 3D Base depth (socle bois/chocolat foncé 3D) */}
      <div className="absolute inset-0 translate-y-2 rounded-3xl bg-[#301004] border-2 border-[#1c0802] shadow-[0_10px_25px_rgba(0,0,0,0.85)]" />

      {/* Face principale dorée brillante */}
      <div className="relative px-6 sm:px-10 py-3.5 sm:py-4 rounded-3xl bg-gradient-to-b from-[#fde047] via-[#f59e0b] to-[#d97706] border-2 border-[#fef08a] shadow-[inset_0_2px_4px_rgba(255,255,255,0.85),inset_0_-4px_6px_rgba(180,83,9,0.7)] flex flex-col items-center justify-center">
        
        {/* Banc de neige ondulé 3D avec gouttes sur le dessus du bouton */}
        <div className="absolute -top-3 left-4 right-4 h-4 pointer-events-none overflow-visible">
          <svg viewBox="0 0 240 20" preserveAspectRatio="none" className="w-full h-full drop-shadow-[0_2px_3px_rgba(0,0,0,0.35)]">
            <path d="M0 8 Q15 17 30 10 Q45 3 60 12 Q75 20 90 10 Q105 2 120 13 Q135 19 150 10 Q165 2 180 12 Q195 20 210 11 Q225 3 240 8 L240 0 L0 0 Z" fill="#ffffff" />
            <path d="M0 6 Q15 15 30 8 Q45 2 60 10 Q75 17 90 8 Q105 1 120 11 Q135 16 150 8 Q165 1 180 10 Q195 17 210 9 Q225 2 240 6 L240 0 L0 0 Z" fill="#f0f9ff" opacity="0.9" />
          </svg>
        </div>

        {/* Ligne de texte principale avec flocons */}
        <div className="flex items-center justify-center gap-2 sm:gap-3">
          <span className="text-xl sm:text-2xl text-white drop-shadow-[0_2px_0_#000] animate-pulse">❄</span>
          <span className="font-display text-lg sm:text-2xl font-black uppercase tracking-wider text-white drop-shadow-[0_2px_0_#000] drop-shadow-[0_4px_10px_rgba(0,0,0,0.9)]">
            {label}
          </span>
          <span className="text-xl sm:text-2xl text-white drop-shadow-[0_2px_0_#000] animate-pulse">❄</span>
        </div>

        {sublabel && (
          <span className="text-[11px] font-extrabold text-amber-950/90 -mt-0.5 tracking-tight">
            {sublabel}
          </span>
        )}
      </div>
    </button>
  );
});
Christmas3DButton.displayName = 'Christmas3DButton';

interface AdventCalendarDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const AdventCalendarDialog = memo(({ open, onOpenChange }: AdventCalendarDialogProps) => {
  const { play } = useSfx();
  const { showRewardedAd } = useAdMob();
  const { addPack, addPotion } = useInventory();

  // Liste des jours réclamés
  const [claimedDays, setClaimedDays] = useState<Set<number>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return new Set(JSON.parse(raw));
    } catch {}
    return new Set<number>();
  });

  // Mode Démo / Test : permet de débloquer ou tester n'importe quel jour
  const [demoMode, setDemoMode] = useState<boolean>(() => {
    return new Date().getMonth() !== 11;
  });

  // Jour actuel de décembre
  const now = new Date();
  const isDecember = now.getMonth() === 11;
  const currentDayOfMonth = isDecember ? Math.min(25, Math.max(1, now.getDate())) : 1;

  // Jour sélectionné dans le chalet 3D (par défaut : le jour actuel ou premier non réclamé)
  const [selectedDay, setSelectedDay] = useState<number>(() => {
    return currentDayOfMonth;
  });

  // Vue sélectionnée : 'chalet' (la scène 3D complète) ou 'grid' (la grille des 25 cadeaux)
  const [viewMode, setViewMode] = useState<'chalet' | 'grid'>('chalet');

  // Modal de célébration & unboxing
  const [celebrationReward, setCelebrationReward] = useState<AdventReward | null>(null);
  const [isOpening, setIsOpening] = useState(false);

  // Nombre de jours réclamés sur 25
  const claimedCount = claimedDays.size;
  const progressPercent = Math.min(100, Math.round((claimedCount / 25) * 100));

  // Récupérer l'objet de récompense du jour sélectionné
  const activeReward = useMemo(() => {
    return ADVENT_REWARDS.find(r => r.day === selectedDay) || ADVENT_REWARDS[0];
  }, [selectedDay]);

  // Statut du jour sélectionné
  const isSelectedClaimed = claimedDays.has(selectedDay);
  const isSelectedToday = demoMode ? !isSelectedClaimed : selectedDay === currentDayOfMonth;
  const isSelectedPast = demoMode ? false : selectedDay < currentDayOfMonth;
  const isSelectedFuture = demoMode ? false : selectedDay > currentDayOfMonth;

  // Exécuter l'ouverture d'un cadeau
  const handleOpenGift = useCallback(async (reward: AdventReward) => {
    const isClaimed = claimedDays.has(reward.day);
    if (isClaimed) {
      // Déjà réclamé : afficher l'aperçu de la récompense
      setCelebrationReward(reward);
      play('navClick');
      return;
    }

    const isPast = !demoMode && reward.day < currentDayOfMonth;
    const isFuture = !demoMode && reward.day > currentDayOfMonth;

    if (isFuture) {
      toast.info(`Ce cadeau sera déverrouillé le ${reward.day} Décembre !`);
      play('error');
      return;
    }

    if (isPast) {
      const success = await showRewardedAd();
      if (!success) {
        toast.error("Impossible de charger la publicité pour rattraper ce jour.");
        return;
      }
    }

    setIsOpening(true);
    play('packTear');

    setTimeout(() => {
      // 1. Sauvegarder l'état
      setClaimedDays(prev => {
        const next = new Set(prev).add(reward.day);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(next)));
        } catch {}
        return next;
      });

      // 2. Créditer les véritables récompenses dans l'inventaire Flipz
      if (reward.packConfig) {
        addPack({
          packType: reward.packConfig.packType,
          cardCount: reward.packConfig.cardCount,
          boosterId: reward.packConfig.boosterId,
          boosterName: reward.packConfig.boosterName,
          source: 'winstreak',
        });
      }

      if (reward.potionConfig) {
        addPotion({
          type: reward.potionConfig.type,
          name: reward.potionConfig.name,
          description: reward.potionConfig.description,
          config: reward.potionConfig.config,
        }, reward.potionConfig.quantity || 1);
      }

      setIsOpening(false);
      setCelebrationReward(reward);
      play('legendaryReveal');
      toast.success(`🎁 Cadeau du ${reward.day} Décembre déballé avec succès !`);
    }, 750);
  }, [claimedDays, demoMode, currentDayOfMonth, play, showRewardedAd, addPack, addPotion]);

  // Réinitialiser les jours pour le mode test
  const handleResetDays = () => {
    localStorage.removeItem(STORAGE_KEY);
    setClaimedDays(new Set());
    toast.info("Calendrier réinitialisé pour vos tests !");
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-5xl w-[96vw] max-h-[94vh] p-0 overflow-hidden bg-[#0c0404] border-2 border-amber-500/50 text-foreground select-none shadow-[0_0_60px_rgba(245,158,11,0.45)] rounded-3xl focus:outline-none">
          
          {/* BARRE DE CONTRÔLES SUPÉRIEURE (Header) */}
          <div className="relative z-30 px-3 sm:px-6 py-2.5 bg-gradient-to-b from-black/90 via-black/70 to-transparent flex items-center justify-between border-b border-white/10 backdrop-blur-md">
            {/* Titre & Progression */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center font-black text-black text-sm shadow-md">
                F
              </div>
              <div>
                <h3 className="font-display text-sm sm:text-base font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-200 leading-tight">
                  CALENDRIER DE L'AVENT
                </h3>
                <p className="text-[11px] text-amber-200/80 font-semibold flex items-center gap-1.5">
                  <Gift className="w-3 h-3 text-amber-400" />
                  {claimedCount} / 25 Ouverts ({progressPercent}%)
                </p>
              </div>
            </div>

            {/* Sélecteur de vue & Outils de test */}
            <div className="flex items-center gap-2">
              {/* Bascule Chalet 3D vs Grille */}
              <div className="flex items-center p-0.5 rounded-xl bg-black/60 border border-white/15 text-xs">
                <button
                  type="button"
                  onClick={() => setViewMode('chalet')}
                  className={cn(
                    "px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all cursor-pointer",
                    viewMode === 'chalet' ? "bg-amber-400 text-black shadow-sm" : "text-white/70 hover:text-white"
                  )}
                >
                  <Home className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Chalet 3D</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={cn(
                    "px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all cursor-pointer",
                    viewMode === 'grid' ? "bg-amber-400 text-black shadow-sm" : "text-white/70 hover:text-white"
                  )}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Grille 25</span>
                </button>
              </div>

              {/* Mode Test (pratique pour tester tous les jours hors saison) */}
              <button
                type="button"
                onClick={() => setDemoMode(p => !p)}
                className="hidden sm:inline-block px-2.5 py-1 rounded-xl bg-red-950/60 hover:bg-red-900 border border-red-700/50 text-[10px] font-bold text-amber-200 cursor-pointer"
                title="Bascule entre mode déverrouillé et mode jour réel"
              >
                {demoMode ? 'Mode Test ON' : 'Mode Réel'}
              </button>

              {claimedCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetDays}
                  className="hidden sm:inline-block text-[10px] text-red-400 hover:text-red-300 underline cursor-pointer"
                >
                  Reset
                </button>
              )}

              {/* Bouton fermer */}
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="w-8 h-8 rounded-full bg-black/70 hover:bg-black/90 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* VUE 1 : CHALET DE NOËL 3D (Exactement le style de l'image fournie) */}
          {viewMode === 'chalet' ? (
            <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] max-h-[82vh] overflow-hidden flex flex-col justify-between">
              
              {/* IMAGE DE FOND 3D DU CHALET & DU SAPIN */}
              <img
                src={advent3dSceneImg}
                alt="Chalet de Noël 3D"
                className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
              />

              {/* OMBRAGE ET EFFET DE LUMIÈRE 3D */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 pointer-events-none" />

              {/* ÉTOILE DU SOMMET "F" (Flipz Golden Star) */}
              <div className="relative z-10 pt-2 flex flex-col items-center">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-600 border-2 border-amber-200 flex items-center justify-center text-black font-display font-black text-2xl shadow-[0_0_30px_rgba(251,191,36,0.9)] animate-pulse">
                  F
                </div>
              </div>

              {/* ZONE CENTRALE : PYRAMIDE DES CADEAUX 3D INTERACTIFS */}
              <div className="relative z-10 px-4 flex flex-col items-center justify-center my-auto">
                
                {/* RANGEE SUPERIEURE DE CADEAUX */}
                <div className="flex items-end justify-center gap-1.5 sm:gap-3 mb-1">
                  {[20, 14, 10, 16].map(day => {
                    const r = ADVENT_REWARDS.find(x => x.day === day)!;
                    const st = claimedDays.has(day) ? 'claimed' : (demoMode || day === currentDayOfMonth) ? 'available' : (day < currentDayOfMonth ? 'catchup' : 'locked');
                    return (
                      <AdventGiftBox3D
                        key={day}
                        day={day}
                        color={r.color}
                        status={st}
                        isSelected={selectedDay === day}
                        rewardIcon={r.icon}
                        rewardTitle={r.title}
                        size="sm"
                        onClick={() => setSelectedDay(day)}
                      />
                    );
                  })}
                </div>

                {/* RANGEE INTERMEDIAIRE 1 */}
                <div className="flex items-end justify-center gap-1.5 sm:gap-2.5 mb-1">
                  {[4, 11, 3, 18, 12, 5, 13].map(day => {
                    const r = ADVENT_REWARDS.find(x => x.day === day)!;
                    const st = claimedDays.has(day) ? 'claimed' : (demoMode || day === currentDayOfMonth) ? 'available' : (day < currentDayOfMonth ? 'catchup' : 'locked');
                    return (
                      <AdventGiftBox3D
                        key={day}
                        day={day}
                        color={r.color}
                        status={st}
                        isSelected={selectedDay === day}
                        rewardIcon={r.icon}
                        rewardTitle={r.title}
                        size="sm"
                        onClick={() => setSelectedDay(day)}
                      />
                    );
                  })}
                </div>

                {/* RANGEE DU MILIEU AVEC LE CADEAU ACTIF EN GRAND AU CENTRE */}
                <div className="flex items-center justify-center gap-2 sm:gap-4 my-1">
                  {/* Cadeaux à gauche */}
                  <div className="flex items-end gap-1.5 sm:gap-2">
                    {[17, 6, 23].map(day => {
                      const r = ADVENT_REWARDS.find(x => x.day === day)!;
                      const st = claimedDays.has(day) ? 'claimed' : (demoMode || day === currentDayOfMonth) ? 'available' : (day < currentDayOfMonth ? 'catchup' : 'locked');
                      return (
                        <AdventGiftBox3D
                          key={day}
                          day={day}
                          color={r.color}
                          status={st}
                          isSelected={selectedDay === day}
                          rewardIcon={r.icon}
                          rewardTitle={r.title}
                          size="sm"
                          onClick={() => setSelectedDay(day)}
                        />
                      );
                    })}
                  </div>

                  {/* LE GRAND CADEAU MIS EN LUMIÈRE (Spotlight du jour sélectionné) */}
                  <div className="relative mx-1 sm:mx-2">
                    <AdventGiftBox3D
                      day={activeReward.day}
                      color={activeReward.color || 'red'}
                      status={
                        claimedDays.has(activeReward.day) 
                          ? 'claimed' 
                          : (demoMode || activeReward.day === currentDayOfMonth)
                          ? 'available'
                          : (activeReward.day < currentDayOfMonth ? 'catchup' : 'locked')
                      }
                      isSelected={true}
                      isMainSpotlight={true}
                      rewardIcon={activeReward.icon}
                      rewardTitle={activeReward.title}
                      size="md"
                      onClick={() => handleOpenGift(activeReward)}
                    />
                  </div>

                  {/* Cadeaux à droite */}
                  <div className="flex items-end gap-1.5 sm:gap-2">
                    {[8, 15, 9].map(day => {
                      const r = ADVENT_REWARDS.find(x => x.day === day)!;
                      const st = claimedDays.has(day) ? 'claimed' : (demoMode || day === currentDayOfMonth) ? 'available' : (day < currentDayOfMonth ? 'catchup' : 'locked');
                      return (
                        <AdventGiftBox3D
                          key={day}
                          day={day}
                          color={r.color}
                          status={st}
                          isSelected={selectedDay === day}
                          rewardIcon={r.icon}
                          rewardTitle={r.title}
                          size="sm"
                          onClick={() => setSelectedDay(day)}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* RANGEE INFERIEURE / BASE DU CHALET */}
                <div className="flex items-end justify-center gap-1.5 sm:gap-2.5">
                  {[22, 7, 2, 24, 21, 19, 25].map(day => {
                    const r = ADVENT_REWARDS.find(x => x.day === day)!;
                    const st = claimedDays.has(day) ? 'claimed' : (demoMode || day === currentDayOfMonth) ? 'available' : (day < currentDayOfMonth ? 'catchup' : 'locked');
                    return (
                      <AdventGiftBox3D
                        key={day}
                        day={day}
                        color={r.color}
                        status={st}
                        isSelected={selectedDay === day}
                        rewardIcon={r.icon}
                        rewardTitle={r.title}
                        size="sm"
                        onClick={() => setSelectedDay(day)}
                      />
                    );
                  })}
                </div>
              </div>

              {/* PIED DU CHALET : LE GROS BOUTON 3D ENNEIGÉ "OUVRIR LE CADEAU !" */}
              <div className="relative z-20 pb-4 pt-1 px-4 flex flex-col items-center">
                <Christmas3DButton
                  onClick={() => handleOpenGift(activeReward)}
                  label={
                    isSelectedClaimed
                      ? "CADEAU DÉJÀ DÉBALLÉ (VOIR)"
                      : isSelectedToday
                      ? `OUVRIR LE CADEAU DU JOUR ${activeReward.day} !`
                      : isSelectedPast
                      ? `RATTRAPER AVEC PUB (JOUR ${activeReward.day})`
                      : `VERROUILLÉ (JOUR ${activeReward.day})`
                  }
                  sublabel={activeReward.title}
                />
              </div>
            </div>
          ) : (
            /* VUE 2 : GRILLE COMPLÈTE DES 25 CADEAUX EN 3D */
            <div className="p-4 sm:p-6 max-h-[82vh] overflow-y-auto space-y-4 bg-gradient-to-b from-[#180808] to-[#080202]">
              <div className="text-center space-y-1">
                <h4 className="font-display text-lg font-black text-amber-300">
                  Vue Grille des 25 Jours de Noël
                </h4>
                <p className="text-xs text-muted-foreground">
                  Cliquez sur n'importe quel cadeau pour le sélectionner et le déballer !
                </p>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-5 gap-3 sm:gap-4 justify-items-center">
                {ADVENT_REWARDS.map(r => {
                  const st = claimedDays.has(r.day)
                    ? 'claimed'
                    : (demoMode || r.day === currentDayOfMonth)
                    ? 'available'
                    : (r.day < currentDayOfMonth ? 'catchup' : 'locked');

                  return (
                    <div key={r.day} className="flex flex-col items-center gap-1">
                      <AdventGiftBox3D
                        day={r.day}
                        color={r.color}
                        status={st}
                        isSelected={selectedDay === r.day}
                        rewardIcon={r.icon}
                        rewardTitle={r.title}
                        size="md"
                        onClick={() => {
                          setSelectedDay(r.day);
                          handleOpenGift(r);
                        }}
                      />
                      <span className="text-[10px] font-bold text-amber-200/80 truncate max-w-[80px]">
                        {r.title}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* MODAL 3D D'UNBOXING & CÉLÉBRATION EN DIRECT (Ouverture du cadeau) */}
      {celebrationReward && (
        <Dialog open={!!celebrationReward} onOpenChange={() => setCelebrationReward(null)}>
          <DialogContent className="max-w-md p-6 bg-gradient-to-b from-[#240808] via-[#1a0505] to-[#0a0202] border-2 border-amber-400 text-center text-foreground select-none shadow-[0_0_60px_rgba(245,158,11,0.7)] rounded-3xl animate-unwrap-burst">
            
            {/* Rayons solaires dorés rotatifs en 3D */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none rounded-3xl opacity-25">
              <div className="absolute -inset-24 bg-[radial-gradient(circle,_rgba(251,191,36,0.6)_0%,_transparent_70%)] animate-sunburst-spin" />
            </div>

            <div className="relative z-10 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 text-xs font-black uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                CADEAU DU {celebrationReward.day} DÉCEMBRE
                <Sparkles className="w-3.5 h-3.5" />
              </div>

              {/* Boîte Cadeau 3D qui saute de joie */}
              <div className="w-24 h-24 mx-auto flex items-center justify-center text-6xl drop-shadow-[0_0_25px_rgba(251,191,36,0.8)] animate-bounce">
                {celebrationReward.icon}
              </div>

              <div>
                <h3 className="font-display text-2xl font-black text-white drop-shadow-md">
                  {celebrationReward.title}
                </h3>
                <p className="mt-1 text-sm font-extrabold text-amber-300">
                  {celebrationReward.subtitle}
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-black/60 border border-amber-500/30 text-xs text-amber-100/90 leading-relaxed shadow-inner">
                {celebrationReward.packConfig
                  ? "🎉 Le booster a été ajouté directement à votre Inventaire ! Vous pouvez l'ouvrir quand vous voulez."
                  : celebrationReward.potionConfig
                  ? "🧪 La potion a été ajoutée à votre réserve de potions dans l'Inventaire !"
                  : "✨ Récompense festive active sur votre compte Flipz !"}
              </div>

              {/* Bouton de confirmation */}
              <Button
                type="button"
                onClick={() => setCelebrationReward(null)}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:from-amber-500 hover:to-amber-400 text-black font-black text-sm uppercase tracking-wider shadow-xl cursor-pointer"
              >
                GÉNIAL, MERCI ! 🎁
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
});

AdventCalendarDialog.displayName = 'AdventCalendarDialog';
