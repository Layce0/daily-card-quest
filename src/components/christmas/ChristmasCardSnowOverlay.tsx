import React, { memo } from 'react';

interface ChristmasCardSnowOverlayProps {
  isBack?: boolean;
}

// Flocons pré-calculés pour éviter les recalculs constants lors des re-renders
const SNOWFLAKES = [
  { id: 1, left: '8%', size: 10, duration: 4.2, delay: 0, char: '❄' },
  { id: 2, left: '22%', size: 7, duration: 5.5, delay: 1.2, char: '❅' },
  { id: 3, left: '38%', size: 12, duration: 4.8, delay: 0.5, char: '❆' },
  { id: 4, left: '52%', size: 8, duration: 6.0, delay: 2.1, char: '❄' },
  { id: 5, left: '68%', size: 11, duration: 4.5, delay: 1.8, char: '❅' },
  { id: 6, left: '82%', size: 9, duration: 5.2, delay: 0.8, char: '❆' },
  { id: 7, left: '94%', size: 7, duration: 5.8, delay: 2.5, char: '❄' },
  { id: 8, left: '15%', size: 8, duration: 5.0, delay: 3.0, char: '❅' },
  { id: 9, left: '60%', size: 10, duration: 4.6, delay: 3.5, char: '❆' },
  { id: 10, left: '76%', size: 7, duration: 5.4, delay: 2.8, char: '❄' },
];

export const ChristmasCardSnowOverlay = memo(({ isBack = false }: ChristmasCardSnowOverlayProps) => {
  return (
    <div 
      className="absolute inset-0 pointer-events-none overflow-hidden rounded-xl z-20"
      aria-hidden="true"
    >
      {/* Légère brume féerique en haut et en bas de la carte */}
      <div className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-red-600/10 via-amber-400/5 to-transparent pointer-events-none" />

      {/* Flocons de neige en chute */}
      {SNOWFLAKES.map((flake) => (
        <span
          key={flake.id}
          className="absolute select-none text-white/80 drop-shadow-[0_0_4px_rgba(255,255,255,0.8)] animate-card-snow"
          style={{
            left: flake.left,
            top: '-15%',
            fontSize: `${flake.size}px`,
            animationDuration: `${flake.duration}s`,
            animationDelay: `${flake.delay}s`,
            opacity: isBack ? 0.9 : 0.75,
          }}
        >
          {flake.char}
        </span>
      ))}

      {/* Étoiles / Poussières dorées étincelantes */}
      <span className="absolute top-[20%] left-[25%] text-[9px] text-amber-300 animate-ping opacity-70">✦</span>
      <span className="absolute top-[65%] right-[20%] text-[8px] text-amber-200 animate-pulse opacity-80">✧</span>
      <span className="absolute top-[40%] right-[30%] text-[9px] text-yellow-300 animate-ping opacity-60" style={{ animationDelay: '1.5s' }}>✦</span>
    </div>
  );
});

ChristmasCardSnowOverlay.displayName = 'ChristmasCardSnowOverlay';
