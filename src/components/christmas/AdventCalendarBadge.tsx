import { useState, useEffect, memo } from 'react';
import { Gift, Sparkles } from 'lucide-react';
import { AdventCalendarDialog } from './AdventCalendarDialog';
import { cn } from '@/lib/utils';

interface AdventCalendarBadgeProps {
  className?: string;
}

export const AdventCalendarBadge = memo(({ className }: AdventCalendarBadgeProps) => {
  const [open, setOpen] = useState(false);
  const [isTodayClaimed, setIsTodayClaimed] = useState(false);

  // Vérifier si la case du jour a déjà été réclamée
  const checkClaimedStatus = () => {
    try {
      const raw = localStorage.getItem('flipz_advent_claimed_days');
      if (raw) {
        const days = new Set(JSON.parse(raw));
        const now = new Date();
        const currentDay = now.getMonth() === 11 ? Math.min(25, Math.max(1, now.getDate())) : 1;
        setIsTodayClaimed(days.has(currentDay));
        return;
      }
    } catch {}
    setIsTodayClaimed(false);
  };

  useEffect(() => {
    checkClaimedStatus();
    // Écouter les mises à jour locales
    window.addEventListener('storage', checkClaimedStatus);
    return () => window.removeEventListener('storage', checkClaimedStatus);
  }, [open]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={cn(
          "group relative flex items-center gap-2 px-3.5 py-1.5 rounded-full border-2 transition-all duration-300 cursor-pointer backdrop-blur-md active:scale-95 shadow-xl",
          "bg-gradient-to-r from-red-950 via-red-900/90 to-amber-950 border-amber-400/80 hover:border-amber-300 shadow-[0_0_20px_rgba(220,38,38,0.45)]",
          !isTodayClaimed && "animate-pulse",
          className
        )}
        title="Ouvrir le Calendrier de l'Avent"
      >
        {/* Glow féerique d'arrière-plan */}
        <span className="absolute -inset-1 rounded-full blur-md opacity-60 group-hover:opacity-100 bg-gradient-to-r from-red-600/50 via-amber-400/50 to-red-600/50 pointer-events-none transition-opacity duration-300" />

        {/* Boîte Cadeau festif */}
        <div className="relative flex items-center justify-center w-6 h-6 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 text-black shadow-inner">
          <Gift className="w-3.5 h-3.5 fill-current group-hover:rotate-12 transition-transform duration-300" />
        </div>

        {/* Titre & Étoile */}
        <div className="relative flex flex-col items-start leading-tight">
          <span className="text-[9px] uppercase tracking-wider font-black text-amber-300 flex items-center gap-1">
            Événement
            <Sparkles className="w-2.5 h-2.5 text-amber-300 animate-pulse" />
          </span>
          <span className="text-xs font-black text-white drop-shadow-sm">
            Calendrier de l'Avent
          </span>
        </div>

        {/* Badge "Cadeau Disponible !" si non réclamé aujourd'hui */}
        {!isTodayClaimed ? (
          <span className="relative flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-gradient-to-r from-red-600 to-amber-500 text-white text-[9px] font-black uppercase shadow-md animate-bounce">
            Prêt !
          </span>
        ) : (
          <span className="relative text-emerald-400 text-xs font-black">
            ✓
          </span>
        )}
      </button>

      <AdventCalendarDialog open={open} onOpenChange={setOpen} />
    </>
  );
});

AdventCalendarBadge.displayName = 'AdventCalendarBadge';
