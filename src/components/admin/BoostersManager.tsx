import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Package, Plus, Trash2, Loader2, Pencil, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useAllCards, useUploadCardImage } from '@/hooks/useCards';
import { useBoosters, useBoosterCards, Booster } from '@/hooks/useBoosters';
import { RARITY_CONFIG, Rarity } from '@/types/card';
import { isRarityColor } from '@/lib/boosterAppearance';

const db = supabase as any;
const parsePercent = (val: string | number): number => {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  if (!val) return 0;
  const cleaned = String(val).replace(',', '.').trim();
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
};

const formatPercent = (val: number): string => {
  const rounded = Math.round(val * 100) / 100;
  return String(rounded).replace('.', ',');
};

const RARITIES: Rarity[] = ['common', 'rare', 'epic', 'legendary'];

const RaritySelect = ({ value, onChange }: { value: Rarity; onChange: (r: Rarity) => void }) => (
  <Select value={value} onValueChange={(v) => onChange(v as Rarity)}>
    <SelectTrigger className="bg-card border-border w-32"><SelectValue /></SelectTrigger>
    <SelectContent>
      {RARITIES.map(r => <SelectItem key={r} value={r}>{RARITY_CONFIG[r].label}</SelectItem>)}
    </SelectContent>
  </Select>
);

