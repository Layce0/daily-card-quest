import { memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useAdventCalendar } from '@/hooks/useAdventCalendar';
import { cn } from '@/lib/utils';
import { useSfx } from '@/hooks/useSfx';

export const AdventCalendarBadge = memo(() => {
  const navigate = useNavigate();
  const { doors, todayDay } = useAdventCalendar();
  const { play } = useSfx();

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
          ? 'bg-gradient-to-r from-red-950/80 via-emerald-950/70 to-red-950/80 border-yellow-400/80 shadow-[0_0_15px_rgba(234,179,8,0.35)] animate-pulse'
          : 'bg-gradient-to-r from-slate-900/80 via-red-950/60 to-slate-900/80 border-red-500/40 hover:border-red-400/70'
      )}
      title="Calendrier de l'Avent FLIPZ"
      aria-label="Ouvrir le calendrier de l'Avent"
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

      {/* Tree icon with animation */}
      <span className={cn('relative text-sm', availableDoor && 'animate-bounce')}>
        🎄
      </span>

      {/* Text */}
      <span className="relative text-xs font-black tracking-wide bg-clip-text text-transparent bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 drop-shadow-sm">
        Calendrier de l'Avent
      </span>

      {/* Counter or Gift Notification */}
      {availableDoor ? (
        <span className="relative text-[10px] font-black px-1.5 py-0.5 rounded-full bg-gradient-to-r from-yellow-400 to-amber-500 text-red-950 shadow-sm animate-pulse flex items-center gap-0.5">
          <Sparkles className="w-2.5 h-2.5 fill-red-950" />
          Cadeau prêt !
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
