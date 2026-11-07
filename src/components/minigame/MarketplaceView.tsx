import { memo, useState } from 'react';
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

const RARITY_LABELS = { common: 'Commun', rare: 'Rare', epic: 'Épique', legendary: 'Légendaire' };
const TYPE_LABELS: Record<string, string> = { pack: 'Pack', potion: 'Potion', card_random: 'Carte', joker_pick: 'Joker', daily_reset: 'Recharge', winstreak_shield: 'Bouclier', bundle: 'Bundle' };

export const MarketplaceView = memo(() => {
  const { coins, marketItems, purchasedSlots, buyMarketItem, countdown } = useMinigame();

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
    try { const result = await buyMarketItem(item, ids); setPrize(result); toast.success(`${item.title} obtenu !`); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Achat impossible.'); }
    finally { setBusy(null); }
  };
  const choose = (item: ShopCatalogItem, ids: string[]) => {
    const rarities = (item.reward.jokers || []).flatMap(joker => Array(joker.count).fill(joker.rarity));
    if (ids.length >= rarities.length) { setPendingItem(null); setJokerOpen(false); void purchase(item, ids); return; }
    setPendingItem(item); setSelection(ids); setJokerRarity(rarities[ids.length]); setJokerTitle(`${item.title} · ${ids.length + 1}/${rarities.length}`); setJokerOpen(true);
  };
  const handleBuy = (item: ShopCatalogItem) => {
    if (item.reward.jokers?.length) choose(item, []);
    else void purchase(item);
  };

  return (
    <section className="w-full space-y-6" aria-label="Marché Éphémère">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="challenge-eyebrow">PIÈCES DÉFI</p><h1 className="text-3xl font-display">Marché éphémère</h1></div>
        <div className="flex items-center gap-3"><span className="challenge-wallet"><ChallengeCoin className="h-7 w-7" />{coins.toLocaleString('fr-FR')}</span><span className="flex items-center gap-1 text-xs text-muted-foreground"><Clock className="h-3.5 w-3.5" /><span className="tabular-nums text-foreground font-bold">{countdown}</span></span></div>
      </header>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {marketItems.map(item => {
          const sold = purchasedSlots.includes(item.id);
          const affordable = coins >= item.price;
          const ItemIcon = item.type === 'potion' ? Zap : item.type === 'pack' ? Package : item.type === 'winstreak_shield' ? Shield : item.type === 'joker_pick' ? Crown : item.type === 'daily_reset' ? RefreshCw : Sparkles;
          return (
            <article key={item.id} className={cn('challenge-market-item group', sold && 'is-sold', !sold && !affordable && 'is-poor')} data-rarity={item.rarity}>
              <div className="flex items-center justify-between gap-1 mb-3"><span className="challenge-rarity" data-rarity={item.rarity}>{RARITY_LABELS[item.rarity]}</span><span className="text-[10px] text-muted-foreground">{TYPE_LABELS[item.type]}</span></div>
              <div className="relative aspect-square bg-challenge-ink rounded-md overflow-hidden flex items-center justify-center">
                {item.imageUrl ? <img src={item.imageUrl} alt={item.title} className="w-full h-full object-contain transition-transform duration-300 motion-safe:group-hover:scale-105" loading="lazy" /> : <div className="flex flex-col items-center gap-3 text-center p-3"><ItemIcon className="h-8 w-8 text-muted-foreground/50" /><span className="text-xs text-muted-foreground line-clamp-3">{item.title}</span></div>}
                {sold && <div className="absolute inset-0 bg-background/85 flex items-center justify-center gap-1 text-sm"><Check className="h-4 w-4" />Épuisé</div>}
              </div>
              <h2 className="text-sm font-bold leading-snug mt-3 truncate" title={item.title}>{item.title}</h2>
              <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5 mb-3" title={item.description}>{item.description}</p>
              <Button variant={affordable && !sold ? 'default' : 'secondary'} className="w-full px-2" disabled={!!busy || sold || !affordable} onClick={() => handleBuy(item)} aria-label={`Acheter ${item.title}, ${item.price} pièces`}>
                {sold ? <><Check />Acheté</> : <><ChallengeCoin className="h-5 w-5" />{item.price.toLocaleString('fr-FR')}</>}
              </Button>
            </article>
          );
        })}
      </div>
      <CardSelectorDialog key={selection.length} open={jokerOpen} onOpenChange={setJokerOpen} targetRarity={jokerRarity} title={jokerTitle} onCardSelected={card => { if (pendingItem) choose(pendingItem, [...selection, card.id]); }} />
      <ChallengeRewardDialog result={prize} onClose={() => setPrize(null)} />
    </section>
  );
});
MarketplaceView.displayName = 'MarketplaceView';
