import { memo } from 'react';

interface SnowflakeConfig {
  id: number;
  left: string;
  top: string;
  size: string;
  duration: string;
  delay: string;
  char: string;
  opacity: number;
  sway: boolean;
}

const SNOWFLAKES: SnowflakeConfig[] = [
  { id: 1,  left: '10%', top: '-5%', size: '18px', duration: '3.4s', delay: '0s',   char: '❄', opacity: 0.9,  sway: false },
  { id: 2,  left: '26%', top: '-8%', size: '15px', duration: '4.2s', delay: '0.5s', char: '❅', opacity: 0.85, sway: true  },
  { id: 3,  left: '44%', top: '-6%', size: '19px', duration: '3.7s', delay: '1.0s', char: '❆', opacity: 0.9,  sway: false },
  { id: 4,  left: '60%', top: '-4%', size: '16px', duration: '4.5s', delay: '0.3s', char: '❄', opacity: 0.85, sway: true  },
  { id: 5,  left: '76%', top: '-7%', size: '20px', duration: '3.2s', delay: '1.2s', char: '❅', opacity: 0.9,  sway: false },
  { id: 6,  left: '89%', top: '-5%', size: '15px', duration: '4.1s', delay: '0.7s', char: '❆', opacity: 0.82, sway: true  },
  { id: 7,  left: '18%', top: '-4%', size: '13px', duration: '4.8s', delay: '1.6s', char: '❅', opacity: 0.78, sway: true  },
  { id: 8,  left: '68%', top: '-6%', size: '17px', duration: '3.9s', delay: '1.9s', char: '❆', opacity: 0.85, sway: false },
];

// Étoiles scintillantes
const SPARKLES = [
  { id: 1, left: '16%', top: '22%', char: '✦', size: '14px', delay: '0s',   anim: 'animate-ping', opacity: 0.8  },
  { id: 2, left: '78%', top: '38%', char: '✧', size: '12px', delay: '0.6s', anim: '',             opacity: 0.75 },
  { id: 3, left: '48%', top: '68%', char: '✦', size: '15px', delay: '1.2s', anim: '',             opacity: 0.8  },
];

interface Props {
  isBack?: boolean;
}

export const ChristmasCardSnowOverlay = memo(({ isBack = false }: Props) => {
  return (
    <div
      className="absolute inset-0 pointer-events-none overflow-hidden"
      style={{
        zIndex: 30,
        borderRadius: 'inherit',
        contain: 'layout style paint',
        boxShadow: isBack
          ? undefined
          : 'inset 0 0 0 4px #991b1b, inset 0 0 0 7px #eab308, 0 0 14px rgba(153,27,27,0.55)',
      }}
      aria-hidden="true"
    >
      {/* Flocons de neige animés */}
      {SNOWFLAKES.map((f) => (
        <span
          key={f.id}
          className={f.sway ? 'animate-card-snow-sway' : 'animate-card-snow'}
          style={{
            position: 'absolute',
            left: f.left,
            top: f.top,
            fontSize: f.size,
            lineHeight: 1,
            animationDuration: f.duration,
            animationDelay: f.delay,
            opacity: isBack ? f.opacity * 0.85 : f.opacity,
            color: '#ffffff',
            userSelect: 'none',
          }}
        >
          {f.char}
        </span>
      ))}

      {/* Étoiles dorées scintillantes */}
      {SPARKLES.map((s) => (
        <span
          key={s.id}
          className={s.anim}
          style={{
            position: 'absolute',
            left: s.left,
            top: s.top,
            fontSize: s.size,
            lineHeight: 1,
            animationDelay: s.delay,
            animationDuration: s.anim === 'animate-ping' ? '2.2s' : '2.4s',
            opacity: isBack ? s.opacity * 0.7 : s.opacity,
            color: '#eab308',
            userSelect: 'none',
          }}
        >
          {s.char}
        </span>
      ))}

      {/* Brume de neige en bas */}
      <div
        className="absolute bottom-0 left-0 right-0"
        style={{
          height: '35%',
          background: 'linear-gradient(to top, rgba(240,249,255,0.12) 0%, transparent 100%)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
});

ChristmasCardSnowOverlay.displayName = 'ChristmasCardSnowOverlay';
