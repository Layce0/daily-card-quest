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
  { id: 1,  left: '8%',  top: '-5%',  size: '18px', duration: '3.2s', delay: '0s',    char: '❄', opacity: 0.95, sway: false },
  { id: 2,  left: '20%', top: '-8%',  size: '14px', duration: '4.1s', delay: '0.4s',  char: '❅', opacity: 0.9,  sway: true  },
  { id: 3,  left: '33%', top: '-6%',  size: '20px', duration: '3.6s', delay: '0.8s',  char: '❆', opacity: 0.95, sway: false },
  { id: 4,  left: '48%', top: '-4%',  size: '16px', duration: '4.5s', delay: '0.2s',  char: '❄', opacity: 0.9,  sway: true  },
  { id: 5,  left: '62%', top: '-7%',  size: '22px', duration: '3.0s', delay: '1.1s',  char: '❅', opacity: 0.95, sway: false },
  { id: 6,  left: '75%', top: '-5%',  size: '15px', duration: '4.2s', delay: '0.6s',  char: '❆', opacity: 0.85, sway: true  },
  { id: 7,  left: '88%', top: '-6%',  size: '19px', duration: '3.5s', delay: '1.4s',  char: '❄', opacity: 0.9,  sway: false },
  { id: 8,  left: '14%', top: '-3%',  size: '13px', duration: '5.0s', delay: '0.9s',  char: '❅', opacity: 0.8,  sway: true  },
  { id: 9,  left: '55%', top: '-9%',  size: '17px', duration: '3.8s', delay: '1.7s',  char: '❆', opacity: 0.9,  sway: false },
  { id: 10, left: '40%', top: '-5%',  size: '21px', duration: '2.9s', delay: '2.0s',  char: '❄', opacity: 0.95, sway: true  },
  { id: 11, left: '70%', top: '-4%',  size: '12px', duration: '4.8s', delay: '0.3s',  char: '❅', opacity: 0.8,  sway: false },
  { id: 12, left: '25%', top: '-7%',  size: '16px', duration: '3.3s', delay: '2.3s',  char: '❆', opacity: 0.88, sway: true  },
  { id: 13, left: '82%', top: '-3%',  size: '20px', duration: '4.0s', delay: '1.0s',  char: '❄', opacity: 0.92, sway: false },
  { id: 14, left: '5%',  top: '-6%',  size: '14px', duration: '3.7s', delay: '1.5s',  char: '❅', opacity: 0.85, sway: true  },
  { id: 15, left: '92%', top: '-5%',  size: '18px', duration: '4.3s', delay: '0.7s',  char: '❆', opacity: 0.9,  sway: false },
  { id: 16, left: '50%', top: '-8%',  size: '11px', duration: '5.2s', delay: '2.6s',  char: '❄', opacity: 0.75, sway: true  },
  { id: 17, left: '30%', top: '-4%',  size: '23px', duration: '2.7s', delay: '1.8s',  char: '❅', opacity: 0.95, sway: false },
  { id: 18, left: '65%', top: '-6%',  size: '15px', duration: '4.6s', delay: '0.5s',  char: '❆', opacity: 0.82, sway: true  },
];

// Étoiles dorées scintillantes
const SPARKLES = [
  { id: 1, left: '15%', top: '20%', char: '✦', size: '14px', delay: '0s',    anim: 'animate-ping',  opacity: 0.85 },
  { id: 2, left: '75%', top: '35%', char: '✧', size: '11px', delay: '0.6s',  anim: 'animate-pulse', opacity: 0.75 },
  { id: 3, left: '50%', top: '60%', char: '✦', size: '16px', delay: '1.2s',  anim: 'animate-ping',  opacity: 0.8  },
  { id: 4, left: '85%', top: '75%', char: '✧', size: '12px', delay: '0.3s',  anim: 'animate-pulse', opacity: 0.7  },
  { id: 5, left: '25%', top: '80%', char: '✦', size: '13px', delay: '1.8s',  anim: 'animate-ping',  opacity: 0.78 },
  { id: 6, left: '60%', top: '15%', char: '★', size: '10px', delay: '0.9s',  anim: 'animate-pulse', opacity: 0.72 },
];

interface Props {
  isBack?: boolean;
}

export const ChristmasCardSnowOverlay = memo(({ isBack = false }: Props) => {
  return (
    <div
      className="absolute inset-0 pointer-events-none overflow-hidden rounded-inherit"
      style={{ zIndex: 30 }}
      aria-hidden="true"
    >
      {/* 1ER CONTOUR : ROUGE VIF / SOMBRE NOËL (Bord externe de la carte) */}
      <div
        className="absolute inset-0 pointer-events-none rounded-[inherit]"
        style={{
          border: '3px solid #b91c1c',
          boxShadow: isBack
            ? '0 0 20px rgba(185,28,28,0.7), inset 0 0 8px rgba(153,27,27,0.35)'
            : '0 0 16px rgba(185,28,28,0.65), inset 0 0 6px rgba(153,27,27,0.3)',
        }}
      />

      {/* 2ÈME CONTOUR : DORÉ / OR CHAUD (Juste à l'intérieur, parfaitement aligné) */}
      <div
        className="absolute pointer-events-none"
        style={{
          inset: '3px',
          border: '2.5px solid #d97706',
          borderRadius: 'calc(var(--card-radius, 1rem) - 3px)',
          boxShadow: '0 0 8px rgba(217,119,6,0.5), inset 0 0 6px rgba(180,83,9,0.3)',
        }}
      />

      {/* Ambiance festive subtile */}
      <div
        className="absolute inset-0 rounded-[inherit]"
        style={{
          background: 'radial-gradient(ellipse at 50% 0%, rgba(217,119,6,0.12) 0%, transparent 60%), radial-gradient(ellipse at 50% 100%, rgba(185,28,28,0.08) 0%, transparent 50%)',
          pointerEvents: 'none',
        }}
      />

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
            textShadow: '0 0 6px rgba(200,230,255,0.9), 0 0 14px rgba(180,220,255,0.7)',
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
            animationDuration: s.anim === 'animate-ping' ? '1.8s' : '2.4s',
            opacity: isBack ? s.opacity * 0.7 : s.opacity,
            color: '#fbbf24',
            textShadow: '0 0 8px rgba(251,191,36,0.9), 0 0 18px rgba(245,158,11,0.7)',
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
