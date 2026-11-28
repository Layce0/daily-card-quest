import { useState, useEffect } from 'react';
import { useFeatureFlags, useUpdateFeatureFlags } from '@/hooks/useFeatureFlags';
import { isChristmasEventActive, setChristmasEventActive } from '@/hooks/useAdventCalendar';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Store, Users, Gift, Sparkles, AlertTriangle, CheckCircle2, 
  Calendar, Clock, ShieldCheck, Loader2, RefreshCw 
} from 'lucide-react';
import { toast } from 'sonner';

export const FeaturesManager = () => {
  const { flags, isLoading, refetch } = useFeatureFlags();
  const updateFlags = useUpdateFeatureFlags();
  const [localFlags, setLocalFlags] = useState(flags);
  const [xmasTestActive, setXmasTestActive] = useState<boolean>(() => {
    try {
      return localStorage.getItem('flipz_christmas_active') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    setLocalFlags(flags);
  }, [flags]);

  const handleToggle = async (key: 'marketplace' | 'p2p_trade' | 'referral', value: boolean) => {
    setLocalFlags(prev => ({ ...prev, [key]: value }));
    try {
      await updateFlags.mutateAsync({ [key]: value });
    } catch {
      // Revert in case of error
      setLocalFlags(flags);
    }
  };

  const handleToggleXmasTest = (val: boolean) => {
    setXmasTestActive(val);
    setChristmasEventActive(val);
    toast.success(val ? "🎄 Mode Noël forcé (Test local)" : "Mode Noël désactivé localement");
  };

  const now = new Date();
  const isDecemberOrLater = (now.getMonth() === 11 && now.getDate() >= 1) || (now.getMonth() === 0 && now.getDate() <= 6);
  const isXmasCurrentlyLive = isChristmasEventActive();

  return (
    <div className="space-y-6">
      {/* Header banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-card via-card/80 to-card/50 border border-border shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-bold text-foreground">Gestion des Fonctionnalités & Échanges</h2>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Activez ou désactivez instantanément les fonctionnalités publiques du jeu. Les modifications s'appliquent en temps réel pour tous les joueurs.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isLoading || updateFlags.isPending}
            className="gap-2 shrink-0 border-border"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Actualiser
          </Button>
        </div>
      </div>

      {/* Grid of feature toggles */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Marketplace */}
        <Card className="border-border bg-card/70 hover:bg-card/90 transition-all shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
                  <Store className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    Marketplace (Hôtel des ventes)
                    <Badge variant={localFlags.marketplace ? 'default' : 'secondary'} className={localFlags.marketplace ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-rose-500/20 text-rose-300 border-rose-500/30'}>
                      {localFlags.marketplace ? 'Actif' : 'Désactivé'}
                    </Badge>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Achats et ventes de cartes entre joueurs sur la place de marché
                  </CardDescription>
                </div>
              </div>
              <Switch
                checked={localFlags.marketplace}
                onCheckedChange={(val) => handleToggle('marketplace', val)}
                disabled={updateFlags.isPending}
              />
            </div>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground border-t border-border/50 mt-2 pt-3 flex items-center justify-between">
            <span>Onglet Marketplace dans les Échanges de la Boutique</span>
            <span className="font-mono text-[11px]">{localFlags.marketplace ? 'Visible' : 'Masqué pour maintenance'}</span>
          </CardContent>
        </Card>

        {/* Player to Player (P2P Trade) */}
        <Card className="border-border bg-card/70 hover:bg-card/90 transition-all shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    Échanges Joueur à Joueur (P2P)
                    <Badge variant={localFlags.p2p_trade ? 'default' : 'secondary'} className={localFlags.p2p_trade ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-rose-500/20 text-rose-300 border-rose-500/30'}>
                      {localFlags.p2p_trade ? 'Actif' : 'Désactivé'}
                    </Badge>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Salons d'échange direct de cartes en direct via codes de salon
                  </CardDescription>
                </div>
              </div>
              <Switch
                checked={localFlags.p2p_trade}
                onCheckedChange={(val) => handleToggle('p2p_trade', val)}
                disabled={updateFlags.isPending}
              />
            </div>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground border-t border-border/50 mt-2 pt-3 flex items-center justify-between">
            <span>Salons P2P dans la boîte d'échanges</span>
            <span className="font-mono text-[11px]">{localFlags.p2p_trade ? 'Accessible' : 'Désactivé pour maintenance'}</span>
          </CardContent>
        </Card>

        {/* Parrainage (Referral) */}
        <Card className="border-border bg-card/70 hover:bg-card/90 transition-all shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
                  <Gift className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    Système de Parrainage
                    <Badge variant={localFlags.referral ? 'default' : 'secondary'} className={localFlags.referral ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-rose-500/20 text-rose-300 border-rose-500/30'}>
                      {localFlags.referral ? 'Actif' : 'Désactivé'}
                    </Badge>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Codes d'invitation d'amis et récompenses débloquées dans la boutique
                  </CardDescription>
                </div>
              </div>
              <Switch
                checked={localFlags.referral}
                onCheckedChange={(val) => handleToggle('referral', val)}
                disabled={updateFlags.isPending}
              />
            </div>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground border-t border-border/50 mt-2 pt-3 flex items-center justify-between">
            <span>Section parrainage dans la Boutique</span>
            <span className="font-mono text-[11px]">{localFlags.referral ? 'Visible' : 'Désactivée'}</span>
          </CardContent>
        </Card>

        {/* Événement de Noël - 1er Décembre */}
        <Card className="border-emerald-500/30 bg-emerald-950/20 hover:bg-emerald-950/30 transition-all shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    🎄 Événement de Noël FLIPZ
                    <Badge className={isXmasCurrentlyLive ? 'bg-emerald-500 text-white font-bold' : 'bg-amber-500/20 text-amber-300 border-amber-500/40'}>
                      {isXmasCurrentlyLive ? 'En cours 🎅' : 'Démarrage le 1er Décembre'}
                    </Badge>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Calendrier de l'Avent, cartes de Noël, et packs de Noël toutes les 2 heures à la place de la carte du jour
                  </CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0 space-y-3 border-t border-emerald-500/20 mt-2 pt-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                Date de lancement officiel :
              </span>
              <span className="font-bold text-foreground">1er Décembre 2026 à 00:00:00 UTC</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                Cycle des packs Noël en accueil :
              </span>
              <span className="font-bold text-amber-300">Toutes les 2 heures</span>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-emerald-500/10">
              <div className="flex flex-col">
                <span className="font-semibold text-foreground">Mode test sur cet appareil :</span>
                <span className="text-[11px] text-muted-foreground">Permet de tester en avance sans impacter les joueurs</span>
              </div>
              <Switch
                checked={xmasTestActive}
                onCheckedChange={handleToggleXmasTest}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Info notice */}
      <div className="p-3 sm:p-4 rounded-xl bg-black/40 border border-white/10 flex items-start gap-3 text-xs text-muted-foreground">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-foreground">Précision sur la synchronisation en direct :</p>
          <p>
            Toute modification d'un interrupteur ci-dessus est automatiquement envoyée via Supabase Realtime à l'ensemble des joueurs connectés sur le Web, Android et iOS sans avoir besoin de publier une nouvelle version sur les stores.
          </p>
        </div>
      </div>
    </div>
  );
};
