import { useState, memo } from 'react';
import { Gift, Sparkles } from 'lucide-react';
import { AdventCalendarDialog } from './AdventCalendarDialog';
import { cn } from '@/lib/utils';

interface AdventCalendarBadgeProps {
  className?: string;
}

export const AdventCalendarBadge = memo(({ className }: AdventCalendarBadgeProps) => {
  const [open, setOpen] = useState(false);

  // Vérifier si la case du jour a déjà été réclamée
  const isTodayClaimed = (() => {
    try {
      const raw = localStorage.getItem('flipz_advent_claimed_days');
      if (raw) {
        const days = new Set(JSON.parse(raw));
        const now = new Date();
        const currentDay = now.getMonth() === 11 ? Math.min(25, Math.max(1, now.getDate())) : 1;
        return days.has(currentDay);
      }
    } catch {}
    return false;
  })();

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={cn(
          "group relative flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all duration-300 cursor-pointer backdrop-blur-md active:scale-95 shadow-lg",
          "bg-gradient-to-r from-red-950/80 via-amber-950/70 to-red-950/80 border-red-500/50 hover:border-amber-400 shadow-[0_0_15px_rgba(220,38,38,0.3)]",
          className
        )}
        title="Calendrier de l'Avent"
      >
        {/* Glow magique */}
        <span className="absolute -inset-[1px] rounded-full blur-sm opacity-50 group-hover:opacity-90 bg-gradient-to-r from-red-500/40 via-amber-400/40 to-red-500/40 pointer-events-none transition-opacity" />

        {/* Icône Cadeau */}
        <div className="relative flex items-center justify-center">
          <Gift className="w-4 h-4 text-amber-300 group-hover:rotate-12 transition-transform drop-shadow-[0_0_6px_rgba(245,158,11,0.8)]" />
        </div>

        {/* Texte */}
        <span className="relative text-xs font-bold leading-tight text-amber-100 drop-shadow-sm flex items-center gap-1">
          Calendrier de l'Avent
          <Sparkles className="w-3 h-3 text-amber-300 animate-pulse" />
        </span>

        {/* Pastille notification si le cadeau du jour n'a pas été ouvert */}
        {!isTodayClaimed && (
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
          </span>
        )}
      </button>

      <AdventCalendarDialog open={open} onOpenChange={setOpen} />
    </>
  );
});

AdventCalendarBadge.displayName = 'AdventCalendarBadge';
