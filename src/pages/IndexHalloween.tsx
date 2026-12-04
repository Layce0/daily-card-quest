import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { lazy, Suspense } from 'react';
import { LazyLottie as Lottie } from '@/lib/lazyLottie';
import { Navigation } from '@/components/Navigation';
import { PackRevealFlow } from '@/components/shop/PackRevealFlow';
import { WinstreakBadge } from '@/components/WinstreakBadge';
import { CommunityEventBadge } from '@/components/CommunityEventBadge';
import { AdventCalendarBadge } from '@/components/christmas/AdventCalendarBadge';
import { isChristmasEventActive } from '@/hooks/useAdventCalendar';
import { Clock, Loader2, Sparkles, Package } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useHasCollectedToday, useLastDailyCardAt, saveCardObtainedAt } from '@/hooks/useCards';
import { GameCard } from '@/types/card';
import { useUserStreak, useUpdateStreak } from '@/hooks/useWinstreak';
import { useNotifications } from '@/hooks/useNotifications';
import { toast } from 'sonner';
import { StreakLostDialog } from '@/components/StreakLostDialog';
import { useSfx } from '@/hooks/useSfx';
import { useActiveDailyBooster } from '@/hooks/useActiveDailyBooster';
import { consumeDailyTimerCooldown } from '@/hooks/useCollectBoosterDailyCard';
import { CHRISTMAS_BOOSTER_IMAGE_URL } from '@/lib/christmasBooster';
import { invokeEdgeFunction } from '@/lib/edgeFunctions';
import packBoosterImg from '@/assets/pack-booster.png';
import { useQueryClient } from '@tanstack/react-query';



