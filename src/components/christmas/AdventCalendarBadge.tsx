import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useAdventCalendar, isChristmasEventActive } from '@/hooks/useAdventCalendar';
import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { useSfx } from '@/hooks/useSfx';

export const AdventCalendarBadge = memo(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { doors, todayDay } = useAdventCalendar();
  const { play } = useSfx();
  const [isActive, setIsActive] = useState(() => isChristmasEventActive());

  useEffect(() => {
    const handleUpdate = () => {
      setIsActive(isChristmasEventActive());
    };
    window.addEventListener('flipz_christmas_changed', handleUpdate);
    window.addEventListener('flipz_events_changed', handleUpdate);
    window.addEventListener('flipz_advent_override_changed', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('flipz_christmas_changed', handleUpdate);
      window.removeEventListener('flipz_events_changed', handleUpdate);
      window.removeEventListener('flipz_advent_override_changed', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  if (!isActive) return null;

  const availableDoor = doors.find((d) => d.status === 'available');
  const claimedCount = doors.filter((d) => d.status === 'claimed').length;

  const handleClick = () => {
    play('navClick');
    navigate('/noel');
  };

  return (
    <button
      onClick={handleClick}
      className={cn(
        'group relative flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all duration-300 cursor-pointer backdrop-blur-md active:scale-95 shadow-lg select-none',
        availableDoor
          ? 'bg-gradient-to-r from-red-950/80 via-emerald-950/70 to-red-950/80 border-yellow-400/80 shadow-[0_0_15px_rgba(234,179,8,0.35)]'
          : 'bg-gradient-to-r from-slate-900/80 via-red-950/60 to-slate-900/80 border-red-500/40 hover:border-red-400/70'
      )}
      title={t('christmas.badgeTitle')}
      aria-label={t('christmas.openAdventAria')}
    >
      {/* Glow */}
      <span
        className={cn(
          'absolute -inset-[1px] rounded-full blur-sm opacity-50 group-hover:opacity-80 transition-opacity pointer-events-none',
          availableDoor
            ? 'bg-gradient-to-r from-red-500/40 via-yellow-400/30 to-green-500/40'
            : 'bg-gradient-to-r from-red-500/20 via-slate-600/20 to-red-500/20'
        )}
      />

      {/* Tree icon */}
      <span className="relative text-sm">
        🎄
      </span>

      {/* Text */}
      <span className="relative text-xs font-black tracking-wide bg-clip-text text-transparent bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 drop-shadow-sm">
        {t('christmas.badgeLabel')}
      </span>

      {/* Counter or Gift Notification */}
      {availableDoor ? (
        <span className="relative text-[10px] font-black px-1.5 py-0.5 rounded-full bg-gradient-to-r from-yellow-400 to-amber-500 text-red-950 shadow-sm flex items-center gap-0.5">
          <Sparkles className="w-2.5 h-2.5 fill-red-950" />
          {t('christmas.giftReady')}
        </span>
      ) : (
        <span className="relative text-[10px] font-bold px-1.5 py-0.2 rounded-full font-mono tabular-nums border bg-red-500/20 border-red-500/40 text-red-200">
          {claimedCount}/25
        </span>
      )}
    </button>
  );
});

AdventCalendarBadge.displayName = 'AdventCalendarBadge';
