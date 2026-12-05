import { useState, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { Navigation } from '@/components/Navigation';
import { GlobalGifsOverlay } from '@/components/GlobalGifsOverlay';
import { Button } from '@/components/ui/button';
import { PackRevealFlow } from '@/components/shop/PackRevealFlow';
import { Play, Loader2, X, Snowflake } from 'lucide-react';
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

const Packs = () => {
  const { data: activeDailyBooster } = useActiveDailyBooster();
  const isHalloweenActive = !!activeDailyBooster?.is_daily_replacement;
  const { user, isLoading: authLoading, startGuestSession } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');

  // Backward-compatible redirect if an old deep link targets ?tab=jeu or ?tab=marche
  useEffect(() => {
    if (rawTab === 'jeu') {
      navigate('/minigame', { replace: true });
    } else if (rawTab === 'marche') {
      navigate('/minigame?tab=marche', { replace: true });
    }
  }, [rawTab, navigate]);

  const { t } = useTranslation();
  const { showRewardedAd, showFakeAd, fakeAdCountdown, dismissFakeAd, isAdReady } = useAdMob();
  const [isWatchingAd, setIsWatchingAd] = useState(false);
  const [isClaimingPack, setIsClaimingPack] = useState(false);
  const [revealedCards, setRevealedCards] = useState<GameCard[]>([]);
  const [showPackReveal, setShowPackReveal] = useState(false);
  const [ownedSnapshot, setOwnedSnapshot] = useState<Set<string>>(new Set());
  const { data: userCards = [] } = useUserCards(user?.id);
  const queryClient = useQueryClient();
  const { play } = useSfx();

  const handleWatchAd = useCallback(async () => {
    if (isWatchingAd || isClaimingPack) return;
    if (!user) {
      const session = await startGuestSession();
      if (!session?.user) {
        toast.info("Connexion requise pour ouvrir ce pack.");
        return;
      }
    }

    setIsWatchingAd(true);
    const adWatched = await showRewardedAd();

    if (!adWatched) {
      setIsWatchingAd(false);
      toast.error(t('packs.adError'));
      return;
    }

    // Transition immediately into pack stage with zero dead gap while open-free-pack runs
    setIsClaimingPack(true);
    setIsWatchingAd(false);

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

      const ownedIds = userCards.filter(c => c.count > 0).map(c => c.id);
      setOwnedSnapshot(new Set(ownedIds));
      setRevealedCards(cards);
      setShowPackReveal(true);
      play('packTear');

      queryClient.invalidateQueries({ queryKey: ['user-cards'] });
      queryClient.invalidateQueries({ queryKey: ['user-card-stats'] });
    } catch {
      toast.error(t('packs.serverError'));
    } finally {
      setIsClaimingPack(false);
    }
  }, [user, startGuestSession, isWatchingAd, isClaimingPack, showRewardedAd, t, userCards, play, queryClient]);

  const handleCloseReveal = useCallback(() => {
    if (revealedCards.length > 0) {
      toast.success(t('packs.cardsAdded', { count: revealedCards.length }));
    }
    setShowPackReveal(false);
    setRevealedCards([]);
  }, [revealedCards.length, t]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex flex-col relative winter-page winter-packs h-[100dvh] max-h-[100dvh] overflow-hidden">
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
                style={{ width: `${((3 - Math.min(3, fakeAdCountdown)) / 3) * 100}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {!showPackReveal && (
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
          <div className="winter-pack-stage flex-1 flex items-center justify-center min-h-0 py-1 max-h-[48vh] z-[1]">
            <div
              className={cn(
                "winter-pack-artwork relative h-full max-h-[380px] sm:max-h-[440px] aspect-[2/3] max-w-full transition-transform duration-150",
                !isWatchingAd && "cursor-pointer hover:scale-105 active:scale-95"
              )}
              onClick={!isWatchingAd ? handleWatchAd : undefined}
            >
              <img
                src={packBoosterImg}
                alt="Pack Flipz"
                data-tour="pack-booster"
                decoding="async"
                className="h-full w-full object-contain drop-shadow-[0_0_32px_hsl(var(--primary)/0.5)]"
                draggable={false}
              />
            </div>
          </div>

          {/* Button directly below booster */}
          <div className="flex flex-col items-center z-10 shrink-0 mt-2 sm:mt-3 mb-1">
            <div className="relative flex h-28 items-center justify-center">
              <GlobalGifsOverlay placement="packs-ad" />
              <Button
                variant={isHalloweenActive ? "halloween" : "gold"}
                size="lg"
                onClick={handleWatchAd}
                disabled={isWatchingAd}
                className={cn("winter-ad-button gap-2 shadow-lg transition-transform duration-150 active:scale-95 h-11 sm:h-12 px-6 sm:px-8 text-sm font-black", isAdReady && "ring-2 ring-primary/40 shadow-primary/20")}
              >
                {isWatchingAd ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    {t('packs.adInProgress')}
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5 fill-current" />
                    {t('packs.watchAd')}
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
      )}

      {/* Instant stage transition while fetching pack from server right after ad */}
      {isClaimingPack && !showPackReveal && (() => {
        const stage = (
          <div
            data-pack-reveal="true"
            className="fixed inset-0 z-[110] flex flex-col items-center justify-center gap-5 px-4"
            style={{ background: 'radial-gradient(ellipse at 50% 60%, #1a0535 0%, #0d0019 50%, #060008 100%)' }}
          >
            <img
              src={packBoosterImg}
              alt="Pack Flipz"
              className="w-60 sm:w-72 max-h-[42dvh] object-contain animate-pulse drop-shadow-[0_0_32px_hsl(var(--primary)/0.6)]"
              draggable={false}
            />
            <div className="flex items-center gap-2.5 text-amber-200 font-display text-lg">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <span>{t('packs.preparingReward')}</span>
            </div>
          </div>
        );
        return typeof document !== 'undefined' ? createPortal(stage, document.body) : stage;
      })()}

      {/* Full Pack Opening + Card-by-Card Swipe + Summary Flow */}
      <PackRevealFlow
        cards={revealedCards}
        isOpen={showPackReveal}
        onClose={handleCloseReveal}
        initialOwnedCardIds={ownedSnapshot}
        packType={isHalloweenActive ? 'halloween' : 'standard'}
        packImageUrl={packBoosterImg}
        packName={t('packs.title')}
      />

      {!showPackReveal && <Navigation />}
    </div>
  );
};

export default Packs;