const CustomRaritySelect = ({ value, onChange, options, rarityColors }: { value: string; onChange: (v: string) => void; options: string[]; rarityColors?: Record<string, string> }) => {
  const mergedOptions = Array.from(new Set([...options, ...(value ? [value] : [])]));
  return (
    <Select value={value || 'default'} onValueChange={v => onChange(v === 'default' ? '' : v)}>
      <SelectTrigger className="bg-card border-border w-full sm:w-36"><SelectValue placeholder="Rareté spéciale" /></SelectTrigger>
      <SelectContent>
        <SelectItem value="default">Standard</SelectItem>
        {mergedOptions.map(r => (
          <SelectItem key={r} value={r}>
            <span className="inline-flex items-center gap-1.5">
              {rarityColors?.['__icon_' + r] && <span>{rarityColors['__icon_' + r]}</span>}
              <span>{r}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export const BoostersManager = () => {
  const qc = useQueryClient();
  const { data: boosters = [] } = useBoosters();
  const { data: boosterCards = [] } = useBoosterCards();
  const { data: allCards = [] } = useAllCards();
  const upload = useUploadCardImage();

  const [editing, setEditing] = useState<Booster | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [cardBackUrl, setCardBackUrl] = useState<string | null>(null);
  const [cardCount, setCardCount] = useState(5);
  const [isDailyReplacement, setIsDailyReplacement] = useState(false);
  const [dailyCycleHours, setDailyCycleHours] = useState(12);
  const [customRarities, setCustomRarities] = useState<string[]>([]);
  const [rarityColors, setRarityColors] = useState<Record<string, string>>({});
  const [newRarity, setNewRarity] = useState('');
  const [draftDropRates, setDraftDropRates] = useState<Record<string, string>>({});

  // Add existing card
  const [addCardId, setAddCardId] = useState('');
  const [addRarity, setAddRarity] = useState<Rarity>('common');
  const [addCustomRarity, setAddCustomRarity] = useState('');
  const [addDropRate, setAddDropRate] = useState('100');
  // New exclusive card
  const [nc, setNc] = useState({ title: '', description: '', rarity: 'common' as Rarity, customRarity: '', icon: '', dropRate: '100', file: null as File | null });
  const [newCardPreview, setNewCardPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!nc.file) { setNewCardPreview(null); return; }
    const url = URL.createObjectURL(nc.file);
    setNewCardPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [nc.file]);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['boosters'] });
    qc.invalidateQueries({ queryKey: ['booster-cards'] });
    qc.invalidateQueries({ queryKey: ['cards'] });
    qc.invalidateQueries({ queryKey: ['active-daily-booster'] });
    window.dispatchEvent(new CustomEvent('flipz_active_booster_changed'));
  };

  const openEditor = (b: Booster | null) => {
    setEditing(b);
    setName(b?.name ?? '');
    setImageUrl(b?.image_url ?? null);
    setCardBackUrl(b?.card_back_url ?? null);
    setCardCount(b?.card_count ?? 5);
    setIsDailyReplacement(b?.is_daily_replacement ?? false);
    setDailyCycleHours(b?.daily_cycle_hours ?? 12);

    const initialRarities = [...(b?.custom_rarities ?? [])];
    const initialColors = { ...(b?.rarity_colors ?? {}) };
    const bName = (b?.name ?? '').toLowerCase();
    if ((bName.includes('noël') || bName.includes('noel') || bName.includes('christmas')) && !initialRarities.includes('Noël')) {
      initialRarities.push('Noël');
      if (!initialColors['Noël']) initialColors['Noël'] = '#dc2626';
      if (!initialColors['__icon_Noël']) initialColors['__icon_Noël'] = '🎅';
    }

    setCustomRarities(initialRarities);
    setRarityColors(initialColors);
    setNewRarity('');
    setAddCustomRarity('');
    setDraftDropRates({});
    setOpen(true);
  };

  const saveBooster = async () => {
    if (!name.trim()) return toast.error('Donne un nom au booster');
    setBusy(true);
    try {
      // Intégrer les métadonnées dans rarity_colors (évite toute modification du schéma SQL Supabase)
      const mergedRarityColors: Record<string, string> = {
        ...rarityColors,
        __event_replacement: isDailyReplacement ? 'true' : 'false',
        __daily_cycle_hours: String(Math.max(1, dailyCycleHours || 12)),
      };

      // Si activé, désactiver le remplacement sur les autres boosters
      if (isDailyReplacement && boosters.length > 0) {
        for (const other of boosters) {
          if (editing && other.id === editing.id) continue;
          if (other.rarity_colors?.__event_replacement === 'true') {
            const cleanColors = { ...other.rarity_colors, __event_replacement: 'false' };
            await db.from('boosters').update({ rarity_colors: cleanColors }).eq('id', other.id);
          }
        }
      }

      // Payload utilisant UNIQUEMENT les colonnes officielles de la table boosters
      const payload = {
        name: name.trim(),
        image_url: imageUrl,
        card_back_url: cardBackUrl,
        card_count: Math.max(1, Math.min(50, cardCount)),
        custom_rarities: customRarities,
        rarity_colors: mergedRarityColors,
      };

      let targetId = editing?.id;

      if (editing) {
        const { error } = await db.from('boosters').update(payload).eq('id', editing.id);
        if (error) throw error;
        setEditing({
          ...editing,
          ...payload,
          is_daily_replacement: isDailyReplacement,
          daily_cycle_hours: dailyCycleHours,
        });
      } else {
        const { data, error } = await db.from('boosters').insert(payload).select().single();
        if (error) throw error;
        targetId = data.id;
        setEditing({
          ...data,
          is_daily_replacement: isDailyReplacement,
          daily_cycle_hours: dailyCycleHours,
        });
      }

      // Synchroniser avec app_config et localStorage
      if (targetId) {
        const fullBoosterData: Booster = {
          id: targetId,
          name: name.trim(),
          image_url: imageUrl,
          card_back_url: cardBackUrl,
          card_count: Math.max(1, Math.min(50, cardCount)),
          custom_rarities: customRarities,
          rarity_colors: mergedRarityColors,
          is_active: true,
          is_daily_replacement: isDailyReplacement,
          daily_cycle_hours: Math.max(1, dailyCycleHours || 12),
          created_at: editing?.created_at || new Date().toISOString(),
        };

        if (isDailyReplacement) {
          localStorage.setItem('flipz_event_daily_booster', JSON.stringify({
            isDailyReplacement: true,
            booster: fullBoosterData,
            boosterId: targetId,
            dailyCycleHours: Math.max(1, dailyCycleHours || 12),
          }));
        } else {
          localStorage.removeItem('flipz_event_daily_booster');
        }

        try {
          await db.from('app_config').upsert({
            key: 'event_daily_booster',
            value: JSON.stringify({
              boosterId: isDailyReplacement ? targetId : null,
              isDailyReplacement,
              dailyCycleHours: Math.max(1, dailyCycleHours || 12),
            }),
          }, { onConflict: 'key' });
        } catch (e) {}
        window.dispatchEvent(new CustomEvent('flipz_active_booster_changed'));
      }

      toast.success('Booster enregistré');
      refresh();
    } catch (e: any) { 
      toast.error(e.message); 
    } finally { 
      setBusy(false); 
    }
  };

  const deleteBooster = async (b: Booster) => {
    if (!confirm(`Supprimer « ${b.name} » et ses cartes exclusives ?`)) return;
    const { error } = await db.from('boosters').delete().eq('id', b.id);
    if (error) return toast.error(error.message);

    if (b.is_daily_replacement) {
      try {
        await db.from('app_config').upsert({
          key: 'event_daily_booster',
          value: JSON.stringify({ isDailyReplacement: false }),
        }, { onConflict: 'key' });
      } catch {}
      localStorage.removeItem('flipz_event_daily_booster');
    }

    toast.success('Booster supprimé');
    refresh();
  };

  const uploadImage = async (file?: File, target: 'pack' | 'back' = 'pack') => {
    if (!file) return;
    try {
      const url = await upload.mutateAsync(file);
      if (target === 'back') setCardBackUrl(url);
      else setImageUrl(url);
    } catch (e: any) { toast.error(e.message); }
  };

  const selectExistingCard = (id: string) => {
    setAddCardId(id);
    const found = normalCards.find(c => c.id === id);
    if (found) {
      setAddRarity(found.rarity);
    }
  };

  const addExisting = async () => {
    if (!editing || !addCardId) return;
    const { error } = await db.from('booster_cards').insert({ booster_id: editing.id, card_id: addCardId, rarity: addRarity, custom_rarity: addCustomRarity || null, drop_rate: Math.max(0, parsePercent(addDropRate)) });
    if (error) return toast.error(error.message.includes('duplicate') ? 'Carte déjà dans ce booster' : error.message);
    setAddCardId('');
    setAddCustomRarity('');
    setAddDropRate('100');
    refresh();
  };

  const moveRarity = async (i: number, delta: number) => {
    if (!editing) return;
    const next = [...customRarities];
    const j = i + delta;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    const { error } = await db.from('boosters').update({ custom_rarities: next }).eq('id', editing.id);
    if (error) return toast.error(error.message);
    setCustomRarities(next);
    refresh();
  };

  const createExclusive = async () => {
    if (!editing) return;
    if (!nc.title.trim() || !nc.file) return toast.error('Nom et image requis');
    if (!nc.customRarity) return toast.error('Choisis une rareté spéciale');
    setBusy(true);
    try {
      if (nc.icon?.trim()) {
        const iconKey = '__icon_' + nc.customRarity;
        const nextColors = { ...rarityColors, [iconKey]: nc.icon.trim() };
        await db.from('boosters').update({ rarity_colors: nextColors }).eq('id', editing.id);
        setRarityColors(nextColors);
      }
      const url = await upload.mutateAsync(nc.file);
      const { data: card, error } = await db.from('cards').insert({
        title: nc.title.trim(), description: nc.description.trim() || nc.title.trim(),
        image_url: url, rarity: 'common', booster_id: editing.id,
      }).select().single();
      if (error) throw error;
      const { error: e2 } = await db.from('booster_cards').insert({ booster_id: editing.id, card_id: card.id, rarity: 'common', custom_rarity: nc.customRarity, drop_rate: Math.max(0, parsePercent(nc.dropRate)) });
      if (e2) throw e2;
      setNc({ title: '', description: '', rarity: 'common', customRarity: '', icon: '', dropRate: '100', file: null });
      toast.success('Carte exclusive créée');
      refresh();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  const updateRarity = async (id: string, rarity: Rarity) => {
    const { error } = await db.from('booster_cards').update({ rarity }).eq('id', id);
    if (error) return toast.error(error.message);
    refresh();
  };

  const updateCustomRarity = async (id: string, custom_rarity: string) => {
    const { error } = await db.from('booster_cards').update({ custom_rarity: custom_rarity || null }).eq('id', id);
    if (error) return toast.error(error.message);
    refresh();
  };

  const addRarityLabel = async () => {
    const label = newRarity.trim().slice(0, 32);
    if (!editing || !label || customRarities.some(r => r.toLocaleLowerCase() === label.toLocaleLowerCase())) return;
    const next = [...customRarities, label];
    const { error } = await db.from('boosters').update({ custom_rarities: next }).eq('id', editing.id);
    if (error) return toast.error(error.message);
    setCustomRarities(next);
    setNewRarity('');
    refresh();
  };

  const updateRarityColor = async (label: string, color: string) => {
    if (!editing || !isRarityColor(color)) return;
    const next = { ...rarityColors, [label]: color };
    const { error } = await db.from('boosters').update({ rarity_colors: next }).eq('id', editing.id);
    if (error) return toast.error(error.message);
    setRarityColors(next);
    refresh();
  };

  const updateRarityIcon = async (label: string, icon: string) => {
    if (!editing) return;
    const iconKey = '__icon_' + label;
    const next = { ...rarityColors, [iconKey]: icon };
    const { error } = await db.from('boosters').update({ rarity_colors: next }).eq('id', editing.id);
    if (error) return toast.error(error.message);
    setRarityColors(next);
    refresh();
  };

  const removeRarityLabel = async (label: string) => {
    if (!editing) return;
    const next = customRarities.filter(r => r !== label);
    const nextColors = { ...rarityColors };
    delete nextColors[label];
    delete nextColors['__icon_' + label];
    const { error } = await db.from('boosters').update({ custom_rarities: next, rarity_colors: nextColors }).eq('id', editing.id);
    if (error) return toast.error(error.message);
    await db.from('booster_cards').update({ custom_rarity: null }).eq('booster_id', editing.id).eq('custom_rarity', label);
    setCustomRarities(next);
    setRarityColors(nextColors);
    refresh();
  };

  const updateDropRate = async (id: string, drop_rate: number) => {
    const safeRate = Math.max(0, drop_rate);
    const { error } = await db.from('booster_cards').update({ drop_rate: safeRate }).eq('id', id);
    if (error) return toast.error(error.message);
    await qc.invalidateQueries({ queryKey: ['booster-cards'] });
    setDraftDropRates(prev => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    refresh();
  };

  const removeCard = async (bcId: string, cardId: string) => {
    const card = allCards.find(c => c.id === cardId) as any;
    if (card?.booster_id === editing?.id) {
      if (!confirm('Carte exclusive : elle sera supprimée définitivement. Continuer ?')) return;
      const { error } = await db.from('cards').delete().eq('id', cardId);
      if (error) return toast.error(error.message);
    } else {
      const { error } = await db.from('booster_cards').delete().eq('id', bcId);
      if (error) return toast.error(error.message);
    }
    refresh();
  };

  const contents = editing ? boosterCards.filter(bc => bc.booster_id === editing.id) : [];
  const validContents = contents.filter(bc => allCards.some(c => c.id === bc.card_id));
  const totalDropRate = validContents.reduce((sum, bc) => {
    const draft = draftDropRates[bc.id];
    const rate = draft !== undefined ? Math.max(0, parsePercent(draft)) : Number(bc.drop_rate ?? 100);
    return sum + rate;
  }, 0);
  const normalCards = allCards.filter((c: any) => !c.booster_id);

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-lg text-foreground flex items-center gap-2">
          <Package className="w-5 h-5 text-primary" /> Boosters
        </h2>
        <Button size="sm" onClick={() => openEditor(null)}><Plus className="w-4 h-4" /> Créer</Button>
      </div>

      <div className="space-y-2">
        {boosters.map(b => {
          const bCards = boosterCards.filter(bc => bc.booster_id === b.id && allCards.some(c => c.id === bc.card_id));
          const bTotalChance = bCards.reduce((sum, bc) => sum + Number(bc.drop_rate ?? 100), 0);
          return (
            <div key={b.id} className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border">
              {b.image_url ? <img src={b.image_url} alt={b.name} className="w-12 h-12 rounded-lg object-cover" /> : <div className="w-12 h-12 rounded-lg bg-muted" />}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-semibold text-foreground truncate">{b.name}</p>
                  {b.is_daily_replacement && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                      <Sparkles className="w-3 h-3" /> Carte du jour ({b.daily_cycle_hours ?? 12}h)
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {b.card_count} cartes/ouverture • {bCards.length} dans le booster
                  {bCards.length > 0 && ` • Chance totale : ${formatPercent(bTotalChance)}%`}
                </p>
              </div>
              <Button size="icon" variant="ghost" onClick={() => openEditor(b)}><Pencil className="w-4 h-4" /></Button>
              <Button size="icon" variant="ghost" onClick={() => deleteBooster(b)}><Trash2 className="w-4 h-4 text-destructive" /></Button>
            </div>
          );
        })}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? editing.name : 'Nouveau booster'}</DialogTitle></DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1"><Label>Nom</Label><Input value={name} onChange={e => setName(e.target.value)} className="bg-card border-border" /></div>
            <div className="space-y-1">
              <Label>Photo</Label>
              <div className="flex items-center gap-3">
                {imageUrl && <img src={imageUrl} alt="" className="w-16 h-16 rounded-lg object-cover" />}
                <Input type="file" accept="image/*" onChange={e => uploadImage(e.target.files?.[0])} className="bg-card border-border" />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Dos des cartes du booster</Label>
              <div className="flex items-center gap-3">
                {cardBackUrl && <img src={cardBackUrl} alt="Aperçu du dos" className="w-12 h-16 rounded object-cover" />}
                <Input aria-label="Image du dos des cartes" type="file" accept="image/*" onChange={e => uploadImage(e.target.files?.[0], 'back')} className="bg-card border-border min-w-0" />
                {cardBackUrl && <Button size="icon" variant="ghost" aria-label="Retirer le dos personnalisé" onClick={() => setCardBackUrl(null)}><Trash2 className="w-4 h-4" /></Button>}
              </div>
            </div>
            <div className="space-y-1"><Label>Cartes par ouverture</Label><Input type="number" min={1} max={50} value={cardCount} onChange={e => setCardCount(parseInt(e.target.value) || 1)} className="bg-card border-border" /></div>

            {/* Event Card Replacement Setting */}
            <div className="p-3 rounded-xl border border-primary/30 bg-primary/5 space-y-3">
              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  id="isDailyReplacement"
                  checked={isDailyReplacement} 
                  onChange={e => setIsDailyReplacement(e.target.checked)} 
                  className="w-4 h-4 rounded text-primary focus:ring-primary accent-primary cursor-pointer"
                />
                <Label htmlFor="isDailyReplacement" className="font-semibold cursor-pointer text-sm">
                  Remplacer la carte du jour (Événement Spécial / Halloween)
                </Label>
              </div>
              <p className="text-xs text-muted-foreground">
                Si activé, ce booster remplacera la carte mystère quotidienne sur l'écran d'accueil avec une version dédiée.
              </p>
              {isDailyReplacement && (
                <div className="space-y-1 pt-1">
                  <Label className="text-xs font-medium">Intervalle de renouvellement de la carte (en heures)</Label>
                  <div className="flex items-center gap-2">
                    <Input 
                      type="number" 
                      min={1} 
                      max={168} 
                      value={dailyCycleHours} 
                      onChange={e => setDailyCycleHours(parseInt(e.target.value) || 1)} 
                      className="bg-card border-border w-28"
                    />
                    <span className="text-xs text-muted-foreground">heures (ex: 12h = toutes les 12h, 1h = toutes les heures)</span>
                  </div>
                </div>
              )}
            </div>

            <Button onClick={saveBooster} disabled={busy || upload.isPending} className="w-full">
              {busy && <Loader2 className="w-4 h-4 animate-spin" />} Enregistrer
            </Button>
          </div>

          {editing && (
            <div className="space-y-4 pt-4 border-t border-border">
              <div className="space-y-2">
                <Label>Raretés spéciales du booster</Label>
                <div className="flex flex-wrap gap-2">
                  {customRarities.map((r, i) => <div key={r} className="flex items-center gap-1 border border-border bg-muted px-2 py-1 text-sm rounded"><span className="text-xs text-muted-foreground w-4">{i + 1}.</span><Button size="icon" variant="ghost" className="h-6 w-6" aria-label={`Monter ${r}`} disabled={i === 0} onClick={() => moveRarity(i, -1)}>↑</Button><Button size="icon" variant="ghost" className="h-6 w-6" aria-label={`Descendre ${r}`} disabled={i === customRarities.length - 1} onClick={() => moveRarity(i, 1)}>↓</Button><input type="color" aria-label={`Couleur de ${r}`} title={`Couleur de ${r}`} value={isRarityColor(rarityColors[r]) ? rarityColors[r] : '#00a896'} onChange={e => updateRarityColor(r, e.target.value)} className="w-8 h-8 cursor-pointer bg-transparent border-0 p-0" /><input type="text" aria-label={`Icône de ${r}`} title={`Icône de ${r}`} value={rarityColors['__icon_' + r] || ''} onChange={e => updateRarityIcon(r, e.target.value.slice(-2))} placeholder="🎃" className="w-8 h-8 text-center bg-transparent border border-border rounded text-base cursor-pointer" maxLength={2} /><span>{r}</span><Button size="icon" variant="ghost" className="h-6 w-6" aria-label={`Supprimer ${r}`} onClick={() => removeRarityLabel(r)}><Trash2 className="w-3 h-3" /></Button></div>)}
                </div>
                <div className="flex gap-2"><Input aria-label="Nouvelle rareté" placeholder="Nom de la rareté" maxLength={32} value={newRarity} onChange={e => setNewRarity(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addRarityLabel(); } }} /><Button size="icon" aria-label="Ajouter la rareté" onClick={addRarityLabel} disabled={!newRarity.trim()}><Plus className="w-4 h-4" /></Button></div>
                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                  <span className="text-[11px] text-muted-foreground font-medium">Ajout rapide :</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (!customRarities.includes('Noël')) {
                        setCustomRarities([...customRarities, 'Noël']);
                        setRarityColors(prev => ({
                          ...prev,
                          'Noël': '#dc2626',
                          '__icon_Noël': '🎅',
                        }));
                      }
                    }}
                    className="px-2 py-0.5 rounded-full text-xs font-bold bg-red-600/20 text-red-400 border border-red-500/40 hover:bg-red-600/30 transition-colors flex items-center gap-1"
                  >
                    <span>🎅</span> Noël
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!customRarities.includes('Halloween')) {
                        setCustomRarities([...customRarities, 'Halloween']);
                        setRarityColors(prev => ({
                          ...prev,
                          'Halloween': '#f97316',
                          '__icon_Halloween': '🎃',
                        }));
                      }
                    }}
                    className="px-2 py-0.5 rounded-full text-xs font-bold bg-orange-500/20 text-orange-400 border border-orange-500/40 hover:bg-orange-500/30 transition-colors flex items-center gap-1"
                  >
                    <span>🎃</span> Halloween
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!customRarities.includes('Secret')) {
                        setCustomRarities([...customRarities, 'Secret']);
                        setRarityColors(prev => ({
                          ...prev,
                          'Secret': '#8b5cf6',
                          '__icon_Secret': '✨',
                        }));
                      }
                    }}
                    className="px-2 py-0.5 rounded-full text-xs font-bold bg-purple-500/20 text-purple-400 border border-purple-500/40 hover:bg-purple-500/30 transition-colors flex items-center gap-1"
                  >
                    <span>✨</span> Secret
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Label>Contenu du booster</Label>
                {validContents.length > 0 && (
                  <span
                    className={`text-xs font-mono font-semibold px-2.5 py-0.5 rounded-full border ${
                      Math.abs(totalDropRate - 100) <= 0.01
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                    }`}
                  >
                    Chance totale cumulée : {formatPercent(totalDropRate)}%
                  </span>
                )}
              </div>
              <div className="space-y-2">
                {contents.map(bc => {
                  const card: any = allCards.find(c => c.id === bc.card_id);
                  if (!card) return null;
                  return (
                    <div key={bc.id} className="flex flex-wrap items-center gap-2 border-b border-border/50 pb-2">
                      <img src={card.image_url} alt={card.title} className="w-12 h-16 rounded object-cover shrink-0" />
                      <span className="flex-1 min-w-24 text-sm truncate">{card.title}{card.booster_id ? ' ★' : ''}</span>
                      <RaritySelect value={bc.rarity} onChange={r => updateRarity(bc.id, r)} />
                      <CustomRaritySelect options={customRarities} rarityColors={rarityColors} value={bc.custom_rarity ?? ''} onChange={r => updateCustomRarity(bc.id, r)} />
                      <div className="flex items-center gap-1">
                        <Input
                          type="text"
                          inputMode="decimal"
                          value={draftDropRates[bc.id] ?? (bc.drop_rate != null ? String(bc.drop_rate).replace('.', ',') : '100')}
                          onChange={e => setDraftDropRates(prev => ({ ...prev, [bc.id]: e.target.value }))}
                          onBlur={e => {
                            const parsed = Math.max(0, parsePercent(e.target.value));
                            updateDropRate(bc.id, parsed);
                          }}
                          className="bg-card border-border w-20"
                          placeholder="100"
                        />
                        <span className="text-xs text-muted-foreground">%</span>
                      </div>
                      <Button size="icon" variant="ghost" onClick={() => removeCard(bc.id, bc.card_id)}><Trash2 className="w-4 h-4 text-destructive" /></Button>
                    </div>
                  );
                })}
                {contents.length === 0 && <p className="text-xs text-muted-foreground">Aucune carte pour l'instant.</p>}
              </div>

              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Ajouter une carte existante</Label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 max-h-48 overflow-y-auto">
                  {normalCards.map(c => <Button key={c.id} type="button" variant={addCardId === c.id ? 'default' : 'ghost'} className="h-auto flex-col p-1 min-w-0" onClick={() => selectExistingCard(c.id)} title={c.title}><img src={c.image_url} alt={c.title} className="w-full aspect-[3/4] object-cover rounded" /><span className="w-full truncate text-xs">{c.title}</span></Button>)}
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                  <Select value={addCardId} onValueChange={selectExistingCard}>
                    <SelectTrigger className="bg-card border-border flex-1 min-w-28"><SelectValue placeholder="Carte" /></SelectTrigger>
                    <SelectContent>{normalCards.map(c => <SelectItem key={c.id} value={c.id}><span className="inline-flex items-center gap-2"><img src={c.image_url} alt="" className="w-7 h-9 object-cover rounded" />{c.title}</span></SelectItem>)}</SelectContent>
                  </Select>
                  <RaritySelect value={addRarity} onChange={setAddRarity} />
                  <CustomRaritySelect options={customRarities} rarityColors={rarityColors} value={addCustomRarity} onChange={setAddCustomRarity} />
                  <div className="flex items-center gap-1">
                    <Input type="text" inputMode="decimal" placeholder="100" value={addDropRate} onChange={e => setAddDropRate(e.target.value)} className="bg-card border-border w-20" />
                    <span className="text-xs text-muted-foreground">%</span>
                  </div>
                  <Button size="icon" aria-label="Ajouter la carte" disabled={!addCardId} onClick={addExisting}><Plus className="w-4 h-4" /></Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Créer une carte exclusive (★)</Label>
                <Input placeholder="Nom" value={nc.title} onChange={e => setNc({ ...nc, title: e.target.value })} className="bg-card border-border" />
                <Textarea placeholder="Description" value={nc.description} onChange={e => setNc({ ...nc, description: e.target.value })} className="bg-card border-border" />
                {newCardPreview && <img src={newCardPreview} alt="Aperçu de la carte" className="w-20 h-28 object-cover rounded" />}
                <Input type="file" accept="image/*" onChange={e => setNc({ ...nc, file: e.target.files?.[0] ?? null })} className="bg-card border-border" />
                <div className="space-y-2">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Rareté de la carte</Label>
                    <Select 
                      value={nc.customRarity || undefined} 
                      onValueChange={v => {
                        if (v === '__add_noel__') {
                          if (!customRarities.includes('Noël')) {
                            setCustomRarities([...customRarities, 'Noël']);
                            setRarityColors(prev => ({ ...prev, 'Noël': '#dc2626', '__icon_Noël': '🎅' }));
                          }
                          setNc({ ...nc, customRarity: 'Noël', icon: '🎅' });
                          return;
                        }
                        if (v === '__add_halloween__') {
                          if (!customRarities.includes('Halloween')) {
                            setCustomRarities([...customRarities, 'Halloween']);
                            setRarityColors(prev => ({ ...prev, 'Halloween': '#f97316', '__icon_Halloween': '🎃' }));
                          }
                          setNc({ ...nc, customRarity: 'Halloween', icon: '🎃' });
                          return;
                        }
                        const existingIcon = rarityColors['__icon_' + v] || '';
                        setNc({ ...nc, customRarity: v, icon: nc.icon || existingIcon });
                      }}
                    >
                      <SelectTrigger className="bg-card border-border w-full">
                        <SelectValue placeholder="Choisir une rareté (Noël, etc.)" />
                      </SelectTrigger>
                      <SelectContent>
                        {customRarities.map(r => (
                          <SelectItem key={r} value={r}>
                            <span className="inline-flex items-center gap-2">
                              {rarityColors['__icon_' + r] && <span className="text-base">{rarityColors['__icon_' + r]}</span>}
                              <span>{r}</span>
                            </span>
                          </SelectItem>
                        ))}
                        {!customRarities.includes('Noël') && (
                          <SelectItem value="__add_noel__">
                            <span className="inline-flex items-center gap-2 text-red-400 font-semibold">
                              <span>🎅</span>
                              <span>Noël (Ajouter)</span>
                            </span>
                          </SelectItem>
                        )}
                        {!customRarities.includes('Halloween') && (
                          <SelectItem value="__add_halloween__">
                            <span className="inline-flex items-center gap-2 text-orange-400 font-semibold">
                              <span>🎃</span>
                              <span>Halloween (Ajouter)</span>
                            </span>
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5 p-2.5 rounded-lg border border-border/70 bg-card/60">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold flex items-center gap-1.5">
                        <span>Icône / Emoji de la rareté</span>
                        {nc.icon && <span className="text-base">{nc.icon}</span>}
                      </Label>
                      {nc.icon && (
                        <button 
                          type="button" 
                          onClick={() => setNc({ ...nc, icon: '' })}
                          className="text-[10px] text-muted-foreground hover:text-foreground underline"
                        >
                          Effacer
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        placeholder="Ex: 🎃, 👻, 🦇..."
                        value={nc.icon}
                        onChange={e => setNc({ ...nc, icon: e.target.value.slice(-2) })}
                        maxLength={2}
                        className="bg-card border-border w-24 text-center text-lg"
                      />
                      <div className="flex items-center gap-1 flex-wrap">
                        {['🎅', '🎄', '🎁', '❄️', '⛄', '⭐', '🔔', '✨', '🎃', '👻', '🦇', '💀'].map(emoji => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => setNc({ ...nc, icon: emoji })}
                            className="w-7 h-7 flex items-center justify-center rounded hover:bg-muted text-base transition-colors"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Cette petite icône s'affichera à côté du nom de la carte (collection, tirage, détails).
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <div className="flex items-center gap-1">
                    <Input type="text" inputMode="decimal" placeholder="100" value={nc.dropRate} onChange={e => setNc({ ...nc, dropRate: e.target.value })} className="bg-card border-border w-20" />
                    <span className="text-xs text-muted-foreground">%</span>
                  </div>
                </div>
                <Button variant="outline" className="w-full" onClick={createExclusive} disabled={busy}>
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Créer la carte
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};
