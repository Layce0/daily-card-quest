import { memo, useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useMinigame } from '@/hooks/useMinigame';
import { ShopCatalogItem } from '@/lib/minigameShopCatalog';
import { Clock, ShoppingBag, Check, Sparkles, Zap, Package, Shield, Crown, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { CardSelectorDialog } from './CardSelectorDialog';
import { ChallengeRewardDialog } from './ChallengeRewardDialog';
import type { ChallengeState } from '@/hooks/useMinigame';
import { toast } from 'sonner';
import { ChallengeCoin } from './ChallengeCoin';
import { catalogDescription, catalogTitle } from '@/lib/catalogI18n';

const RARITY_BADGES: Record<string, string> = {
  common: 'bg-muted text-muted-foreground border-border',
  rare: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  epic: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  legendary: 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold',
};

const TYPE_CONFIG: Record<string, { labelKey: string; icon: any; color: string }> = {
  pack: { labelKey: 'minigame.typePack', icon: Package, color: 'text-blue-400' },
  potion: { labelKey: 'minigame.typePotion', icon: Zap, color: 'text-cyan-400' },
  card_random: { labelKey: 'minigame.typeCard', icon: Sparkles, color: 'text-amber-400' },
  joker_pick: { labelKey: 'minigame.typeJoker', icon: Crown, color: 'text-amber-400' },
  daily_reset: { labelKey: 'minigame.typeRecharge', icon: RefreshCw, color: 'text-teal-400' },
  winstreak_shield: { labelKey: 'minigame.typeShield', icon: Shield, color: 'text-orange-400' },
  bundle: { labelKey: 'minigame.typeBundle', icon: Package, color: 'text-purple-400' },
};

export const MarketplaceView = memo(() => {
  const { t, i18n } = useTranslation();
  const { coins, data, cycleId, error, isLoading, refresh, marketItems, purchasedSlots, buyMarketItem, countdown } = useMinigame();
  const canPurchase = !!data && !error && data.cycleId === cycleId;

  const [filterType, setFilterType] = useState<string>('all');

  // Joker selector state
  const [jokerOpen, setJokerOpen] = useState(false);
  const [jokerRarity, setJokerRarity] = useState<'rare' | 'epic' | 'legendary' | 'event'>('epic');
  const [jokerTitle, setJokerTitle] = useState('');
  const [pendingItem, setPendingItem] = useState<ShopCatalogItem | null>(null);
  const [pendingCycleId, setPendingCycleId] = useState<number | null>(null);
  const [selection, setSelection] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [prize, setPrize] = useState<ChallengeState | null>(null);

  const purchase = async (item: ShopCatalogItem, ids: string[] = [], purchaseCycleId = cycleId) => {
    if (busy) return;
    setBusy(item.id);
    try {
      const result = await buyMarketItem(item, ids, purchaseCycleId);
      setPrize(result);
      toast.success(t('minigame.itemObtained', { name: catalogTitle(item, i18n.language) }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('minigame.errorPurchase'));
    } finally {
      setBusy(null);
    }
  };

  const choose = (item: ShopCatalogItem, ids: string[], purchaseCycleId: number) => {
    const rarities = (item.reward.jokers || []).flatMap(joker => Array(joker.count).fill(joker.rarity));
    if (ids.length >= rarities.length) {
      setPendingItem(null);
      setPendingCycleId(null);
      setJokerOpen(false);
      void purchase(item, ids, purchaseCycleId);
      return;
    }
    setPendingItem(item);
    setPendingCycleId(purchaseCycleId);
    setSelection(ids);
    setJokerRarity(rarities[ids.length]);
    setJokerTitle(`${catalogTitle(item, i18n.language)} · ${ids.length + 1}/${rarities.length}`);
    setJokerOpen(true);
  };

  const handleBuy = (item: ShopCatalogItem) => {
    if (!canPurchase || busy) return;
    if (item.reward.jokers?.length) choose(item, [], cycleId);
    else void purchase(item);
  };

  const filteredItems = useMemo(() => {
    if (filterType === 'all') return marketItems;
    if (filterType === 'pack') return marketItems.filter(i => i.type === 'pack' || i.type === 'bundle');
    if (filterType === 'potion') return marketItems.filter(i => i.type === 'potion');
    if (filterType === 'joker') return marketItems.filter(i => i.type === 'joker_pick');
    if (filterType === 'utility') return marketItems.filter(i => i.type === 'daily_reset' || i.type === 'winstreak_shield');
    return marketItems;
  }, [marketItems, filterType]);

  return (
    <section className="w-full space-y-4" aria-label={t('minigame.marketAria')}>
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-card border border-border shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-amber-400" />
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              {t('minigame.theMarketplace')}
            </h2>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t('minigame.marketplaceDesc')}
          </p>
        </div>

        {/* Live Countdown Timer */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-muted text-xs font-medium">
          <Clock className="w-3.5 h-3.5 text-primary" />
          <span className="text-muted-foreground">{t('minigame.arrivalIn')}</span>
          <span className="font-bold text-foreground tabular-nums">{countdown}</span>
        </div>
      </div>

      {error ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/30 p-3 text-center">
          <p role="alert" className="text-xs text-destructive">
            {error instanceof Error ? error.message : t('minigame.errorPurchase')}
          </p>
          <Button size="sm" onClick={() => void refresh()} disabled={isLoading}>
            <RefreshCw className="mr-1.5 h-4 w-4" /> {t('shop.retry')}
          </Button>
        </div>
      ) : !data || data.cycleId !== cycleId ? (
        <p role="status" className="text-center text-xs text-muted-foreground">{t('common.loading')}</p>
      ) : null}

      {/* Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
        {[
          { id: 'all', label: t('minigame.filterAll', { count: marketItems.length }) },
          { id: 'pack', label: t('minigame.filterPacks') },
          { id: 'potion', label: t('minigame.filterPotions') },
          { id: 'joker', label: t('minigame.filterJokers') },
          { id: 'utility', label: t('minigame.filterUtilities') },
        ].map(f => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilterType(f.id)}
            className={cn(
              "px-3 py-1 rounded-full font-bold transition-all whitespace-nowrap text-xs",
              filterType === f.id
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-card text-muted-foreground border border-border hover:text-foreground"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Grid of 12 Items */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {filteredItems.map(item => {
          const sold = purchasedSlots.includes(item.id);
          const affordable = coins >= item.price;
          const displayTitle = catalogTitle(item, i18n.language);
          const displayDescription = catalogDescription(item, i18n.language, t);
          const rarityLabel = t(`rarity.${item.rarity}`);
          const rarityBadge = RARITY_BADGES[item.rarity] || RARITY_BADGES.common;
          const typeCfg = TYPE_CONFIG[item.type] || { labelKey: 'minigame.typeCard', icon: Sparkles, color: 'text-amber-400' };
          const TypeIcon = typeCfg.icon;

          return (
            <article 
              key={item.id} 
              className={cn(
                "relative flex flex-col justify-between rounded-xl border p-3 transition-all bg-card shadow-sm group",
                sold && "opacity-50 grayscale hover:grayscale",
                !sold && !affordable && "opacity-75"
              )}
            >
              <div>
                {/* Top Header: Rarity & Type */}
                <div className="flex items-center justify-between gap-1 mb-2">
                  <span className={cn(
                    "text-[9px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider",
                    rarityBadge
                  )}>
                    {rarityLabel}
                  </span>

                  <span className={cn(
                    "text-[10px] font-bold flex items-center gap-1",
                    typeCfg.color
                  )}>
                    <TypeIcon className="w-3 h-3" />
                    <span>{t(typeCfg.labelKey)}</span>
                  </span>
                </div>

                {/* Visual Square (Carré Noir Propre ou Image) */}
                <div className="relative w-full aspect-square rounded-lg bg-black/95 border border-border overflow-hidden flex items-center justify-center p-2 mb-2.5 shadow-inner">
                  {item.imageUrl ? (
                    <img 
                      src={item.imageUrl} 
                      alt={displayTitle} 
                      className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-105" 
                      loading="lazy" 
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center p-2 space-y-1">
                      <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
                        <TypeIcon className={cn("w-4 h-4", typeCfg.color)} />
                      </div>
                      <span className="text-[11px] font-bold text-slate-200 line-clamp-2 leading-tight">
                        {displayTitle}
                      </span>
                    </div>
                  )}

                  {item.reward.cards && item.reward.cards.length > 0 && !sold && (
                    <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-center pointer-events-none">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/90 text-white text-[9px] font-black uppercase tracking-wide shadow-md flex items-center gap-1 backdrop-blur-xs">
                        <Sparkles className="w-2.5 h-2.5" />
                        <span>{t('minigame.guaranteed', { count: item.reward.cards[0].count, rarity: t(`rarity.${item.reward.cards[0].rarity}`, { count: item.reward.cards[0].count }) })}</span>
                      </span>
                    </div>
                  )}

                  {sold && (
                    <div className="absolute inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center">
                      <span className="text-xs font-bold text-destructive tracking-wider uppercase border border-destructive/40 px-2 py-0.5 rounded bg-destructive/10 flex items-center gap-1">
                        <Check className="w-3 h-3 stroke-[3]" /> {t('minigame.outOfStock')}
                      </span>
                    </div>
                  )}
                </div>

                {/* Title & Description */}
                <div className="space-y-0.5 mb-2.5">
                  <h3 className="text-xs font-bold text-foreground truncate" title={displayTitle}>
                    {displayTitle}
                  </h3>
                  <p className="text-[10px] text-muted-foreground line-clamp-2 leading-tight">
                    {displayDescription}
                  </p>
                </div>
              </div>

              {/* Price & Buy Button */}
              <div className="pt-2 border-t border-border">
                <Button 
                  size="sm"
                  disabled={!canPurchase || !!busy || sold || !affordable}
                  onClick={() => handleBuy(item)} 
                  className={cn(
                    "w-full h-8 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-1.5",
                    sold && "bg-muted text-muted-foreground cursor-not-allowed",
                    !sold && affordable && "bg-amber-500 hover:bg-amber-400 text-black font-extrabold shadow-sm active:scale-95",
                    !sold && !affordable && "bg-muted text-muted-foreground border border-border"
                  )}
                  aria-label={t('minigame.buyAria', { item: displayTitle, price: item.price })}
                >
                  {sold ? (
                    <span>{t('minigame.outOfStock')}</span>
                  ) : (
                    <span className="flex items-center gap-1 font-bold">
                      <ChallengeCoin className="h-3.5 w-3.5" />
                      <span className="tabular-nums">{item.price.toLocaleString(i18n.language)}</span>
                    </span>
                  )}
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      <CardSelectorDialog 
        key={`${pendingItem?.id}-${selection.length}`}
        open={jokerOpen} 
        onOpenChange={setJokerOpen} 
        targetRarity={jokerRarity} 
        title={jokerTitle}
        eligibleCardIds={data?.jokerCardIds?.[jokerRarity] ?? []}
        onCardSelected={card => { 
          if (pendingItem && pendingCycleId !== null) choose(pendingItem, [...selection, card.id], pendingCycleId);
        }} 
      />

      <ChallengeRewardDialog 
        result={prize} 
        onClose={() => setPrize(null)} 
      />
    </section>
  );
});

MarketplaceView.displayName = 'MarketplaceView';