// Isolated timer component for the event booster cycle
const CountdownTimer = ({ 
  lastCollectedAt, 
  timerHours = 12, 
  storedCards = 0,
  isChristmas = false,
}: { 
  lastCollectedAt: Date | null | undefined; 
  timerHours?: number; 
  storedCards?: number; 
  isChristmas?: boolean;
}) => {
  const { t } = useTranslation();
  const timerRef = useRef<HTMLSpanElement>(null);
  const [isAvailable, setIsAvailable] = useState(storedCards > 0);

  useEffect(() => {
    setIsAvailable(storedCards > 0);
  }, [storedCards]);

  useEffect(() => {
    const updateTimer = () => {
      let remaining = 0;
      
      if (lastCollectedAt) {
        const timerMs = Math.max(1, timerHours) * 60 * 60 * 1000;
        const unlocksAt = lastCollectedAt.getTime() + timerMs;
        const now = Date.now();
        
        if (unlocksAt > now) {
          remaining = Math.floor((unlocksAt - now) / 1000);
        }
      }

      if (remaining <= 0) {
        setIsAvailable(true);
      } else {
        setIsAvailable(false);
        const hours = Math.floor(remaining / 3600);
        const minutes = Math.floor((remaining % 3600) / 60);
        const seconds = remaining % 60;

        if (timerRef.current) {
          timerRef.current.textContent = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [lastCollectedAt, timerHours]);

  return (
    <div data-tour="timer" className="relative flex flex-col items-center gap-1 mb-3">
      <div className={`flex items-center gap-2 px-5 py-2.5 rounded-full border ${
        isChristmas
          ? 'bg-black/75 border-amber-400/50 shadow-[0_0_15px_rgba(251,191,36,0.3)]'
          : 'bg-black/70 border-orange-500/40 shadow-[0_0_15px_rgba(255,102,0,0.25)]'
      }`}>
        {isAvailable ? (
          <>
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span className="font-semibold text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.5)]">
              {isChristmas ? "Booster de Noël prêt !" : t('home.cardAvailable')}
            </span>
          </>
        ) : (
          <>
            <Clock className={`w-4 h-4 ${isChristmas ? 'text-amber-400' : 'text-orange-400'}`} />
            <span className={`text-sm ${isChristmas ? 'text-amber-200/90' : 'text-orange-200/90'}`}>
              {isChristmas ? "Prochain pack de Noël dans" : t('home.nextCard')}
            </span>
            <span ref={timerRef} className={`font-mono font-bold tabular-nums ${isChristmas ? 'text-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.5)]' : 'text-orange-400 drop-shadow-[0_0_6px_rgba(255,119,0,0.5)]'}`}>
              00:00:00
            </span>
          </>
        )}
      </div>
    </div>
  );
};

export const IndexHalloween = () => {
  const isChristmas = isChristmasEventActive();
  const flipzLogo = isChristmas ? '/flipz-logo-noel.png' : '/flipz-logo-halloween.png';
  const [isRunning, setIsRunning] = useState(false);
  const [catData, setCatData] = useState<any>(null);
  const [catRunData, setCatRunData] = useState<any>(null);
  const [lostStreak, setLostStreak] = useState<number | null>(null);
  const [isClaiming, setIsClaiming] = useState(false);

  // Pack opening flow state
  const [revealCards, setRevealCards] = useState<GameCard[]>([]);
  const [showPackReveal, setShowPackReveal] = useState(false);

  const { user, isLoading: authLoading, startGuestSession } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { play } = useSfx();
  const queryClient = useQueryClient();

  const { data: activeBooster } = useActiveDailyBooster();
  const cycleHours = isChristmas ? 2 : (activeBooster?.daily_cycle_hours || 12);

  // Lazy load lottie JSON data
  useEffect(() => {
    import('@/assets/lottie-cat.json').then(m => setCatData(m.default));
  }, []);

  const { data: hasCollected, storedCards = 0, isLoading: collectedLoading } = useHasCollectedToday(user?.id, undefined, cycleHours);
  const { data: lastCollectedAt } = useLastDailyCardAt(user?.id);
  const { data: streakData } = useUserStreak(user?.id);
  const updateStreak = useUpdateStreak();

  const hasUpdatedStreakToday = streakData?.last_streak_date === new Date().toISOString().split('T')[0];
  useNotifications(hasCollected, hasUpdatedStreakToday);

  // Claim the booster pack via server-side Edge Function (works for all users under RLS)
  const handleClaimPack = useCallback(async () => {
    let activeUser = user;
    if (!activeUser) {
      const session = await startGuestSession();
      activeUser = session?.user ?? null;
      if (!activeUser) {
        toast.info("Connexion Internet requise pour ouvrir le booster.");
        return;
      }
    }
    if (isClaiming) return;

    if (storedCards <= 0) {
      toast.info("Le prochain booster n'est pas encore prêt !");
      return;
    }

    setIsClaiming(true);
    play('packTap');

    try {
      const { data, error } = await invokeEdgeFunction<{
        success?: boolean;
        cards?: GameCard[];
        card?: GameCard;
        obtained_at?: string;
        last_daily_card_at?: string;
        error?: string;
      }>('collect-daily-card', {
        body: {
          mode: isChristmas ? 'christmas_booster' : 'event_booster',
          boosterId: activeBooster?.id ?? null,
          cycleHours,
        },
      });

      if (error || data?.error) {
        const msg = (error as any)?.parsed?.error || data?.error || (error as any)?.message;
        throw new Error(msg || t('common.error'));
      }

      const cards: GameCard[] = Array.isArray(data?.cards) && data.cards.length > 0
        ? data.cards
        : (data?.card ? [data.card] : []);

      if (cards.length === 0) {
        throw new Error('Aucune carte disponible dans ce booster.');
      }

      cards.forEach((c) => saveCardObtainedAt(activeUser.id, c.id, data?.obtained_at));

      // Update streak
      try {
        const streakRes = await updateStreak.mutateAsync(activeUser.id);
        if (streakRes?.streak_reset) {
          setLostStreak(streakData?.current_streak ?? 1);
        }
      } catch (e) {
        console.warn('Streak update skipped:', e);
      }

      const newLastAt = data?.last_daily_card_at || consumeDailyTimerCooldown(activeUser.id, cycleHours);
      localStorage.setItem(`flipz_last_daily_card_${activeUser.id}`, newLastAt);
      queryClient.setQueryData(['last-daily-card-at', activeUser.id], new Date(newLastAt));
      window.dispatchEvent(new CustomEvent('flipz_daily_timer_reset', {
        detail: { lastCollectedAt: newLastAt, cycleHours },
      }));
      queryClient.invalidateQueries({ queryKey: ['user-cards'] });
      queryClient.invalidateQueries({ queryKey: ['user-card-stats'] });
      queryClient.invalidateQueries({ queryKey: ['hasCollectedToday'] });
      queryClient.invalidateQueries({ queryKey: ['last-daily-card-at'] });
      queryClient.invalidateQueries({ queryKey: ['lastDailyCardAt'] });

      // Déclencher immédiatement l'animation d'ouverture et de révélation du booster
      setRevealCards(cards);
      setShowPackReveal(true);
      play('packTear');
    } catch (error: any) {
      toast.error(error?.message || t('common.error'));
    } finally {
      setIsClaiming(false);
    }
  }, [user, navigate, isClaiming, storedCards, isChristmas, activeBooster?.id, cycleHours, updateStreak, streakData, play, t, queryClient]);

  

  const handleCloseReveal = useCallback(() => {
    setShowPackReveal(false);
    setRevealCards([]);
  }, []);

  const isLoading = collectedLoading && hasCollected === undefined;

  const handleCatClick = useCallback(() => {
    play('catMeow');
    if (!isRunning) {
      setIsRunning(true);
      if (!catRunData) import('@/assets/lottie-cat-run.json').then(m => setCatRunData(m.default));
    }
  }, [isRunning, catRunData, play]);

  const handleCatAnimationEnd = useCallback(() => setIsRunning(false), []);


  const boosterImage = activeBooster?.image_url || (isChristmas ? CHRISTMAS_BOOSTER_IMAGE_URL : packBoosterImg);
  const boosterName = isChristmas ? "Booster de Noël" : (activeBooster?.name || "Booster Halloween");
  const boosterCardCount = Math.max(1, activeBooster?.card_count || 5);

  return (
    <div className="min-h-screen pb-32 relative overflow-x-hidden">
      {/* Header */}
      <header className="pb-0 px-4 text-center relative">
        <div className="absolute top-20 right-4 z-20 flex flex-col items-end gap-2">
          {streakData && <WinstreakBadge streak={streakData.current_streak} />}
          <CommunityEventBadge isHalloween={!isChristmas} />
          <AdventCalendarBadge />
        </div>
        <div className="translate-y-[6px] relative z-10 pointer-events-none" data-tour="logo">
          <img 
            src={flipzLogo} 
            alt={isChristmas ? "FLIPZ Noël" : "FLIPZ Halloween"} 
            decoding="async"
            className={`w-[96vw] max-w-[440px] sm:max-w-[520px] scale-[1.08] mx-auto transition-transform duration-200 ${
              isChristmas
                ? 'drop-shadow-[0_0_30px_rgba(34,197,94,0.5)] brightness-105'
                : 'drop-shadow-[0_0_30px_rgba(255,102,0,0.55)] brightness-105'
            }`} 
          />
        </div>

        <p className={`${isChristmas ? 'text-emerald-200/90' : 'text-orange-200/80'} text-sm relative z-10 mb-3`}>
          {t('home.subtitle')}
        </p>
      </header>

      {/* Main Booster Section (Remplace la carte) */}
      <main className="px-4 flex flex-col items-center relative z-20">
        <CountdownTimer lastCollectedAt={lastCollectedAt} timerHours={cycleHours} storedCards={storedCards} isChristmas={isChristmas} />

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className={`w-10 h-10 animate-spin ${isChristmas ? 'text-emerald-400' : 'text-orange-500'}`} />
          </div>
        ) : (
          <div className="relative mb-4 flex flex-col items-center gap-4">
            {/* Lightweight radial halo */}
            <div
              aria-hidden="true"
              className="absolute -inset-8 rounded-full pointer-events-none"
              style={{
                background: isChristmas
                  ? 'radial-gradient(circle, rgba(16,185,129,0.22) 0%, rgba(220,38,38,0.16) 45%, transparent 72%)'
                  : 'radial-gradient(circle, rgba(249,115,22,0.3) 0%, rgba(126,34,206,0.2) 45%, transparent 72%)',
              }}
            />

            {/* VISUEL MAJESTUEUX DU PACK DE BOOSTER */}
            <div className="flex flex-col items-center gap-4 animate-in fade-in zoom-in-95 duration-200" data-tour="card">
              <div 
                className={`relative group select-none transition-transform duration-150 ${
                  storedCards > 0 ? 'cursor-pointer active:scale-95 hover:scale-105' : 'opacity-90'
                }`}
                onClick={storedCards > 0 ? handleClaimPack : undefined}
              >
                <img
                  src={boosterImage}
                  alt={boosterName}
                  decoding="async"
                  className={`w-72 sm:w-80 md:w-[22rem] max-w-[85vw] h-auto object-contain transition-transform duration-150 ${
                    isChristmas
                      ? "drop-shadow-[0_18px_36px_rgba(34,197,94,0.45)]"
                      : "drop-shadow-[0_18px_36px_rgba(255,102,0,0.55)]"
                  }`}
                  draggable={false}
                />
              </div>

              {/* Pastille de stock et cycle déplacée en bas */}
              <div className="mt-1 mb-1">
                <span className={`text-[11px] font-medium px-3.5 py-1 rounded-full border shadow-md ${
                  isChristmas
                    ? "text-amber-200/95 bg-emerald-950/85 border-emerald-500/40"
                    : "text-amber-300/90 bg-orange-950/80 border-orange-500/40"
                }`}>
                  {t('home.storedStock', { current: storedCards, max: 2 })} • Cycle {cycleHours}h
                </span>
              </div>

              {/* Bouton d'action discret pour obtenir le pack */}
              {storedCards > 0 ? (
                <button
                  onClick={handleClaimPack}
                  disabled={isClaiming}
                  className={`mt-1 flex items-center gap-2 px-5 py-2.5 rounded-full border text-xs font-semibold transition-transform duration-150 active:scale-95 disabled:opacity-50 shadow-sm ${
                    isChristmas
                      ? "bg-emerald-950/90 border-emerald-500/50 hover:bg-emerald-900/80 hover:border-emerald-400 text-amber-200"
                      : "bg-black/75 border-orange-500/35 hover:bg-orange-950/75 hover:border-orange-500/60 text-orange-200/90"
                  }`}
                >
                  {isClaiming ? (
                    <>
                      <Loader2 className={`w-3.5 h-3.5 animate-spin ${isChristmas ? 'text-amber-300' : 'text-orange-400'}`} />
                      <span>Préparation...</span>
                    </>
                  ) : (
                    <>
                      <Package className={`w-3.5 h-3.5 ${isChristmas ? 'text-amber-300' : 'text-orange-400'}`} />
                      <span>Récupérer mon pack</span>
                      <span className={`ml-1 px-1.5 py-0.5 rounded-full border text-[10px] font-bold ${
                        isChristmas
                          ? "bg-emerald-500/20 border-emerald-500/40 text-amber-200"
                          : "bg-orange-500/20 border-orange-500/40 text-orange-300"
                      }`}>
                        {storedCards} dispo
                      </span>
                    </>
                  )}
                </button>
              ) : (
                <div className="text-center mt-2 space-y-2 flex flex-col items-center">
                  <p className={`text-xs font-medium px-4 py-1.5 rounded-full border ${
                    isChristmas
                      ? "text-emerald-200/90 bg-emerald-950/80 border-emerald-500/30"
                      : "text-orange-300/80 bg-black/70 border-orange-500/30"
                  }`}>
                    Prochain pack disponible à la fin du compte à rebours
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* FLUX D'OUVERTURE DE PACK COMPLET (SACHET + DÉCOUVERTE CARTE PAR CARTE) */}
      <PackRevealFlow
        cards={revealCards}
        isOpen={showPackReveal}
        onClose={handleCloseReveal}
        packType={isChristmas ? "noel" : "standard"}
        packImageUrl={boosterImage}
        packName={boosterName}
      />

      {/* Lottie cat - bottom left (hidden during booster opening) */}
      {!showPackReveal && catData && (
        <Suspense fallback={null}>
          <div 
            className="fixed bottom-24 left-4 z-10 cursor-pointer"
            onClick={handleCatClick}
          >
            <Lottie animationData={catData} loop className="w-28 h-28 sm:w-32 sm:h-32" />
          </div>

          {isRunning && catRunData && (
            <div 
              className="fixed z-50 top-1/2 -translate-y-1/2 animate-[catRun_2s_ease-in-out_forwards] pointer-events-none"
              onAnimationEnd={handleCatAnimationEnd}
            >
              <Lottie animationData={catRunData} loop className="w-32 h-32 sm:w-40 sm:h-40" />
            </div>
          )}
        </Suspense>
      )}

      {!showPackReveal && <Navigation />}

      {lostStreak !== null && (
        <StreakLostDialog
          open
          onClose={() => setLostStreak(null)}
          previousStreak={lostStreak}
        />
      )}
    </div>
  );
};

export default IndexHalloween;
