import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { MINIGAME_SHOP_CATALOG } from '@/lib/minigameShopCatalog';
import { useUploadCardImage } from '@/hooks/useCards';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Search, Upload, Trash2, Coins, Loader2, ImageIcon, Save, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { isValidMarketPrice, marketItemPrice, MAX_MARKET_PRICE } from '../../../supabase/functions/_shared/challenge/prices';

const TIER_LABELS: Record<number, string> = {
  1: 'Tier 1 · 50-250',
  2: 'Tier 2 · 300-950',
  3: 'Tier 3 · 1 000-3 200',
  4: 'Tier 4 · 3 500-9 500',
  5: 'Tier 5 · 12 000-31 000',
  6: 'Tier 6 · 36 000-60 000',
};

const RARITY_LABELS: Record<string, string> = {
  common: 'Commune',
  rare: 'Rare',
  epic: 'Épique',
  legendary: 'Légendaire',
};

const TYPE_LABELS: Record<string, string> = {
  potion: '🧪 Potion',
  pack: '📦 Booster',
  card_random: '✨ Carte directe',
  joker_pick: '🃏 Joker',
  daily_reset: '⏳ Sablier',
  winstreak_shield: '🛡️ Bouclier',
  bundle: '🎁 Bundle',
};

/**
 * Onglet admin « Catalogue Défi » : liste les 100 articles du marché éphémère
 * et permet d'associer une image personnalisée à chacun (sinon carré noir).
 */
