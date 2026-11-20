import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import adventCartoonIcon from '@/assets/advent-cartoon-icon.png';
import { Button } from '@/components/ui/button';
import { useAdventCalendar, isChristmasEventActive } from '@/hooks/useAdventCalendar';
import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { useSfx } from '@/hooks/useSfx';

export const AdventCalendarBadge = memo(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { doors } = useAdventCalendar();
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

  const availableDoor = doors.find((door) => door.status === 'available');
  const claimedCount = doors.filter((door) => door.status === 'claimed').length;
  const handleClick = () => {
    play('navClick');
    navigate('/noel');
  };

  return (
    <Button variant="ghost" onClick={handleClick} className={cn('christmas-event-entry group h-auto py-1.5 px-2.5 gap-2 rounded-full', availableDoor && 'is-ready')} title="Calendrier de l’Avent FLIPZ" aria-label="Ouvrir le calendrier de l’Avent">
      <span className="christmas-entry-cartoon" aria-hidden="true"><img src={adventCartoonIcon} alt="" width={816} height={816} loading="lazy" className="christmas-entry-cartoon-art" draggable={false} />{availableDoor && <span className="christmas-entry-ready" />}</span>
      <span className="text-left leading-tight whitespace-nowrap"><span className="block text-[11px] font-display font-bold whitespace-nowrap">Noël FLIPZ</span><span className="block text-[9px] christmas-subtitle whitespace-nowrap">{availableDoor ? 'Cadeau disponible' : `${claimedCount}/25 cadeaux`}</span></span>
    </Button>
  );
});

AdventCalendarBadge.displayName = 'AdventCalendarBadge';
