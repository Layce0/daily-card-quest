import { memo, useState, useMemo } from 'react';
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

const RARITY_LABELS: Record<string, { label: string; badge: string; border: string; glow: string }> = {
  common: {
    label: 'Commun',
    badge: 'bg-slate-800/80 text-slate-300 border-slate-600/50',
    border: 'border-slate-700/60 hover:border-slate-500',
    glow: '',
  },
  rare: {
    label: 'Rare',
    badge: 'bg-blue-950/80 text-blue-300 border-blue-500/50',
    border: 'border-blue-700/50 hover:border-blue-400',
    glow: 'shadow-[0_0_20px_rgba(59,130,246,0.18)]',
  },
  epic: {
    label: 'Épique',
    badge: 'bg-purple-950/80 text-purple-300 border-purple-500/50',
    border: 'border-purple-700/50 hover:border-purple-400',
    glow: 'shadow-[0_0_25px_rgba(168,85,247,0.22)]',
  },
  legendary: {
    label: 'Légendaire',
    badge: 'bg-amber-950/90 text-amber-300 border-amber-500/60 font-black',
    border: 'border-amber-600/60 hover:border-amber-400',
    glow: 'shadow-[0_0_30px_rgba(245,158,11,0.28)]',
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
  const { coins, marketItems, purchasedSlots, buyMarketItem, countdown } = useMinigame();

  const [filterType, setFilterType] = useState<string>('all');

  // Joker selector state
  const [jokerOpen, setJokerOpen] = useState(false);
  const [jokerRarity, setJokerRarity] = useState<'rare' | 'epic' | 'legendary' | 'event'>('epic');
  const [jokerTitle, setJokerTitle] = useState('');
  const [pendingItem, setPendingItem] = useState<ShopCatalogItem | null>(null);
  const [selection, setSelection] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [prize, setPrize] = useState<ChallengeState | null>(null);

  const purchase = async (item: ShopCatalogItem, ids: string[] = []) => {
    if (busy) return;
    setBusy(item.id);
    try {
      const result = await buyMarketItem(item, ids);
      setPrize(result);
      toast.success(`${item.title} obtenu !`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Achat impossible.');
    } finally {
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
    <section className="w-full space-y-6" aria-label="Marché Éphémère">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-purple-950/70 via-slate-900/80 to-slate-950/90 border border-purple-500/30 shadow-[0_4px_25px_rgba(0,0,0,0.5)] backdrop-blur-xl">
        <div>
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-amber-400 drop-shadow-[0_0_8px_#fbbf24]" />
            <h2 className="text-xl sm:text-2xl font-display font-black bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 bg-clip-text text-transparent">
              Le Marché Éphémère
            </h2>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            12 articles renouvelés toutes les 5 minutes • Arrivage en direct
          </p>
        </div>

        {/* Live Countdown Timer */}
        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-black/50 border border-purple-500/30 font-mono shadow-inner">
          <Clock className="w-4 h-4 text-purple-400 animate-pulse" />
          <span className="text-xs text-muted-foreground">Prochain arrivage :</span>
          <span className="text-sm font-black text-purple-200 tabular-nums">{countdown}</span>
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
              "px-3.5 py-1.5 rounded-full font-bold transition-all duration-200 whitespace-nowrap",
              filterType === f.id
                ? "bg-purple-600 text-white shadow-[0_0_12px_rgba(168,85,247,0.4)] scale-[1.02]"
                : "bg-slate-900/60 text-muted-foreground border border-white/5 hover:text-white hover:bg-slate-800"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Grid of 12 Items */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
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
                "relative flex flex-col justify-between rounded-2xl border p-3.5 transition-all duration-300 backdrop-blur-md group",
                "bg-gradient-to-b from-slate-900/80 via-slate-950/90 to-black/95",
                rarityCfg.border,
                rarityCfg.glow,
                sold && "opacity-50 grayscale hover:grayscale border-white/5",
                !sold && !affordable && "opacity-80"
              )}
            >
              <div>
                {/* Top Header: Rarity & Type */}
                <div className="flex items-center justify-between gap-1 mb-2.5">
                  <span className={cn(
                    "text-[10px] font-black px-2 py-0.5 rounded-full border uppercase tracking-wider",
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
                <div className="relative w-full aspect-square rounded-xl bg-black/95 border border-white/10 overflow-hidden flex items-center justify-center p-2 mb-3 shadow-inner group-hover:border-white/20 transition-colors">
                  {item.imageUrl ? (
                    <img 
                      src={item.imageUrl} 
                      alt={item.title} 
                      className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105" 
                      loading="lazy" 
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center p-2 space-y-1.5">
                      <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shadow-md">
                        <TypeIcon className={cn("w-5 h-5", typeCfg.color)} />
                      </div>
                      <span className="text-[11px] font-bold text-slate-200 line-clamp-2 leading-tight">
                        {item.title}
                      </span>
                      <span className="text-[9px] uppercase tracking-wider text-muted-foreground/80 px-1.5 py-0.2 rounded bg-white/5">
                        {typeCfg.label}
                      </span>
                    </div>
                  )}

                  {sold && (
                    <div className="absolute inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center">
                      <span className="text-xs font-black text-red-400 tracking-wider uppercase border border-red-500/40 px-2.5 py-1 rounded-md bg-red-950/80 shadow-lg flex items-center gap-1">
                        <Check className="w-3.5 h-3.5 stroke-[3]" /> Épuisé
                      </span>
                    </div>
                  )}
                </div>

                {/* Title & Description */}
                <div className="space-y-1 mb-3">
                  <h3 className="text-xs sm:text-sm font-black text-white truncate tracking-tight" title={item.title}>
                    {item.title}
                  </h3>
                  <p className="text-[11px] text-muted-foreground line-clamp-2 leading-tight">
                    {item.description}
                  </p>
                </div>
              </div>

              {/* Price & Action Button */}
              <div className="pt-2 border-t border-white/10">
                <Button 
                  size="sm"
                  variant={sold ? "secondary" : affordable ? "default" : "secondary"}
                  disabled={!!busy || sold || !affordable} 
                  onClick={() => handleBuy(item)} 
                  className={cn(
                    "w-full h-9 rounded-xl font-black text-xs transition-all duration-200 active:scale-95 flex items-center justify-center gap-1.5",
                    sold && "bg-white/5 text-muted-foreground cursor-not-allowed border-transparent",
                    !sold && affordable && "bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black shadow-[0_0_15px_rgba(245,158,11,0.35)]",
                    !sold && !affordable && "bg-slate-900 border border-white/10 text-muted-foreground hover:bg-slate-800"
                  )}
                  aria-label={`Acheter ${item.title}, ${item.price} pièces`}
                >
                  {sold ? (
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Check className="w-3.5 h-3.5" /> Acheté
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 font-extrabold">
                      <ChallengeCoin className="h-4 w-4" />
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
        key={selection.length} 
        open={jokerOpen} 
        onOpenChange={setJokerOpen} 
        targetRarity={jokerRarity} 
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
