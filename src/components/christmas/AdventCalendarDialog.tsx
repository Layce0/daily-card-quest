import { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { 
  Gift, Lock, Check, Sparkles, Play, Star, Calendar, 
  Flame, Zap, Clock, X, ChevronRight, Award, Trophy, Package
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useSfx } from '@/hooks/useSfx';
import { useAdMob } from '@/hooks/useAdMob';
import { useInventory } from '@/hooks/useInventory';

export interface AdventReward {
  day: number;
  title: string;
  subtitle: string;
  icon: string;
  type: 'card' | 'booster' | 'potion' | 'luck' | 'grand_gift';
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

// Guirlande lumineuse animée en haut du calendrier
const ChristmasGarland = memo(() => {
  const bulbs = [
    { color: '#ef4444', glow: 'rgba(239,68,68,0.9)' },
    { color: '#fbbf24', glow: 'rgba(251,191,36,0.9)' },
    { color: '#10b981', glow: 'rgba(16,185,129,0.9)' },
    { color: '#38bdf8', glow: 'rgba(56,189,248,0.9)' },
    { color: '#ec4899', glow: 'rgba(236,72,153,0.9)' },
    { color: '#fbbf24', glow: 'rgba(251,191,36,0.9)' },
    { color: '#ef4444', glow: 'rgba(239,68,68,0.9)' },
    { color: '#10b981', glow: 'rgba(16,185,129,0.9)' },
    { color: '#38bdf8', glow: 'rgba(56,189,248,0.9)' },
    { color: '#fbbf24', glow: 'rgba(251,191,36,0.9)' },
    { color: '#ef4444', glow: 'rgba(239,68,68,0.9)' },
    { color: '#10b981', glow: 'rgba(16,185,129,0.9)' },
  ];

  return (
    <div className="relative w-full h-8 overflow-hidden pointer-events-none mb-1 flex items-center justify-between px-2">
      {/* Câble de la guirlande */}
      <div className="absolute top-2 left-0 right-0 h-[2px] bg-emerald-950/80 rounded-full" />

      {bulbs.map((bulb, idx) => (
        <div key={idx} className="relative flex flex-col items-center">
          {/* Culot de l'ampoule */}
          <div className="w-1.5 h-1.5 bg-amber-900 rounded-t-sm" />
          {/* Ampoule lumineuse clignotante */}
          <div
            className="w-2.5 h-3.5 rounded-full animate-bulb-twinkle"
            style={{
              backgroundColor: bulb.color,
              color: bulb.color,
              animationDelay: `${(idx % 4) * 0.45}s`,
            }}
          />
        </div>
      ))}
    </div>
  );
});
ChristmasGarland.displayName = 'ChristmasGarland';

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

  // Modal de célébration & déballage en direct
  const [celebrationReward, setCelebrationReward] = useState<AdventReward | null>(null);
  const [isUnwrapping, setIsUnwrapping] = useState(false);

  // Modal d'inspection (quand on clique sur une case pour voir ce qu'elle contient)
  const [inspectedReward, setInspectedReward] = useState<AdventReward | null>(null);

  // Mode Démo / Test : permet de débloquer ou réinitialiser n'importe quel jour pour tester
  const [demoMode, setDemoMode] = useState<boolean>(() => {
    // Si on n'est pas en décembre, activer le mode test par défaut pour faciliter la vérification
    return new Date().getMonth() !== 11;
  });

  // Jour actuel de décembre
  const now = new Date();
  const isDecember = now.getMonth() === 11;
  const currentDayOfMonth = isDecember ? Math.min(25, Math.max(1, now.getDate())) : (demoMode ? 1 : 1);

  // Nombre de jours réclamés sur 25
  const claimedCount = claimedDays.size;
  const progressPercent = Math.min(100, Math.round((claimedCount / 25) * 100));

  // Paliers majeurs
  const MILESTONES = [5, 10, 15, 20, 25];

  // Exécuter la réclamation d'un cadeau
  const handleClaim = useCallback(async (reward: AdventReward, isCatchup: boolean) => {
    if (isCatchup) {
      const success = await showRewardedAd();
      if (!success) {
        toast.error("Impossible de charger la vidéo publicitaire pour rattraper ce jour.");
        return;
      }
    }

    setIsUnwrapping(true);
    play('packTear');

    setTimeout(() => {
      // 1. Enregistrer le jour dans le state & localStorage
      setClaimedDays(prev => {
        const next = new Set(prev).add(reward.day);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(next)));
        } catch {}
        return next;
      });

      // 2. Créditer les véritables objets dans l'inventaire Flipz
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

      setIsUnwrapping(false);
      setCelebrationReward(reward);
      play('legendaryReveal');
      toast.success(`🎄 Jour ${reward.day} ouvert avec succès ! Récompense ajoutée à votre inventaire.`);
    }, 750);
  }, [play, showRewardedAd, addPack, addPotion]);

  // Réinitialiser les jours pour le mode test
  const handleResetDaysForTesting = () => {
    localStorage.removeItem(STORAGE_KEY);
    setClaimedDays(new Set());
    toast.info("Calendrier réinitialisé pour vos tests !");
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-xl max-h-[92vh] overflow-y-auto p-0 bg-gradient-to-b from-[#180808] via-[#120606] to-[#0a0303] border-2 border-red-700/60 text-foreground select-none shadow-[0_0_50px_rgba(220,38,38,0.35)] rounded-3xl focus:outline-none">
          
          {/* En-tête féerique avec Guirlande et En-tête */}
          <div className="relative pt-3 pb-4 px-4 sm:px-6 bg-gradient-to-b from-red-950/70 via-red-900/30 to-transparent border-b border-red-800/30">
            {/* Guirlande lumineuse */}
            <ChristmasGarland />

            {/* Titre & sous-titre */}
            <div className="text-center relative z-10 space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-950/90 border border-amber-500/40 text-amber-300 text-[11px] font-black uppercase tracking-wider shadow-inner">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                <span>Événement Magique de Noël</span>
                <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-200 drop-shadow-[0_2px_10px_rgba(245,158,11,0.5)]">
                CALENDRIER DE L'AVENT
              </h2>

              <p className="text-xs text-amber-100/75 max-w-sm mx-auto">
                25 jours féeriques, 25 cadeaux exclusifs à déballer jusqu'au grand jour de Noël !
              </p>
            </div>

            {/* Barre de Progression & Paliers Majeurs */}
            <div className="mt-4 p-3 rounded-2xl bg-black/40 border border-amber-500/30 backdrop-blur-md">
              <div className="flex items-center justify-between text-xs font-bold mb-2">
                <span className="text-amber-200 flex items-center gap-1.5">
                  <Gift className="w-4 h-4 text-amber-400" />
                  Progression : <span className="text-white font-extrabold">{claimedCount} / 25</span> Cadeaux Ouverts
                </span>
                <span className="text-amber-300 font-extrabold bg-amber-500/20 px-2 py-0.5 rounded-full text-[10px]">
                  {progressPercent}%
                </span>
              </div>

              {/* Barre de progression candy-cane */}
              <div className="relative h-3 w-full bg-black/60 rounded-full overflow-hidden border border-amber-500/30 shadow-inner">
                <div
                  className="h-full bg-gradient-to-r from-red-600 via-amber-500 to-yellow-400 rounded-full transition-all duration-700 shadow-[0_0_12px_rgba(245,158,11,0.8)]"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              {/* Paliers étapes affichés en dessous */}
              <div className="flex items-center justify-between mt-2 pt-1 px-1 border-t border-white/5 text-[10px]">
                {MILESTONES.map((m) => {
                  const isReached = claimedCount >= m;
                  return (
                    <div key={m} className="flex flex-col items-center gap-0.5">
                      <span className={cn(
                        "w-5 h-5 rounded-full flex items-center justify-center font-black text-[9px] border transition-all",
                        isReached 
                          ? "bg-amber-400 text-black border-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.8)]"
                          : "bg-black/60 text-muted-foreground border-white/10"
                      )}>
                        {isReached ? '✓' : m}
                      </span>
                      <span className={cn(
                        "text-[9px] font-semibold",
                        isReached ? "text-amber-300" : "text-white/40"
                      )}>
                        {m === 25 ? '🎅 Fin' : `J${m}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Outils Mode Démo (très pratique pour tester hors saison) */}
            <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground px-1">
              <span className="flex items-center gap-1 text-amber-200/80">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                {isDecember 
                  ? `Aujourd'hui : ${currentDayOfMonth} Décembre`
                  : "Aperçu de la saison de Noël"}
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setDemoMode(prev => !prev)}
                  className="text-[10px] text-amber-300/80 hover:text-amber-200 underline cursor-pointer"
                  title="Permet de débloquer les jours pour tester l'animation"
                >
                  {demoMode ? 'Mode Réel' : 'Mode Test (Débloquer tout)'}
                </button>
                {claimedCount > 0 && (
                  <button
                    onClick={handleResetDaysForTesting}
                    className="text-[10px] text-red-400 hover:text-red-300 underline cursor-pointer"
                  >
                    Réinitialiser
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Grille des 25 Cases de l'Avent */}
          <div className="p-4 sm:p-6 space-y-3">
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
              {ADVENT_REWARDS.map((reward) => {
                const isClaimed = claimedDays.has(reward.day);
                // Si mode test activé, on peut ouvrir n'importe quel jour non réclamé !
                const isToday = demoMode ? !isClaimed : reward.day === currentDayOfMonth;
                const isPast = demoMode ? false : reward.day < currentDayOfMonth;
                const isFuture = demoMode ? false : reward.day > currentDayOfMonth;

                // Case spéciale jour 25
                if (reward.day === 25) {
                  return (
                    <div
                      key={reward.day}
                      onClick={() => {
                        if (isClaimed) {
                          setInspectedReward(reward);
                        } else if (isToday || (demoMode && !isClaimed)) {
                          handleClaim(reward, false);
                        } else if (isPast) {
                          handleClaim(reward, true);
                        } else {
                          setInspectedReward(reward);
                        }
                      }}
                      className={cn(
                        "col-span-4 sm:col-span-5 relative p-4 rounded-2xl border-2 transition-all duration-300 group cursor-pointer flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xl overflow-hidden",
                        isClaimed
                          ? "bg-gradient-to-r from-red-950/40 via-amber-950/30 to-red-950/40 border-amber-500/30 opacity-80"
                          : "bg-gradient-to-r from-red-900/90 via-red-800 to-amber-900/90 border-amber-400 shadow-[0_0_30px_rgba(245,158,11,0.5)] hover:scale-[1.01] active:scale-[0.99]"
                      )}
                    >
                      {/* Lueur de fond dorée */}
                      <div className="absolute -inset-1 bg-gradient-to-r from-amber-500/20 via-red-500/20 to-amber-500/20 blur-lg pointer-events-none" />

                      <div className="relative flex items-center gap-3">
                        {/* Grosse boîte cadeau animée */}
                        <div className={cn(
                          "w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-lg border-2 transition-transform duration-300",
                          isClaimed 
                            ? "bg-amber-950/60 border-amber-500/40"
                            : "bg-gradient-to-br from-amber-400 to-amber-600 border-amber-200 text-black shadow-amber-500/50 animate-gift-shake group-hover:scale-110"
                        )}>
                          {isClaimed ? '🎁' : '🎄'}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black uppercase tracking-wider text-amber-300 bg-black/40 px-2 py-0.5 rounded-full border border-amber-400/30">
                              25 DÉCEMBRE
                            </span>
                            <span className="text-xs font-bold text-amber-200 flex items-center gap-1">
                              <CrownIcon className="w-3.5 h-3.5 text-amber-400 fill-current" />
                              Grand Cadeau Suprême
                            </span>
                          </div>
                          <h3 className="font-display text-base sm:text-lg font-black text-white drop-shadow-md">
                            {reward.title}
                          </h3>
                          <p className="text-xs text-amber-100/80">
                            {reward.subtitle}
                          </p>
                        </div>
                      </div>

                      {/* Bouton d'action */}
                      <div className="relative w-full sm:w-auto flex justify-end">
                        {isClaimed ? (
                          <div className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
                            <Check className="w-4 h-4" />
                            Déballé & Ajouté à l'inventaire
                          </div>
                        ) : isToday || (demoMode && !isClaimed) ? (
                          <button
                            type="button"
                            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-black font-black text-xs uppercase tracking-wider shadow-lg hover:shadow-amber-500/50 transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <Sparkles className="w-4 h-4 fill-current" />
                            OUVRIR MON GRAND CADEAU !
                          </button>
                        ) : isPast ? (
                          <button
                            type="button"
                            className="w-full sm:w-auto px-5 py-2 rounded-xl bg-amber-500 text-black font-black text-xs uppercase flex items-center justify-center gap-1.5 shadow-md active:scale-95"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" /> Rattraper (Pub)
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-black/50 border border-white/10 text-muted-foreground text-xs font-bold">
                            <Lock className="w-3.5 h-3.5" />
                            Déblocage le 25 Décembre
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }

                // Cases 1 à 24
                return (
                  <button
                    key={reward.day}
                    type="button"
                    onClick={() => {
                      if (isClaimed) {
                        setInspectedReward(reward);
                      } else if (isToday || (demoMode && !isClaimed)) {
                        handleClaim(reward, false);
                      } else if (isPast) {
                        handleClaim(reward, true);
                      } else {
                        setInspectedReward(reward);
                      }
                    }}
                    className={cn(
                      "relative aspect-[4/5] rounded-2xl p-2 flex flex-col justify-between items-center border transition-all duration-300 group cursor-pointer overflow-hidden",
                      // Déjà réclamé
                      isClaimed && "bg-gradient-to-b from-black/60 to-black/80 border-amber-500/20 opacity-75 hover:opacity-100",
                      // Disponible AUJOURD'HUI
                      isToday && !isClaimed && "bg-gradient-to-b from-red-600 via-red-800 to-red-950 border-amber-400 ring-2 ring-amber-400/60 shadow-[0_0_20px_rgba(245,158,11,0.5)] scale-[1.02] active:scale-95",
                      // Jour passé à rattraper
                      isPast && !isClaimed && "bg-gradient-to-b from-red-950/60 to-black/80 border-red-500/40 hover:border-amber-400/60 active:scale-95",
                      // Futur verrouillé
                      isFuture && !demoMode && "bg-black/50 border-white/10 opacity-60 hover:opacity-80",
                      // Paliers intermédiaires (jours 5, 10, 15, 20, 24)
                      reward.highlight && !isClaimed && "ring-1 ring-amber-400 shadow-md"
                    )}
                  >
                    {/* Ruban décoratif pour les jours disponibles */}
                    {isToday && !isClaimed && (
                      <div className="absolute -top-6 -right-6 w-12 h-12 bg-amber-400 rotate-45 pointer-events-none opacity-90 shadow-md" />
                    )}

                    {/* En-tête de la case : Numéro du jour */}
                    <div className="flex items-center justify-between w-full">
                      <span className={cn(
                        "w-6 h-6 rounded-lg flex items-center justify-center font-display font-black text-xs shadow-sm",
                        isToday && !isClaimed
                          ? "bg-amber-400 text-black font-extrabold shadow-amber-500/50"
                          : isClaimed
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : "bg-white/10 text-white"
                      )}>
                        {reward.day}
                      </span>

                      {/* Badge d'état dans le coin */}
                      {isClaimed ? (
                        <span className="w-4 h-4 rounded-full bg-emerald-500 text-black flex items-center justify-center text-[10px] font-black shadow-sm">
                          ✓
                        </span>
                      ) : isPast ? (
                        <span className="flex items-center text-[9px] font-bold text-amber-300 bg-amber-500/30 px-1.5 py-0.5 rounded-full border border-amber-400/40">
                          <Play className="w-2 h-2 fill-current mr-0.5" /> Pub
                        </span>
                      ) : isFuture && !demoMode ? (
                        <Lock className="w-3.5 h-3.5 text-muted-foreground/70" />
                      ) : reward.highlight ? (
                        <Star className="w-3.5 h-3.5 text-amber-400 fill-current animate-pulse" />
                      ) : null}
                    </div>

                    {/* Icône du Cadeau / Objet */}
                    <div className={cn(
                      "text-2xl sm:text-3xl transition-transform duration-300 my-auto",
                      isToday && !isClaimed && "animate-gift-shake group-hover:scale-125",
                      isClaimed && "grayscale-[25%] opacity-80 group-hover:scale-110",
                      !isClaimed && !isToday && "group-hover:scale-110"
                    )}>
                      {isClaimed ? '🎁' : reward.icon}
                    </div>

                    {/* Bas de case : Statut ou Action */}
                    <div className="w-full text-center">
                      {isToday && !isClaimed ? (
                        <span className="inline-block w-full py-0.5 rounded-md bg-amber-400 text-black text-[9px] font-black uppercase tracking-tight shadow-sm animate-pulse">
                          OUVRIR !
                        </span>
                      ) : isClaimed ? (
                        <span className="text-[9px] font-bold text-emerald-400/90 truncate block">
                          Ouvert
                        </span>
                      ) : isPast ? (
                        <span className="text-[9px] font-bold text-amber-300/90 truncate block">
                          Rattraper
                        </span>
                      ) : (
                        <span className="text-[9px] font-medium text-white/40 truncate block">
                          {reward.day} Déc.
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Note d'encouragement de Noël */}
            <div className="p-3 rounded-2xl bg-gradient-to-r from-red-950/40 via-red-900/30 to-red-950/40 border border-red-700/40 text-center text-xs text-amber-100/90 flex items-center justify-center gap-2 shadow-inner">
              <span className="text-base">🎅</span>
              <span>Reviens chaque jour de décembre pour récupérer tous les boosters et potions de Noël !</span>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL DE CÉLÉBRATION / UNBOXING EN DIRECT */}
      {celebrationReward && (
        <Dialog open={!!celebrationReward} onOpenChange={() => setCelebrationReward(null)}>
          <DialogContent className="max-w-sm p-6 bg-gradient-to-b from-[#240808] via-[#1a0505] to-[#0d0202] border-2 border-amber-400 text-center text-foreground select-none shadow-[0_0_60px_rgba(245,158,11,0.6)] rounded-3xl animate-unwrap-burst">
            
            {/* Effet soleil doré rotatif en arrière-plan */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none rounded-3xl opacity-20">
              <div className="absolute -inset-24 bg-[radial-gradient(circle,_rgba(251,191,36,0.5)_0%,_transparent_70%)] animate-sunburst-spin" />
            </div>

            <div className="relative z-10 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 text-xs font-black uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                CADEAU DU {celebrationReward.day} DÉCEMBRE
                <Sparkles className="w-3.5 h-3.5" />
              </div>

              {/* Grosse Icône animée */}
              <div className="w-24 h-24 mx-auto rounded-3xl bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 border-2 border-amber-200 flex items-center justify-center text-5xl shadow-[0_0_35px_rgba(245,158,11,0.7)] animate-bounce">
                {celebrationReward.icon}
              </div>

              <h3 className="font-display text-2xl font-black text-white drop-shadow-lg">
                {celebrationReward.title}
              </h3>

              <div className="p-3 rounded-2xl bg-black/60 border border-amber-500/30 text-amber-200 font-bold text-sm shadow-inner">
                {celebrationReward.subtitle}
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                {celebrationReward.packConfig
                  ? "🎉 Le booster a été ajouté directement à votre Inventaire ! Vous pouvez l'ouvrir quand vous voulez."
                  : celebrationReward.potionConfig
                  ? "🧪 La potion a été ajoutée à vos potions dans l'Inventaire !"
                  : "✨ Récompense festive active sur votre compte Flipz !"}
              </p>

              <Button
                onClick={() => setCelebrationReward(null)}
                className="w-full mt-2 py-3 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:from-amber-500 hover:to-amber-400 text-black font-black text-sm uppercase tracking-wider shadow-xl cursor-pointer"
              >
                GÉNIAL, MERCI LE PÈRE NOËL ! 🎁
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* MODAL D'INSPECTION (Quand on clique sur une case pour prévisualiser son contenu) */}
      {inspectedReward && (
        <Dialog open={!!inspectedReward} onOpenChange={() => setInspectedReward(null)}>
          <DialogContent className="max-w-xs p-5 bg-gradient-to-b from-[#180808] to-[#0a0303] border border-amber-500/40 text-center text-foreground rounded-2xl">
            <div className="space-y-3">
              <div className="text-4xl">{inspectedReward.icon}</div>
              <h4 className="font-display text-lg font-black text-amber-200">
                Jour {inspectedReward.day} : {inspectedReward.title}
              </h4>
              <p className="text-xs text-white/80 p-2.5 rounded-xl bg-black/40 border border-white/10 font-semibold">
                {inspectedReward.subtitle}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setInspectedReward(null)}
                className="w-full text-xs font-bold border-white/20"
              >
                Fermer
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
});

AdventCalendarDialog.displayName = 'AdventCalendarDialog';

function CrownIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" />
    </svg>
  );
}
