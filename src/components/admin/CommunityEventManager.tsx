import { useState, useEffect } from 'react';
import { useCommunityEvent, useUpdateCommunityEvent, CommunityEventConfig, CommunityMilestone } from '@/hooks/useCommunityEvent';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Users, Plus, Trash2, Save, Download, Gift, Award, Sparkles } from 'lucide-react';

export const CommunityEventManager = () => {
  const { data: config, isLoading } = useCommunityEvent();
  const updateEvent = useUpdateCommunityEvent();

  const [form, setForm] = useState<CommunityEventConfig>({
    is_active: false,
    name: 'Événement Communautaire',
    description: 'Aidez FLIPZ à grandir ! Chaque téléchargement rapproche la communauté de récompenses exclusives.',
    current_downloads: 0,
    milestones: [],
  });

  useEffect(() => {
    if (config) {
      setForm(config);
    }
  }, [config]);

  const handleSave = async () => {
    try {
      await updateEvent.mutateAsync(form);
      toast.success('Configuration de l\'événement communautaire enregistrée !');
    } catch (err: any) {
      toast.error('Erreur lors de l\'enregistrement : ' + (err.message || 'Erreur inconnue'));
    }
  };

  const addMilestone = () => {
    const nextStep = form.milestones.length > 0 
      ? Math.max(...form.milestones.map(m => m.downloads)) + 1000 
      : 1000;

    const newMilestone: CommunityMilestone = {
      id: crypto.randomUUID(),
      downloads: nextStep,
      title: `Palier ${form.milestones.length + 1}`,
      reward: '1x Booster Spécial offert pour tous',
      icon: '🎁',
      reward_code: '',
    };

    setForm(prev => ({
      ...prev,
      milestones: [...prev.milestones, newMilestone].sort((a, b) => a.downloads - b.downloads),
    }));
  };

  const removeMilestone = (id: string) => {
    setForm(prev => ({
      ...prev,
      milestones: prev.milestones.filter(m => m.id !== id),
    }));
  };

  const updateMilestone = (id: string, updates: Partial<CommunityMilestone>) => {
    setForm(prev => ({
      ...prev,
      milestones: prev.milestones.map(m => (m.id === id ? { ...m, ...updates } : m)),
    }));
  };

  if (isLoading) {
    return <div className="text-muted-foreground p-6">Chargement de l'événement communautaire...</div>;
  }

  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-card/60 backdrop-blur-md">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg">Événement Communautaire & Téléchargements</CardTitle>
                <CardDescription>
                  Fixez le total des téléchargements (Play Store + App Store) et les récompenses à débloquer par palier.
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground font-medium">
                {form.is_active ? 'Événement Actif' : 'Désactivé'}
              </span>
              <Switch
                checked={form.is_active}
                onCheckedChange={(val) => setForm(prev => ({ ...prev, is_active: val }))}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Main Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground">Titre de l'événement</label>
              <Input
                value={form.name}
                onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Ex: Objectif 10K Téléchargements !"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5 text-primary" />
                Compteur global de téléchargements (Play Store + App Store)
              </label>
              <Input
                type="number"
                min={0}
                value={form.current_downloads}
                onChange={(e) => setForm(prev => ({ ...prev, current_downloads: parseInt(e.target.value) || 0 }))}
                className="font-mono text-base font-bold"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-muted-foreground">Description / Consignes</label>
            <Textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Expliquez aux joueurs comment participer..."
            />
          </div>

          {/* Milestones list */}
          <div className="space-y-4 pt-3 border-t border-border/50">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold flex items-center gap-2">
                  <Award className="w-4 h-4 text-primary" />
                  Paliers et Récompenses ({form.milestones.length})
                </h4>
                <p className="text-xs text-muted-foreground">
                  Chaque palier franchi affiche le code ou la récompense aux joueurs.
                </p>
              </div>
              <Button onClick={addMilestone} size="sm" variant="outline" className="gap-1.5">
                <Plus className="w-4 h-4" />
                Ajouter un palier
              </Button>
            </div>

            {form.milestones.length === 0 ? (
              <div className="text-center py-8 border border-dashed rounded-xl border-border/60 text-muted-foreground text-xs">
                Aucun palier configuré. Cliquez sur "Ajouter un palier" pour créer le premier objectif !
              </div>
            ) : (
              <div className="space-y-3">
                {form.milestones.map((m, index) => {
                  const isReached = form.current_downloads >= m.downloads;
                  return (
                    <div
                      key={m.id}
                      className={`p-3.5 rounded-xl border transition-all ${
                        isReached
                          ? 'bg-primary/5 border-primary/30 ring-1 ring-primary/20'
                          : 'bg-muted/20 border-border/60'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                        {/* Emoji / Icon Selector */}
                        <div className="flex items-center gap-2">
                          <Input
                            value={m.icon || '🎁'}
                            onChange={(e) => updateMilestone(m.id, { icon: e.target.value })}
                            className="w-12 text-center text-lg h-9 px-1"
                            title="Icône / Émoji"
                          />
                        </div>

                        {/* Title & Downloads */}
                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2 w-full">
                          <Input
                            placeholder="Nom du palier (ex: 5K Téléchargements)"
                            value={m.title}
                            onChange={(e) => updateMilestone(m.id, { title: e.target.value })}
                            className="h-9 text-xs"
                          />

                          <div className="relative">
                            <Input
                              type="number"
                              min={1}
                              placeholder="Nombre de téléchargements"
                              value={m.downloads}
                              onChange={(e) => updateMilestone(m.id, { downloads: parseInt(e.target.value) || 0 })}
                              className="h-9 text-xs font-mono pl-7"
                            />
                            <Download className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-2.5" />
                          </div>

                          <Input
                            placeholder="Code promo débloqué (optionnel)"
                            value={m.reward_code || ''}
                            onChange={(e) => updateMilestone(m.id, { reward_code: e.target.value.toUpperCase() })}
                            className="h-9 text-xs font-mono uppercase"
                          />
                        </div>

                        {/* Delete Button */}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeMilestone(m.id)}
                          className="text-destructive hover:bg-destructive/10 h-9 w-9 shrink-0"
                          title="Supprimer ce palier"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>

                      {/* Reward text */}
                      <div className="mt-2.5">
                        <Input
                          placeholder="Description de la récompense (ex: 1x Pack Spécial + 500 Pièces pour tout le monde)"
                          value={m.reward}
                          onChange={(e) => updateMilestone(m.id, { reward: e.target.value })}
                          className="h-8 text-xs bg-background/50"
                        />
                      </div>

                      {isReached && (
                        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-primary font-semibold">
                          <Sparkles className="w-3.5 h-3.5" />
                          Palier franchi ! Accessible aux joueurs dans l'application.
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Action button */}
          <div className="flex justify-end pt-4 border-t border-border/50">
            <Button
              onClick={handleSave}
              disabled={updateEvent.isPending}
              className="gap-2 px-6"
            >
              <Save className="w-4 h-4" />
              {updateEvent.isPending ? 'Enregistrement...' : 'Enregistrer la configuration'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
