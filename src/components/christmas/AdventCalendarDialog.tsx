import { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { 
  Gift, Lock, Check, Sparkles, Play, Calendar, 
  X, ChevronRight, LayoutGrid, Eye, Sparkle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useSfx } from '@/hooks/useSfx';
import { useAdMob } from '@/hooks/useAdMob';
import { useInventory } from '@/hooks/useInventory';
import { ADVENT_REWARDS, AdventReward } from './adventData';
import adventBrawlSceneImg from '@/assets/advent-brawl-scene.jpg';
import advent3dSceneImg from '@/assets/advent-3d-scene.jpg';

const STORAGE_KEY = 'flipz_advent_claimed_days';

// ============================================================================
// 1. BOUTON 3D BRAWL STARS "OPEN GIFTS!" (Fidèle à l'image 2 de Brawl Stars)
// ============================================================================
interface Brawl3DButtonProps {
  onClick?: () => void;
  disabled?: boolean;
  label?: string;
  sublabel?: string;
  isClaimed?: boolean;
}

const Brawl3DButton = memo(({ 
  onClick, 
  disabled = false, 
  label = "OPEN GIFTS!", 
  sublabel,
  isClaimed = false 
}: Brawl3DButtonProps) => {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "relative group cursor-pointer select-none outline-none transition-all duration-150",
        "w-full max-w-[320px] sm:max-w-[400px]",
        disabled ? "opacity-80 cursor-not-allowed" : "hover:scale-[1.03] active:scale-[0.98] active:translate-y-1"
      )}
    >
      {/* Socle noir 3D de profondeur (Biseau inférieur) */}
      <div className="absolute inset-0 translate-y-2 rounded-2xl bg-black border-[3.5px] border-black shadow-[0_12px_28px_rgba(0,0,0,0.85)]" />

      {/* Face principale jaune vif Brawl Stars avec biseau & reflets */}
      <div
        className={cn(
          "relative px-6 py-3 sm:px-10 sm:py-4 rounded-2xl border-[3.5px] border-black flex flex-col items-center justify-center transition-all",
          isClaimed
            ? "bg-gradient-to-b from-emerald-300 via-emerald-500 to-emerald-700 shadow-[inset_0_3px_0_rgba(255,255,255,0.7),inset_0_-4px_0_rgba(6,78,59,0.7)]"
            : "bg-gradient-to-b from-[#fff776] via-[#ffdb00] to-[#f59e0b] shadow-[inset_0_3px_0_rgba(255,255,255,0.9),inset_0_-4px_0_rgba(180,83,9,0.7)]"
        )}
      >
        {/* Bande de reflet blanc spéculaire sur le bord supérieur (style cartoon Brawl Stars) */}
        <div className="absolute top-1 left-3 right-3 h-1.5 rounded-full bg-white/70 pointer-events-none" />

        {/* Ligne de texte principale en gras noir avec léger reflet */}
        <div className="flex items-center justify-center gap-2">
          <span className="font-display text-xl sm:text-2xl md:text-3xl font-black uppercase tracking-tight text-black drop-shadow-[0_1px_0_rgba(255,255,255,0.9)]">
            {label}
          </span>
        </div>

        {sublabel && (
          <span className="text-[10px] sm:text-[11px] font-black uppercase text-black/80 tracking-wide -mt-0.5">
            {sublabel}
          </span>
        )}
      </div>
    </button>
  );
});
Brawl3DButton.displayName = 'Brawl3DButton';

