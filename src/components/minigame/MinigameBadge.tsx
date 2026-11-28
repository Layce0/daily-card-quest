import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Gamepad2 } from 'lucide-react';
import { ChallengeCoin } from './ChallengeCoin';
import { useSfx } from '@/hooks/useSfx';
import { useMinigame } from '@/hooks/useMinigame';

export const MinigameBadge = memo(() => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { play } = useSfx();
  const { coins } = useMinigame();

  return (
    <button
      onClick={() => {
        play('navClick');
        navigate('/minigame');
      }}
      className="group relative flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-purple-950/90 via-slate-900/90 to-amber-950/90 border border-amber-400/50 shadow-[0_0_15px_rgba(245,158,11,0.28)] hover:border-amber-300/80 hover:scale-105 active:scale-95 transition-all duration-300 backdrop-blur-md"
      title={t('minigame.homeBannerTitle')}
    >
      <div className="relative">
        <Gamepad2 className="w-4 h-4 text-amber-400 drop-shadow-[0_0_6px_rgba(245,158,11,0.65)]" />
      </div>
      <div className="flex flex-col items-start leading-none">
        <span className="text-[11px] font-bold bg-gradient-to-r from-amber-200 via-amber-300 to-yellow-200 bg-clip-text text-transparent">
          {t('nav.minigame')}
        </span>
        {coins > 0 ? (
          <span className="text-[9px] text-amber-300 font-mono font-bold flex items-center gap-0.5 mt-0.5">
            <ChallengeCoin className="w-3 h-3" /> {coins.toLocaleString(i18n.language)}
          </span>
        ) : (
          <span className="text-[9px] text-emerald-300/90 font-semibold mt-0.5">
            {t('minigame.freeLabel')}
          </span>
        )}
      </div>
    </button>
  );
});

MinigameBadge.displayName = 'MinigameBadge';
