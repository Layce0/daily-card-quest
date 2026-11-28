import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Clock, Gamepad2, Play } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ChallengeCoin } from './ChallengeCoin';
import { useSfx } from '@/hooks/useSfx';
import { CHALLENGE_MAX_STREAK, CHALLENGE_TIERS } from '../../../supabase/functions/_shared/challenge/rules';

const JACKPOT = CHALLENGE_TIERS[CHALLENGE_MAX_STREAK - 1].coins;

interface PostFlipMinigameDialogProps {
  open: boolean;
  onClose: () => void;
  lastCollectedAt?: Date | null;
  timerHours?: number;
}

function formatRemaining(lastCollectedAt?: Date | null, timerHours: number = 1): string | null {
  if (!lastCollectedAt) return null;
  const unlocksAt = lastCollectedAt.getTime() + Math.max(1, timerHours) * 60 * 60 * 1000;
  const remaining = Math.floor((unlocksAt - Date.now()) / 1000);
  if (remaining <= 0) return null;
  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const seconds = remaining % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

export const PostFlipMinigameDialog = ({
  open,
  onClose,
  lastCollectedAt,
  timerHours = 1,
}: PostFlipMinigameDialogProps) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { play } = useSfx();
  const [countdown, setCountdown] = useState<string | null>(() => formatRemaining(lastCollectedAt, timerHours));

  useEffect(() => {
    if (!open) return;
    setCountdown(formatRemaining(lastCollectedAt, timerHours));
    const interval = setInterval(() => {
      setCountdown(formatRemaining(lastCollectedAt, timerHours));
    }, 1000);
    return () => clearInterval(interval);
  }, [open, lastCollectedAt, timerHours]);

  const handleGoToMinigame = () => {
    play('navClick');
    onClose();
    navigate('/minigame');
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}>
      <DialogContent className="max-w-sm rounded-2xl border-amber-400/40 bg-gradient-to-b from-slate-900 via-card to-purple-950/60 p-6 text-center shadow-[0_0_40px_rgba(245,158,11,0.2)]">
        <DialogHeader className="items-center text-center space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500/25 to-purple-500/25 border border-amber-400/50 flex items-center justify-center shadow-[0_0_24px_rgba(245,158,11,0.3)]">
            <Gamepad2 className="w-8 h-8 text-amber-300" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[10px] font-black uppercase tracking-wider">
            {t('minigame.homeBannerEyebrow')}
          </div>

          <DialogTitle className="font-display text-xl text-foreground">
            {t('minigame.postFlipTitle')}
          </DialogTitle>

          <DialogDescription className="text-sm text-muted-foreground leading-relaxed">
            {t('minigame.postFlipDesc', { jackpot: JACKPOT.toLocaleString(i18n.language) })}
          </DialogDescription>
        </DialogHeader>

        {countdown && (
          <div className="mt-1 inline-flex items-center justify-center gap-2 mx-auto px-3.5 py-1.5 rounded-full bg-background/60 border border-border text-xs">
            <Clock className="w-3.5 h-3.5 text-primary" />
            <span className="text-muted-foreground">{t('home.nextCard')}</span>
            <span className="font-mono font-bold text-primary">{countdown}</span>
          </div>
        )}

        <div className="mt-2 flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-300">
          <ChallengeCoin className="w-4 h-4" />
          <span>{t('minigame.postFlipRewardHint', { jackpot: JACKPOT.toLocaleString(i18n.language) })}</span>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <Button
            type="button"
            onClick={handleGoToMinigame}
            className="w-full h-11 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-black font-black text-sm shadow-[0_6px_20px_rgba(245,158,11,0.35)]"
          >
            <Play className="w-4 h-4 fill-current mr-2" />
            {t('minigame.postFlipPlayCta')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              play('navClick');
              onClose();
            }}
            className="w-full text-xs text-muted-foreground hover:text-foreground"
          >
            {t('minigame.postFlipLaterCta')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
