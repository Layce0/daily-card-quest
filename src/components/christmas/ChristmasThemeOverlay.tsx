import { memo, useEffect, useRef } from 'react';

// Christmas atmospheric falling snow — canvas with 3 depth layers & gentle horizontal sway
const ChristmasSnowCanvas = memo(() => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let animId: number | undefined;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isMobile = window.innerWidth < 768;
    const count = isMobile ? 28 : 55;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    interface Snowflake {
      x: number;
      y: number;
      radius: number;
      speedY: number;
      speedX: number;
      alpha: number;
      wobble: number;
      wobbleSpeed: number;
      wobbleAmp: number;
      layer: 1 | 2 | 3; // 1 = background faint, 2 = midground, 3 = foreground soft
    }

    const flakes: Snowflake[] = Array.from({ length: count }, () => {
      const layer = (Math.random() < 0.25 ? 3 : Math.random() < 0.65 ? 2 : 1) as 1 | 2 | 3;
      const radius = layer === 3 ? Math.random() * 2.2 + 2.5 : layer === 2 ? Math.random() * 1.5 + 1.2 : Math.random() * 0.9 + 0.6;
      return {
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        radius,
        speedY: layer === 3 ? Math.random() * 0.9 + 0.8 : layer === 2 ? Math.random() * 0.6 + 0.4 : Math.random() * 0.35 + 0.2,
        speedX: (Math.random() - 0.5) * 0.3,
        alpha: layer === 3 ? Math.random() * 0.4 + 0.45 : layer === 2 ? Math.random() * 0.3 + 0.35 : Math.random() * 0.2 + 0.15,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: Math.random() * 0.02 + 0.008,
        wobbleAmp: layer === 3 ? Math.random() * 1.2 + 0.8 : Math.random() * 0.7 + 0.3,
        layer,
      };
    });

    let last = performance.now();
    const frameRate = 1000 / (isMobile ? 30 : 50);

    const render = (now: number) => {
      animId = requestAnimationFrame(render);
      if (now - last < frameRate) return;
      last = now;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      for (const f of flakes) {
        f.y += f.speedY;
        f.wobble += f.wobbleSpeed;
        f.x += f.speedX + Math.sin(f.wobble) * f.wobbleAmp;

        if (f.y > h + 10) {
          f.y = -10;
          f.x = Math.random() * w;
        }
        if (f.x < -10) f.x = w + 10;
        if (f.x > w + 10) f.x = -10;

        ctx.save();
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);

        if (f.layer === 3) {
          // Soft glowing foreground snowflake
          ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
          ctx.shadowColor = 'rgba(168, 85, 247, 0.4)';
          ctx.shadowBlur = 6;
        } else if (f.layer === 2) {
          // Crisp midground snowflake
          ctx.fillStyle = `rgba(240, 245, 255, ${f.alpha})`;
          ctx.shadowColor = 'rgba(255, 255, 255, 0.25)';
          ctx.shadowBlur = 3;
        } else {
          // Subtle background dust flake
          ctx.fillStyle = `rgba(220, 230, 255, ${f.alpha})`;
        }

        ctx.fill();
        ctx.restore();
      }
    };

    const syncMotion = () => {
      if (animId !== undefined) cancelAnimationFrame(animId);
      animId = undefined;
      if (!document.hidden && !motion.matches) {
        last = performance.now();
        animId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
    document.addEventListener('visibilitychange', syncMotion);
    motion.addEventListener('change', syncMotion);
    syncMotion();

    return () => {
      if (animId !== undefined) cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', syncMotion);
      motion.removeEventListener('change', syncMotion);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-30 w-full h-full"
      data-christmas-snow=""
      aria-hidden="true"
      style={{ opacity: 0.8 }}
    />
  );
});
ChristmasSnowCanvas.displayName = 'ChristmasSnowCanvas';

