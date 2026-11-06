import { memo, useEffect, useRef } from 'react';

// Christmas atmospheric falling snow & golden fairy dust — pure canvas 60fps
const ChristmasSnowCanvas = memo(() => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let animId: number;
    const isMobile = window.innerWidth < 768;
    const count = isMobile ? 35 : 70;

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
      isSparkle: boolean;
    }

    const flakes: Snowflake[] = Array.from({ length: count }, (_, i) => {
      const isSparkle = i % 5 === 0;
      return {
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        radius: isSparkle ? Math.random() * 2 + 1.2 : Math.random() * 2.5 + 0.8,
        speedY: Math.random() * 0.8 + 0.35,
        speedX: (Math.random() - 0.5) * 0.3,
        alpha: Math.random() * 0.6 + 0.3,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: Math.random() * 0.02 + 0.01,
        wobbleAmp: Math.random() * 0.8 + 0.3,
        isSparkle,
      };
    });

    let last = performance.now();
    const frameRate = 1000 / (isMobile ? 30 : 60);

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

        const pulse = 0.7 + 0.3 * Math.sin(f.wobble * 2.5);

        ctx.save();
        if (f.isSparkle) {
          // Étoile dorée scintillante
          ctx.fillStyle = `rgba(251, 191, 36, ${f.alpha * pulse})`;
          ctx.shadowColor = 'rgba(245, 158, 11, 0.8)';
          ctx.shadowBlur = 6;
        } else {
          // Flocon de neige blanc / bleuté doux
          ctx.fillStyle = `rgba(240, 249, 255, ${f.alpha * pulse})`;
          ctx.shadowColor = 'rgba(186, 230, 253, 0.6)';
          ctx.shadowBlur = 4;
        }

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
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
      className="fixed inset-0 pointer-events-none z-[12] w-full h-full"
      style={{ willChange: 'transform' }}
    />
  );
});

ChristmasSnowCanvas.displayName = 'ChristmasSnowCanvas';

export const ChristmasThemeOverlay = memo(() => {
  return (
    <div className="fixed inset-0 pointer-events-none z-[12] overflow-hidden">
      {/* Halo festif rouge rubis et or boréal en haut de l'écran */}
      <div
        className="absolute -top-32 left-1/2 -translate-x-1/2 w-[120vw] h-96 rounded-full opacity-40 blur-3xl pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(220, 38, 38, 0.45) 0%, rgba(245, 158, 11, 0.25) 45%, transparent 75%)',
        }}
      />

      {/* Chute de neige & poussières féeriques */}
      <ChristmasSnowCanvas />
    </div>
  );
});

ChristmasThemeOverlay.displayName = 'ChristmasThemeOverlay';
