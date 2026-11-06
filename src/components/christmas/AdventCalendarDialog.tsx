import { useState, useEffect, useCallback, memo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Gift, Lock, Check, Sparkles, Play, Star, Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useSfx } from '@/hooks/useSfx';
import { useAdMob } from '@/hooks/useAdMob';

interface AdventReward {
  day: number;
  title: string;
  subtitle: string;
  icon: string;
  type: 'card' | 'booster' | 'potion' | 'luck' | 'grand_gift';
  highlight?: boolean;
}

const ADVENT_REWARDS: AdventReward[] = [
  { day: 1, title: 'Bienvenue en Décembre !', subtitle: '1x Potion Sauve-Streak', icon: '🧪', type: 'potion' },
  { day: 2, title: 'Chaussette Surprise', subtitle: '1x Carte Surprise', icon: '🧦', type: 'card' },
  { day: 3, title: 'Poudre d’Étoile', subtitle: '+1 Chance Légendaire', icon: '✨', type: 'luck' },
  { day: 4, title: 'Sucre d’Orge', subtitle: '1x Carte Surprise', icon: '🍭', type: 'card' },
  { day: 5, title: 'Week-end Givré', subtitle: 'Boost Luck x2 (1 heure)', icon: '⚡', type: 'luck', highlight: true },
  { day: 6, title: 'Saint-Nicolas', subtitle: '1x Booster 5 cartes', icon: '🎁', type: 'booster' },
  { day: 7, title: 'Flocon Magique', subtitle: '1x Carte Surprise', icon: '❄️', type: 'card' },
  { day: 8, title: 'Clochette Dorée', subtitle: '+10% Bonus Drop', icon: '🔔', type: 'luck' },
  { day: 9, title: 'Pain d’Épices', subtitle: '1x Carte Surprise', icon: '🍪', type: 'card' },
  { day: 10, title: 'Le Traîneau Décolle', subtitle: '1x Booster Noël 5 cartes', icon: '🛷', type: 'booster', highlight: true },
  { day: 11, title: 'Lueur Boréale', subtitle: '1x Carte Surprise', icon: '🌌', type: 'card' },
  { day: 12, title: 'Chocolat Chaud', subtitle: '1x Potion Sauve-Streak', icon: '☕', type: 'potion' },
  { day: 13, title: 'Lanterne Festif', subtitle: '1x Carte Surprise', icon: '🏮', type: 'card' },
  { day: 14, title: 'Étoile du Berger', subtitle: '+2 Cartes dans le prochain pack', icon: '⭐', type: 'luck' },
  { day: 15, title: 'Moitié du Parcours !', subtitle: 'Boost Luck x4 (30 min)', icon: '🔥', type: 'luck', highlight: true },
  { day: 16, title: 'Guirlande Scintillante', subtitle: '1x Carte Surprise', icon: '🎀', type: 'card' },
  { day: 17, title: 'Bonnet Chaud', subtitle: '1x Carte Surprise', icon: '🧣', type: 'card' },
  { day: 18, title: 'Boule à Neige', subtitle: '1x Carte Surprise', icon: '🔮', type: 'card' },
  { day: 19, title: 'Renne au Nez Rouge', subtitle: '+1 Potion Sauve-Streak', icon: '🦌', type: 'potion' },
  { day: 20, title: 'Dernière Ligne Droite', subtitle: '1x Booster Noël 10 cartes', icon: '🎁', type: 'booster', highlight: true },
  { day: 21, title: 'Hiver Solstice', subtitle: '1x Carte Surprise', icon: '❄️', type: 'card' },
  { day: 22, title: 'Couronne de Sapin', subtitle: '1x Carte Surprise', icon: '🌲', type: 'card' },
  { day: 23, title: 'La Nuit Avant Noël', subtitle: 'Pack Chance x2', icon: '✨', type: 'luck' },
  { day: 24, title: 'Le Réveillon !', subtitle: '1x Carte Noël Exclusive Garantie', icon: '🌟', type: 'card', highlight: true },
  { day: 25, title: 'JOYEUX NOËL ! 🎅', subtitle: 'Le Grand Cadeau Ultime de Noël', icon: '🎄', type: 'grand_gift', highlight: true },
];

const STORAGE_KEY = 'flipz_advent_claimed_days';

