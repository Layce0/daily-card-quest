import { useState, useRef, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { Navigation } from '@/components/Navigation';
import { GlobalGifsOverlay } from '@/components/GlobalGifsOverlay';
import { Button } from '@/components/ui/button';
import { MysteryCard } from '@/components/MysteryCard';
import { PackOpeningAnimation } from '@/components/PackOpeningAnimation';
import { PackSummary } from '@/components/shop/PackSummary';
import { Play, Loader2, X, ChevronLeft, FastForward, Package, Gamepad2, ShoppingBag, Snowflake } from 'lucide-react';
import { ChallengeCoin } from '@/components/minigame/ChallengeCoin';
import { useMinigame } from '@/hooks/useMinigame';
import { MinigameSection } from '@/components/minigame/MinigameSection';
import { useAuth } from '@/contexts/AuthContext';
import { useUserCards } from '@/hooks/useCards';
import { useAdMob } from '@/hooks/useAdMob';
import { toast } from 'sonner';
import { invokeEdgeFunction } from '@/lib/edgeFunctions';
import { GameCard } from '@/types/card';
import { cn } from '@/lib/utils';
import packBoosterImg from '@/assets/pack-booster.png';
import { useSfx } from '@/hooks/useSfx';
import { useActiveDailyBooster } from '@/hooks/useActiveDailyBooster';
import { useActiveBoosts } from '@/hooks/useActiveBoosts';
import '@/components/minigame/challenge.css';

const Packs = () => {
  const { data: activeDailyBooster } = useActiveDailyBooster();
  const isHalloweenActive = !!activeDailyBooster?.is_daily_replacement;
  const { user, isLoading: authLoading } = useAuth();
  const { data: activeBoosts = [] } = useActiveBoosts(user?.id);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { coins } = useMinigame();
  const rawTab = searchParams.get('tab');
  const view = rawTab === 'jeu' || rawTab === 'marche' ? 'minigame' : 'packs';
  const currentTab = rawTab === 'marche' ? 'marche' : rawTab === 'jeu' ? 'defi' : 'packs';
  const { t } = useTranslation();
  const { showRewardedAd, showFakeAd, fakeAdCountdown, dismissFakeAd, isAdReady } = useAdMob();
  const [isWatchingAd, setIsWatchingAd] = useState(false);
  const [revealedCards, setRevealedCards] = useState<GameCard[]>([]);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isRevealing, setIsRevealing] = useState(false);
  const [cardRevealed, setCardRevealed] = useState(false);
  const [showPackAnimation, setShowPackAnimation] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const { data: userCards = [] } = useUserCards(user?.id);
  const [ownedSnapshot, setOwnedSnapshot] = useState<Set<string>>(new Set());
  const queryClient = useQueryClient();
  const { play } = useSfx();

  const currentCardIsNew = useMemo(() => {
    const cardId = revealedCards[currentCardIndex]?.id;
    if (!cardId || ownedSnapshot.has(cardId)) return false;
    return !revealedCards.slice(0, currentCardIndex).some(c => c.id === cardId);
  }, [revealedCards, currentCardIndex, ownedSnapshot]);

  const handleWatchAd = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }

    setIsWatchingAd(true);
    
    const adWatched = await showRewardedAd();
    
    setIsWatchingAd(false);
    
    if (!adWatched) {
      toast.error(t('packs.adError'));
      return;
    }
    
    // Open pack via server-side RNG
    try {
      const { data, error } = await invokeEdgeFunction<{
        success?: boolean;
        cards?: GameCard[];
        error?: string;
        retryAfter?: number;
      }>('open-free-pack');

      const parsedError = (error as any)?.parsed;
      const payloadError = parsedError?.error || data?.error || (error as any)?.message;
      const retryAfter = parsedError?.retryAfter ?? data?.retryAfter ?? 0;

      if (error || payloadError) {
        if (parsedError?.code === 'FREE_PACK_RATE_LIMIT' || payloadError?.includes('Free pack already claimed today')) {
          const hours = Math.max(1, Math.ceil(retryAfter / 3600));
          toast.error(t('packs.alreadyClaimed', { hours }));
          return;
        }

        toast.error(payloadError || t('packs.serverError'));
        return;
      }

      const cards = (data?.cards || []) as GameCard[];
      if (cards.length === 0) {
        toast.error(t('packs.serverError'));
        return;
      }
      const ownedIds = userCards
        .filter(c => c.count > 0)
        .map(c => c.id);
      setOwnedSnapshot(new Set(ownedIds));
      setRevealedCards(cards);
      setCurrentCardIndex(0);
      setShowPackAnimation(true);

      queryClient.invalidateQueries({ queryKey: ['user-cards'] });
      queryClient.invalidateQueries({ queryKey: ['user-card-stats'] });
    } catch {
      toast.error(t('packs.serverError'));
    }
  };

  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const isSwipingRef = useRef(false);
  const [dragX, setDragX] = useState(0);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [slideDir, setSlideDir] = useState<{ x: number; y: number } | null>(null);

  const handleRevealCard = async () => {
    if (!user || currentCardIndex >= revealedCards.length) return;
    if (!cardRevealed) {
      play('cardFlip');
      setCardRevealed(true);
    }
  };

  const goNext = useCallback(() => {
    const dirX = dragX !== 0 ? dragX : 0;
    const dirY = dragY !== 0 ? dragY : 0;
    const mag = Math.sqrt(dirX * dirX + dirY * dirY);
    const normX = mag > 0 ? (dirX / mag) * 400 : -300;
    const normY = mag > 0 ? (dirY / mag) * 400 : 0;
    setSlideDir({ x: normX, y: normY });
    play('cardSwipe');
    setTimeout(() => {
      if (currentCardIndex < revealedCards.length - 1) {
        setCurrentCardIndex(prev => prev + 1);
        setCardRevealed(false);
      } else {
        toast.success(t('packs.cardsAdded', { count: revealedCards.length }));
        handleClose();
      }
      setSlideDir(null);
      setDragX(0);
      setDragY(0);
    }, 250);
  }, [currentCardIndex, revealedCards.length, dragX, dragY, t, queryClient, play]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (!cardRevealed) return;
    startXRef.current = e.touches[0].clientX;
    startYRef.current = e.touches[0].clientY;
    isSwipingRef.current = false;
    setIsDragging(true);
  }, [cardRevealed]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!cardRevealed || !isDragging) return;
    const dx = e.touches[0].clientX - startXRef.current;
    const dy = e.touches[0].clientY - startYRef.current;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (!isSwipingRef.current && dist > 10) {
      isSwipingRef.current = true;
    }
    if (isSwipingRef.current) {
      setDragX(dx);
      setDragY(dy);
    }
  }, [cardRevealed, isDragging]);

  const handleTouchEnd = useCallback(() => {
    if (!isDragging) return;
    setIsDragging(false);
    const dist = Math.sqrt(dragX * dragX + dragY * dragY);
    if (dist > 60) {
      goNext();
    } else {
      setDragX(0);
      setDragY(0);
    }
  }, [isDragging, dragX, dragY, goNext]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (!cardRevealed) return;
    startXRef.current = e.clientX;
    isSwipingRef.current = false;
    setIsDragging(true);
  }, [cardRevealed]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!cardRevealed || !isDragging) return;
    const dx = e.clientX - startXRef.current;
    if (!isSwipingRef.current && Math.abs(dx) > 10) {
      isSwipingRef.current = true;
    }
    if (isSwipingRef.current) {
      setDragX(dx);
    }
  }, [cardRevealed, isDragging]);

  const handleMouseUp = useCallback(() => {
    if (!isDragging) return;
    setIsDragging(false);
    if (Math.abs(dragX) > 60) {
      goNext();
    } else {
      setDragX(0);
      setDragY(0);
    }
  }, [isDragging, dragX, goNext]);

  const handleClose = () => {
    setRevealedCards([]);
    setCurrentCardIndex(0);
    setIsRevealing(false);
    setCardRevealed(false);
    setShowPackAnimation(false);
    setShowSummary(false);
    setSlideDir(null);
    setDragX(0);
    setDragY(0);
  };

  const handlePackAnimationComplete = () => {
    setShowPackAnimation(false);
    setIsRevealing(true);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className={cn(
      "flex flex-col relative",
      view === 'packs' && "winter-page winter-packs",
      view === 'minigame' ? "min-h-screen" : "h-[100dvh] max-h-[100dvh] overflow-hidden"
    )}>
      {/* Fake Ad Overlay for Web Testing */}
      {showFakeAd && (
        <div className="fixed inset-0 z-[120] bg-black flex flex-col items-center justify-center">
          <div className="absolute top-[calc(env(safe-area-inset-top,16px)+0.75rem)] right-4 flex items-center gap-2">
            {fakeAdCountdown <= 0 ? (
              <Button variant="ghost" size="icon" onClick={dismissFakeAd} className="text-white border border-white/30">
                <X className="w-5 h-5" />
              </Button>
            ) : (
              <span className="text-white/60 text-sm font-mono bg-white/10 rounded-full w-8 h-8 flex items-center justify-center">
                {fakeAdCountdown}
              </span>
            )}
          </div>
          <div className="border-2 border-dashed border-white/20 rounded-2xl p-12 flex flex-col items-center gap-4 max-w-sm mx-4">
            <Play className="w-16 h-16 text-primary" />
            <p className="text-white text-xl font-display text-center">{t('packs.preparingReward')}</p>
            <p className="text-white/50 text-sm text-center">{t('packs.pleaseWait')}</p>
            <div className="w-full bg-white/10 rounded-full h-2 mt-4">
              <div 
                className="bg-primary h-2 rounded-full transition-all duration-1000 ease-linear" 
                style={{ width: `${((5 - fakeAdCountdown) / 5) * 100}%` }} 
              />
            </div>
          </div>
        </div>
      )}

      {/* Pack Opening Animation */}
      <PackOpeningAnimation
        isOpen={showPackAnimation}
        onComplete={handlePackAnimationComplete}
      />

      {!isRevealing && !showPackAnimation && !showSummary && (
        <div className="flex flex-wrap items-center justify-center gap-1.5 relative max-w-md mx-auto w-full px-3 pt-2 pb-1 z-20">
          <div className="winter-packs-tabs flex items-center p-1 rounded-full bg-card/90 border border-border shadow-sm backdrop-blur-md" role="group" aria-label="Navigation Packs et Défi">
            <button
              type="button"
              aria-pressed={currentTab === 'packs'}
              onClick={() => { play('navClick'); setSearchParams({}); }}
              className={cn(
                "px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5",
                currentTab === 'packs'
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Package className="w-3.5 h-3.5" />
              <span>{t('nav.packs')}</span>
            </button>

            <button
              type="button"
              aria-pressed={currentTab === 'defi'}
              onClick={() => { play('navClick'); setSearchParams({ tab: 'jeu' }); }}
              className={cn(
                "px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5",
                currentTab === 'defi'
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Gamepad2 className={cn("w-3.5 h-3.5", currentTab === 'defi' ? "text-amber-900" : "text-amber-400")} />
              <span>{t('nav.minigame')}</span>
            </button>

            <button
              type="button"
              aria-pressed={currentTab === 'marche'}
              onClick={() => { play('navClick'); setSearchParams({ tab: 'marche' }); }}
              className={cn(
                "px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5",
                currentTab === 'marche'
                  ? "bg-amber-500 text-black font-black shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{t('minigame.marketShort')}</span>
            </button>
          </div>

          {view === 'minigame' && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 shrink-0 shadow-sm animate-in fade-in">
              <ChallengeCoin className="h-4 w-4" />
              <span className="font-bold text-xs tabular-nums">{coins.toLocaleString('fr-FR')}</span>
              <span className="text-[10px] text-amber-400/80">{t('minigame.coins')}</span>
            </div>
          )}
        </div>
      )}

      {view === 'minigame' && !isRevealing && !showPackAnimation && !showSummary ? (
        <div className="flex-1 px-2 pt-1 pb-20">
          <MinigameSection />
        </div>
      ) : !isRevealing && !showPackAnimation && !showSummary ? (
        <div className="flex-1 flex flex-col items-center justify-center relative px-4 pb-20 sm:pb-24 pt-1 min-h-0">
          {/* Page title */}
          <div className="winter-pack-heading text-center mb-2 sm:mb-3 z-10 shrink-0">
            <div className="winter-season-label"><Snowflake className="h-3 w-3" aria-hidden="true" />{t('christmas.seasonLabel')}</div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-gradient-gold mb-0.5 sm:mb-1">
              {t('packs.title')}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {t('packs.subtitle')}
            </p>
          </div>

          {/* Pack booster centered with flexible shrink */}
          <div className="winter-pack-stage flex-1 flex items-center justify-center min-h-0 py-1 max-h-[46vh] z-[1]">
            <div className="winter-pack-artwork relative h-full max-h-[360px] sm:max-h-[420px] aspect-[2/3] max-w-full">
              <img
                src={packBoosterImg}
                alt="Pack Flipz"
                data-tour="pack-booster"
                className="h-full w-full object-contain drop-shadow-[0_0_35px_hsl(var(--primary)/0.5)] transition-transform hover:scale-105"
                draggable={false}
              />
            </div>
          </div>

          {/* Button directly below booster */}
          <div className="flex flex-col items-center z-10 shrink-0 mt-2 sm:mt-3 mb-1">
            <div className="relative flex min-h-14 py-1 items-center justify-center">
              <GlobalGifsOverlay placement="packs-ad" />
              <Button
                variant={isHalloweenActive ? "halloween" : "gold"}
                size="lg"
                onClick={handleWatchAd}
                disabled={isWatchingAd}
                className={cn("winter-ad-button gap-2 shadow-lg transition-all h-11 sm:h-12 px-6 sm:px-8 text-sm font-black", isAdReady && "ring-2 ring-primary/40 shadow-primary/20")}
              >
                {isWatchingAd ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    {t('packs.adInProgress')}
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5 fill-current" />
                    {user ? t('packs.watchAd') : t('nav.login')}
                  </>
                )}
              </Button>
            </div>

            {isWatchingAd && (
              <div className="mt-3 text-center">
                <div className="w-full max-w-xs bg-muted rounded-full h-2 mb-1.5">
                  <div className="bg-primary h-2 rounded-full animate-pulse" style={{ width: '100%' }} />
                </div>
                <p className="text-xs text-muted-foreground">{t('packs.pleaseWait')}</p>
              </div>
            )}
          </div>
        </div>
      ) : showSummary ? (
        <PackSummary
          cards={revealedCards}
          ownedSnapshot={ownedSnapshot}
          onClose={() => {
            toast.success(t('packs.cardsAdded', { count: revealedCards.length }));
            handleClose();
          }}
        />
      ) : (
          <div className="fixed inset-0 z-[110] bg-background flex flex-col items-center justify-center px-4 pt-[calc(env(safe-area-inset-top,16px)+2.5rem)] pb-[calc(env(safe-area-inset-bottom,12px)+4.5rem)] select-none" style={{ background: isHalloweenActive ? "radial-gradient(ellipse at 50% 60%, #1c0738 0%, #0a0117 60%, #040009 100%)" : "radial-gradient(ellipse at 50% 60%, #13111c 0%, #0a0a0f 60%, #050508 100%)", touchAction: "pan-y" }}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClose}
              className="absolute top-[calc(env(safe-area-inset-top,16px)+0.75rem)] right-4 z-30 bg-card/80"
            >
              <X className="w-5 h-5" />
            </Button>

            <div
              className="relative mb-4 cursor-grab active:cursor-grabbing"
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onMouseDown={handleMouseDown}
            >
              <div className="absolute -inset-8 bg-gradient-radial from-primary/20 via-transparent to-transparent blur-2xl" />
              <div
                style={{
                  transform: slideDir 
                    ? `translate(${slideDir.x}px, ${slideDir.y}px) rotate(${slideDir.x * 0.05}deg)` 
                    : `translate(${dragX}px, ${dragY}px) rotate(${dragX * 0.05}deg)`,
                  opacity: slideDir ? 0 : 1 - Math.min(Math.sqrt(dragX * dragX + dragY * dragY) / 300, 0.5),
                  transition: isDragging ? 'none' : 'transform 0.25s ease-out, opacity 0.25s ease-out',
                }}
              >
                {revealedCards[currentCardIndex] && (
                  <MysteryCard
                    key={currentCardIndex}
                    card={revealedCards[currentCardIndex]}
                    isRevealed={cardRevealed}
                    onReveal={handleRevealCard}
                    size="lg"
                    isNew={currentCardIsNew}
                  />
                )}
              </div>
            </div>

            <div className="flex gap-2 mb-4">
              {revealedCards.map((_, index) => (
                <div
                  key={index}
                  className={cn(
                    "w-3 h-3 rounded-full transition-all",
                    index < currentCardIndex
                      ? "bg-primary"
                      : index === currentCardIndex
                      ? "bg-primary/50 animate-pulse"
                      : "bg-muted"
                  )}
                />
              ))}
            </div>

            <p className="text-muted-foreground text-sm">
              {t('packs.cardProgress', { current: currentCardIndex + 1, total: revealedCards.length })}
            </p>

            {cardRevealed && (
              <div className="mt-4 flex items-center gap-1 text-muted-foreground text-sm animate-fade-in">
                <ChevronLeft className="w-4 h-4 animate-[pulse_1.5s_ease-in-out_infinite]" />
                <span>{currentCardIndex >= revealedCards.length - 1 ? t('common.finish') : t('packs.swipeHint')}</span>
              </div>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSummary(true)}
              className="absolute bottom-[calc(env(safe-area-inset-bottom,12px)+1rem)] left-1/2 -translate-x-1/2 gap-2 bg-card/80 backdrop-blur z-30"
            >
              <FastForward className="w-4 h-4" />
              {t('packs.skipReveal')}
            </Button>
          </div>
        )}

      {!isRevealing && !showSummary && !showPackAnimation && <Navigation />}
    </div>
  );
};

export default Packs;
