import { useState, useEffect, useCallback, useMemo } from 'react';
import { Capacitor } from '@capacitor/core';
import { useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Navigation } from '@/components/Navigation';
import { PackSection } from '@/components/shop/PackSection';
import { TradeOverviewDialog } from '@/components/shop/TradeOverviewDialog';
import { TradeHistoryDialog } from '@/components/shop/TradeHistoryDialog';
import { History } from 'lucide-react';
import { PackRevealFlow } from '@/components/shop/PackRevealFlow';
import { Button } from '@/components/ui/button';
import { Loader2, Sparkles, RefreshCw, AlertTriangle, Snowflake, Gamepad2 } from 'lucide-react';
import { getPacksByType, TRADE_CONFIG } from '@/types/pack';
import { Rarity } from '@/types/card';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useUserCards, useTradeCards, UserCardWithCount } from '@/hooks/useCards';
import { RedeemCodeSection } from '@/components/shop/RedeemCodeSection';
import { ReferralSection } from '@/components/shop/ReferralSection';
import { useFeatureFlags } from '@/hooks/useFeatureFlags';
import { invokeEdgeFunction } from '@/lib/edgeFunctions';
import { useGoogleBilling } from '@/hooks/useGoogleBilling';
import { useAppleBilling } from '@/hooks/useAppleBilling';
import { PackProbabilitiesDialog } from '@/components/shop/PackProbabilitiesDialog';
import { PackPurchasedDialog, getPackImage } from '@/components/shop/PackPurchasedDialog';
import { useInventory } from '@/hooks/useInventory';
import { useActiveDailyBooster } from '@/hooks/useActiveDailyBooster';
import { drawHalloweenPackCards } from '@/lib/halloweenBooster';
import { drawChristmasPackCards } from '@/lib/christmasBooster';
import { isChristmasEventActive } from '@/hooks/useAdventCalendar';

