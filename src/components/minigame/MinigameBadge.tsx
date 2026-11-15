import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Flame } from 'lucide-react';
import { ChallengeCoin } from './ChallengeCoin';
import { useSfx } from '@/hooks/useSfx';
import { useMinigame } from '@/hooks/useMinigame';

export const MinigameBadge = memo(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { play } = useSfx();
  const { coins } = useMinigame();

  return (
    <button
      onClick={() => {
        play('navClick');
        navigate('/minigame');
      }}
      className="group relative flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-purple-950/90 via-slate-900/90 to-amber-950/90 border border-purple-500/50 shadow-[0_0_15px_rgba(168,85,247,0.3)] hover:scale-105 active:scale-95 transition-all duration-300"
      title="Accéder au Défi Plus ou Moins & au Marché"
    >
      <div className="relative">
        <Flame className="w-4 h-4 text-orange-400 fill-orange-400" />
      </div>
      <div className="flex flex-col items-start leading-none">
        <span className="text-[11px] font-bold bg-gradient-to-r from-amber-300 via-orange-300 to-yellow-200 bg-clip-text text-transparent">
          {t('minigame.theChallenge')}
        </span>
        {coins > 0 && (
          <span className="text-[9px] text-amber-400 font-mono flex items-center gap-0.5">
            <ChallengeCoin className="w-3 h-3" /> {coins}
          </span>
        )}
      </div>
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full rounded-full bg-amber-400/40"></span>
        <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
      </span>
    </button>
  );
});

MinigameBadge.displayName = 'MinigameBadge';