export const MarketCatalogManager = () => {
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<number>(0);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const upload = useUploadCardImage();
  const [priceDrafts, setPriceDrafts] = useState<Record<string,string>>({});
  const { data: prices = {} } = useQuery({
    queryKey: ['challenge-market-prices'],
    queryFn: async () => {
      const {data,error} = await supabase.from('challenge_market_prices').select('item_id,price');
      if(error) throw error;
      return Object.fromEntries((data ?? []).map(row => [row.item_id,row.price])) as Record<string,number>;
    },
  });
  const savePrice = useMutation({
    mutationFn: async ({itemId,price}:{itemId:string;price:number|null}) => {
      if(price !== null && !isValidMarketPrice(price)) throw new Error('Saisissez un prix entier positif ou nul.');
      const {error} = price === null
        ? await supabase.from('challenge_market_prices').delete().eq('item_id',itemId)
        : await supabase.from('challenge_market_prices').upsert({item_id:itemId,price,updated_at:new Date().toISOString()});
      if(error) throw error;
    },
    onSuccess: (_, {itemId}) => {
      setPriceDrafts(previous => { const next={...previous}; delete next[itemId]; return next; });
      void queryClient.invalidateQueries({queryKey:['challenge-market-prices']});
      void queryClient.invalidateQueries({queryKey:['challenge-state']});
      toast.success('Prix enregistré.');
    },
    onError: error => toast.error(error.message),
  });

  const { data: images = {}, isLoading } = useQuery({
    queryKey: ['market-item-images'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('market_item_images')
        .select('item_id, image_url');
      if (error) throw error;
      return Object.fromEntries((data || []).map(r => [r.item_id, r.image_url])) as Record<string, string>;
    },
  });

  const saveImage = useMutation({
    mutationFn: async ({ itemId, url }: { itemId: string; url: string }) => {
      const { error } = await supabase
        .from('market_item_images')
        .upsert({ item_id: itemId, image_url: url, updated_at: new Date().toISOString() });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['market-item-images'] });
      toast.success('Image enregistrée — visible immédiatement dans le marché');
    },
    onError: (e: any) => toast.error(e.message),
  });

  const removeImage = useMutation({
    mutationFn: async (itemId: string) => {
      const { error } = await supabase
        .from('market_item_images')
        .delete()
        .eq('item_id', itemId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['market-item-images'] });
      toast.success('Image supprimée — le carré noir est rétabli');
    },
    onError: (e: any) => toast.error(e.message),
  });

  const handleFile = async (itemId: string, file?: File) => {
    if (!file) return;
    setBusyItemId(itemId);
    try {
      const url = await upload.mutateAsync(file);
      await saveImage.mutateAsync({ itemId, url });
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusyItemId(null);
    }
  };

  const filtered = useMemo(() => MINIGAME_SHOP_CATALOG.filter(it =>
    (tierFilter === 0 || it.tier === tierFilter) &&
    (search === '' || it.title.toLowerCase().includes(search.toLowerCase()))
  ), [search, tierFilter]);

  const configuredCount = Object.keys(images).length;

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg text-foreground">Catalogue Défi — 100 articles du Marché Éphémère</h2>
          <p className="text-xs text-muted-foreground">
            {configuredCount}/100 articles ont une image personnalisée. Sans image, l'article affiche un carré noir avec son nom.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Rechercher un article…"
              className="pl-8 h-9 w-52 bg-card border-border"
            />
          </div>
          <select
            value={tierFilter}
            onChange={e => setTierFilter(Number(e.target.value))}
            className="h-9 rounded-md border border-border bg-card px-2 text-xs text-foreground"
            aria-label="Filtrer par tier"
          >
            <option value={0}>Tous les tiers</option>
            {Object.entries(TIER_LABELS).map(([v, label]) => (
              <option key={v} value={v}>{label}</option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="rounded-2xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-card/80 text-left text-xs text-muted-foreground uppercase tracking-wider">
                  <th className="px-3 py-2.5">Aperçu</th>
                  <th className="px-3 py-2.5">Article</th>
                  <th className="px-3 py-2.5">Tier</th>
                  <th className="px-3 py-2.5">Type</th>
                  <th className="px-3 py-2.5">Rareté</th>
                  <th className="px-3 py-2.5">Prix</th>
                  <th className="px-3 py-2.5 text-right">Image</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(item => {
                  const img = images[item.id];
                  const busy = busyItemId === item.id;
                  return (
                    <tr key={item.id} className="border-t border-border/50 hover:bg-card/40 transition-colors">
                      <td className="px-3 py-2">
                        {img ? (
                          <img src={img} alt={item.title} className="w-12 h-12 rounded-lg object-contain bg-black/60 border border-white/10" />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-black/90 border border-white/10 flex items-center justify-center">
                            <ImageIcon className="w-4 h-4 text-slate-500" />
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <p className="font-semibold text-foreground text-xs leading-tight max-w-[220px]">{item.title}</p>
                        {item.requiresHalloween && (
                          <span className="text-[10px] text-orange-400">🎃 Halloween uniquement</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-xs text-muted-foreground whitespace-nowrap">{TIER_LABELS[item.tier]}</td>
                      <td className="px-3 py-2 text-xs whitespace-nowrap">{TYPE_LABELS[item.type] || item.type}</td>
                      <td className="px-3 py-2 text-xs whitespace-nowrap">{RARITY_LABELS[item.rarity]}</td>
                      <td className="px-3 py-2 text-xs whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <Coins className="w-3 h-3 text-primary" />
                          <Input type="number" min={0} max={MAX_MARKET_PRICE} step={1}
                            aria-label={`Prix de ${item.title}`}
                            className="w-28 h-8 text-xs"
                            value={priceDrafts[item.id] ?? marketItemPrice(item,prices)}
                            onChange={event => setPriceDrafts(previous => ({...previous,[item.id]:event.target.value}))} />
                          <Button size="icon" variant="ghost" className="h-8 w-8" title="Enregistrer le prix"
                            aria-label={`Enregistrer le prix de ${item.title}`}
                            disabled={savePrice.isPending || priceDrafts[item.id] === undefined || priceDrafts[item.id]?.trim() === '' || !isValidMarketPrice(Number(priceDrafts[item.id]))}
                            onClick={() => savePrice.mutate({itemId:item.id,price:Number(priceDrafts[item.id])})}>
                            <Save className="w-4 h-4" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8" title="Rétablir le prix initial"
                            aria-label={`Rétablir le prix de ${item.title}`}
                            disabled={savePrice.isPending || prices[item.id] === undefined}
                            onClick={() => savePrice.mutate({itemId:item.id,price:null})}>
                            <RotateCcw className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center justify-end gap-1.5">
                          <label className={cn("inline-flex", busy && "opacity-50 pointer-events-none")}>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={e => {
                                handleFile(item.id, e.target.files?.[0]);
                                e.target.value = '';
                              }}
                            />
                            <span className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary text-xs font-semibold cursor-pointer transition-colors">
                              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                              {img ? 'Remplacer' : 'Uploader'}
                            </span>
                          </label>
                          {img && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => removeImage.mutate(item.id)}
                              disabled={removeImage.isPending}
                              aria-label={`Supprimer l'image de ${item.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-3 py-8 text-center text-sm text-muted-foreground">
                      Aucun article ne correspond à cette recherche.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
