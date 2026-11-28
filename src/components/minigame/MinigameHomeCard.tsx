import { memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Gamepad2, Play } from 'lucide-react';
import { ChallengeCoin } from './ChallengeCoin';
import { useMinigame } from '@/hooks/useMinigame';
import { useSfx } from '@/hooks/useSfx';
import { cn } from '@/lib/utils';
import { CHALLENGE_MAX_STREAK, CHALLENGE_TIERS } from '../../../supabase/functions/_shared/challenge/rules';

const JACKPOT = CHALLENGE_TIERS[CHALLENGE_MAX_STREAK - 1].coins;

interface MinigameHomeCardProps {
  isWaiting?: boolean;
  isChristmas?: boolean;
  isHalloween?: boolean;
}

export const MinigameHomeCard = memo(({
  isWaiting = false,
  isChristmas = false,
  isHalloween = false,
}: MinigameHomeCardProps) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { coins } = useMinigame();
  const { play } = useSfx();

  return (
    <button
      type="button"
      onClick={() => {
        play('navClick');
        navigate('/minigame');
      }}
      className={cn(
        'group w-full max-w-sm mx-auto mt-1 mb-2 p-3 sm:p-3.5 rounded-2xl border backdrop-blur-md text-left flex items-center gap-3 transition-all duration-300 active:scale-[0.98] cursor-pointer',
        isChristmas
          ? 'bg-gradient-to-br from-emerald-950/85 via-slate-900/90 to-amber-950/65 border-amber-400/50 hover:border-amber-300/80 shadow-[0_8px_28px_rgba(251,191,36,0.2)]'
          : isHalloween
            ? 'bg-gradient-to-br from-purple-950/85 via-black/80 to-orange-950/65 border-orange-500/45 hover:border-orange-400/80 shadow-[0_8px_28px_rgba(249,115,22,0.2)]'
            : 'bg-gradient-to-br from-purple-950/75 via-card/90 to-amber-950/55 border-amber-400/45 hover:border-amber-300/80 shadow-[0_8px_28px_rgba(245,158,11,0.16)]',
        isWaiting && 'ring-1 ring-amber-400/35 shadow-[0_10px_32px_rgba(245,158,11,0.25)]'
      )}
    >
      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500/25 to-purple-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
        <Gamepad2 className="w-6 h-6 text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)] group-hover:scale-110 transition-transform" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[9px] font-black uppercase tracking-wider leading-none">
            {t('minigame.homeBannerEyebrow')}
          </span>
          {coins > 0 && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300 font-mono tabular-nums">
              <ChallengeCoin className="w-3 h-3" />
              {coins.toLocaleString(i18n.language)}
            </span>
          )}
        </div>

        <h3 className="font-display text-sm sm:text-base font-bold text-foreground leading-tight mt-0.5 truncate">
          {t('minigame.homeBannerTitle')}
        </h3>

        <p className="text-[11px] text-muted-foreground leading-snug line-clamp-2 mt-0.5">
          {isWaiting
            ? t('minigame.homeBannerWaitDesc', { jackpot: JACKPOT.toLocaleString(i18n.language) })
            : t('minigame.homeBannerDesc')}
        </p>
      </div>

      <span className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-black font-black text-xs shadow-md group-hover:scale-105 transition-transform">
        <Play className="w-3.5 h-3.5 fill-current" />
        <span>{t('minigame.homePlayCta')}</span>
      </span>
    </button>
  );
});

MinigameHomeCard.displayName = 'MinigameHomeCard';
