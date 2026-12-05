import { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Navigation } from '@/components/Navigation';
import { CollectionBook } from '@/components/CollectionBook';
import { RarityTabs, RarityTabItem } from '@/components/RarityTabs';
import { Layers, Star, Gem, Sparkles, Crown } from 'lucide-react';
import { GameCard, Rarity, RARITY_CONFIG } from '@/types/card';
import { BookOpen, Loader2, Snowflake } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { compareObtainedAtDesc, useAllCards, useUserCards, useClaimMilestone } from '@/hooks/useCards';
import { useBoosters, useBoosterCards } from '@/hooks/useBoosters';
import { useNewCardIndicator } from '@/hooks/useNewCardIndicator';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { PackRevealFlow } from '@/components/shop/PackRevealFlow';
import { TradeOverviewDialog } from '@/components/shop/TradeOverviewDialog';

const CardDetailDialog = lazy(() => import('@/components/CardDetailDialog').then(m => ({ default: m.CardDetailDialog })));

const Collection = () => {
  const [activeRarity, setActiveRarity] = useState<string>('all');
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  
  const { data: rawCards = [], isLoading: cardsLoading } = useAllCards();
  const { data: rawUserCards = [], isLoading: userCardsLoading } = useUserCards(user?.id);
  const { data: boosters = [] } = useBoosters();
  const { data: boosterCards = [] } = useBoosterCards();
  const [activeBooster, setActiveBooster] = useState<string | null>(null);
  const autoFocusedBoosterRef = useRef(false);
  const ownedIds = useMemo(() => new Set(rawUserCards.map((c: any) => c.id)), [rawUserCards]);
  // Booster categories only appear once the player owns a card created exclusively for that booster
  const visibleBoosters = useMemo(() => {
    return boosters.filter(b => {
      const bCardIds = new Set(boosterCards.filter(bc => bc.booster_id === b.id).map(bc => bc.card_id));
      return rawCards.some((c: any) => (c.booster_id === b.id || bCardIds.has(c.id)) && ownedIds.has(c.id));
    });
  }, [boosters, boosterCards, rawCards, ownedIds]);
  const allCards = useMemo(() => {
    if (activeBooster) {
      const entries = new Map(boosterCards.filter(bc => bc.booster_id === activeBooster).map(bc => [bc.card_id, bc]));
      const b = boosters.find(x => x.id === activeBooster);
      return rawCards
        .filter((c: any) => c.booster_id === activeBooster || entries.has(c.id))
        .map(c => {
          const bc = entries.get(c.id);
          const custom = bc?.custom_rarity ?? c.custom_rarity ?? null;
          const rarity = bc?.rarity || c.rarity;
          return {
            ...c,
            rarity,
            custom_rarity: custom,
            custom_rarity_color: custom ? (b?.rarity_colors?.[custom] ?? c.custom_rarity_color ?? null) : null,
            custom_rarity_icon: custom ? (b?.rarity_colors?.['__icon_' + custom] ?? c.custom_rarity_icon ?? null) : null,
            card_back_url: b?.card_back_url ?? c.card_back_url ?? null,
          };
        });
    }
    return rawCards.filter((c: any) => !c.booster_id);
  }, [rawCards, boosterCards, boosters, activeBooster]);
  const userCards = useMemo(() => {
    const cardMap = new Map(allCards.map(c => [c.id, c]));
    return rawUserCards
      .filter((c: any) => cardMap.has(c.id))
      .map((c: any) => {
        const base = cardMap.get(c.id);
        return {
          ...c,
          rarity: base?.rarity || c.rarity,
          custom_rarity: base?.custom_rarity ?? c.custom_rarity ?? null,
          custom_rarity_color: base?.custom_rarity_color ?? c.custom_rarity_color ?? null,
          custom_rarity_icon: base?.custom_rarity_icon ?? c.custom_rarity_icon ?? null,
          card_back_url: base?.card_back_url ?? c.card_back_url ?? null,
        };
      })
      .sort((a: any, b: any) => {
        const byDate = compareObtainedAtDesc(a.obtained_at, b.obtained_at);
        if (byDate !== 0) return byDate;
        return a.id.localeCompare(b.id);
      });
  }, [rawUserCards, allCards]);
  const { newCardIds, markAsSeen } = useNewCardIndicator();
  const claimMilestone = useClaimMilestone();

  // If player unlocked event/booster cards (e.g. Christmas) and no base FLIPZ new cards, jump right to that booster view
  useEffect(() => {
    if (autoFocusedBoosterRef.current || newCardIds.size === 0 || rawCards.length === 0) return;
    autoFocusedBoosterRef.current = true;
    const hasMainNewCard = rawCards.some((c: any) => !c.booster_id && newCardIds.has(c.id));
    if (hasMainNewCard) return;

    const matchedBooster = visibleBoosters.find((b) => {
      const bLinks = new Set(boosterCards.filter((bc) => bc.booster_id === b.id).map((bc) => bc.card_id));
      return rawCards.some((c: any) => (c.booster_id === b.id || bLinks.has(c.id)) && newCardIds.has(c.id));
    });
    if (matchedBooster) {
      setActiveBooster(matchedBooster.id);
      setActiveRarity('all');
    }
  }, [newCardIds, rawCards, visibleBoosters, boosterCards]);

  // Milestone logic
  const [claimedMilestones, setClaimedMilestones] = useState<number[]>([]);
  
  useEffect(() => {
    if (user?.id) {
      const stored = localStorage.getItem(`flipz_collection_milestones_${user.id}`);
      if (stored) {
        try {
          setClaimedMilestones(JSON.parse(stored));
        } catch(e) {
          console.error(e);
        }
      }
    }
  }, [user?.id]);

  const [revealedCards, setRevealedCards] = useState<GameCard[]>([]);
  const [isRevealing, setIsRevealing] = useState(false);

  // Clear "Nouveau" badges only when actually leaving the collection page
  const markAsSeenRef = useRef(markAsSeen);
  useEffect(() => {
    markAsSeenRef.current = markAsSeen;
  }, [markAsSeen]);

  useEffect(() => {
    return () => {
      markAsSeenRef.current();
    };
  }, []);
  
  // Card detail dialog state — index into the navigable (collected) list
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  // Do not force a login redirect on startup; Collection loads from cache/guest session seamlessly

  const collectedCardIds = useMemo(() => new Set(userCards.map(card => card.id)), [userCards]);
  
  const cardCountMap = useMemo(() => new Map(userCards.map(card => [card.id, card.count])), [userCards]);
  
  const obtainedAtMap = useMemo(() => new Map(userCards.map(card => [card.id, card.obtained_at])), [userCards]);

  // Collected cards in the same order as the book — used for card-by-card navigation in the detail view
  const navigableCards = useMemo(() => {
    if (activeRarity === 'all') return userCards;
    return userCards.filter(c => {
      if (c.custom_rarity) return c.custom_rarity === activeRarity;
      return c.rarity === activeRarity;
    });
  }, [userCards, activeRarity]);
  
  const totalCardsCollected = useMemo(() => userCards.reduce((sum, card) => sum + card.count, 0), [userCards]);
  
  const selectedCard = selectedIndex !== null ? navigableCards[selectedIndex] ?? null : null;
  const selectedCardCount = selectedCard ? cardCountMap.get(selectedCard.id) || 0 : 0;

  const handleCardClick = useCallback((card: GameCard, _count: number) => {
    const idx = navigableCards.findIndex(c => c.id === card.id);
    setSelectedIndex(idx >= 0 ? idx : null);
    setDetailOpen(true);
  }, [navigableCards]);

  const handleNavigate = useCallback((delta: number) => {
    setSelectedIndex(prev => {
      if (prev === null) return prev;
      return Math.max(0, Math.min(navigableCards.length - 1, prev + delta));
    });
  }, [navigableCards.length]);

  const counts = useMemo(() => ({
    all: allCards.length,
    common: allCards.filter(c => c.rarity === 'common').length,
    rare: allCards.filter(c => c.rarity === 'rare').length,
    epic: allCards.filter(c => c.rarity === 'epic').length,
    legendary: allCards.filter(c => c.rarity === 'legendary').length,
  }), [allCards]);

  const collectedCounts = useMemo(() => ({
    all: userCards.length,
    common: userCards.filter(c => c.rarity === 'common').length,
    rare: userCards.filter(c => c.rarity === 'rare').length,
    epic: userCards.filter(c => c.rarity === 'epic').length,
    legendary: userCards.filter(c => c.rarity === 'legendary').length,
  }), [userCards]);

  const rarityTabsList = useMemo(() => {
    if (!activeBooster) return undefined;
    const currentBooster = boosters.find(b => b.id === activeBooster);
    const tabs: RarityTabItem[] = [];

    tabs.push({
      id: 'all',
      label: 'Toutes',
      color: 'hsl(45, 90%, 55%)',
      icon: Layers,
      count: allCards.length,
      collected: userCards.length,
    });

    const boosterCustomRarities: string[] = currentBooster?.custom_rarities && currentBooster.custom_rarities.length > 0
      ? currentBooster.custom_rarities
      : Array.from(new Set(allCards.map(c => c.custom_rarity).filter(Boolean) as string[]));

    for (const cr of boosterCustomRarities) {
      const count = allCards.filter(c => c.custom_rarity === cr).length;
      const collected = userCards.filter(c => c.custom_rarity === cr).length;
      const color = currentBooster?.rarity_colors?.[cr] || '#c24e00';
      const icon = currentBooster?.rarity_colors?.['__icon_' + cr] || '🎃';
      tabs.push({
        id: cr,
        label: cr,
        color,
        icon,
        count,
        collected,
      });
    }

    const standardRarities: Rarity[] = ['common', 'rare', 'epic', 'legendary'];
    for (const r of standardRarities) {
      const count = allCards.filter(c => !c.custom_rarity && c.rarity === r).length;
      if (count > 0) {
        const collected = userCards.filter(c => !c.custom_rarity && c.rarity === r).length;
        const config = RARITY_CONFIG[r];
        tabs.push({
          id: r,
          label: config.label,
          color: config.color,
          icon: r === 'common' ? Star : r === 'rare' ? Gem : r === 'epic' ? Sparkles : Crown,
          count,
          collected,
        });
      }
    }

    return tabs;
  }, [activeBooster, boosters, allCards, userCards]);

  const formatFrenchPercent = (value: number) => {
    if (value <= 0) return '0';
    if (value >= 100) return '100';
    return value.toFixed(1).replace('.', ',');
  };

  const progressExact = useMemo(
    () => (allCards.length > 0 ? Math.min(100, (userCards.length / allCards.length) * 100) : 0),
    [allCards.length, userCards.length]
  );
  const progressPercent = Math.floor(progressExact + 1e-6);

  // Compute how many newly unlocked cards appeared in this view to animate smoothly
  const newVisibleCount = useMemo(
    () => userCards.reduce((sum, c) => sum + (newCardIds.has(c.id) ? 1 : 0), 0),
    [userCards, newCardIds]
  );
  const previousPercent = useMemo(() => {
    if (allCards.length === 0 || newVisibleCount === 0) return progressExact;
    return Math.max(0, ((userCards.length - newVisibleCount) / allCards.length) * 100);
  }, [allCards.length, userCards.length, newVisibleCount, progressExact]);

  const [displayedPercent, setDisplayedPercent] = useState(progressExact);
  const [arrivalDelta, setArrivalDelta] = useState<{ pct: number; count: number } | null>(null);
  const arrivalAnimatedRef = useRef<string | null>(null);

  useEffect(() => {
    if (cardsLoading || userCardsLoading || allCards.length === 0) return;

    const categoryKey = `${activeBooster ?? 'main'}:${newVisibleCount}`;
    if (newVisibleCount > 0 && progressExact > previousPercent && arrivalAnimatedRef.current !== categoryKey) {
      arrivalAnimatedRef.current = categoryKey;
      setDisplayedPercent(previousPercent);
      setArrivalDelta({ pct: progressExact - previousPercent, count: newVisibleCount });

      let rafId = 0;
      const delayTimer = setTimeout(() => {
        const start = performance.now();
        const duration = 1050;
        const tick = (now: number) => {
          const tNorm = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - tNorm, 3);
          setDisplayedPercent(previousPercent + (progressExact - previousPercent) * eased);
          if (tNorm < 1) {
            rafId = requestAnimationFrame(tick);
          } else {
            setDisplayedPercent(progressExact);
          }
        };
        rafId = requestAnimationFrame(tick);
      }, 280);

      const hideDeltaTimer = setTimeout(() => {
        setArrivalDelta(null);
      }, 4200);

      return () => {
        clearTimeout(delayTimer);
        clearTimeout(hideDeltaTimer);
        if (rafId) cancelAnimationFrame(rafId);
      };
    }

    setDisplayedPercent(progressExact);
  }, [cardsLoading, userCardsLoading, allCards.length, activeBooster, newVisibleCount, progressExact, previousPercent]);

  const availableMilestones = useMemo(() => {
    const milestones = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    return milestones.filter(m => progressPercent >= m && !claimedMilestones.includes(m));
  }, [progressPercent, claimedMilestones]);

  const handleClaimMilestone = async (milestone: number) => {
    if (!user?.id) return;
    try {
      const res = await claimMilestone.mutateAsync(`milestone_${milestone}`);
      const newClaimed = [...claimedMilestones, milestone];
      setClaimedMilestones(newClaimed);
      localStorage.setItem(`flipz_collection_milestones_${user.id}`, JSON.stringify(newClaimed));
      
      if (res?.cards) {
        setRevealedCards(res.cards);
        setIsRevealing(true);
      }
      toast.success(t('collection.milestoneClaimed', { milestone }));
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Erreur lors de la récupération');
    }
  };

  const isLoading = authLoading || cardsLoading || userCardsLoading;

  if (authLoading && allCards.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="winter-page winter-collection min-h-screen pb-24">
      {/* Header */}
      <header className="winter-header pt-12 pb-4 px-4">
        <div className="winter-season-label"><Snowflake className="h-3 w-3" aria-hidden="true" />{t('christmas.seasonLabel')}</div>
        <div className="flex items-center gap-3 mb-1">
          <div className="winter-header-icon w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center glow-gold">
            <BookOpen className="w-5 h-5 text-primary" />
          </div>
          <h1 className="font-display text-2xl font-bold text-gradient-gold">{t('collection.title')}</h1>
        </div>

        {/* Progress — hero % */}
        <div
          className={`winter-collection-progress mt-4 mb-5 animate-in fade-in slide-in-from-bottom-4 duration-500 transition-all ${
            arrivalDelta ? 'ring-1 ring-amber-400/60 shadow-[0_0_26px_rgba(251,191,36,0.22)]' : ''
          }`}
        >
          <div className="flex items-end justify-between mb-2">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground/70 font-semibold">
                Progression{activeBooster ? ` · ${boosters.find(b => b.id === activeBooster)?.name ?? ''}` : ''}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t('collection.uniqueCards', { collected: userCards.length, total: allCards.length, totalCount: totalCardsCollected })}
              </p>
            </div>
            <div className="text-right leading-none flex flex-col items-end">
              <div className="flex items-baseline">
                <span
                  className="font-display font-black text-4xl sm:text-5xl bg-clip-text text-transparent tabular-nums"
                  style={{
                    backgroundImage: 'linear-gradient(135deg, hsl(45 95% 65%), hsl(35 90% 50%))',
                    filter: 'drop-shadow(0 0 12px hsl(45 90% 55% / 0.35))',
                  }}
                >
                  {formatFrenchPercent(displayedPercent)}
                </span>
                <span className="font-display font-bold text-2xl text-primary/80 ml-0.5">%</span>
              </div>
              {arrivalDelta && arrivalDelta.pct > 0 && (
                <span className="mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[11px] font-bold tabular-nums shadow-[0_0_12px_rgba(16,185,129,0.25)] animate-in fade-in slide-in-from-bottom-1 duration-300">
                  +{formatFrenchPercent(arrivalDelta.pct)}% · +{arrivalDelta.count} ajoutée{arrivalDelta.count > 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>
          <div className="h-3 rounded-full bg-muted/40 overflow-hidden border border-primary/15 relative">
            <div
              className="h-full rounded-full relative"
              style={{
                width: `${Math.min(100, Math.max(0, displayedPercent))}%`,
                background: 'linear-gradient(90deg, hsl(45 90% 55%), hsl(38 95% 60%), hsl(35 90% 50%))',
                boxShadow: '0 0 18px hsl(45 95% 60% / 0.65)',
              }}
            >
              <div className="absolute inset-0 shimmer opacity-50" />
              {arrivalDelta && (
                <span
                  aria-hidden="true"
                  className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-amber-100 shadow-[0_0_12px_rgba(255,245,200,0.95)]"
                />
              )}
            </div>
          </div>
        </div>



        {visibleBoosters.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {[{ id: null as string | null, name: 'FLIPZ', image_url: null as string | null }, ...visibleBoosters].map(b => (
              <button
                key={b.id ?? 'main'}
                onClick={() => { setActiveBooster(b.id); setActiveRarity('all'); }}
                className={`flex-shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-display font-semibold border transition-all ${activeBooster === b.id ? 'border-primary bg-primary/20 text-primary' : 'border-border/50 bg-card/30 text-muted-foreground'}`}
              >
                {b.image_url && <img src={b.image_url} alt="" className="w-5 h-5 rounded object-cover" />}
                {b.name}
              </button>
            ))}
          </div>
        )}

        {/* Rarity filter */}
        <RarityTabs 
          activeRarity={activeRarity} 
          onRarityChange={setActiveRarity}
          counts={counts}
          collectedCounts={collectedCounts}
          customTabs={rarityTabsList}
        />
      </header>

      {/* Collection book */}
      <main className="px-4">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : allCards.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">{t('collection.noCards')}</p>
          </div>
        ) : (
          <CollectionBook 
            allCards={allCards}
            userCards={userCards}
            collectedCardIds={collectedCardIds}
            cardCountMap={cardCountMap}
            obtainedAtMap={obtainedAtMap}
            activeRarity={activeRarity}
            newCardIds={newCardIds}
            onCardClick={handleCardClick}
          />
        )}
      </main>

      {/* Card detail dialog — lazy loaded */}
      {detailOpen && (
        <Suspense fallback={null}>
          <CardDetailDialog
            card={selectedCard}
            count={selectedCardCount}
            open={detailOpen}
            onOpenChange={setDetailOpen}
            onPrev={() => handleNavigate(-1)}
            onNext={() => handleNavigate(1)}
            hasPrev={selectedIndex !== null && selectedIndex > 0}
            hasNext={selectedIndex !== null && selectedIndex < navigableCards.length - 1}
          />
        </Suspense>
      )}

      <PackRevealFlow
        cards={revealedCards}
        isOpen={isRevealing}
        onClose={() => setIsRevealing(false)}
        packType="standard"
      />

      <Navigation />
    </div>
  );
};

export default Collection;
