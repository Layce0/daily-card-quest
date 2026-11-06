import { useState } from 'react';
import { useEvents, GameEvent, getDefaultHalloweenEvent, getDefaultChristmasEvent } from '@/hooks/useEvents';
import { useBoosters, Booster } from '@/hooks/useBoosters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Sparkles, Calendar, Plus, Trash2, Pencil, Package, CheckCircle2, Clock, Flame, AlertCircle, Gift } from 'lucide-react';
import { toast } from 'sonner';
import { CommunityEventManager } from './CommunityEventManager';

export const EventsManager = () => {
  const { events, isLoading, toggleEventActive, saveEvent, deleteEvent } = useEvents();
  const { data: boosters = [] } = useBoosters();

  // Dialogue de création / édition
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<GameEvent | null>(null);

  // Formulaire d'événement
  const [formData, setFormData] = useState<{
    id?: string;
    name: string;
    description: string;
    type: 'halloween' | 'christmas' | 'booster_drop' | 'bonus_rates' | 'special';
    is_active: boolean;
    booster_id: string;
    daily_cycle_hours: number;
    start_at: string;
    end_at: string;
  }>({
    name: '',
    description: '',
    type: 'booster_drop',
    is_active: false,
    booster_id: '',
    daily_cycle_hours: 12,
    start_at: '',
    end_at: '',
  });

  // Trouver les événements thématiques (avec fallback par défaut garanti)
  const defaultChristmas = getDefaultChristmasEvent(boosters);
  const defaultHalloween = getDefaultHalloweenEvent(boosters);
  const christmasEvent = events.find(e => e.type === 'christmas' || e.id === 'event-christmas-main') || defaultChristmas;
  const halloweenEvent = events.find(e => e.type === 'halloween' || e.id === 'event-halloween-main') || defaultHalloween;
  const otherEvents = events.filter(e => e.id !== halloweenEvent?.id && e.id !== christmasEvent?.id && e.type !== 'halloween' && e.type !== 'christmas');

  // State local pour la configuration rapide de Noël
  const [xmasBoosterId, setXmasBoosterId] = useState<string>(
    christmasEvent?.booster_id || 
    boosters.find(b => 
      b.name.toLowerCase().includes('noël') || 
      b.name.toLowerCase().includes('noel') || 
      b.name.toLowerCase().includes('christmas')
    )?.id || 
    boosters[0]?.id || 
    ''
  );
  const [xmasCycleHours, setXmasCycleHours] = useState<number>(christmasEvent?.daily_cycle_hours || 12);

  // State local pour la configuration rapide de Halloween
  const [hwBoosterId, setHwBoosterId] = useState<string>(
    halloweenEvent?.booster_id || 
    boosters.find(b => b.name.toLowerCase().includes('halloween'))?.id || 
    boosters[0]?.id || 
    ''
  );
  const [hwCycleHours, setHwCycleHours] = useState<number>(halloweenEvent?.daily_cycle_hours || 12);

  // Ouvrir modal pour créer
  const handleOpenCreate = () => {
    setEditingEvent(null);
    setFormData({
      name: '',
      description: '',
      type: 'booster_drop',
      is_active: false,
      booster_id: boosters[0]?.id || '',
      daily_cycle_hours: 12,
      start_at: '',
      end_at: '',
    });
    setModalOpen(true);
  };

  // Ouvrir modal pour éditer
  const handleOpenEdit = (evt: GameEvent) => {
    setEditingEvent(evt);
    setFormData({
      id: evt.id,
      name: evt.name,
      description: evt.description,
      type: evt.type,
      is_active: evt.is_active,
      booster_id: evt.booster_id || '',
      daily_cycle_hours: evt.daily_cycle_hours || 12,
      start_at: evt.start_at || '',
      end_at: evt.end_at || '',
    });
    setModalOpen(true);
  };

  // Sauvegarder dans le modal
  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error("Veuillez renseigner un titre pour l'événement");
      return;
    }

    const eventToSave: GameEvent = {
      id: editingEvent ? editingEvent.id : `event-${Date.now()}`,
      name: formData.name.trim(),
      description: formData.description.trim(),
      type: formData.type,
      is_active: formData.is_active,
      booster_id: formData.booster_id || null,
      daily_cycle_hours: Math.max(1, Number(formData.daily_cycle_hours) || 12),
      start_at: formData.start_at || null,
      end_at: formData.end_at || null,
      theme: formData.type === 'halloween' ? 'halloween' : formData.type === 'christmas' ? 'christmas' : undefined,
    };

    try {
      await saveEvent.mutateAsync(eventToSave);
      toast.success(editingEvent ? "Événement modifié !" : "Événement créé avec succès !");
      setModalOpen(false);
    } catch (err) {
      toast.error("Erreur lors de l'enregistrement de l'événement");
    }
  };

  // Basculer l'événement Noël
  const handleToggleChristmas = async (active: boolean) => {
    if (!christmasEvent) return;
    try {
      const targetBoosterId = xmasBoosterId || christmasEvent.booster_id || boosters[0]?.id;
      if (active && halloweenEvent && halloweenEvent.is_active) {
        await saveEvent.mutateAsync({ ...halloweenEvent, is_active: false });
      }

      const updatedXmasEvent: GameEvent = {
        ...christmasEvent,
        is_active: active,
        booster_id: targetBoosterId,
        daily_cycle_hours: xmasCycleHours,
        theme: 'christmas',
      };

      await saveEvent.mutateAsync(updatedXmasEvent);
      if (active) {
        toast.success("🎄 Événement de Noël ACTIVÉ ! Chutes de neige, thème féerique et Calendrier de l'Avent en ligne.");
      } else {
        toast.info("Événement de Noël désactivé. Retour au tirage quotidien standard.");
      }
    } catch (err) {
      toast.error("Erreur lors de la mise à jour de l'événement de Noël");
    }
  };

  // Enregistrer les réglages spécifiques du booster / cycle pour Noël
  const handleSaveChristmasSettings = async () => {
    if (!christmasEvent) return;
    try {
      const updatedXmasEvent: GameEvent = {
        ...christmasEvent,
        booster_id: xmasBoosterId,
        daily_cycle_hours: xmasCycleHours,
      };
      await saveEvent.mutateAsync(updatedXmasEvent);
      toast.success("Configuration de Noël enregistrée !");
    } catch (err) {
      toast.error("Erreur d'enregistrement");
    }
  };

  // Basculer l'événement Halloween
  const handleToggleHalloween = async (active: boolean) => {
    if (!halloweenEvent) return;
    try {
      if (active && christmasEvent && christmasEvent.is_active) {
        await saveEvent.mutateAsync({ ...christmasEvent, is_active: false });
      }

      // Déterminer le booster ID à utiliser
      const targetBoosterId = hwBoosterId || halloweenEvent.booster_id || boosters[0]?.id;
      const updatedHwEvent: GameEvent = {
        ...halloweenEvent,
        is_active: active,
        booster_id: targetBoosterId,
        daily_cycle_hours: hwCycleHours,
      };

      await saveEvent.mutateAsync(updatedHwEvent);
      if (active) {
        toast.success("🎃 Événement Halloween ACTIVÉ ! Le booster et le thème sont en ligne.");
      } else {
        toast.info("Événement Halloween désactivé. Retour au tirage quotidien standard.");
      }
    } catch (err) {
      toast.error("Erreur lors du changement d'état de l'événement Halloween");
    }
  };

  // Enregistrer les réglages spécifiques du booster / cycle pour Halloween
  const handleSaveHalloweenSettings = async () => {
    if (!halloweenEvent) return;
    try {
      const updatedHwEvent: GameEvent = {
        ...halloweenEvent,
        booster_id: hwBoosterId,
        daily_cycle_hours: hwCycleHours,
      };
      await saveEvent.mutateAsync(updatedHwEvent);
      toast.success("Configuration Halloween enregistrée !");
    } catch (err) {
      toast.error("Erreur d'enregistrement");
    }
  };

  // Basculer un autre événement
  const handleToggleOther = async (evt: GameEvent, active: boolean) => {
    try {
      await toggleEventActive.mutateAsync({ eventId: evt.id, isActive: active });
      toast.success(`Événement "${evt.name}" ${active ? 'activé' : 'désactivé'}`);
    } catch (err) {
      toast.error("Erreur de mise à jour");
    }
  };

  // Supprimer un événement
  const handleDeleteOther = async (evt: GameEvent) => {
    if (!confirm(`Supprimer définitivement l'événement "${evt.name}" ?`)) return;
    try {
      await deleteEvent.mutateAsync(evt.id);
      toast.success("Événement supprimé");
    } catch (err) {
      toast.error("Erreur lors de la suppression");
    }
  };

  const selectedBoosterInfo = boosters.find(b => b.id === (hwBoosterId || halloweenEvent?.booster_id));
  const selectedXmasBoosterInfo = boosters.find(b => b.id === (xmasBoosterId || christmasEvent?.booster_id));

  return (
    <div className="space-y-6">
      {/* Top Banner / Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-card/60 border border-border p-5 rounded-2xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-orange-400" />
            </div>
            <div>
              <h2 className="font-display text-lg text-foreground flex items-center gap-2">
                Gestion des Événements
              </h2>
              <p className="text-xs text-muted-foreground">
                Activez, désactivez ou programmez des événements spéciaux pour tous les joueurs.
              </p>
            </div>
          </div>
        </div>
        <Button 
          onClick={handleOpenCreate} 
          variant="default"
          className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold gap-2 shadow-lg shrink-0"
        >
          <Plus className="w-4 h-4" />
          Créer un événement
        </Button>
      </div>

      {/* Hero Card : Événement Noël (FLIPZMAS) */}
      {christmasEvent && (
        <div className={`relative overflow-hidden rounded-2xl border-2 transition-all duration-300 p-6 ${
          christmasEvent.is_active 
            ? 'border-red-500/70 bg-gradient-to-br from-red-950/40 via-card to-emerald-950/30 shadow-[0_0_35px_rgba(220,38,38,0.25)]' 
            : 'border-border/60 bg-card/40 opacity-90'
        }`}>
          {/* Subtle background glow */}
          {christmasEvent.is_active && (
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-red-500/15 rounded-full blur-3xl pointer-events-none" />
          )}

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Infos Principales */}
            <div className="space-y-3 max-w-xl">
              <div className="flex items-center flex-wrap gap-2.5">
                <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-red-500/20 text-red-400 border border-red-500/40 flex items-center gap-1.5 shadow-sm">
                  <Gift className="w-3.5 h-3.5 text-red-400" />
                  Événement Spécial Noël (FLIPZMAS)
                </span>
                {christmasEvent.is_active ? (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    En direct (Actif)
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-muted text-muted-foreground border border-border">
                    Inactif (Désactivé)
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  🎁 Calendrier de l'Avent 25j
                </span>
              </div>

              <div>
                <h3 className="text-xl font-display text-foreground flex items-center gap-2">
                  🎄 {christmasEvent.name}
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
                  {christmasEvent.description}
                </p>
              </div>

              {/* Status details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-background/50 border border-border/60">
                  <Package className="w-4 h-4 text-red-400 shrink-0" />
                  <div className="truncate">
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold">Booster Accueil</span>
                    <span className="font-semibold text-foreground truncate block">
                      {selectedXmasBoosterInfo?.name || "Aucun booster lié"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-background/50 border border-border/60">
                  <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold">Cycle de recharge</span>
                    <span className="font-semibold text-foreground">
                      Toutes les {xmasCycleHours} heures
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Interrupteur & Configuration */}
            <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-4 p-4 rounded-xl bg-background/40 border border-border/80">
              <div className="flex items-center gap-3">
                <Label htmlFor="toggle-christmas" className="text-sm font-bold cursor-pointer select-none">
                  {christmasEvent.is_active ? 'Événement Actif' : 'Activer Noël'}
                </Label>
                <Switch
                  id="toggle-christmas"
                  checked={christmasEvent.is_active}
                  onCheckedChange={handleToggleChristmas}
                  className="data-[state=checked]:bg-red-600"
                />
              </div>

              {/* Configuration rapide */}
              <div className="w-full space-y-3 pt-2 border-t border-border/40">
                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground font-semibold">Changer le booster de Noël</Label>
                  <Select
                    value={xmasBoosterId || christmasEvent.booster_id || ''}
                    onValueChange={(val) => {
                      setXmasBoosterId(val);
                    }}
                  >
                    <SelectTrigger className="w-full h-8 text-xs bg-background border-border">
                      <SelectValue placeholder="Sélectionner un booster" />
                    </SelectTrigger>
                    <SelectContent>
                      {boosters.map(b => (
                        <SelectItem key={b.id} value={b.id} className="text-xs">
                          {b.name} ({b.card_count} cartes)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <Label className="text-[11px] text-muted-foreground font-semibold">Temps de recharge (heures)</Label>
                    <span className="text-xs font-bold text-red-400">{xmasCycleHours}h</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[1, 6, 12, 24].map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setXmasCycleHours(h)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                          xmasCycleHours === h
                            ? 'bg-red-600 text-white shadow-md'
                            : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                        }`}
                      >
                        {h}h
                      </button>
                    ))}
                    <Input
                      type="number"
                      min={1}
                      max={168}
                      value={xmasCycleHours}
                      onChange={(e) => setXmasCycleHours(Math.max(1, parseInt(e.target.value) || 12))}
                      className="h-7 w-16 text-xs text-center ml-auto bg-background border-border"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleSaveChristmasSettings}
                    className="flex-1 text-xs font-semibold hover:border-red-500/50"
                  >
                    Appliquer
                  </Button>
                  {christmasEvent.is_active && (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleToggleChristmas(false)}
                      className="text-xs font-semibold shrink-0"
                    >
                      Désactiver l'événement
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hero Card : Événement Halloween */}
      {halloweenEvent && (
        <div className={`relative overflow-hidden rounded-2xl border-2 transition-all duration-300 p-6 ${
          halloweenEvent.is_active 
            ? 'border-orange-500/60 bg-gradient-to-br from-orange-950/30 via-card to-purple-950/20 shadow-[0_0_35px_rgba(249,115,22,0.15)]' 
            : 'border-border/60 bg-card/40 opacity-90'
        }`}>
          {/* Subtle background glow */}
          {halloweenEvent.is_active && (
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />
          )}

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Infos Principales */}
            <div className="space-y-3 max-w-xl">
              <div className="flex items-center flex-wrap gap-2.5">
                <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-orange-500/20 text-orange-400 border border-orange-500/40 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-orange-400 fill-orange-400" />
                  Événement Spécial Halloween
                </span>
                {halloweenEvent.is_active ? (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    En direct (Actif)
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-muted text-muted-foreground border border-border">
                    Inactif (Désactivé)
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-xl font-display text-foreground flex items-center gap-2">
                  🎃 {halloweenEvent.name}
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
                  {halloweenEvent.description}
                </p>
              </div>

              {/* Status details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-background/50 border border-border/60">
                  <Package className="w-4 h-4 text-orange-400 shrink-0" />
                  <div className="truncate">
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold">Booster Accueil</span>
                    <span className="font-semibold text-foreground truncate block">
                      {selectedBoosterInfo?.name || "Aucun booster lié"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-background/50 border border-border/60">
                  <Clock className="w-4 h-4 text-purple-400 shrink-0" />
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold">Cycle de recharge</span>
                    <span className="font-semibold text-foreground">
                      Toutes les {hwCycleHours} heures
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Interrupteur & Configuration */}
            <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-4 p-4 rounded-xl bg-background/40 border border-border/80">
              <div className="flex items-center gap-3">
                <Label htmlFor="toggle-halloween" className="text-sm font-bold cursor-pointer select-none">
                  {halloweenEvent.is_active ? 'Événement Actif' : 'Activer Halloween'}
                </Label>
                <Switch
                  id="toggle-halloween"
                  checked={halloweenEvent.is_active}
                  onCheckedChange={handleToggleHalloween}
                  className="data-[state=checked]:bg-orange-500"
                />
              </div>

              {/* Configuration rapide */}
              <div className="w-full space-y-3 pt-2 border-t border-border/40">
                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground font-semibold">Changer le booster quotidien</Label>
                  <Select
                    value={hwBoosterId || halloweenEvent.booster_id || ''}
                    onValueChange={(val) => {
                      setHwBoosterId(val);
                    }}
                  >
                    <SelectTrigger className="w-full h-8 text-xs bg-background border-border">
                      <SelectValue placeholder="Sélectionner un booster" />
                    </SelectTrigger>
                    <SelectContent>
                      {boosters.map(b => (
                        <SelectItem key={b.id} value={b.id} className="text-xs">
                          {b.name} ({b.card_count} cartes)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <Label className="text-[11px] text-muted-foreground font-semibold">Temps de recharge (heures)</Label>
                    <span className="text-xs font-bold text-primary">{hwCycleHours}h</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[1, 6, 12, 24].map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setHwCycleHours(h)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                          hwCycleHours === h
                            ? 'bg-orange-500 text-white shadow-md'
                            : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                        }`}
                      >
                        {h}h
                      </button>
                    ))}
                    <Input
                      type="number"
                      min={1}
                      max={168}
                      value={hwCycleHours}
                      onChange={(e) => setHwCycleHours(Math.max(1, parseInt(e.target.value) || 12))}
                      className="h-7 w-16 text-xs text-center ml-auto bg-background border-border"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleSaveHalloweenSettings}
                    className="flex-1 text-xs font-semibold hover:border-orange-500/50"
                  >
                    Appliquer
                  </Button>
                  {halloweenEvent.is_active && (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleToggleHalloween(false)}
                      className="text-xs font-semibold shrink-0"
                    >
                      Désactiver l'événement
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Section Événement Communautaire & Téléchargements */}
      <CommunityEventManager />

      {/* Autres Événements */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base text-foreground flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            Autres Événements ({otherEvents.length})
          </h3>
        </div>

        {otherEvents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center bg-card/20">
            <p className="text-sm text-muted-foreground">
              Aucun autre événement créé. Cliquez sur <span className="font-semibold text-foreground">"Créer un événement"</span> pour ajouter un drop spécial, des boosts ou une fête saisonnière.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {otherEvents.map((evt) => {
              const bInfo = boosters.find(b => b.id === evt.booster_id);
              return (
                <div
                  key={evt.id}
                  className={`rounded-2xl border transition-all p-5 flex flex-col justify-between gap-4 ${
                    evt.is_active
                      ? 'border-primary/50 bg-primary/5 shadow-md'
                      : 'border-border bg-card/40'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-muted text-muted-foreground border border-border">
                        {evt.type === 'booster_drop' ? 'Booster Quotidien' : evt.type === 'bonus_rates' ? 'Taux de Drop' : 'Spécial'}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-semibold ${evt.is_active ? 'text-emerald-400' : 'text-muted-foreground'}`}>
                          {evt.is_active ? 'Actif' : 'Inactif'}
                        </span>
                        <Switch
                          checked={evt.is_active}
                          onCheckedChange={(val) => handleToggleOther(evt, val)}
                        />
                      </div>
                    </div>

                    <h4 className="font-display text-base text-foreground font-bold">
                      {evt.name}
                    </h4>
                    {evt.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {evt.description}
                      </p>
                    )}

                    {bInfo && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1">
                        <Package className="w-3.5 h-3.5 text-primary" />
                        <span>Booster: <strong className="text-foreground">{bInfo.name}</strong> ({evt.daily_cycle_hours || 12}h)</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/40">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleOpenEdit(evt)}
                      className="text-xs gap-1.5 hover:text-primary"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Modifier
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteOther(evt)}
                      className="text-xs gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Supprimer
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Créer / Modifier Événement */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingEvent ? "Modifier l'événement" : "Créer un nouvel événement"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveModal} className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label htmlFor="evt-name">Nom de l'événement *</Label>
              <Input
                id="evt-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ex: Noël Féérique, Weekend Drop x2..."
                required
                className="bg-card border-border"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="evt-desc">Description</Label>
              <Textarea
                id="evt-desc"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Description de l'événement pour les joueurs..."
                className="bg-card border-border min-h-20"
              />
            </div>

            <div className="space-y-2">
              <Label>Type d'événement</Label>
              <Select
                value={formData.type}
                onValueChange={(val: any) => setFormData({ ...formData, type: val })}
              >
                <SelectTrigger className="bg-card border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="christmas">Événement Noël (FLIPZMAS)</SelectItem>
                  <SelectItem value="halloween">Événement Halloween</SelectItem>
                  <SelectItem value="booster_drop">Remplacement Quotidien (Booster sur l'accueil)</SelectItem>
                  <SelectItem value="bonus_rates">Taux de Drop Boostés</SelectItem>
                  <SelectItem value="special">Événement Thématique Spécial</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {formData.type === 'booster_drop' && (
              <>
                <div className="space-y-2">
                  <Label>Booster associé</Label>
                  <Select
                    value={formData.booster_id}
                    onValueChange={(val) => setFormData({ ...formData, booster_id: val })}
                  >
                    <SelectTrigger className="bg-card border-border">
                      <SelectValue placeholder="Choisir un booster" />
                    </SelectTrigger>
                    <SelectContent>
                      {boosters.map(b => (
                        <SelectItem key={b.id} value={b.id}>
                          {b.name} ({b.card_count} cartes)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="evt-cycle">Temps de recharge (heures)</Label>
                  <Input
                    id="evt-cycle"
                    type="number"
                    min={1}
                    max={168}
                    value={formData.daily_cycle_hours}
                    onChange={(e) => setFormData({ ...formData, daily_cycle_hours: parseInt(e.target.value) || 12 })}
                    className="bg-card border-border"
                  />
                </div>
              </>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label htmlFor="evt-start">Date de début (optionnel)</Label>
                <Input
                  id="evt-start"
                  type="date"
                  value={formData.start_at}
                  onChange={(e) => setFormData({ ...formData, start_at: e.target.value })}
                  className="bg-card border-border"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="evt-end">Date de fin (optionnel)</Label>
                <Input
                  id="evt-end"
                  type="date"
                  value={formData.end_at}
                  onChange={(e) => setFormData({ ...formData, end_at: e.target.value })}
                  className="bg-card border-border"
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-card border border-border">
              <div className="space-y-0.5">
                <Label htmlFor="evt-active" className="text-sm font-semibold cursor-pointer">
                  Activer immédiatement
                </Label>
                <p className="text-xs text-muted-foreground">
                  L'événement sera mis en ligne dès sa validation
                </p>
              </div>
              <Switch
                id="evt-active"
                checked={formData.is_active}
                onCheckedChange={(val) => setFormData({ ...formData, is_active: val })}
              />
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" variant="default" className="font-semibold">
                {editingEvent ? "Enregistrer les modifications" : "Créer l'événement"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
