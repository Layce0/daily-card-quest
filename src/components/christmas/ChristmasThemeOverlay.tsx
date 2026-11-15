import { memo, useEffect, useRef } from 'react';
import midnightImg from '@/assets/christmas-midnight.jpg';

// Christmas atmospheric falling snow — canvas with 3 depth layers & gentle horizontal sway
const ChristmasSnowCanvas = memo(() => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const theme = getComputedStyle(document.documentElement);
    const snowColor = theme.getPropertyValue('--christmas-snow').trim();
    const frostColor = theme.getPropertyValue('--christmas-frost').trim();

    let animId: number;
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
          ctx.fillStyle = `hsl(${snowColor} / ${f.alpha})`;
          ctx.shadowColor = `hsl(${frostColor} / .4)`;
          ctx.shadowBlur = 6;
        } else if (f.layer === 2) {
          // Crisp midground snowflake
          ctx.fillStyle = `hsl(${snowColor} / ${f.alpha})`;
          ctx.shadowColor = `hsl(${snowColor} / .25)`;
          ctx.shadowBlur = 3;
        } else {
          // Subtle background dust flake
          ctx.fillStyle = `hsl(${frostColor} / ${f.alpha})`;
        }

        ctx.fill();
        ctx.restore();
      }
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-[4] w-full h-full"
      style={{ opacity: 0.9 }}
    />
  );
});
ChristmasSnowCanvas.displayName = 'ChristmasSnowCanvas';

// Shared seasonal scenery stays below the interactive application.
export const ChristmasThemeOverlay = memo(() => (
  <>
    <div className="christmas-world fixed inset-0 pointer-events-none z-[2] overflow-hidden" aria-hidden="true"><img src={midnightImg} alt="" width={1536} height={1024} className="w-full h-full object-cover" /></div>
    <ChristmasSnowCanvas />
  </>
));
ChristmasThemeOverlay.displayName = 'ChristmasThemeOverlay';
