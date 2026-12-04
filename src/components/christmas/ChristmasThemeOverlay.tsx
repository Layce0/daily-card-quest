import { memo, useEffect, useRef } from 'react';
import midnightImg from '@/assets/christmas-midnight.jpg';

const ChristmasSnowCanvas = memo(() => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const snowColor = getComputedStyle(document.documentElement).getPropertyValue('--christmas-snow').trim();
    const isMobile = window.innerWidth < 768;
    const flakes = Array.from({ length: isMobile ? 20 : 40 }, () => ({
      x: Math.random(), y: Math.random(), radius: .8 + Math.random() * 1.8,
      speed: .000018 + Math.random() * .000035, alpha: .25 + Math.random() * .4,
      phase: Math.random() * Math.PI * 2,
    }));
    const frameInterval = isMobile ? 1000 / 24 : 1000 / 30;
    let animId = 0;
    let last = 0;
    const draw = (delta: number, now: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = `hsl(${snowColor})`;
      for (const flake of flakes) {
        flake.y = (flake.y + flake.speed * delta) % 1;
        const x = flake.x * canvas.width + Math.sin(now * .0004 + flake.phase) * 12;
        ctx.globalAlpha = flake.alpha;
        ctx.beginPath();
        ctx.arc(x, flake.y * canvas.height, flake.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      draw(0, 0);
    };
    const render = (now: number) => {
      animId = requestAnimationFrame(render);
      if (now - last < frameInterval) return;
      const delta = last ? Math.min(now - last, 60) : 0;
      last = now;
      draw(delta, now);
    };
    const sync = () => {
      cancelAnimationFrame(animId);
      last = 0;
      if (!document.hidden && !motion.matches) animId = requestAnimationFrame(render);
      else draw(0, 0);
    };
    resize();
    sync();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    return () => {
      if (animId !== undefined) cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
    };
  }, []);
  return <canvas ref={canvasRef} aria-hidden="true" className="christmas-snowfall fixed inset-0 pointer-events-none z-30 w-full h-full" />;
});
ChristmasSnowCanvas.displayName = 'ChristmasSnowCanvas';

export const ChristmasThemeOverlay = memo(() => (
  <>
    <div className="christmas-world fixed inset-0 pointer-events-none z-[2] overflow-hidden" aria-hidden="true"><img src={midnightImg} alt="" width={1536} height={1024} decoding="async" className="w-full h-full object-cover" /></div>
    <div className="christmas-frost-edges fixed inset-0 pointer-events-none z-30" aria-hidden="true" />
    <ChristmasSnowCanvas />
  </>
));
ChristmasThemeOverlay.displayName = 'ChristmasThemeOverlay';
