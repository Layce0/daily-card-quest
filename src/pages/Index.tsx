import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { lazy, Suspense } from 'react';
import { LazyLottie as Lottie } from '@/lib/lazyLottie';
import { MysteryCard } from '@/components/MysteryCard';
import { Navigation } from '@/components/Navigation';

import { WinstreakBadge } from '@/components/WinstreakBadge';
import { CommunityEventBadge } from '@/components/CommunityEventBadge';
import { AdventCalendarBadge } from '@/components/christmas/AdventCalendarBadge';
import { isChristmasEventActive } from '@/hooks/useAdventCalendar';
import { Clock, Loader2, Sparkles, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useHasCollectedToday, useCollectCard, useUserCards, useAllCards, isCardNew, useLastDailyCardAt } from '@/hooks/useCards';
import { GameCard } from '@/types/card';
import { useUserStreak, useUpdateStreak } from '@/hooks/useWinstreak';
import { useNotifications } from '@/hooks/useNotifications';
import { toast } from 'sonner';
import { StreakLostDialog } from '@/components/StreakLostDialog';
import { useSfx } from '@/hooks/useSfx';
import { useActiveDailyBooster } from '@/hooks/useActiveDailyBooster';


const MYSTERY_PLACEHOLDER: GameCard = {
  id: 'mystery-pending',
  title: '',
  description: '',
  image_url: '',
  rarity: 'common',
  release_date: '',
  created_at: '',
};

const lastDrawnKey = (userId: string) => `flipz_last_drawn_daily_${userId}`;

const readLastDrawn = (userId?: string): GameCard | null => {
  if (!userId) return null;
  try {
    const raw = sessionStorage.getItem(lastDrawnKey(userId));
    return raw ? (JSON.parse(raw) as GameCard) : null;
  } catch {
    return null;
  }
};

// Isolated timer component to avoid re-rendering the entire page every second
const CountdownTimer = ({ lastCollectedAt, timerHours = 1, storedCards = 0 }: { lastCollectedAt: Date | null | undefined, timerHours?: number, storedCards?: number }) => {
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
        const timerMs = timerHours * 60 * 60 * 1000;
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
    <div data-tour="timer" className="relative flex flex-col items-center gap-1 mb-4 mt-[-0.5rem]">
      <div className="flex items-center gap-2 bg-card/90 px-5 py-2.5 rounded-full timer-glow-border">
        {isAvailable ? (
          <>
            <Sparkles className="w-4 h-4 text-green-400" />
            <span className="font-semibold text-green-400">{t('home.cardAvailable')}</span>
          </>
        ) : (
          <>
            <Clock className="w-4 h-4 text-primary" />
            <span className="text-sm text-muted-foreground">{t('home.nextCard')}</span>
            <span ref={timerRef} className="font-mono text-primary font-semibold tabular-nums">00:00:00</span>
          </>
        )}
      </div>

    </div>
  );
};

