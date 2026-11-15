import { memo, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen, Users } from 'lucide-react';
import { useCommunityEvent } from '@/hooks/useCommunityEvent';
import { isChristmasEventActive } from '@/hooks/useAdventCalendar';
import { CommunityEventDialog } from './CommunityEventDialog';
import { cn } from '@/lib/utils';
import { useQueryClient } from '@tanstack/react-query';

interface CommunityEventBadgeProps {
  isHalloween?: boolean;
}

export const CommunityEventBadge = memo(({ isHalloween = false }: CommunityEventBadgeProps) => {
  const { t } = useTranslation();
  const { data: config } = useCommunityEvent();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  // Écouter les changements en temps réel
  useEffect(() => {
    const handleEventChanged = () => {
      queryClient.invalidateQueries({ queryKey: ['community-event'] });
    };
    window.addEventListener('flipz_community_event_changed', handleEventChanged);
    window.addEventListener('storage', handleEventChanged);
    return () => {
      window.removeEventListener('flipz_community_event_changed', handleEventChanged);
      window.removeEventListener('storage', handleEventChanged);
    };
  }, [queryClient]);

  const isChristmas = isChristmasEventActive();
  if (!isChristmas || !config?.is_active) return null;

  // Calcul du palier actuel
  const milestones = config.milestones ?? [];
  const downloads = config.current_downloads ?? 0;
  const nextMilestone = milestones.find(m => m.downloads > downloads);
  const completedCount = milestones.filter(m => m.downloads <= downloads).length;
  const progressPct = nextMilestone
    ? Math.min(100, Math.round((downloads / nextMilestone.downloads) * 100))
    : 100;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={cn(
          'group relative flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all duration-300 cursor-pointer backdrop-blur-md active:scale-95 shadow-lg',
          isHalloween
            ? 'bg-gradient-to-r from-orange-950/70 via-purple-950/60 to-orange-950/70 border-orange-500/50 hover:border-orange-400/80 shadow-[0_0_15px_rgba(249,115,22,0.2)]'
            : isChristmas
              ? 'bg-gradient-to-r from-red-950/75 via-purple-950/65 to-emerald-950/75 border-yellow-400/50 hover:border-yellow-300/80 shadow-[0_0_15px_rgba(234,179,8,0.25)]'
              : 'bg-gradient-to-r from-primary/15 via-card/80 to-primary/15 border-primary/40 hover:border-primary/80 shadow-primary/10'
        )}
        title={t('communityEvent.badgeTitle')}
      >
        {/* Glow d'arrière-plan */}
        <span
          className={cn(
            'absolute -inset-[1px] rounded-full blur-sm opacity-40 group-hover:opacity-75 transition-opacity pointer-events-none',
            isHalloween
              ? 'bg-gradient-to-r from-orange-500/40 via-purple-500/30 to-orange-500/40'
              : 'bg-gradient-to-r from-primary/30 via-yellow-400/20 to-primary/30'
          )}
        />

        {/* Icône Petit Manuel / Livre ou Communauté */}
        <div className="relative flex items-center justify-center">
          <BookOpen
            className={cn(
              'w-4 h-4 transition-transform group-hover:scale-110',
              isHalloween
                ? 'text-orange-400 drop-shadow-[0_0_8px_rgba(255,107,0,0.8)]'
                : 'text-primary drop-shadow-[0_0_8px_hsl(var(--primary)/0.6)]'
            )}
          />
        </div>

        {/* Texte Événement Communautaire */}
        <span
          className={cn(
            'relative text-xs font-bold leading-tight drop-shadow-sm',
            isHalloween ? 'text-orange-200' : 'text-foreground'
          )}
        >
          {t('communityEvent.badgeTitle')}
        </span>

        {/* Paliers complétés si existants */}
        {milestones.length > 0 && (
          <span
            className={cn(
              'relative text-[10px] font-black px-1.5 py-0.2 rounded-full font-mono tabular-nums border',
              isHalloween
                ? 'bg-orange-500/20 border-orange-500/40 text-orange-300'
                : 'bg-primary/20 border-primary/30 text-primary'
            )}
          >
            {completedCount}/{milestones.length}
          </span>
        )}
      </button>

      <CommunityEventDialog
        open={open}
        onClose={() => setOpen(false)}
        config={config}
        isHalloween={isHalloween}
        isChristmas={isChristmas}
      />
    </>
  );
});

CommunityEventBadge.displayName = 'CommunityEventBadge';