const Shop = () => {
  const { user, isModerator } = useAuth();
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: userCards = [], isLoading: cardsLoading, refetch: refetchCards } = useUserCards(user?.id);
  const { data: activeDailyBooster } = useActiveDailyBooster();
  const isHalloweenActive = !!activeDailyBooster?.is_daily_replacement;
  const isChristmasActive = isChristmasEventActive();
  const tradeCards = useTradeCards();
  const googleBilling = useGoogleBilling();
  const appleBilling = useAppleBilling();
  const { storeError, retryInit } = appleBilling;
  const { flags: featureFlags } = useFeatureFlags();

  const { addPack } = useInventory();
  const [pendingPurchasedPack, setPendingPurchasedPack] = useState<{
    packId: string;
    packType: string;
    cards: any[];
  } | null>(null);
  const [loadingPackId, setLoadingPackId] = useState<string | null>(null);
  const [isTrading, setIsTrading] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [purchasedCards, setPurchasedCards] = useState<any[]>([]);
  const [purchasedPackType, setPurchasedPackType] = useState<string>('standard');
  const [purchasedPackId, setPurchasedPackId] = useState<string>('');
  const [showPurchaseReward, setShowPurchaseReward] = useState(false);
  const [verifyingPurchase, setVerifyingPurchase] = useState(false);

  // Handle successful purchase return
  useEffect(() => {
    const success = searchParams.get('success');
    const sessionId = searchParams.get('session_id');

    if (success === 'true' && sessionId && !verifyingPurchase) {
      setVerifyingPurchase(true);
      verifyPurchase(sessionId);
      setSearchParams({});
    }

    if (searchParams.get('canceled') === 'true') {
      toast.error(t('shop.purchaseCanceled'));
      setSearchParams({});
    }
  }, [searchParams]);

  const handlePurchaseSuccess = (cards: any[], packType: string, packId: string) => {
    // Enrichir les cartes halloween avec les métadonnées du booster actif (custom_rarity, couleur, icône)
    let enrichedCards = cards;
    if (packId.startsWith('halloween_') && activeDailyBooster) {
      const rarityColors = activeDailyBooster.rarity_colors || {};
      const cardBackUrl = activeDailyBooster.card_back_url || null;
      enrichedCards = cards.map((card: any) => {
        const customRarity = card.custom_rarity || null;
        const customColor = customRarity && rarityColors[customRarity]
          ? rarityColors[customRarity]
          : card.custom_rarity_color || null;
        const customIcon = customRarity && rarityColors['__icon_' + customRarity]
          ? rarityColors['__icon_' + customRarity]
          : card.custom_rarity_icon || null;
        return {
          ...card,
          custom_rarity: customRarity,
          custom_rarity_color: customColor,
          custom_rarity_icon: customIcon,
          card_back_url: card.card_back_url || cardBackUrl,
        };
      });
    }
    setPurchasedCards(enrichedCards);
    setPurchasedPackType(packType);
    setPurchasedPackId(packId);
    setPendingPurchasedPack({
      packId,
      packType,
      cards: enrichedCards,
    });
    refetchCards();
  };

  const verifyPurchase = async (sessionId: string) => {
    try {
      const { data, error } = await invokeEdgeFunction('verify-pack-purchase', {
        body: { sessionId }
      });

      if (error) throw error;

      if (data.cards && data.cards.length > 0) {
        const pId = data.packId || 'standard_5';
        const pType = pId.startsWith('halloween_') ? 'halloween' : (pId.split('_')[0] || 'standard');

        let finalCards = data.cards;
        // Si c'est un pack Halloween et que le backend distant a renvoyé des cartes standard
        if (pId.startsWith('halloween_') && user) {
          const isStandard = data.cards.some((c: any) => !c.booster_id && !c.custom_rarity);
          if (isStandard) {
            finalCards = await drawHalloweenPackCards(pId, user.id, activeDailyBooster);
          }
        }

        handlePurchaseSuccess(finalCards, pType, pId);
        toast.success(t('shop.cardsReceived', { count: finalCards.length }));
      } else {
        // Paiement validé mais aucune carte retournée : ne pas laisser l'utilisateur sans rien
        console.error('[Shop] verify-pack-purchase returned no cards:', data);
        toast.error(t('shop.purchaseError'));
      }
    } catch (error: any) {
      toast.error(t('shop.purchaseError'));
    } finally {
      setVerifyingPurchase(false);
    }
  };

  const handlePurchase = useCallback(async (packId: string) => {
    if (!user) {
      toast.error(t('shop.mustBeConnected'));
      return;
    }

    const derivedPackType = packId.split('_')[0] || 'standard';

    // Native iOS: use Apple Billing
    if (appleBilling.isNativeIOS) {
      await appleBilling.purchase(packId, (cards, packType) => {
        handlePurchaseSuccess(cards, packType, packId);
      });
      return;
    }

    // Native Android: use Google Play Billing
    if (googleBilling.isNative) {
      await googleBilling.purchase(packId, (cards, packType) => {
        handlePurchaseSuccess(cards, packType, packId);
      });
      return;
    }

    // Web / Moderator flow
    setLoadingPackId(packId);

    // Map Halloween pack IDs to existing base pack IDs for backend Stripe/simulation
    const HALLOWEEN_TO_BASE_PACK: Record<string, string> = {
      halloween_10: 'standard_10',
      halloween_50: 'standard_50',
      halloween_lucky_10: 'lucky_10',
      halloween_lucky_50: 'lucky_50',
    };
        const NOEL_TO_BASE_PACK: Record<string, string> = {
      noel_10: 'standard_10',
      noel_50: 'standard_50',
      noel_lucky_10: 'lucky_10',
      noel_lucky_50: 'lucky_50',
    };
    const packIdToCharge = NOEL_TO_BASE_PACK[packId] || HALLOWEEN_TO_BASE_PACK[packId] || packId;

    try {
      if (isModerator) {
                if (packId.startsWith('noel_')) {
          const nCards = await drawChristmasPackCards({
            count: packId.endsWith('_50') ? 50 : 10,
            luck: packId.includes('lucky') ? 2 : 1,
            userId: user.id,
          });
          handlePurchaseSuccess(nCards, 'noel', packId);
          toast.success(t('shop.cardsReceived', { count: nCards.length }));
        } else if (packId.startsWith('halloween_')) {
          // Tirer directement les cartes depuis le booster d'événement Halloween et enregistrer en base
          const hCards = await drawHalloweenPackCards(packId, user.id, activeDailyBooster);
          handlePurchaseSuccess(hCards, 'halloween', packId);
          toast.success(t('shop.cardsReceived', { count: hCards.length }));
        } else {
          let res = await invokeEdgeFunction('simulate-payment', { body: { packId } });
          if (res.error) throw res.error;

          if (res.data?.cards && res.data.cards.length > 0) {
            handlePurchaseSuccess(res.data.cards, derivedPackType, packId);
            toast.success(t('shop.cardsReceived', { count: res.data.cardCount || res.data.cards.length }));
          }
        }
      } else {
        // Try with original packId first, fallback to basePackId if backend has legacy configs
        let res = await invokeEdgeFunction('create-pack-checkout', { body: { packId } });
        if (res.error && packIdToCharge !== packId) {
          res = await invokeEdgeFunction('create-pack-checkout', { body: { packId: packIdToCharge } });
        }

        if (res.error) throw res.error;

        if (res.data?.url) {
          const win = window.open(res.data.url, '_blank');
          if (!win || win.closed || typeof win.closed === 'undefined') {
            window.location.href = res.data.url;
          }
        } else {
          throw new Error('Lien de paiement non reçu');
        }
      }
    } catch (error: any) {
      console.error('Purchase failed:', error);
      const detail = error?.message || error?.error_description || (typeof error === 'string' ? error : '');
      toast.error(detail ? `${t('shop.paymentError')} [${detail}]` : t('shop.paymentError'));
    } finally {
      setLoadingPackId(null);
    }
  }, [user, isModerator, activeDailyBooster, t, refetchCards, googleBilling, appleBilling]);

  const handleTrade = async (card: UserCardWithCount): Promise<any[]> => {
    if (!user) {
      toast.error(t('shop.mustBeConnected'));
      return [];
    }

    const config = TRADE_CONFIG[card.rarity as Rarity];
    if (card.count < config.required) {
      toast.error(t('trade.needCards', { count: config.required }));
      return [];
    }

    setIsTrading(true);

    try {
      const result = await tradeCards.mutateAsync({ cardId: card.id, rarity: card.rarity });

      toast.success(t('trade.tradeSuccess', { count: result.rewardCount }));
      return result.cards;
    } catch (error) {
      toast.error(t('trade.tradeError'));
      return [];
    } finally {
      setIsTrading(false);
    }
  };

  const handleClosePurchaseReveal = () => {
    setShowPurchaseReward(false);
    setPurchasedCards([]);
  };

  const standardPacks = useMemo(() => getPacksByType('standard'), []);
  const luckyPacks = useMemo(() => getPacksByType('lucky'), []);
  const ultraPacks = useMemo(() => getPacksByType('ultra'), []);
  const halloweenPacks = useMemo(() => getPacksByType('halloween'), []);
  const noelPacks = useMemo(() => getPacksByType('noel'), []);

  // Resolve a human-readable pack name from a packId
  const resolvePackName = (packId: string): string => {
    if (packId.startsWith('halloween_')) {
      return packId.includes('lucky') ? 'Booster Halloween x2' : 'Booster Halloween';
    }
    const pType = packId.split('_')[0];
    if (pType === 'ultra') return 'Booster Ultra';
    if (pType === 'lucky') return 'Booster Chance';
    return 'Booster Standard';
  };

  // Allow guest viewing of shop, trades and history

  return (
    <div className="winter-page winter-shop min-h-screen pb-24 relative">
      {/* Ambient background orbs for glassmorphism */}
      <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/10 blur-[120px] pointer-events-none" />
      <div className="winter-shop-orb fixed top-[40%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-500/10 blur-[100px] pointer-events-none" />
      <div className="fixed bottom-[0%] left-[20%] w-[50%] h-[50%] rounded-full bg-purple-500/10 blur-[120px] pointer-events-none" />

      {/* Header */}
      <header className="winter-header relative pt-12 pb-4 px-4 bg-transparent border-b border-white/10">
        <div className="winter-season-label"><Snowflake className="h-3 w-3" aria-hidden="true" />{t('christmas.seasonLabel')}</div>
        <div className="flex items-center gap-4 mb-4">
          <div className="winter-header-icon w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/30 to-primary/5 flex items-center justify-center glow-gold">
            <Sparkles className="w-7 h-7 text-primary" />
          </div>
          <div>
            <h1 className="font-display text-3xl font-bold text-gradient-gold">{t('shop.title')}</h1>
            <p className="text-sm text-muted-foreground">{t('shop.subtitle')}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <TradeOverviewDialog userCards={userCards || []} />
          <Button
            variant="outline"
            onClick={() => setHistoryOpen(true)}
            className="gap-2 border-amber-500/30 hover:border-amber-400/60 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 hover:text-amber-200 transition-all font-bold"
          >
            <History className="w-4 h-4 text-amber-400" />
            {t('shop.history')}
          </Button>
          <PackProbabilitiesDialog />
          <Button
            asChild
            variant="outline"
            className="gap-2 border-purple-500/40 hover:border-amber-400/70 bg-gradient-to-r from-purple-500/15 to-amber-500/15 hover:from-purple-500/25 hover:to-amber-500/25 text-amber-200 transition-all font-bold"
          >
            <Link to="/minigame">
              <Gamepad2 className="w-4 h-4 text-amber-400" />
              {t('minigame.shopShortcut')}
            </Link>
          </Button>
        </div>
      </header>

      <main className="px-4 space-y-8 mt-6 relative z-10">
        {!user && (
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs">
            <span>{t('shop.guestBanner')}</span>
            <Link to="/auth" className="px-3 py-1.5 bg-amber-400 text-black font-bold rounded-xl hover:bg-amber-300 flex-shrink-0 ml-2">
              {t('shop.login')}
            </Link>
          </div>
        )}


        {verifyingPurchase ? (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-muted-foreground">{t('shop.verifyingPurchase')}</p>
          </div>
        ) : (
          <>
            {/* Informational banner while iOS store is initializing */}
            {appleBilling.isNativeIOS && !appleBilling.isStoreReady && !storeError && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-3 px-4 rounded-xl bg-white/5 border border-white/10">
                <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                <span>{t('shop.storeLoading')}</span>
              </div>
            )}
            {/* Store slow to answer: discrete retry, no alarming error box */}
            {appleBilling.isNativeIOS && storeError && (
              <div className="flex justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={retryInit}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <RefreshCw className="w-3 h-3 mr-1" />
                  {t('shop.retry')}
                </Button>
              </div>
            )}

            {isChristmasActive && (
              <div className="winter-shop-featured p-4 rounded-2xl border-2 border-red-500/50 bg-gradient-to-br from-red-950/50 via-card to-emerald-950/40 shadow-[0_0_30px_rgba(220,38,38,0.25)] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🎄</span>
                    <div>
                      <h2 className="font-display text-lg font-bold text-red-200">{t('shop.christmasShopTitle')}</h2>
                      <p className="text-xs text-red-300/80">{t('shop.christmasShopDesc')}</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse">
                    {t('common.event')}
                  </span>
                </div>
                <PackSection
                  title={t('shop.noelPacksTitle')}
                  description={t('shop.noelPacksDesc')}
                  packs={noelPacks}
                  onPurchase={handlePurchase}
                  isLoading={!!loadingPackId || googleBilling.loading || appleBilling.loading}
                  loadingPackId={loadingPackId || googleBilling.loadingPackId || appleBilling.loadingPackId}
                  localPrices={{ ...googleBilling.prices, ...appleBilling.prices }}
                />
              </div>
            )}

            {isHalloweenActive && (
              <div className="p-4 rounded-2xl border-2 border-orange-500/40 bg-gradient-to-br from-orange-950/40 via-card to-purple-950/30 shadow-[0_0_30px_rgba(249,115,22,0.2)] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🎃</span>
                    <div>
                      <h2 className="font-display text-lg font-bold text-orange-200">{t('shop.halloweenShopTitle')}</h2>
                      <p className="text-xs text-orange-300/70">{t('shop.halloweenShopDesc')}</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-orange-500/20 text-orange-400 border border-orange-500/40 animate-pulse">
                    {t('common.event')}
                  </span>
                </div>
                <PackSection
                  title={t('shop.halloweenPacksTitle')}
                  description={t('shop.halloweenPacksDesc')}
                  packs={halloweenPacks}
                  onPurchase={handlePurchase}
                  isLoading={!!loadingPackId || googleBilling.loading || appleBilling.loading}
                  loadingPackId={loadingPackId || googleBilling.loadingPackId || appleBilling.loadingPackId}
                  localPrices={{ ...googleBilling.prices, ...appleBilling.prices }}
                />
              </div>
            )}

            <PackSection
              title={t('shop.standardPacks')}
              description={t('shop.standardPacksDesc')}
              packs={standardPacks}
              onPurchase={handlePurchase}
              isLoading={!!loadingPackId || googleBilling.loading || appleBilling.loading}
              loadingPackId={loadingPackId || googleBilling.loadingPackId || appleBilling.loadingPackId}
              localPrices={{ ...googleBilling.prices, ...appleBilling.prices }}
            />
            <PackSection
              title={t('shop.luckyPacks')}
              description={t('shop.luckyPacksDesc')}
              packs={luckyPacks}
              onPurchase={handlePurchase}
              isLoading={!!loadingPackId || googleBilling.loading || appleBilling.loading}
              loadingPackId={loadingPackId || googleBilling.loadingPackId || appleBilling.loadingPackId}
              localPrices={{ ...googleBilling.prices, ...appleBilling.prices }}
            />
            <PackSection
              title={t('shop.ultraPacks')}
              description={t('shop.ultraPacksDesc')}
              packs={ultraPacks}
              onPurchase={handlePurchase}
              isLoading={!!loadingPackId || googleBilling.loading || appleBilling.loading}
              loadingPackId={loadingPackId || googleBilling.loadingPackId || appleBilling.loadingPackId}
              localPrices={{ ...googleBilling.prices, ...appleBilling.prices }}
            />
          </>
        )}

        {featureFlags.referral && <ReferralSection />}
        <RedeemCodeSection userCards={userCards} />
      </main>

      {/* Pack Purchased Dialog (Choice: Open Now or Send to Inventory) */}
      {pendingPurchasedPack && (
        <PackPurchasedDialog
          open={!!pendingPurchasedPack}
          packId={pendingPurchasedPack.packId}
          packName={resolvePackName(pendingPurchasedPack.packId)}
          cardCount={pendingPurchasedPack.cards.length}
          onOpenNow={() => {
            setPendingPurchasedPack(null);
            setShowPurchaseReward(true);
          }}
          onSendToInventory={() => {
            const p = pendingPurchasedPack;
            setPendingPurchasedPack(null);
            const pName = resolvePackName(p.packId);
            addPack({
              packId: p.packId,
              packType: p.packType as any,
              name: pName,
              cardCount: p.cards.length,
              cards: p.cards,
            });
            toast.success(t('inventory.packSentToInventory'));
          }}
        />
      )}

      {/* Purchase Reward - now uses PackRevealFlow with sachet animation */}
      <PackRevealFlow
        cards={purchasedCards}
        isOpen={showPurchaseReward}
        onClose={handleClosePurchaseReveal}
        packType={purchasedPackType as any}
        packId={purchasedPackId}
        packImageUrl={getPackImage(purchasedPackId)}
        packName={resolvePackName(purchasedPackId)}
      />

      <Navigation />

      {/* Direct Trade History Dialog */}
      <TradeHistoryDialog
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        defaultTab="all"
      />
    </div>
  );
};

export default Shop;