const Index = () => {
  const { data: activeDailyBooster } = useActiveDailyBooster();
  const [isChristmas, setIsChristmas] = useState(() => isChristmasEventActive());
  const flipzLogo = isChristmas ? '/flipz-logo-noel.png' : (activeDailyBooster?.is_daily_replacement ? '/flipz-logo-halloween.png' : '/flipz-logo-new.png');

  useEffect(() => {
    const handleUpdate = () => {
      setIsChristmas(isChristmasEventActive());
    };
    window.addEventListener('flipz_christmas_changed', handleUpdate);
    window.addEventListener('flipz_events_changed', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('flipz_christmas_changed', handleUpdate);
      window.removeEventListener('flipz_events_changed', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);
  const [isRunning, setIsRunning] = useState(false);
  const [catData, setCatData] = useState<any>(null);
  const [catRunData, setCatRunData] = useState<any>(null);
  const [lostStreak, setLostStreak] = useState<number | null>(null);
  const [revealedCard, setRevealedCard] = useState<GameCard | null>(() => readLastDrawn(user?.id));
  const [cardNonce, setCardNonce] = useState(0);
  const drawingRef = useRef(false);
  const { user, isLoading: authLoading, startGuestSession } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { play } = useSfx();

  // Lazy load lottie JSON data
  useEffect(() => {
    import('@/assets/lottie-cat.json').then(m => setCatData(m.default));
  }, []);

  // Synchronize revealedCard if user finishes initializing
  useEffect(() => {
    setRevealedCard(readLastDrawn(user?.id));
  }, [user?.id]);
  
  const { data: hasCollected, storedCards = 0, isLoading: collectedLoading } = useHasCollectedToday(user?.id, undefined);
  const { data: lastCollectedAt } = useLastDailyCardAt(user?.id);
  const { data: userCards = [] } = useUserCards(user?.id);
  const collectCard = useCollectCard();
  const { data: streakData } = useUserStreak(user?.id);
  const updateStreak = useUpdateStreak();

  const hasUpdatedStreakToday = streakData?.last_streak_date === new Date().toISOString().split('T')[0];
  useNotifications(hasCollected, hasUpdatedStreakToday);

  // Si des tirages sont disponibles et qu'aucun tirage n'a ÃƒÂ©tÃƒÂ© fait dans cette session,
  // la carte mystÃƒÂ¨re doit ÃƒÂªtre de dos prÃƒÂªte ÃƒÂ  ÃƒÂªtre rÃƒÂ©vÃƒÂ©lÃƒÂ©e (aucune ancienne carte ne doit persister)
  const shownCard = revealedCard ?? (storedCards === 0 ? readLastDrawn(user?.id) : null);
  const displayedCard = shownCard || MYSTERY_PLACEHOLDER;
  const isRevealed = !!shownCard;

  useEffect(() => {
    const resetDailyCard = () => {
      setRevealedCard(null);
      setCardNonce((n) => n + 1);
      if (user?.id) sessionStorage.removeItem(lastDrawnKey(user.id));
    };
    window.addEventListener('flipz_daily_timer_reset', resetDailyCard);
    return () => window.removeEventListener('flipz_daily_timer_reset', resetDailyCard);
  }, [user?.id]);
  useAllCards();

  const handleReveal = useCallback(async () => {
    let activeUserId = user?.id;
    if (!activeUserId) {
      const s = await startGuestSession();
      activeUserId = s?.user?.id;
      if (!activeUserId) {
        toast.info('Connexion requise pour tirer une carte (hors ligne ?)');
        return;
      }
    }
    if (drawingRef.current) return;

    const cooldownMs = 60 * 60 * 1000;
    const localStored = localStorage.getItem(`flipz_last_daily_card_${activeUserId}`);
    const lastAt = localStored ? new Date(localStored) : null;
    const elapsed = lastAt ? Date.now() - lastAt.getTime() : cooldownMs * 2;
    const available = Math.min(2, Math.max(0, Math.floor(elapsed / cooldownMs)));
    if (lastAt && available <= 0) return;

    drawingRef.current = true;
    try {
      const result = await collectCard.mutateAsync({ userId: activeUserId });
      
      if (result?.card) {
        setRevealedCard(result.card);
        sessionStorage.setItem(lastDrawnKey(activeUserId), JSON.stringify(result.card));
      }

      try {
        const streakRes = await updateStreak.mutateAsync(activeUserId);
        if (streakRes?.streak_reset) {
          setLostStreak(streakData?.current_streak ?? 1);
        }
      } catch (e) {
        console.warn('Streak update skipped or blocked by server limit');
      }
      
      play('collectSuccess');
      toast.success(t('home.cardAdded'));
    } catch (error: any) {
      if (error?.code !== '23505') {
        toast.error(t('common.error'));
      }
    } finally {
      drawingRef.current = false;
    }
  }, [user, navigate, collectCard, updateStreak, t, play, streakData]);

  const [isStockOpening, setIsStockOpening] = useState(false);

  const handleStockReveal = useCallback(async () => {
    if (!user || drawingRef.current || isStockOpening) return;
    setIsStockOpening(true);
    play('navClick');
    try {
      if (user?.id) {
        sessionStorage.removeItem(lastDrawnKey(user.id));
      }
      setRevealedCard(null);
      setCardNonce((n) => n + 1);
      // Pause pour laisser la carte se remettre de dos avec fluiditÃƒÂ© avant le prochain tirage
      await new Promise((r) => setTimeout(r, 220));
      await handleReveal();
    } finally {
      setIsStockOpening(false);
    }
  }, [user, isStockOpening, handleReveal, play]);

  const isLoading = collectedLoading && hasCollected === undefined;

  const isNewCard = useMemo(() => {
    if (!displayedCard) return false;
    return isCardNew(displayedCard.id, userCards);
  }, [displayedCard, userCards]);

  const handleCatClick = useCallback(() => {
    play('catMeow');
    if (!isRunning) {
      setIsRunning(true);
      if (!catRunData) import('@/assets/lottie-cat-run.json').then(m => setCatRunData(m.default));
    }
  }, [isRunning, catRunData, play]);

  const handleCatAnimationEnd = useCallback(() => setIsRunning(false), []);

  return (
    <div className="min-h-screen pb-32 overflow-x-hidden">
      {/* Header */}
      <header className="pb-0 px-4 text-center relative">
        <div className="absolute top-20 right-4 z-20 flex flex-col items-end gap-2">
          {streakData && <WinstreakBadge streak={streakData.current_streak} />}
          <CommunityEventBadge />
          <AdventCalendarBadge />
        </div>
        <div className="translate-y-[10px]" data-tour="logo">
          <img src={flipzLogo} alt="FLIPZ" decoding="async" className="w-[calc(42rem+125px)] sm:w-[calc(50rem+125px)] mx-auto" />
        </div>
        <p className="text-muted-foreground text-sm relative z-10 mb-3">{t('home.subtitle')}</p>
      </header>

      {/* Daily card section */}
      <main className="px-4 flex flex-col items-center relative z-20">
        <CountdownTimer lastCollectedAt={lastCollectedAt} timerHours={1} storedCards={storedCards} />

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-10 h-10 animate-spin text-primary" />
          </div>
        ) : !displayedCard ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground mb-4">{t('home.noCard')}</p>
            <p className="text-sm text-muted-foreground/70">{t('home.comeBackTomorrow')}</p>
          </div>
        ) : (
          <>
            <div className="relative mb-4 flex flex-col items-center gap-4" data-tour="card">
              <div
                aria-hidden="true"
                className="absolute -inset-6 rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, hsl(var(--primary) / 0.2) 0%, transparent 70%)' }}
              />
              <MysteryCard 
                key={`daily-${cardNonce}`}
                card={displayedCard} 
                isRevealed={isRevealed}
                onReveal={storedCards > 0 && !shownCard ? handleReveal : undefined}
                size="lg"
                isNew={isNewCard}
                persistFlip
                flipOnClick={false}
              />

              {storedCards > 0 && !!shownCard && (
                <button
                  onClick={handleStockReveal}
                  disabled={isStockOpening}
                  className="group flex items-center gap-2 px-4 py-2 mt-3 rounded-full bg-primary/15 border border-primary/40 hover:bg-primary/25 hover:border-primary/60 text-primary text-sm font-semibold transition-transform duration-150 active:scale-95 disabled:opacity-50 animate-in fade-in duration-200"
                >
                  {isStockOpening ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>{isStockOpening ? t('home.stockOpening') : t('home.stockReserve')}</span>
                  {!isStockOpening && (
                    <span className="px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                      {storedCards}
                    </span>
                  )}
                </button>
              )}
            </div>
          </>
        )}
      </main>

      {/* Lottie cat - bottom left */}
      {catData && (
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

      
      <Navigation />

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

export default Index;