// ============================================================================
// 2. BOUTON 3D CHALET ENNEIGÉ "OUVRIR LE CADEAU !" (Fidèle à l'image 1)
// ============================================================================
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
      {/* 3D Base depth */}
      <div className="absolute inset-0 translate-y-2 rounded-3xl bg-[#301004] border-2 border-[#1c0802] shadow-[0_10px_25px_rgba(0,0,0,0.85)]" />

      {/* Face principale dorée brillante */}
      <div className="relative px-6 sm:px-10 py-3.5 sm:py-4 rounded-3xl bg-gradient-to-b from-[#fde047] via-[#f59e0b] to-[#d97706] border-2 border-[#fef08a] shadow-[inset_0_2px_4px_rgba(255,255,255,0.85),inset_0_-4px_6px_rgba(180,83,9,0.7)] flex flex-col items-center justify-center">
        
        {/* Banc de neige ondulé 3D sur le dessus du bouton */}
        <div className="absolute -top-3 left-4 right-4 h-4 pointer-events-none overflow-visible">
          <svg viewBox="0 0 240 20" preserveAspectRatio="none" className="w-full h-full drop-shadow-[0_2px_3px_rgba(0,0,0,0.35)]">
            <path d="M0 8 Q15 17 30 10 Q45 3 60 12 Q75 20 90 10 Q105 2 120 13 Q135 19 150 10 Q165 2 180 12 Q195 20 210 11 Q225 3 240 8 L240 0 L0 0 Z" fill="#ffffff" />
            <path d="M0 6 Q15 15 30 8 Q45 2 60 10 Q75 17 90 8 Q105 1 120 11 Q135 16 150 8 Q165 1 180 10 Q195 17 210 9 Q225 2 240 6 L240 0 L0 0 Z" fill="#f0f9ff" opacity="0.9" />
          </svg>
        </div>

        {/* Ligne de texte avec flocons */}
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

