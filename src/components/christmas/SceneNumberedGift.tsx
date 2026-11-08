import { memo } from 'react';
import { cn } from '@/lib/utils';
import type { AdventDoor } from '@/hooks/useAdventCalendar';
import { getRewardEmoji } from '@/hooks/useAdventCalendar';

// Distinct gift color palettes for variety across the 25 gifts
const GIFT_COLORS = [
  { box: 'from-red-600 to-rose-700', ribbon: 'bg-yellow-400', border: 'border-yellow-400/80', text: 'text-yellow-200' },
  { box: 'from-blue-600 to-indigo-700', ribbon: 'bg-white', border: 'border-cyan-300/80', text: 'text-cyan-200' },
  { box: 'from-emerald-600 to-green-700', ribbon: 'bg-red-500', border: 'border-red-400/80', text: 'text-emerald-100' },
  { box: 'from-purple-600 to-fuchsia-700', ribbon: 'bg-amber-300', border: 'border-amber-300/80', text: 'text-amber-100' },
  { box: 'from-amber-500 to-yellow-600', ribbon: 'bg-red-600', border: 'border-red-500/80', text: 'text-black' },
];

export interface GiftCoordinate {
  day: number;
  left: number; // percentage (0 - 100)
  top: number;  // percentage (0 - 100)
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const GIFT_POSITIONS: Record<number, GiftCoordinate> = {
  // Layer 1: Back row (smaller, higher up)
  1:  { day: 1,  left: 9,  top: 50, size: 'sm' },
  2:  { day: 2,  left: 20, top: 48, size: 'sm' },
  3:  { day: 3,  left: 31, top: 51, size: 'sm' },
  4:  { day: 4,  left: 41, top: 47, size: 'sm' },
  5:  { day: 5,  left: 59, top: 47, size: 'sm' },
  6:  { day: 6,  left: 69, top: 51, size: 'sm' },
  7:  { day: 7,  left: 80, top: 48, size: 'sm' },
  8:  { day: 8,  left: 91, top: 50, size: 'sm' },

  // Layer 2: Middle row
  9:  { day: 9,  left: 7,  top: 62, size: 'md' },
  10: { day: 10, left: 18, top: 60, size: 'md' },
  11: { day: 11, left: 29, top: 63, size: 'md' },
  12: { day: 12, left: 39, top: 58, size: 'md' },
  13: { day: 13, left: 61, top: 58, size: 'md' },
  14: { day: 14, left: 71, top: 63, size: 'md' },
  15: { day: 15, left: 82, top: 60, size: 'md' },
  16: { day: 16, left: 93, top: 62, size: 'md' },

  // Layer 3: Foreground row
  17: { day: 17, left: 8,  top: 75, size: 'lg' },
  18: { day: 18, left: 19, top: 74, size: 'lg' },
  19: { day: 19, left: 30, top: 76, size: 'lg' },
  20: { day: 20, left: 40, top: 78, size: 'lg' },
  21: { day: 21, left: 60, top: 78, size: 'lg' },
  22: { day: 22, left: 70, top: 76, size: 'lg' },
  23: { day: 23, left: 81, top: 74, size: 'lg' },
  24: { day: 24, left: 92, top: 75, size: 'lg' },

  // Center Feature: Day 25 - The Grand Prize!
  25: { day: 25, left: 50, top: 71, size: 'xl' },
};

interface SceneNumberedGiftProps {
  door: AdventDoor;
  onClick: (door: AdventDoor) => void;
  isZooming?: boolean;
}

export const SceneNumberedGift = memo(({ door, onClick, isZooming }: SceneNumberedGiftProps) => {
  const { day, status, reward } = door;
  const pos = GIFT_POSITIONS[day] || { left: 50, top: 70, size: 'md' };
  const palette = GIFT_COLORS[(day - 1) % GIFT_COLORS.length];

  const isAvailable = status === 'available';
  const isClaimed = status === 'claimed';
  const isFuture = status === 'future';
  const isGrandPrize = day === 25;

  const sizeClasses = {
    sm: 'w-8 h-8 sm:w-10 sm:h-10 text-[10px]',
    md: 'w-10 h-10 sm:w-12 sm:h-12 text-xs',
    lg: 'w-11 h-11 sm:w-13 sm:h-13 text-xs sm:text-sm',
    xl: 'w-14 h-14 sm:w-16 sm:h-16 text-sm sm:text-base',
  }[pos.size || 'md'];

  return (
    <div
      style={{
        left: `${pos.left}%`,
        top: `${pos.top}%`,
        transform: 'translate(-50%, -50%)',
      }}
      className={cn(
        'absolute z-20 transition-all duration-300 select-none cursor-pointer',
        isZooming && 'opacity-0 scale-50 pointer-events-none'
      )}
    >
      <button
        type="button"
        onClick={() => onClick(door)}
        className={cn(
          'relative flex flex-col items-center justify-center rounded-xl font-black shadow-md border transition-all active:scale-95 group',
          sizeClasses,
          isGrandPrize && !isClaimed && 'rounded-2xl border-2 border-yellow-300 bg-gradient-to-br from-amber-500 via-red-600 to-yellow-500 shadow-[0_0_20px_rgba(251,191,36,0.8)] animate-pulse',
          isGrandPrize && isClaimed && 'rounded-2xl border-2 border-emerald-400 bg-gradient-to-br from-emerald-600 to-green-700',
          !isGrandPrize && isAvailable && `bg-gradient-to-br ${palette.box} ${palette.border} border-2 shadow-[0_0_15px_rgba(251,191,36,0.9)] animate-bounce`,
          !isGrandPrize && isClaimed && 'bg-gradient-to-br from-slate-800 to-emerald-900/80 border-emerald-500/60 opacity-80',
          !isGrandPrize && isFuture && `bg-gradient-to-br ${palette.box} border-white/20 opacity-85 hover:opacity-100 hover:scale-105`,
          status === 'missed' && 'bg-slate-800 border-slate-700 opacity-40 grayscale'
        )}
        title={
          isAvailable ? `Cadeau du jour n°${day} : Prêt à ouvrir !` :
          isClaimed ? `Cadeau n°${day} : Déjà ouvert ✓` :
          `Cadeau n°${day} (Disponible le ${day} décembre)`
        }
      >
        {/* Ribbon visual overlay */}
        <div className="absolute inset-x-0 h-1 bg-white/40 top-1/2 -translate-y-1/2 pointer-events-none" />
        <div className="absolute inset-y-0 w-1 bg-white/40 left-1/2 -translate-x-1/2 pointer-events-none" />

        {/* Gift Content / Number */}
        <div className="relative z-10 flex flex-col items-center justify-center leading-none">
          {isClaimed ? (
            <span className="text-xs sm:text-sm drop-shadow-sm">
              {getRewardEmoji(reward)}
            </span>
          ) : isGrandPrize ? (
            <div className="flex flex-col items-center">
              <span className="text-[9px] sm:text-[10px] uppercase font-black tracking-tighter text-yellow-100">25</span>
              <span className="text-xs sm:text-sm">🎅</span>
            </div>
          ) : (
            <span className={cn(
              'font-black drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]',
              isAvailable ? 'text-yellow-200' : 'text-white'
            )}>
              {day}
            </span>
          )}
        </div>

        {/* Available Sparkle Star */}
        {isAvailable && (
          <span className="absolute -top-1.5 -right-1.5 text-[10px] sm:text-xs animate-spin" style={{ animationDuration: '3s' }}>
            ⭐
          </span>
        )}

        {/* Claimed Checkmark */}
        {isClaimed && (
          <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 text-black text-[8px] font-black flex items-center justify-center shadow">
            ✓
          </span>
        )}
      </button>
    </div>
  );
});

SceneNumberedGift.displayName = 'SceneNumberedGift';
