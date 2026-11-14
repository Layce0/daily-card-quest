import { memo, useState, useMemo, useRef, useEffect } from 'react';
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

const RARITY_LABELS: Record<string, { label: string; badge: string }> = {
  common: {
    label: 'Commun',
    badge: 'bg-muted text-muted-foreground border-border',
  },
  rare: {
    label: 'Rare',
    badge: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  },
  epic: {
    label: 'Épique',
    badge: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  },
  legendary: {
    label: 'Légendaire',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold',
  },
};

const TYPE_CONFIG: Record<string, { label: string; icon: any; color: string }> = {
  pack: { label: 'Booster', icon: Package, color: 'text-blue-400' },
  potion: { label: 'Potion', icon: Zap, color: 'text-cyan-400' },
  card_random: { label: 'Carte', icon: Sparkles, color: 'text-amber-400' },
  joker_pick: { label: 'Joker', icon: Crown, color: 'text-amber-400' },
  daily_reset: { label: 'Recharge', icon: RefreshCw, color: 'text-teal-400' },
  winstreak_shield: { label: 'Bouclier', icon: Shield, color: 'text-orange-400' },
  bundle: { label: 'Bundle', icon: Package, color: 'text-purple-400' },
};

export const MarketplaceView = memo(() => {
  const { coins, data, marketItems, purchasedSlots, buyMarketItem, countdown } = useMinigame();

  const [filterType, setFilterType] = useState<string>('all');

  // Joker selector state
  const [jokerOpen, setJokerOpen] = useState(false);
  const [jokerRarity, setJokerRarity] = useState<'rare' | 'epic' | 'legendary' | 'event'>('epic');
  const [jokerTitle, setJokerTitle] = useState('');
  const [pendingItem, setPendingItem] = useState<ShopCatalogItem | null>(null);
  const [selection, setSelection] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [prize, setPrize] = useState<ChallengeState | null>(null);
  const purchaseLock = useRef(false);
  const selectionCycle = useRef<number | null>(null);

  const cancelSelection = () => {
    setJokerOpen(false);
    setPendingItem(null);
    setSelection([]);
    selectionCycle.current = null;
  };

  useEffect(() => {
    if (pendingItem && selectionCycle.current !== data?.cycleId) {
      cancelSelection();
      toast.info('Le marché vient de se renouveler. Choisissez un nouvel article.');
    }
  }, [data?.cycleId, pendingItem]);

  const purchase = async (item: ShopCatalogItem, ids: string[] = []) => {
    if (purchaseLock.current) return;
    purchaseLock.current = true;
    setBusy(item.id);
    try {
      const result = await buyMarketItem(item, ids, selectionCycle.current ?? data?.cycleId);
      setPrize(result);
      toast.success(`${item.title} obtenu !`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Achat impossible.');
    } finally {
      purchaseLock.current = false;
      setBusy(null);
    }
  };

  const choose = (item: ShopCatalogItem, ids: string[]) => {
    const rarities = (item.reward.jokers || []).flatMap(joker => Array(joker.count).fill(joker.rarity));
    if (ids.length >= rarities.length) {
      setPendingItem(null);
      setJokerOpen(false);
      void purchase(item, ids);
      return;
    }
    setPendingItem(item);
    setSelection(ids);
    setJokerRarity(rarities[ids.length]);
    setJokerTitle(`${item.title} · ${ids.length + 1}/${rarities.length}`);
    setJokerOpen(true);
  };

  const handleBuy = (item: ShopCatalogItem) => {
    if (purchaseLock.current || !data) return;
    selectionCycle.current = data.cycleId;
    if (item.reward.jokers?.length) choose(item, []);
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
    <section className="w-full space-y-4" aria-label="Le Marché Éphémère">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-card border border-border shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-amber-400" />
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              Le Marché Éphémère
            </h2>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            12 articles renouvelés toutes les 5 minutes
          </p>
        </div>

        {/* Live Countdown Timer */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-muted text-xs font-medium">
          <Clock className="w-3.5 h-3.5 text-primary" />
          <span className="text-muted-foreground">Arrivage dans :</span>
          <span className="font-bold text-foreground tabular-nums">{countdown}</span>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
        {[
          { id: 'all', label: 'Tous (12)' },
          { id: 'pack', label: '📦 Boosters' },
          { id: 'potion', label: '🧪 Potions' },
          { id: 'joker', label: '🃏 Jokers' },
          { id: 'utility', label: '🛡️ Utilitaires' },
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
          const rarityCfg = RARITY_LABELS[item.rarity] || RARITY_LABELS.common;
          const typeCfg = TYPE_CONFIG[item.type] || { label: item.type, icon: Sparkles, color: 'text-amber-400' };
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
                    rarityCfg.badge
                  )}>
                    {rarityCfg.label}
                  </span>

                  <span className={cn(
                    "text-[10px] font-bold flex items-center gap-1",
                    typeCfg.color
                  )}>
                    <TypeIcon className="w-3 h-3" />
                    <span>{typeCfg.label}</span>
                  </span>
                </div>

                {/* Visual Square (Carré Noir Propre ou Image) */}
                <div className="relative w-full aspect-square rounded-lg bg-black/95 border border-border overflow-hidden flex items-center justify-center p-2 mb-2.5 shadow-inner">
                  {item.imageUrl ? (
                    <img 
                      src={item.imageUrl} 
                      alt={item.title} 
                      className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-105" 
                      loading="lazy" 
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center p-2 space-y-1">
                      <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
                        <TypeIcon className={cn("w-4 h-4", typeCfg.color)} />
                      </div>
                      <span className="text-[11px] font-bold text-slate-200 line-clamp-2 leading-tight">
                        {item.title}
                      </span>
                    </div>
                  )}

                  {item.reward.cards && item.reward.cards.length > 0 && !sold && (
                    <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-center pointer-events-none">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/90 text-white text-[9px] font-black uppercase tracking-wide shadow-md flex items-center gap-1 backdrop-blur-xs">
                        <Sparkles className="w-2.5 h-2.5" />
                        <span>{item.reward.cards[0].count} {item.reward.cards[0].rarity === 'common' ? 'Commune' : item.reward.cards[0].rarity === 'rare' ? 'Rare' : item.reward.cards[0].rarity === 'epic' ? 'Épique' : 'Légendaire'}{item.reward.cards[0].count > 1 ? 's' : ''} garantie{item.reward.cards[0].count > 1 ? 's' : ''}</span>
                      </span>
                    </div>
                  )}

                  {sold && (
                    <div className="absolute inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center">
                      <span className="text-xs font-bold text-destructive tracking-wider uppercase border border-destructive/40 px-2 py-0.5 rounded bg-destructive/10 flex items-center gap-1">
                        <Check className="w-3 h-3 stroke-[3]" /> Épuisé
                      </span>
                    </div>
                  )}
                </div>

                {/* Title & Description */}
                <div className="space-y-0.5 mb-2.5">
                  <h3 className="text-xs font-bold text-foreground truncate" title={item.title}>
                    {item.title}
                  </h3>
                  <p className="text-[10px] text-muted-foreground line-clamp-2 leading-tight">
                    {item.description}
                  </p>
                </div>
              </div>

              {/* Price & Buy Button */}
              <div className="pt-2 border-t border-border">
                <Button 
                  size="sm"
                  disabled={!!busy || sold || !affordable} 
                  onClick={() => handleBuy(item)} 
                  className={cn(
                    "w-full h-8 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-1.5",
                    sold && "bg-muted text-muted-foreground cursor-not-allowed",
                    !sold && affordable && "bg-amber-500 hover:bg-amber-400 text-black font-extrabold shadow-sm active:scale-95",
                    !sold && !affordable && "bg-muted text-muted-foreground border border-border"
                  )}
                  aria-label={`Acheter ${item.title}, ${item.price} pièces`}
                >
                  {sold ? (
                    <span>Épuisé</span>
                  ) : (
                    <span className="flex items-center gap-1 font-bold">
                      <ChallengeCoin className="h-3.5 w-3.5" />
                      <span className="tabular-nums">{item.price.toLocaleString('fr-FR')}</span>
                    </span>
                  )}
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      <CardSelectorDialog 
        key={`${pendingItem?.id}:${selection.length}:${jokerOpen}`} 
        open={jokerOpen} 
        onOpenChange={open => { if (!open) cancelSelection(); }} 
        targetRarity={jokerRarity} 
        eligibleCardIds={data?.jokerCardIds?.[jokerRarity] ?? []}
        title={jokerTitle} 
        onCardSelected={card => { 
          if (pendingItem) choose(pendingItem, [...selection, card.id]); 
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