// ============================================================================
// 3. COMPOSANT PRINCIPAL ADVENT CALENDAR DIALOG
// ============================================================================
interface AdventCalendarDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const AdventCalendarDialog = memo(({ open, onOpenChange }: AdventCalendarDialogProps) => {
  const { play } = useSfx();
  const { showRewardedAd } = useAdMob();
  const { addPack, addPotion } = useInventory();

  // Mode de scène : 'brawl' (Brawl Stars style par défaut) ou 'chalet' (Chalet 3D Flipz)
  const [sceneTheme, setSceneTheme] = useState<'brawl' | 'chalet'>('brawl');

  // Affichage du catalogue 25 jours
  const [showCatalog, setShowCatalog] = useState(false);

  // Liste des jours réclamés
  const [claimedDays, setClaimedDays] = useState<Set<number>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return new Set(JSON.parse(raw));
    } catch {}
    return new Set<number>();
  });

  // Mode Test / Démo pour tester n'importe quel jour
  const [demoMode, setDemoMode] = useState<boolean>(() => {
    return new Date().getMonth() !== 11;
  });

  // Jour actuel de décembre
  const now = new Date();
  const isDecember = now.getMonth() === 11;
  const currentDayOfMonth = isDecember ? Math.min(25, Math.max(1, now.getDate())) : 1;

  // Jour sélectionné pour l'ouverture
  const [selectedDay, setSelectedDay] = useState<number>(currentDayOfMonth);

  // État de l'unboxing
  const [unboxingReward, setUnboxingReward] = useState<AdventReward | null>(null);
  const [isUnboxed, setIsUnboxed] = useState(false);

  // Nombre de jours réclamés sur 25
  const claimedCount = claimedDays.size;

  // Récompense active
  const activeReward = useMemo(() => {
    return ADVENT_REWARDS.find(r => r.day === selectedDay) || ADVENT_REWARDS[0];
  }, [selectedDay]);

  // Statuts du jour actif
  const isCurrentClaimed = claimedDays.has(activeReward.day);
  const isCurrentToday = demoMode ? true : activeReward.day === currentDayOfMonth;
  const isCurrentPast = demoMode ? false : activeReward.day < currentDayOfMonth;
  const isCurrentFuture = demoMode ? false : activeReward.day > currentDayOfMonth;

  // Déclencher le processus d'ouverture
  const handleStartUnboxing = useCallback((reward: AdventReward) => {
    play('navClick');
    setUnboxingReward(reward);
    setIsUnboxed(claimedDays.has(reward.day));
  }, [claimedDays, play]);

  // Finaliser l'ouverture du cadeau
  const handleConfirmOpen = useCallback(async (reward: AdventReward) => {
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
        toast.error("Impossible de charger la vidéo publicitaire.");
        return;
      }
    }

    play('packTear');

    setTimeout(() => {
      // 1. Sauvegarder dans localStorage
      setClaimedDays(prev => {
        const next = new Set(prev).add(reward.day);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(next)));
        } catch {}
        return next;
      });

      // 2. Créditer les véritables récompenses dans l'inventaire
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

      setIsUnboxed(true);
      play('legendaryReveal');
      toast.success(`🎁 Cadeau du ${reward.day} Décembre déballé avec succès !`);
    }, 500);
  }, [demoMode, currentDayOfMonth, play, showRewardedAd, addPack, addPotion]);

  // Réinitialiser les jours (Mode test)
  const handleResetDays = () => {
    localStorage.removeItem(STORAGE_KEY);
    setClaimedDays(new Set());
    toast.info("Calendrier réinitialisé pour vos tests !");
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl w-[96vw] p-0 overflow-hidden bg-black border-2 border-amber-500/60 text-foreground select-none shadow-[0_0_80px_rgba(245,158,11,0.5)] rounded-3xl focus:outline-none">
          
          {/* SCÈNE PRINCIPALE 3D EN PLEIN ÉCRAN */}
          <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] max-h-[85vh] overflow-hidden flex flex-col justify-between">
            
            {/* IMAGE D'ARRIÈRE-PLAN 3D (Brawl Stars ou Chalet) */}
            <img
              src={sceneTheme === 'brawl' ? adventBrawlSceneImg : advent3dSceneImg}
              alt="Scène de Noël 3D"
              className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
            />

            {/* VIGNETTE & OMBRAGE CINÉMATIQUE */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/40 pointer-events-none" />

            {/* FLOCONS DE NEIGE SCINTILLANTS QUI TOMBENT SUR LA SCÈNE */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden z-10 opacity-70">
              <span className="absolute top-[8%] left-[12%] text-white text-xs animate-pulse">❄</span>
              <span className="absolute top-[18%] left-[82%] text-white text-sm animate-pulse">❄</span>
              <span className="absolute top-[35%] left-[24%] text-white text-[10px] animate-pulse">❄</span>
              <span className="absolute top-[28%] left-[70%] text-white text-xs animate-pulse">❄</span>
              <span className="absolute top-[52%] left-[10%] text-white text-sm animate-pulse">❄</span>
              <span className="absolute top-[62%] left-[88%] text-white text-[10px] animate-pulse">❄</span>
              <span className="absolute top-[15%] left-[48%] text-amber-200 text-xs animate-ping">✨</span>
              <span className="absolute top-[75%] left-[28%] text-amber-200 text-xs animate-ping">✨</span>
            </div>

            {/* BARRE SUPÉRIEURE : EN-TÊTE DU JEU (HUD épuré type Brawl Stars) */}
            <div className="relative z-30 px-3 sm:px-6 py-2.5 flex items-center justify-between">
              
              {/* Bouton Fermer (Rond cartoon Brawl Stars avec croix) */}
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-b from-red-500 to-red-700 border-[2.5px] border-black text-white font-black flex items-center justify-center shadow-[0_4px_0_#000] hover:scale-105 active:translate-y-1 active:shadow-none transition-transform cursor-pointer"
                title="Fermer"
              >
                <X className="w-5 h-5 stroke-[3]" />
              </button>

              {/* Titre central & Progression de l'événement */}
              <div className="flex flex-col items-center">
                <div className="px-3.5 py-1 rounded-full bg-black/75 border-[2px] border-amber-400/80 backdrop-blur-md shadow-lg flex items-center gap-2">
                  <span className="text-amber-400 text-sm">🎄</span>
                  <span className="font-display font-black text-xs sm:text-sm uppercase tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-200">
                    {sceneTheme === 'brawl' ? 'BRAWLIDAYS • CADEAU DU JOUR' : 'CALENDRIER DE L\'AVENT'}
                  </span>
                  <span className="px-2 py-0.2 rounded-full bg-amber-400 text-black text-[10px] font-black">
                    {claimedCount}/25
                  </span>
                </div>
              </div>

              {/* Outils & Accès au Catalogue des 25 Jours */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                {/* Sélecteur de Style / Thème */}
                <div className="flex items-center p-0.5 rounded-xl bg-black/70 border border-white/20 text-xs">
                  <button
                    type="button"
                    onClick={() => setSceneTheme('brawl')}
                    className={cn(
                      "px-2 py-0.5 rounded-lg font-bold transition-all cursor-pointer text-[10px] sm:text-xs",
                      sceneTheme === 'brawl' ? "bg-amber-400 text-black shadow-sm" : "text-white/70 hover:text-white"
                    )}
                    title="Style Brawl Stars"
                  >
                    🌲 Brawl
                  </button>
                  <button
                    type="button"
                    onClick={() => setSceneTheme('chalet')}
                    className={cn(
                      "px-2 py-0.5 rounded-lg font-bold transition-all cursor-pointer text-[10px] sm:text-xs",
                      sceneTheme === 'chalet' ? "bg-amber-400 text-black shadow-sm" : "text-white/70 hover:text-white"
                    )}
                    title="Style Chalet 3D"
                  >
                    🪵 Chalet
                  </button>
                </div>

                {/* Bouton pour ouvrir la liste des 25 jours */}
                <button
                  type="button"
                  onClick={() => setShowCatalog(true)}
                  className="px-2.5 sm:px-3 py-1 rounded-xl bg-gradient-to-b from-blue-500 to-blue-700 border-[2px] border-black text-white font-black text-[10px] sm:text-xs shadow-[0_3px_0_#000] hover:scale-105 active:translate-y-0.5 transition-transform cursor-pointer flex items-center gap-1"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">25 Jours</span>
                </button>
              </div>
            </div>

            {/* ZONE DU SOMMET DU SAPIN (Étoile rayonnante) */}
            <div className="relative z-10 flex flex-col items-center pt-1 pointer-events-none">
              {sceneTheme === 'brawl' ? (
                /* Aura lumineuse autour de l'étoile Brawl Stars */
                <div className="w-20 h-20 rounded-full bg-amber-400/20 blur-xl animate-pulse" />
              ) : (
                /* Étoile Flipz "F" dorée scintillante */
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-600 border-2 border-amber-200 flex items-center justify-center text-black font-display font-black text-xl shadow-[0_0_25px_rgba(251,191,36,0.9)] animate-pulse">
                  F
                </div>
              )}
            </div>

            {/* ZONE CENTRALE : HOTSPOTS INTERACTIFS SUR LES CADEAUX */}
            <div 
              onClick={() => handleStartUnboxing(activeReward)}
              className="relative z-10 my-auto w-full max-w-lg mx-auto h-32 flex items-center justify-center cursor-pointer group"
              title="Cliquez pour déballer le cadeau du jour !"
            >
              {/* Pulsation subtile pour inciter au clic */}
              <div className="w-24 h-24 rounded-full bg-amber-400/15 blur-2xl group-hover:bg-amber-400/30 transition-all pointer-events-none" />
            </div>

            {/* PIED DE SCÈNE : LE GROS BOUTON 3D EMBLÉMATIQUE */}
            <div className="relative z-20 pb-4 sm:pb-6 px-4 flex flex-col items-center">
              {sceneTheme === 'brawl' ? (
                /* BOUTON 3D EXACT BRAWL STARS "OPEN GIFTS!" */
                <Brawl3DButton
                  onClick={() => handleStartUnboxing(activeReward)}
                  isClaimed={isCurrentClaimed}
                  label={
                    isCurrentClaimed
                      ? "CADEAU DÉJÀ RÉCLAMÉ !"
                      : "OPEN GIFTS!"
                  }
                  sublabel={
                    isCurrentClaimed
                      ? `Jour ${activeReward.day} réclamé • Reviens demain !`
                      : `❄ Ouvrir le Cadeau du Jour ${activeReward.day} ❄`
                  }
                />
              ) : (
                /* BOUTON 3D ENNEIGÉ CHALET */
                <Christmas3DButton
                  onClick={() => handleStartUnboxing(activeReward)}
                  label={
                    isCurrentClaimed
                      ? "CADEAU DÉJÀ DÉBALLÉ (VOIR)"
                      : `OUVRIR LE CADEAU DU JOUR ${activeReward.day} !`
                  }
                  sublabel={activeReward.title}
                />
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* =====================================================================
          4. MODAL D'UNBOXING 3D ET CÉLÉBRATION EN DIRECT (Ouverture du cadeau)
          ===================================================================== */}
      {unboxingReward && (
        <Dialog open={!!unboxingReward} onOpenChange={() => setUnboxingReward(null)}>
          <DialogContent className="max-w-md p-6 bg-gradient-to-b from-[#1f0606] via-[#140404] to-[#080202] border-[3px] border-amber-400 text-center text-foreground select-none shadow-[0_0_80px_rgba(245,158,11,0.8)] rounded-3xl animate-unwrap-burst focus:outline-none">
            
            {/* Rayons solaires dorés rotatifs 3D */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none rounded-3xl opacity-30">
              <div className="absolute -inset-32 bg-[radial-gradient(circle,_rgba(251,191,36,0.6)_0%,_transparent_70%)] animate-sunburst-spin" />
            </div>

            <div className="relative z-10 space-y-4">
              {/* Badge d'en-tête */}
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-400/20 border border-amber-400/60 text-amber-300 text-xs font-black uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                CADEAU DU {unboxingReward.day} DÉCEMBRE
                <Sparkles className="w-3.5 h-3.5" />
              </div>

              {!isUnboxed ? (
                /* ÉTAPE 1 : LE CADEAU EST FERMÉ ET SOUHAITE ÊTRE DÉBALLÉ */
                <div className="space-y-4 py-2">
                  <div
                    onClick={() => handleConfirmOpen(unboxingReward)}
                    className="w-28 h-28 mx-auto flex items-center justify-center text-7xl drop-shadow-[0_0_35px_rgba(251,191,36,0.9)] animate-gift-shake cursor-pointer hover:scale-110 transition-transform"
                    title="Cliquez pour ouvrir !"
                  >
                    🎁
                  </div>

                  <div>
                    <h3 className="font-display text-2xl font-black text-white drop-shadow-md">
                      {unboxingReward.title}
                    </h3>
                    <p className="mt-1 text-sm font-extrabold text-amber-300">
                      Touche le cadeau ou clique sur le bouton pour le déballer !
                    </p>
                  </div>

                  <Brawl3DButton
                    onClick={() => handleConfirmOpen(unboxingReward)}
                    label="DÉBALLER LE CADEAU !"
                    sublabel="Découvre ta récompense Flipz"
                  />
                </div>
              ) : (
                /* ÉTAPE 2 : LE CADEAU EST DÉBALLÉ AVEC RÉCOMPENSES RÉELLES */
                <div className="space-y-4 py-2">
                  <div className="w-28 h-28 mx-auto flex items-center justify-center text-7xl drop-shadow-[0_0_35px_rgba(251,191,36,0.9)] animate-bounce">
                    {unboxingReward.icon}
                  </div>

                  <div>
                    <h3 className="font-display text-2xl font-black text-white drop-shadow-md">
                      {unboxingReward.title}
                    </h3>
                    <p className="mt-1 text-sm font-extrabold text-amber-300">
                      {unboxingReward.subtitle}
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-black/70 border border-amber-500/40 text-xs text-amber-100/90 leading-relaxed shadow-inner">
                    {unboxingReward.packConfig
                      ? "🎉 Le booster a été ajouté à votre Inventaire ! Vous pouvez l'ouvrir à tout moment."
                      : unboxingReward.potionConfig
                      ? "🧪 La potion a été ajoutée à votre réserve de potions dans l'Inventaire !"
                      : "✨ Récompense festive active sur votre compte Flipz !"}
                  </div>

                  <Button
                    type="button"
                    onClick={() => setUnboxingReward(null)}
                    className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:from-amber-500 hover:to-amber-400 text-black font-black text-sm uppercase tracking-wider shadow-xl cursor-pointer"
                  >
                    GÉNIAL, MERCI ! 🎁
                  </Button>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* =====================================================================
          5. CATALOGUE DES 25 JOURS (Tiroir / Grille des récompenses)
          ===================================================================== */}
      {showCatalog && (
        <Dialog open={showCatalog} onOpenChange={setShowCatalog}>
          <DialogContent className="max-w-2xl p-5 bg-gradient-to-b from-[#180808] to-[#0a0202] border-2 border-amber-500/60 text-foreground select-none shadow-2xl rounded-3xl max-h-[85vh] overflow-y-auto focus:outline-none">
            
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
              <div>
                <h3 className="font-display text-lg font-black text-amber-300 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-amber-400" />
                  Calendrier des 25 Jours de Noël
                </h3>
                <p className="text-xs text-muted-foreground">
                  Débloquez un nouveau cadeau chaque jour jusqu'à Noël !
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCatalog(false)}
                className="w-8 h-8 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center cursor-pointer hover:bg-black/90"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Grille 5x5 des 25 jours */}
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
              {ADVENT_REWARDS.map(r => {
                const isClaimed = claimedDays.has(r.day);
                const isToday = demoMode ? !isClaimed : r.day === currentDayOfMonth;
                const isPast = demoMode ? false : r.day < currentDayOfMonth;
                const isFuture = demoMode ? false : r.day > currentDayOfMonth;

                return (
                  <button
                    key={r.day}
                    type="button"
                    onClick={() => {
                      setSelectedDay(r.day);
                      setShowCatalog(false);
                      handleStartUnboxing(r);
                    }}
                    className={cn(
                      "relative p-2.5 rounded-2xl border text-center flex flex-col items-center justify-between gap-1 transition-all cursor-pointer group",
                      isClaimed
                        ? "bg-emerald-950/40 border-emerald-600/50 hover:border-emerald-400"
                        : isToday
                        ? "bg-gradient-to-b from-amber-950/80 to-amber-900/60 border-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.4)] scale-105"
                        : isPast
                        ? "bg-red-950/40 border-red-700/50 hover:border-red-500"
                        : "bg-black/40 border-white/10 opacity-60"
                    )}
                  >
                    {/* Numéro du jour */}
                    <div className="flex items-center justify-between w-full px-1">
                      <span className="font-display font-black text-xs text-amber-200">
                        #{r.day}
                      </span>
                      {isClaimed ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                      ) : isToday ? (
                        <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                      ) : isPast ? (
                        <Play className="w-3 h-3 text-amber-300 fill-current" />
                      ) : (
                        <Lock className="w-3 h-3 text-muted-foreground" />
                      )}
                    </div>

                    {/* Icône du cadeau */}
                    <span className="text-2xl drop-shadow-sm group-hover:scale-110 transition-transform">
                      {r.icon}
                    </span>

                    {/* Titre résumé */}
                    <span className="text-[10px] font-bold text-amber-100/90 truncate w-full">
                      {r.title}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Outils de test si besoin */}
            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => setDemoMode(p => !p)}
                className="text-[11px] font-bold text-amber-300 underline cursor-pointer"
              >
                {demoMode ? 'Mode Test Actif (Tous débloqués)' : 'Mode Date Réelle'}
              </button>

              {claimedCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetDays}
                  className="text-[11px] text-red-400 hover:text-red-300 underline cursor-pointer"
                >
                  Réinitialiser l'historique
                </button>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
});

AdventCalendarDialog.displayName = 'AdventCalendarDialog';
