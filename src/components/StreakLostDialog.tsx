import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useSfx } from '@/hooks/useSfx';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Play, Shield, ShieldCheck, Loader2 } from 'lucide-react';
import { useRestoreStreak, useUserStreak } from '@/hooks/useWinstreak';
import { useAdMob } from '@/hooks/useAdMob';
import { useAuth } from '@/contexts/AuthContext';
import { useGoogleBilling } from '@/hooks/useGoogleBilling';
import { useAppleBilling } from '@/hooks/useAppleBilling';
import { invokeEdgeFunction } from '@/lib/edgeFunctions';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface StreakLostDialogProps {
  open: boolean;
  onClose: () => void;
  previousStreak: number;
}

/**
 * Modal shown when a user's winstreak resets.
 * Offers 3 options: use a shield (if available), watch an ad, or pay 0.99 € (reuses standard_5).
 */
export const StreakLostDialog = ({ open, onClose, previousStreak }: StreakLostDialogProps) => {
  const { t } = useTranslation();
  const restore = useRestoreStreak();
  const { showRewardedAd } = useAdMob();
  const { user, isModerator } = useAuth();
  const { data: userStreak } = useUserStreak(user?.id);
  const googleBilling = useGoogleBilling();
  const appleBilling = useAppleBilling();
  const [watchingAd, setWatchingAd] = useState(false);
  const [paying, setPaying] = useState(false);
  const [usingShield, setUsingShield] = useState(false);
  const { play } = useSfx();

  const shields = userStreak?.streak_shields || 0;

  useEffect(() => {
    if (open) {
      play('streakLost');
    }
  }, [open, play]);

  // Option 1 : Utiliser un bouclier en réserve
  const handleUseShield = async () => {
    if (usingShield || !user?.id) return;
    setUsingShield(true);
    try {
      // Date LOCALE (pas UTC) : le RPC compare avec les dates de streak locales,
      // sinon près de minuit les deux dates peuvent être décalées d'un jour.
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const { data, error } = await supabase.rpc('challenge_consume_shield', {
        _user_id: user.id,
        _date: today,
        _expected_date: userStreak?.last_streak_date || today
      });
      if (error) {
        // Fallback: restore via regular endpoint
        await restore.mutateAsync();
      }
      play('collectSuccess');
      toast.success(t('streakLost.shieldPreservedToast'));
      onClose();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Erreur lors de l’utilisation du bouclier');
    } finally {
      setUsingShield(false);
    }
  };

  // Option 2 : Regarder une pub
  const handleAd = async () => {
    try {
      setWatchingAd(true);
      const adWatched = await showRewardedAd();
      setWatchingAd(false);
      if (!adWatched) {
        toast.error(t('streakLost.watchAdFullToast'));
        return;
      }
      await restore.mutateAsync();
      play('collectSuccess');
      toast.success(t('streakLost.restoredToast'));
      onClose();
    } catch (e: unknown) {
      setWatchingAd(false);
      toast.error(e instanceof Error ? e.message : 'Restauration impossible');
    }
  };

  // Option 3 : Payer 0,99 € (réutilise le pack standard_5)
  const handlePay = async () => {
    if (paying) return;
    setPaying(true);
    const packId = 'standard_5';
    try {
      if (appleBilling.isNativeIOS) {
        await appleBilling.purchase(packId, async () => {
          await restore.mutateAsync();
          toast.success(t('streakLost.restoredToast'));
          onClose();
        });
        return;
      }
      if (googleBilling.isNative) {
        await googleBilling.purchase(packId, async () => {
          await restore.mutateAsync();
          toast.success(t('streakLost.restoredToast'));
          onClose();
        });
        return;
      }
      if (isModerator) {
        await invokeEdgeFunction('simulate-payment', { body: { packId } });
        await restore.mutateAsync();
        toast.success(t('streakLost.restoredToast'));
        onClose();
        return;
      }
      const res = await invokeEdgeFunction('create-pack-checkout', { body: { packId } });
      if (res.data?.url) {
        window.location.href = res.data.url;
      } else {
        // Pas d'URL de checkout : le paiement n'a PAS démarré, pas de restauration gratuite
        throw new Error(res.error?.message || 'Paiement indisponible, réessaie plus tard.');
      }
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Paiement annulé');
    } finally {
      setPaying(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xs rounded-2xl border-border/50 bg-card/95 p-5">
        <DialogHeader className="space-y-1.5 text-left">
          <DialogTitle className="text-base font-display font-bold text-foreground flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-amber-400" />
            <span>{t('streakLost.title')}</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
            {t('streakLost.description', { count: previousStreak, plural: previousStreak > 1 ? 's' : '' })}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-3 flex flex-col gap-2">
          {/* Option Bouclier prioritaire */}
          {shields > 0 && (
            <Button
              variant="default"
              size="sm"
              className="justify-start gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl"
              onClick={handleUseShield}
              disabled={usingShield || restore.isPending}
            >
              {usingShield ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Shield className="w-3.5 h-3.5 fill-white" />}
              <span>{t('streakLost.useShield')} ({shields})</span>
            </Button>
          )}

          {/* Option Pub */}
          <Button
            variant="ghost"
            size="sm"
            className="justify-start gap-2 bg-muted/40 hover:bg-muted/60 text-foreground/90 font-medium rounded-xl"
            onClick={handleAd}
            disabled={restore.isPending || watchingAd || paying || usingShield}
          >
            {watchingAd ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{t('streakLost.watchAd')}</span>
          </Button>

          {/* Option 0,99 € */}
          <Button
            variant="ghost"
            size="sm"
            className="justify-start gap-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 font-medium border border-amber-500/30 rounded-xl"
            onClick={handlePay}
            disabled={restore.isPending || paying || watchingAd || usingShield}
          >
            {paying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />}
            <span>{t('streakLost.restorePrice')}</span>
          </Button>

          <button
            type="button"
            onClick={onClose}
            className="mt-1 text-[11px] text-muted-foreground/70 hover:text-muted-foreground text-center py-1 cursor-pointer"
          >
            {t('common.cancel')}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
