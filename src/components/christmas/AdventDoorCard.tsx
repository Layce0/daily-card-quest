import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { AdventDoor } from '@/hooks/useAdventCalendar';
import { getRewardEmoji } from '@/hooks/useAdventCalendar';

interface AdventDoorProps {
  door: AdventDoor;
  onOpen: (door: AdventDoor) => void;
  isGrandPrize?: boolean;
}

export const AdventDoorCard = memo(({ door, onOpen, isGrandPrize }: AdventDoorProps) => {
  const { t } = useTranslation();
  const [pressed, setPressed] = useState(false);
  const { status, day, reward } = door;

  const isAvailable = status === 'available';
  const isClaimed   = status === 'claimed';
  const isFuture    = status === 'future';
  const isMissed    = status === 'missed';

  const handlePress = () => {
    if (!isAvailable) return;
    setPressed(true);
    setTimeout(() => setPressed(false), 200);
    onOpen(door);
  };

  if (isGrandPrize) {
    return (
      <button
        onClick={handlePress}
        disabled={!isAvailable}
        className={cn(
          'col-span-5 relative flex flex-col items-center justify-center gap-1 rounded-2xl border-2 py-3 transition-all duration-200 select-none',
          isAvailable && 'bg-gradient-to-br from-red-600 via-amber-500 to-yellow-400 border-yellow-300 shadow-[0_0_20px_rgba(251,191,36,0.6)] animate-pulse cursor-pointer active:scale-95',
          isClaimed   && 'bg-gradient-to-br from-green-700 to-emerald-600 border-emerald-400 cursor-default',
          isFuture    && 'bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600 cursor-not-allowed opacity-60',
          isMissed    && 'bg-slate-800/60 border-slate-700 cursor-not-allowed opacity-40',
          pressed     && 'scale-95',
        )}
        aria-label={t('christmas.grandPrizeAria')}
      >
        {isClaimed ? (
          <>
            <span className="text-2xl">🎅</span>
            <span className="text-[10px] font-black text-emerald-200 uppercase tracking-wider">{t('christmas.grandPrizeReceived')}</span>
          </>
        ) : isAvailable ? (
          <>
            <span className="text-3xl animate-bounce">🎅</span>
            <span className="text-xs font-black text-yellow-900 uppercase tracking-wider">{t('christmas.dec25BigGift')}</span>
          </>
        ) : (
          <>
            <span className="text-2xl opacity-40">🎁</span>
            <span className="text-[10px] font-bold text-slate-500 uppercase">{t('christmas.grandPrizeBadge')}</span>
          </>
        )}
      </button>
    );
  }

  return (
    <button
      onClick={handlePress}
      disabled={!isAvailable}
      className={cn(
        'relative flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 py-2 px-1 transition-all duration-150 select-none aspect-square',
        isAvailable && 'bg-gradient-to-br from-red-500 to-red-700 border-yellow-400 shadow-[0_0_12px_rgba(251,191,36,0.5)] cursor-pointer active:scale-90',
        isClaimed   && 'bg-gradient-to-br from-green-800 to-emerald-700 border-emerald-500/60 cursor-default',
        isFuture    && 'bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600/40 cursor-not-allowed opacity-50',
        isMissed    && 'bg-slate-800/40 border-slate-700/30 cursor-not-allowed opacity-30',
        isAvailable && 'animate-[pulse_2s_ease-in-out_infinite]',
        pressed     && 'scale-90',
      )}
      aria-label={t('christmas.doorAria', { day })}
    >
      {/* Number */}
      <span className={cn(
        'text-[9px] font-black leading-none',
        isAvailable && 'text-yellow-200',
        isClaimed   && 'text-emerald-300',
        isFuture    && 'text-slate-500',
        isMissed    && 'text-slate-600',
      )}>
        {day}
      </span>

      {/* Icon */}
      <span className={cn(
        'text-base leading-none',
        isFuture && 'grayscale opacity-30',
        isMissed && 'grayscale opacity-20',
      )}>
        {isClaimed  ? getRewardEmoji(reward, day) :
         isAvailable ? '🎁' :
         isMissed   ? '🔒' : '🎁'}
      </span>

      {/* Star badge on available */}
      {isAvailable && (
        <span className="absolute -top-1.5 -right-1.5 text-[10px] animate-spin" style={{ animationDuration: '3s' }}>⭐</span>
      )}

      {/* Check on claimed */}
      {isClaimed && (
        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 text-black text-[8px] font-black flex items-center justify-center">✓</span>
      )}
    </button>
  );
});

AdventDoorCard.displayName = 'AdventDoorCard';
