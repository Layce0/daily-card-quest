import { memo, useState } from 'react';
import { useMinigame } from '@/hooks/useMinigame';
import { ShopCatalogItem } from '@/lib/minigameShopCatalog';
import { Clock, ShoppingBag, Check, Sparkles, Coins, Zap, Package, Shield, Crown, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { CardSelectorDialog } from './CardSelectorDialog';

const RARITY_LABELS = { common: 'Commun', rare: 'Rare', epic: 'Épique', legendary: 'Légendaire' };
const TYPE_LABELS: Record<string, string> = { pack: 'Pack', potion: 'Potion', card_random: 'Carte', joker_pick: 'Joker', daily_reset: 'Recharge', winstreak_shield: 'Bouclier', bundle: 'Bundle' };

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
    <section className="w-full space-y-6" aria-label="Marché Éphémère">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="challenge-eyebrow">PIÈCES DÉFI</p><h1 className="text-3xl font-display">Marché éphémère</h1></div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><Clock className="h-4 w-4" /><span className="text-xs">Renouvellement</span><span className="tabular-nums text-primary font-bold">{countdown}</span></div>
      </header>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {marketItems.map(item => {
          const sold = purchasedSlots.includes(item.id);
          const affordable = coins >= item.price;
          return (
            <article key={item.id} className={cn('challenge-market-item group', sold && 'is-sold')} data-rarity={item.rarity}>
              <div className="flex items-center justify-between gap-1 mb-3"><span className="challenge-rarity" data-rarity={item.rarity}>{RARITY_LABELS[item.rarity]}</span><span className="text-[10px] text-muted-foreground">{TYPE_LABELS[item.type]}</span></div>
              <div className="relative aspect-square bg-challenge-ink rounded-md overflow-hidden flex items-center justify-center">
                {item.imageUrl ? <img src={item.imageUrl} alt={item.title} className="w-full h-full object-contain transition-transform duration-300 motion-safe:group-hover:scale-105" loading="lazy" /> : <div className="flex flex-col items-center gap-3 text-center p-3"><ShoppingBag className="h-8 w-8 text-muted-foreground/50" /><span className="text-xs text-muted-foreground line-clamp-3">{item.title}</span></div>}
                {sold && <div className="absolute inset-0 bg-background/85 flex items-center justify-center gap-1 text-sm"><Check className="h-4 w-4" />Épuisé</div>}
              </div>
              <h2 className="text-sm font-bold leading-snug mt-3 min-h-10 line-clamp-2" title={item.title}>{item.title}</h2>
              <p className="text-[11px] text-muted-foreground line-clamp-2 min-h-8 mt-1 mb-3">{item.description}</p>
              <Button variant={affordable && !sold ? 'default' : 'secondary'} className="w-full px-2" disabled={sold || !affordable} onClick={() => handleBuy(item)} aria-label={`Acheter ${item.title}, ${item.price} pièces`}>
                {sold ? <><Check />Acheté</> : <><Coins />{item.price.toLocaleString('fr-FR')}</>}
              </Button>
            </article>
          );
        })}
      </div>
      <CardSelectorDialog open={jokerOpen} onOpenChange={setJokerOpen} targetRarity={jokerRarity} title={jokerTitle} />
    </section>
  );
});
MarketplaceView.displayName = 'MarketplaceView';