interface AdventCalendarDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const AdventCalendarDialog = memo(({ open, onOpenChange }: AdventCalendarDialogProps) => {
  const { play } = useSfx();
  const { showRewardedAd } = useAdMob();
  const [claimedDays, setClaimedDays] = useState<Set<number>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return new Set(JSON.parse(raw));
    } catch {}
    return new Set<number>();
  });

  const [openingDay, setOpeningDay] = useState<number | null>(null);

  // Déterminer le jour actuel de décembre (1 à 25)
  // En phase de test (hors décembre), on permet de tester le jour 1 à 25 ou on prend la date réelle
  const currentDayOfMonth = (() => {
    const now = new Date();
    const month = now.getMonth(); // 11 = Décembre
    if (month === 11) {
      return Math.min(25, Math.max(1, now.getDate()));
    }
    // En dehors de décembre (mode démo / test avant le 1er déc) : simuler le jour 1
    return 1;
  })();

  const isDecember = new Date().getMonth() === 11;

  const handleClaim = useCallback(async (reward: AdventReward, isCatchup: boolean) => {
    if (isCatchup) {
      const success = await showRewardedAd();
      if (!success) {
        toast.error("Impossible de charger la publicité pour rattraper ce jour.");
        return;
      }
    }

    setOpeningDay(reward.day);
    play('cardFlip');

    setTimeout(() => {
      setClaimedDays(prev => {
        const next = new Set(prev).add(reward.day);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(next)));
        } catch {}
        return next;
      });
      setOpeningDay(null);
      play('legendaryReveal');
      toast.success(`🎁 Cadeau du ${reward.day} Décembre débloqué ! ${reward.subtitle}`);
    }, 700);
  }, [play, showRewardedAd]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[88vh] overflow-y-auto p-4 sm:p-6 bg-gradient-to-b from-[#180a0a] via-[#120808] to-[#0a0505] border-red-900/40 text-foreground select-none">
        <DialogHeader className="text-center pb-2">
          <div className="flex items-center justify-center gap-2 mb-1">
            <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
            <DialogTitle className="font-display text-2xl font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-amber-300 to-red-400">
              Calendrier de l'Avent
            </DialogTitle>
            <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
          </div>
          <p className="text-xs text-muted-foreground">
            {isDecember
              ? `Chaque jour de décembre, ouvre ton cadeau ! (Jour actuel : ${currentDayOfMonth} déc.)`
              : "Aperçu festif : 25 surprises exclusives à ouvrir tout le mois de décembre !"}
          </p>
        </DialogHeader>

        {/* Grille des 25 jours */}
        <div className="grid grid-cols-5 gap-2 my-2">
          {ADVENT_REWARDS.map((reward) => {
            const isClaimed = claimedDays.has(reward.day);
            const isToday = reward.day === currentDayOfMonth;
            const isPast = reward.day < currentDayOfMonth;
            const isFuture = reward.day > currentDayOfMonth;
            const isOpening = openingDay === reward.day;

            return (
              <button
                key={reward.day}
                disabled={isClaimed || (isFuture && isDecember) || isOpening}
                onClick={() => handleClaim(reward, isPast && !isClaimed)}
                className={cn(
                  "relative aspect-square rounded-xl p-1 flex flex-col items-center justify-between border transition-all duration-300 group cursor-pointer",
                  // Jour ouvert
                  isClaimed && "bg-black/40 border-amber-500/20 opacity-60 cursor-default",
                  // Jour actuel disponible
                  isToday && !isClaimed && "bg-gradient-to-br from-red-600/80 via-red-800/80 to-amber-700/80 border-amber-400 ring-2 ring-amber-400/40 shadow-[0_0_15px_rgba(245,158,11,0.4)] animate-pulse active:scale-95",
                  // Jour passé à rattraper avec pub
                  isPast && !isClaimed && "bg-red-950/40 border-red-500/30 hover:border-amber-400/60 active:scale-95",
                  // Jour futur verrouillé
                  isFuture && isDecember && "bg-black/50 border-white/5 opacity-50 cursor-not-allowed",
                  // Highlight spécial (jours clés 5, 10, 15, 20, 24, 25)
                  reward.highlight && !isClaimed && "ring-1 ring-amber-500/50",
                  // Case 25 géante / spéciale
                  reward.day === 25 && "col-span-5 aspect-[5/1.4] flex-row px-4"
                )}
              >
                {/* Numéro du jour */}
                <div className="flex items-center justify-between w-full">
                  <span className={cn(
                    "text-xs font-black font-display",
                    isToday ? "text-amber-200" : isClaimed ? "text-muted-foreground" : "text-white"
                  )}>
                    {reward.day}
                  </span>

                  {isClaimed && (
                    <span className="w-3.5 h-3.5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px]">
                      ✓
                    </span>
                  )}

                  {isPast && !isClaimed && (
                    <span className="flex items-center text-[9px] text-amber-300 bg-amber-500/20 px-1 rounded-full">
                      <Play className="w-2 h-2 fill-current mr-0.5" /> Pub
                    </span>
                  )}

                  {isFuture && isDecember && (
                    <Lock className="w-3 h-3 text-muted-foreground/60" />
                  )}
                </div>

                {/* Icône du cadeau */}
                <div className="text-xl transition-transform group-hover:scale-110">
                  {isClaimed ? '🎁' : isOpening ? '✨' : reward.icon}
                </div>

                {/* Texte de sous-titre pour le jour 25 */}
                {reward.day === 25 && (
                  <div className="flex-1 text-left pl-3">
                    <p className="text-xs font-bold text-amber-300">25 DÉCEMBRE : GRAND CADEAU 🎅</p>
                    <p className="text-[10px] text-muted-foreground">{reward.subtitle}</p>
                  </div>
                )}

                {/* Statut sous la case */}
                <span className={cn(
                  "text-[9px] font-bold truncate max-w-full",
                  isToday && !isClaimed ? "text-amber-300 uppercase tracking-tighter" : "text-white/40"
                )}>
                  {isClaimed ? 'Ouvert' : isToday ? 'Ouvrir !' : isPast ? 'Rattraper' : 'Bientôt'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Note de bas de dialogue */}
        <div className="mt-2 p-2.5 rounded-xl bg-red-950/30 border border-red-500/20 text-center text-[11px] text-muted-foreground flex items-center justify-center gap-2">
          <span>🎄</span>
          <span>N'oublie pas de venir chaque jour pour ne manquer aucune récompense !</span>
        </div>
      </DialogContent>
    </Dialog>
  );
});

AdventCalendarDialog.displayName = 'AdventCalendarDialog';
