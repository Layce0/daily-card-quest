import { memo, useState } from 'react';
import { useMinigame } from '@/hooks/useMinigame';
import { ShopCatalogItem } from '@/lib/minigameShopCatalog';
import { Clock, ShoppingBag, Check, Sparkles, Coins, Zap, Package, Shield, Crown, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import packClassicImg from '@/assets/pack-classic-reward.png';
import packLuckyImg from '@/assets/pack-lucky.png';
import packUltraImg from '@/assets/pack-ultra.png';
import packHalloweenImg from '@/assets/pack-halloween-10.png';
import boostLuckImg from '@/assets/boost-luck.png';
import boostPackImg from '@/assets/boost-pack.png';
import cardBackImg from '@/assets/card-back.png';
import { CardSelectorDialog } from '@/components/minigame/CardSelectorDialog';

const getItemVisual = (item: ShopCatalogItem) => {
  if (item.type === 'pack' || (item.type === 'bundle' && item.bundlePacks)) {
    const pType = item.packConfig?.type || item.bundlePacks?.[0]?.type;
    if (pType === 'ultra') return { img: packUltraImg, isIcon: false };
    if (pType === 'lucky') return { img: packLuckyImg, isIcon: false };
    if (pType === 'halloween') return { img: packHalloweenImg, isIcon: false };
    return { img: packClassicImg, isIcon: false };
  }
  if (item.type === 'potion') {
    if (item.potionConfig?.type === 'boost_pack') return { img: boostPackImg, isIcon: false };
    return { img: boostLuckImg, isIcon: false };
  }
  if (item.type === 'card_random') {
    return { img: cardBackImg, isIcon: false };
  }
  if (item.type === 'joker_pick') {
    return { isIcon: true, icon: Crown, color: 'text-amber-400' };
  }
  if (item.type === 'daily_reset') {
    return { isIcon: true, icon: RefreshCw, color: 'text-cyan-400' };
  }
  if (item.type === 'winstreak_shield') {
    return { isIcon: true, icon: Shield, color: 'text-orange-400' };
  }
  return { img: packClassicImg, isIcon: false };
};

const RARITY_STYLES = {
  common: {
    badge: 'bg-slate-700/60 text-slate-300 border-slate-600/50',
    card: 'border-slate-700/50 hover:border-slate-500/70 bg-slate-900/40',
    glow: '',
    label: 'Commun',
  },
  rare: {
    badge: 'bg-blue-900/60 text-blue-300 border-blue-500/50',
    card: 'border-blue-800/50 hover:border-blue-500/70 bg-blue-950/30',
    glow: 'shadow-[0_0_15px_rgba(59,130,246,0.15)]',
    label: 'Rare',
  },
  epic: {
    badge: 'bg-purple-900/60 text-purple-300 border-purple-500/50',
    card: 'border-purple-800/50 hover:border-purple-500/70 bg-purple-950/30',
    glow: 'shadow-[0_0_20px_rgba(168,85,247,0.2)]',
    label: 'Épique',
  },
  legendary: {
    badge: 'bg-amber-900/70 text-amber-300 border-amber-500/60 font-bold',
    card: 'border-amber-600/60 hover:border-amber-400 bg-amber-950/30',
    glow: 'shadow-[0_0_25px_rgba(245,158,11,0.25)]',
    label: 'Légendaire',
  },
};

export const MarketplaceView = memo(() => {
  const { coins, marketItems, purchasedSlots, buyMarketItem, countdown } = useMinigame();

  // Joker selector state
  const [jokerOpen, setJokerOpen] = useState(false);
  const [jokerRarity, setJokerRarity] = useState<'rare' | 'epic' | 'legendary' | 'event'>('epic');
  const [jokerTitle, setJokerTitle] = useState('');

  const handleBuy = (item: ShopCatalogItem) => {
    buyMarketItem(item, (rarity, title) => {
      setJokerRarity(rarity);
      setJokerTitle(title);
      setJokerOpen(true);
    });
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-20">
      {/* Header Marché */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-purple-950/60 via-slate-900/80 to-amber-950/60 border border-purple-500/30 backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-amber-400" />
            <h2 className="text-xl font-bold bg-gradient-to-r from-amber-300 via-orange-300 to-yellow-400 bg-clip-text text-transparent">
              Le Marché Éphémère (100 Articles au Catalogue)
            </h2>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            12 articles renouvelés toutes les 5 minutes • Prix de 50 à 50 000 Pièces Défi
          </p>
        </div>

        {/* Live Timer */}
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-black/40 border border-purple-500/30 font-mono">
          <Clock className="w-4 h-4 text-purple-400 animate-pulse" />
          <span className="text-xs text-muted-foreground">Arrivage dans :</span>
          <span className="text-sm font-bold text-purple-200 tabular-nums">{countdown}</span>
        </div>
      </div>

      {/* Grid of 12 items */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {marketItems.map((item) => {
          const isSoldOut = purchasedSlots.includes(item.id);
          const canAfford = coins >= item.price;
          const style = RARITY_STYLES[item.rarity];
          const visual = getItemVisual(item);

          return (
            <div
              key={item.id}
              className={cn(
                "relative flex flex-col justify-between rounded-xl border p-3 transition-all duration-300 backdrop-blur-sm",
                style.card,
                style.glow,
                isSoldOut && "opacity-50 grayscale hover:grayscale border-muted/30"
              )}
            >
              {/* Badge Rareté & Type */}
              <div className="flex items-center justify-between mb-2">
                <span className={cn("text-[10px] px-2 py-0.5 rounded-full border uppercase tracking-wider", style.badge)}>
                  {style.label}
                </span>

                {item.type === 'joker_pick' && (
                  <span className="text-[10px] text-amber-400 font-bold flex items-center gap-0.5 animate-pulse">
                    <Crown className="w-3 h-3" /> Joker
                  </span>
                )}
                {item.type === 'card_random' && (
                  <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                    <Sparkles className="w-3 h-3 text-amber-400" /> Carte
                  </span>
                )}
                {item.type === 'pack' && (
                  <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                    <Package className="w-3 h-3" /> Pack
                  </span>
                )}
                {item.type === 'potion' && (
                  <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                    <Zap className="w-3 h-3 text-cyan-400" /> Potion
                  </span>
                )}
                {item.type === 'bundle' && (
                  <span className="text-[10px] text-purple-300 font-bold flex items-center gap-0.5">
                    🎁 Bundle
                  </span>
                )}
                {item.type === 'daily_reset' && (
                  <span className="text-[10px] text-cyan-300 font-bold flex items-center gap-0.5">
                    ⚡ Recharge
                  </span>
                )}
                {item.type === 'winstreak_shield' && (
                  <span className="text-[10px] text-orange-400 font-bold flex items-center gap-0.5">
                    🛡️ Série
                  </span>
                )}
              </div>

              {/* Item Visual : Carré noir avec détails de l'offre ou image custom */}
              <div className="relative w-full aspect-square flex items-center justify-center my-2 rounded-lg bg-black/90 overflow-hidden border border-white/10 shadow-inner group">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="max-h-full max-w-full object-contain drop-shadow-md transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full p-2.5 flex flex-col items-center justify-center text-center bg-gradient-to-b from-neutral-900 via-black to-neutral-950">
                    {visual.isIcon && visual.icon ? (
                      <visual.icon className={cn("w-8 h-8 mb-1.5 drop-shadow-md", visual.color)} />
                    ) : (
                      <Package className="w-8 h-8 mb-1.5 text-slate-400 drop-shadow-md" />
                    )}
                    <span className="text-[11px] font-bold text-slate-200 line-clamp-2 leading-tight">
                      {item.title}
                    </span>
                    <span className="text-[9px] uppercase tracking-wider text-muted-foreground mt-1 px-1.5 py-0.5 rounded bg-white/5 border border-white/5">
                      {item.type.replace('_', ' ')}
                    </span>
                  </div>
                )}

                {isSoldOut && (
                  <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center">
                    <span className="text-xs font-bold text-red-400 tracking-wider uppercase border border-red-500/40 px-2 py-0.5 rounded bg-red-950/70">
                      Épuisé
                    </span>
                  </div>
                )}
              </div>

              {/* Item Info */}
              <div className="space-y-1 mb-3">
                <h3 className="text-xs font-bold text-foreground truncate" title={item.title}>
                  {item.title}
                </h3>
                <p className="text-[11px] text-muted-foreground line-clamp-2 leading-tight">
                  {item.description}
                </p>
              </div>

              {/* Price & Buy Button */}
              <div className="pt-2 border-t border-white/5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                  <span className={cn(
                    "text-xs font-bold tabular-nums",
                    canAfford ? "text-amber-300" : "text-muted-foreground"
                  )}>
                    {item.price.toLocaleString()}
                  </span>
                </div>

                <Button
                  size="sm"
                  variant={isSoldOut ? "ghost" : canAfford ? "default" : "secondary"}
                  disabled={isSoldOut || !canAfford}
                  onClick={() => handleBuy(item)}
                  className={cn(
                    "h-7 text-xs px-2.5 rounded-lg transition-all",
                    !isSoldOut && canAfford && "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-black font-semibold shadow-sm"
                  )}
                >
                  {isSoldOut ? (
                    <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Check className="w-3 h-3" /> Acheté
                    </span>
                  ) : (
                    "Acheter"
                  )}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Joker Card Selector Dialog */}
      <CardSelectorDialog
        open={jokerOpen}
        onOpenChange={setJokerOpen}
        targetRarity={jokerRarity}
        title={jokerTitle}
      />
    </div>
  );
});

MarketplaceView.displayName = 'MarketplaceView';