// Festive Corner Garland & Winter Motifs
const ChristmasCornerGarland = memo(() => (
  <div className="fixed inset-0 pointer-events-none z-[5] overflow-hidden">
    {/* Top-Left Festive Pine & Berries Accent */}
    <div className="absolute top-0 left-0 w-32 h-32 sm:w-44 sm:h-44 opacity-60 transition-opacity">
      <svg viewBox="0 0 100 100" className="w-full h-full fill-none" strokeWidth="1.2">
        {/* Soft pine needles */}
        <path d="M 0 0 C 20 15, 35 10, 55 5" stroke="rgba(16, 185, 129, 0.5)" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M 0 0 C 15 25, 20 40, 25 60" stroke="rgba(16, 185, 129, 0.45)" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M 12 10 L 22 4" stroke="rgba(52, 211, 153, 0.6)" strokeWidth="1.5" />
        <path d="M 25 10 L 35 3" stroke="rgba(52, 211, 153, 0.6)" strokeWidth="1.5" />
        <path d="M 8 20 L 3 30" stroke="rgba(52, 211, 153, 0.6)" strokeWidth="1.5" />
        <path d="M 14 32 L 6 44" stroke="rgba(52, 211, 153, 0.6)" strokeWidth="1.5" />
        {/* Golden light beads */}
        <circle cx="28" cy="18" r="2.2" fill="#fbbf24" style={{ filter: 'drop-shadow(0 0 5px rgba(251, 191, 36, 0.9))' }} />
        <circle cx="15" cy="35" r="2" fill="#fbbf24" style={{ filter: 'drop-shadow(0 0 4px rgba(251, 191, 36, 0.8))' }} />
        {/* Red Holly Berries */}
        <circle cx="20" cy="16" r="3" fill="#dc2626" style={{ filter: 'drop-shadow(0 0 4px rgba(220, 38, 38, 0.7))' }} />
        <circle cx="23" cy="21" r="2.6" fill="#ef4444" style={{ filter: 'drop-shadow(0 0 4px rgba(239, 68, 68, 0.7))' }} />
      </svg>
    </div>

    {/* Top-Right Festive Pine & Berries Accent */}
    <div className="absolute top-0 right-0 w-32 h-32 sm:w-44 sm:h-44 opacity-60 scale-x-[-1] transition-opacity">
      <svg viewBox="0 0 100 100" className="w-full h-full fill-none" strokeWidth="1.2">
        <path d="M 0 0 C 20 15, 35 10, 55 5" stroke="rgba(16, 185, 129, 0.5)" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M 0 0 C 15 25, 20 40, 25 60" stroke="rgba(16, 185, 129, 0.45)" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M 12 10 L 22 4" stroke="rgba(52, 211, 153, 0.6)" strokeWidth="1.5" />
        <path d="M 25 10 L 35 3" stroke="rgba(52, 211, 153, 0.6)" strokeWidth="1.5" />
        <path d="M 8 20 L 3 30" stroke="rgba(52, 211, 153, 0.6)" strokeWidth="1.5" />
        <path d="M 14 32 L 6 44" stroke="rgba(52, 211, 153, 0.6)" strokeWidth="1.5" />
        <circle cx="28" cy="18" r="2.2" fill="#fbbf24" style={{ filter: 'drop-shadow(0 0 5px rgba(251, 191, 36, 0.9))' }} />
        <circle cx="15" cy="35" r="2" fill="#fbbf24" style={{ filter: 'drop-shadow(0 0 4px rgba(251, 191, 36, 0.8))' }} />
        <circle cx="20" cy="16" r="3" fill="#dc2626" style={{ filter: 'drop-shadow(0 0 4px rgba(220, 38, 38, 0.7))' }} />
        <circle cx="23" cy="21" r="2.6" fill="#ef4444" style={{ filter: 'drop-shadow(0 0 4px rgba(239, 68, 68, 0.7))' }} />
      </svg>
    </div>
  </div>
));
ChristmasCornerGarland.displayName = 'ChristmasCornerGarland';

// Soft Winter Aurora / Purple Glow along top and bottom
const ChristmasAuroraGlow = memo(() => (
  <div className="fixed inset-0 pointer-events-none z-[2] overflow-hidden">
    {/* Top winter glow */}
    <div
      className="absolute top-0 left-0 right-0 h-44 opacity-40 transition-opacity"
      style={{
        background: 'radial-gradient(ellipse 90% 40% at 50% 0%, rgba(168, 85, 247, 0.25) 0%, rgba(30, 58, 138, 0.15) 50%, transparent 80%)',
      }}
    />
    {/* Bottom festive snow warmth */}
    <div
      className="absolute bottom-0 left-0 right-0 h-32 opacity-30 transition-opacity"
      style={{
        background: 'radial-gradient(ellipse 100% 40% at 50% 100%, rgba(220, 38, 38, 0.2) 0%, rgba(126, 34, 206, 0.15) 50%, transparent 80%)',
      }}
    />
  </div>
));
ChristmasAuroraGlow.displayName = 'ChristmasAuroraGlow';

// Master Christmas theme overlay
export const ChristmasThemeOverlay = memo(() => (
  <>
    <ChristmasSnowCanvas />
    <ChristmasCornerGarland />
    <ChristmasAuroraGlow />
  </>
));

ChristmasThemeOverlay.displayName = 'ChristmasThemeOverlay';
