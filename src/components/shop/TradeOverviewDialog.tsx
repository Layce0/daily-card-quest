import { useState, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ArrowRightLeft, Package, Loader2, Sparkles, Users, X, Gavel, Store } from 'lucide-react';
import { Rarity, RARITY_CONFIG, GameCard } from '@/types/card';
import { TRADE_CONFIG } from '@/types/pack';
import { UserCardWithCount, useTradeCards, useTradeCardsBulk } from '@/hooks/useCards';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { PackRevealFlow } from '@/components/shop/PackRevealFlow';
import { P2PTradeView } from '@/components/shop/P2PTradeView';
import { MarketplaceTab } from '@/components/shop/MarketplaceView';
import { TradeHistoryDialog, TradeHistoryContent } from '@/components/shop/TradeHistoryDialog';
import { History } from 'lucide-react';
import { useP2PTrade } from '@/hooks/useP2PTrade';
import { useFeatureFlags } from '@/hooks/useFeatureFlags';

interface TradeOverviewDialogProps {
  userCards: UserCardWithCount[];
}

export const TradeOverviewDialog = ({ userCards }: TradeOverviewDialogProps) => {
  const [open, setOpen] = useState(false);
  const { session, joinTradeRoom, cancelTrade, isCreator } = useP2PTrade();
  const { flags } = useFeatureFlags();
  const defaultMode: 'marketplace' | 'p2p' | 'system' = flags.marketplace
    ? 'marketplace'
    : flags.p2p_trade
    ? 'p2p'
    : 'system';
  const [tradeMode, setTradeMode] = useState<'marketplace' | 'p2p' | 'system' | 'history'>(defaultMode);

  useEffect(() => {
    if (tradeMode === 'marketplace' && !flags.marketplace) {
      setTradeMode(flags.p2p_trade ? 'p2p' : 'system');
    } else if (tradeMode === 'p2p' && !flags.p2p_trade) {
      setTradeMode(flags.marketplace ? 'marketplace' : 'system');
    }
  }, [flags, tradeMode]);

  const [targetRoomCode, setTargetRoomCode] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [isP2PSessionActive, setIsP2PSessionActive] = useState(false);

  const handleCloseDialog = () => {
    if (session && session.status === 'waiting' && isCreator) {
      cancelTrade();
    }
    setOpen(false);
    setTargetRoomCode(null);
  };

  useEffect(() => {
    const handler = (e: any) => {
      if (e?.detail?.roomCode) {
        if (!flags.p2p_trade) {
          toast.info("Les échanges entre joueurs sont temporairement désactivés.");
          return;
        }
        setTargetRoomCode(e.detail.roomCode);
        setTradeMode('p2p');
        setOpen(true);
        joinTradeRoom(e.detail.roomCode);
      }
    };
    window.addEventListener('open_trade_room', handler);

    // Check for pending trade room
    const pending =
      (window as any).__pendingTradeRoomCode ||
      sessionStorage.getItem('flipz_pending_trade_room') ||
      localStorage.getItem('flipz_pending_trade_room');
    if (pending) {
      setTargetRoomCode(pending);
      setTradeMode('p2p');
      setOpen(true);
      joinTradeRoom(pending);
    }

    return () => window.removeEventListener('open_trade_room', handler);
  }, [joinTradeRoom]);
  const [confirmAll, setConfirmAll] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<{ current: number; total: number } | null>(null);
  const [tradingCardId, setTradingCardId] = useState<string | null>(null);
  const [revealCards, setRevealCards] = useState<GameCard[]>([]);
  const [showReveal, setShowReveal] = useState(false);
  const [ownedIdsSnapshot, setOwnedIdsSnapshot] = useState<Set<string>>(new Set());
  const { user } = useAuth();
  const { t } = useTranslation();
  
  const tradeCards = useTradeCards();
  const tradeCardsBulk = useTradeCardsBulk();

  const getEligibleCardsByRarity = (rarity: Rarity) => {
    const config = TRADE_CONFIG[rarity];
    return userCards.filter(
      (card) => card.rarity === rarity && card.count >= config.required
    );
  };

  const handleTrade = async (cardId: string, rarity: Rarity) => {
    if (!user) {
      toast.error(t('shop.mustBeConnected'));
      return;
    }
    
    setTradingCardId(cardId);
    setOwnedIdsSnapshot(new Set(userCards.map(c => c.id)));
    try {
      const result = await tradeCards.mutateAsync({ cardId, rarity });
      
      toast.success(t('trade.tradeSuccess', { count: result.rewardCount }));
      
      setOpen(false);
      setRevealCards(result.cards);
      setShowReveal(true);
    } catch (error: any) {
      console.error('Trade error:', error);
      toast.error(error?.message || t('trade.tradeError'));
    } finally {
      setTradingCardId(null);
    }
  };

  const handleRevealClose = () => {
    setShowReveal(false);
    setRevealCards([]);
    setOpen(true);
  };

  const rarities: Rarity[] = ['legendary', 'epic', 'rare', 'common'];

  const totalEligible = rarities.reduce((sum, rarity) => {
    return sum + getEligibleCardsByRarity(rarity).length;
  }, 0);

  // Full plan of every possible trade across all rarities
  const bulkPlan = useMemo(() => {
    const plan: { cardId: string; rarity: Rarity }[] = [];
    for (const rarity of rarities) {
      const config = TRADE_CONFIG[rarity];
      for (const card of getEligibleCardsByRarity(rarity)) {
        const trades = Math.floor(card.count / config.required);
        for (let i = 0; i < trades; i++) {
          plan.push({ cardId: card.id, rarity });
        }
      }
    }
    return plan;
  }, [userCards]);

  const bulkReward = bulkPlan.reduce(
    (sum, t) => sum + TRADE_CONFIG[t.rarity].reward,
    0
  );

  const handleTradeAll = async () => {
    if (!user) {
      toast.error(t('shop.mustBeConnected'));
      return;
    }
    if (bulkPlan.length === 0 || bulkProgress !== null) return;
    setOwnedIdsSnapshot(new Set(userCards.map(c => c.id)));

    setBulkProgress({ current: 1, total: bulkPlan.length });
    try {
      const result = await tradeCardsBulk.mutateAsync({ plan: bulkPlan });
      setBulkProgress(null);
      if (result.cards && result.cards.length > 0) {
        toast.success(t('trade.tradeAllSuccess', { count: result.cards.length }));
        setOpen(false);
        setRevealCards(result.cards);
        setShowReveal(true);
      }
    } catch (bulkError: any) {
      console.warn('Bulk trade mutation failed, trying sequential fallback:', bulkError);
      const allCards: GameCard[] = [];
      for (let i = 0; i < bulkPlan.length; i++) {
        setBulkProgress({ current: i + 1, total: bulkPlan.length });
        try {
          const result = await tradeCards.mutateAsync({
            cardId: bulkPlan[i].cardId,
            rarity: bulkPlan[i].rarity,
          });
          allCards.push(...result.cards);
        } catch (singleErr) {
          console.warn(`Sequential trade error at step ${i}:`, singleErr);
          break;
        }
      }
      setBulkProgress(null);

      if (allCards.length > 0) {
        toast.success(t('trade.tradeAllSuccess', { count: allCards.length }));
        setOpen(false);
        setRevealCards(allCards);
        setShowReveal(true);
      } else {
        toast.error(bulkError?.message || t('trade.tradeError'));
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={(val) => { if (!val) handleCloseDialog(); else setOpen(val); }}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="gap-2 border-white/10 hover:border-white/20 bg-white/[0.04] hover:bg-white/[0.08] text-zinc-200 hover:text-white backdrop-blur-sm transition-all duration-200 font-semibold"
          data-tour="trade-button"
        >
          <ArrowRightLeft className="w-4 h-4 text-zinc-300" />
          {(!flags.marketplace && !flags.p2p_trade) ? "Recyclage de cartes" : t('tradeOverview.availableTrades')}
          {totalEligible > 0 && (
            <span className="bg-white/15 border border-white/10 text-white text-xs px-2 py-0.5 rounded-full font-bold">
              {totalEligible}
            </span>
          )}
        </Button>
      </DialogTrigger>

      <DialogContent className={cn(
        "overflow-hidden flex flex-col p-0 border border-zinc-800/80 bg-[#07070b] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.95)] transition-all duration-300 text-white [&>button]:hidden rounded-2xl",
        tradeMode === 'p2p' && (isP2PSessionActive || session)
          ? "max-w-4xl w-[95vw] sm:w-full h-[92vh] max-h-[820px]"
          : "max-w-xl w-[95vw] sm:w-full h-[88vh] max-h-[720px]"
      )}>
        <DialogTitle className="sr-only">{t('tradeOverview.title')}</DialogTitle>
        <DialogDescription className="sr-only">{t('tradeOverview.subtitle')}</DialogDescription>
        {/* ── FLIPZ Signature Header ── */}
        <div className="relative flex items-center justify-between px-2.5 sm:px-4 py-2 sm:py-3 border-b border-white/[0.08] bg-[#0b0c11]/95 backdrop-blur-md flex-shrink-0">
          {/* Subtle top edge line */}
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          {session ? (
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-white tracking-wide truncate">
                {t('tradeOverview.liveSession')}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 font-mono text-[10px] sm:text-[11px] text-zinc-300 flex-shrink-0">
                #{session.code}
              </span>
            </div>
          ) : (
            /* ── Triple Tab Switcher (Sober & Harmonious) ── */
            <div className="flex items-center gap-1 p-0.5 sm:p-1 rounded-xl bg-black/40 border border-white/[0.06] flex-1 min-w-0 mr-1.5 sm:mr-2">
              {flags.marketplace && (
                <button
                  type="button"
                  id="tab-btn-marketplace"
                  onClick={() => setTradeMode('marketplace')}
                  className={cn(
                    "flex-1 min-w-0 flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-1.5 rounded-lg text-[10px] sm:text-xs font-medium tracking-wide transition-all duration-150 cursor-pointer truncate",
                    tradeMode === 'marketplace'
                      ? "bg-white/15 text-white font-semibold shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]"
                  )}
                >
                  <Gavel className={cn("w-3 h-3 sm:w-3.5 sm:h-3.5 flex-shrink-0", tradeMode === 'marketplace' ? "text-amber-400" : "")} />
                  <span className="truncate">{t('tradeOverview.marketplaceTab')}</span>
                </button>
              )}

              {flags.p2p_trade && (
                <button
                  type="button"
                  id="tab-btn-p2p"
                  onClick={() => setTradeMode('p2p')}
                  className={cn(
                    "flex-1 min-w-0 flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-1.5 rounded-lg text-[10px] sm:text-xs font-medium tracking-wide transition-all duration-150 cursor-pointer truncate",
                    tradeMode === 'p2p'
                      ? "bg-white/15 text-white font-semibold shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]"
                  )}
                >
                  <Users className={cn("w-3 h-3 sm:w-3.5 sm:h-3.5 flex-shrink-0", tradeMode === 'p2p' ? "text-amber-400" : "")} />
                  <span className="truncate">{t('tradeOverview.p2pTab')}</span>
                </button>
              )}

              <button
                type="button"
                id="tab-btn-recycling"
                onClick={() => setTradeMode('system')}
                className={cn(
                  "flex-1 min-w-0 flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-1.5 rounded-lg text-[10px] sm:text-xs font-medium tracking-wide transition-all duration-150 cursor-pointer truncate",
                  tradeMode === 'system'
                    ? "bg-white/15 text-white font-semibold shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]"
                )}
              >
                <ArrowRightLeft className={cn("w-3 h-3 sm:w-3.5 sm:h-3.5 flex-shrink-0", tradeMode === 'system' ? "text-amber-400" : "")} />
                <span className="truncate">{t('tradeOverview.recyclingTab')}</span>
                {totalEligible > 0 && (
                  <span className="px-1 sm:px-1.5 py-0.2 rounded-full text-[8px] sm:text-[9px] font-bold flex-shrink-0 bg-amber-400/20 text-amber-300 border border-amber-400/30">
                    {totalEligible}
                  </span>
                )}
              </button>
            </div>
          )}

          {/* Right actions */}
          <div className="flex items-center gap-1 sm:gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              title="Historique des transactions"
              className="flex items-center gap-1 sm:gap-1.5 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-300 hover:text-white transition-all text-[11px] font-medium cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-zinc-400" />
              <span className="hidden sm:inline">{t('tradeOverview.historyBtn')}</span>
            </button>
            <button
              type="button"
              onClick={handleCloseDialog}
              className="p-1 sm:p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        {tradeMode === 'p2p' ? (
          <div className="flex-1 overflow-y-auto bg-[#07070b]">
            <P2PTradeView 
              initialRoomCode={targetRoomCode}
              onSessionStateChange={setIsP2PSessionActive}
              onClose={handleCloseDialog}
              onSwitchToSystem={() => setTradeMode('system')}
            />
          </div>
        ) : tradeMode === 'marketplace' ? (
          <div className="flex-1 overflow-hidden bg-[#07070b] flex flex-col">
            <MarketplaceTab userCards={userCards} />
          </div>
        ) : tradeMode === 'history' ? (
          <div className="flex-1 overflow-hidden bg-[#07070b] flex flex-col">
            <TradeHistoryContent defaultTab="all" />
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden bg-[#07070b] text-white">
            {/* ── Sober Header ── */}
            <div className="px-5 pt-4 pb-2 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
                  <ArrowRightLeft className="w-3.5 h-3.5 text-amber-400" />
                  {t('tradeOverview.recyclingTitle')}
                </h2>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  {t('tradeOverview.recyclingSubtitle')}
                </p>
              </div>
              {totalEligible > 0 && (
                <span className="text-[11px] font-medium text-amber-300/90 bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  {totalEligible} {t('tradeOverview.cardsEligiblePlural')}
                </span>
              )}
            </div>

            {!user && (
              <div className="mx-5 mb-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-center justify-between">
                <span>{t('shop.mustBeConnected')}</span>
              </div>
            )}

            {/* ── Content Shelves: ALL rarities always shown ── */}
              <div className="flex-1 overflow-y-auto px-5 py-2 space-y-4 scrollbar-none">
                {rarities.map((rarity) => {
                  const config = TRADE_CONFIG[rarity];
                  const rarityConfig = RARITY_CONFIG[rarity];
                  const eligibleCards = getEligibleCardsByRarity(rarity);
                  const hasCards = eligibleCards.length > 0;

                  const rarityBadge = {
                    legendary: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
                    epic: 'text-purple-300 bg-purple-500/10 border-purple-500/25',
                    rare: 'text-sky-300 bg-sky-500/10 border-sky-500/25',
                    common: 'text-zinc-300 bg-zinc-800/50 border-zinc-700/40',
                  }[rarity] ?? 'text-zinc-300 bg-zinc-800/50 border-zinc-700/40';

                  const cardHoverBorder = {
                    legendary: 'hover:border-amber-400/40',
                    epic: 'hover:border-purple-400/40',
                    rare: 'hover:border-sky-400/40',
                    common: 'hover:border-zinc-400/30',
                  }[rarity] ?? 'hover:border-white/30';

                  return (
                    <div key={rarity} className={cn("space-y-2", !hasCards && "opacity-40")}>
                      {/* Section header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={cn("px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border", rarityBadge)}>
                            {(t('rarity.' + rarity) || rarityConfig.label)}
                          </span>
                          <span className="text-[11px] text-zinc-400 flex items-center gap-1 font-medium">
                            {config.required} → <span className="text-zinc-200 font-semibold">{config.reward}</span> {t('tradeOverview.cards')}
                          </span>
                        </div>
                        {hasCards ? (
                          <span className="text-[10px] font-medium text-zinc-500">
                            {eligibleCards.length} {eligibleCards.length > 1 ? t('tradeOverview.cardsEligiblePlural') : t('tradeOverview.cardsEligibleSingular')}
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-zinc-600 italic">
                            {t('tradeOverview.notEnough')}
                          </span>
                        )}
                      </div>

                      {/* Cards OR empty-state placeholder */}
                      {hasCards ? (
                        <div className="overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none]">
                          <div className="flex gap-2.5 min-w-min py-0.5">
                            {eligibleCards.map((card) => (
                              <button
                                key={card.id}
                                onClick={() => handleTrade(card.id, rarity)}
                                disabled={tradingCardId !== null}
                                title="Cliquer pour échanger cette carte"
                                className={cn(
                                  "flex-shrink-0 relative w-[86px] h-[114px] rounded-xl overflow-hidden transition-all duration-150 active:scale-95 disabled:opacity-40 bg-[#0e0f16] border border-white/[0.08] shadow-sm group cursor-pointer",
                                  cardHoverBorder
                                )}
                              >
                                <img
                                  src={card.image_url}
                                  alt={card.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent pointer-events-none" />
                                <div className="absolute top-1.5 right-1.5 z-10">
                                  <span className="bg-black/75 backdrop-blur-sm text-zinc-200 font-medium text-[9px] px-1.5 py-0.5 rounded-md border border-white/10 leading-none">
                                    ×{card.count}
                                  </span>
                                </div>
                                <div className="absolute bottom-0 inset-x-0 p-1.5 text-center z-10">
                                  <span className="text-[9px] text-zinc-200 font-medium truncate block leading-tight">
                                    {card.title}
                                  </span>
                                </div>
                                {tradingCardId === card.id && (
                                  <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center gap-1 z-20">
                                    <Loader2 className="w-5 h-5 animate-spin text-zinc-300" />
                                  </div>
                                )}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="h-10 flex items-center px-1">
                          <p className="text-[11px] text-zinc-600">
                            Collectez {config.required} exemplaires d&apos;une même carte pour échanger.
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

            {/* ── Refined Bottom Action Bar ── */}
            {bulkPlan.length > 0 ? (
              <div className="p-3.5 sm:px-5 border-t border-white/[0.08] bg-[#06070a] flex items-center justify-between gap-3">
                <div className="flex flex-col">
                  <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-medium">{t('tradeOverview.totalReward')}</span>
                  <span className="text-sm font-bold text-amber-300 flex items-center gap-1">
                    +{bulkReward} {t('tradeOverview.cards')}
                  </span>
                </div>
                <button
                  disabled={bulkProgress !== null}
                  onClick={() => setConfirmAll(true)}
                  className="px-4 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 active:scale-95 text-amber-300 hover:text-amber-200 font-bold text-xs border border-amber-400/30 transition-all duration-150 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 min-w-[120px] justify-center"
                >
                  {bulkProgress !== null ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-300 flex-shrink-0" />
                      <span>{bulkProgress.current}/{bulkProgress.total}</span>
                    </>
                  ) : (
                    <>
                      <Package className="w-3.5 h-3.5 text-amber-400" />
                      <span>{t('tradeOverview.tradeAll')}</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="px-5 pb-4 pt-1">
                <button
                  onClick={() => setOpen(false)}
                  className="w-full py-2 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-zinc-300 hover:text-white font-medium text-xs transition-all cursor-pointer"
                >
                  {t('common.close')}
                </button>
              </div>
            )}
          </div>
        )}
      </DialogContent>

      {/* Bulk trade confirmation */}
      <AlertDialog open={confirmAll} onOpenChange={setConfirmAll}>
        <AlertDialogContent className="bg-[#07070b] border border-zinc-800 text-white rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-bold text-white">
              {t('trade.tradeAllConfirmTitle')}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400 text-sm">
              {t('trade.tradeAllConfirmDescription', { cards: bulkPlan.length, reward: bulkReward })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white/5 hover:bg-white/10 text-zinc-300 border-white/10">
              {t('common.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleTradeAll}
              className="bg-white/15 hover:bg-white/20 text-white font-semibold border border-white/20"
            >
              {t('trade.tradeAll')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Pack reveal flow */}
      <PackRevealFlow
        cards={revealCards}
        isOpen={showReveal}
        onClose={handleRevealClose}
        packType="standard"
      />

      {/* Trade History Dialog */}
      <TradeHistoryDialog
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        defaultTab={tradeMode === 'p2p' ? 'p2p' : tradeMode === 'marketplace' ? 'direct' : 'all'}
      />
    </Dialog>
  );
};
