import { memo, useEffect, useRef } from 'react';

// Halloween atmospheric embers & spectral sparks — pure canvas
const HalloweenEmbersCanvas = memo(() => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let animId: number;
    const isMobile = window.innerWidth < 768;
    const count = isMobile ? 22 : 45;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    interface Ember {
      x: number;
      y: number;
      size: number;
      speedY: number;
      speedX: number;
      color: string;
      glowColor: string;
      alpha: number;
      wobble: number;
      wobbleSpeed: number;
      wobbleAmp: number;
    }

    // Halloween palette: deep orange, warm amber, eerie purple, spectral green
    const colors = [
      { fill: '#ff6b00', glow: 'rgba(255, 107, 0, 0.9)' },
      { fill: '#f59e0b', glow: 'rgba(245, 158, 11, 0.8)' },
      { fill: '#ff8c00', glow: 'rgba(255, 140, 0, 0.85)' },
      { fill: '#a855f7', glow: 'rgba(168, 85, 247, 0.85)' },
      { fill: '#c084fc', glow: 'rgba(192, 132, 252, 0.75)' },
      { fill: '#4ade80', glow: 'rgba(74, 222, 128, 0.6)' },
    ];

    const weightedColors = [
      ...Array(6).fill(colors[0]),
      ...Array(4).fill(colors[1]),
      ...Array(4).fill(colors[2]),
      ...Array(3).fill(colors[3]),
      ...Array(2).fill(colors[4]),
      colors[5],
    ];

    const embers: Ember[] = Array.from({ length: count }, () => {
      const col = weightedColors[Math.floor(Math.random() * weightedColors.length)];
      return {
        x: Math.random() * window.innerWidth,
        y: window.innerHeight * 0.3 + Math.random() * window.innerHeight * 0.7,
        size: Math.random() * 2.2 + 0.8,
        speedY: -(Math.random() * 0.5 + 0.2),
        speedX: (Math.random() - 0.5) * 0.25,
        color: col.fill,
        glowColor: col.glow,
        alpha: Math.random() * 0.65 + 0.35,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: Math.random() * 0.025 + 0.01,
        wobbleAmp: Math.random() * 0.6 + 0.2,
      };
    });

    let last = performance.now();
    const frameRate = 1000 / (isMobile ? 24 : 45);

    const render = (now: number) => {
      animId = requestAnimationFrame(render);
      if (now - last < frameRate) return;
      last = now;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      for (const e of embers) {
        e.y += e.speedY;
        e.wobble += e.wobbleSpeed;
        e.x += e.speedX + Math.sin(e.wobble) * e.wobbleAmp;

        if (e.y < -10) {
          e.y = h + 10;
          e.x = Math.random() * w;
        }
        if (e.x < -10) e.x = w + 10;
        if (e.x > w + 10) e.x = -10;

        const pulse = 0.65 + 0.35 * Math.sin(e.wobble * 2.2);

        ctx.save();
        ctx.globalAlpha = e.alpha * pulse;
        ctx.shadowBlur = 10;
        ctx.shadowColor = e.glowColor;
        ctx.fillStyle = e.color;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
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
      className="fixed inset-0 pointer-events-none z-[1]"
      style={{ willChange: 'transform' }}
    />
  );
});
HalloweenEmbersCanvas.displayName = 'HalloweenEmbersCanvas';

// Subtle atmospheric fog along the bottom
const SpookyFog = memo(() => (
  <div className="fixed bottom-0 left-0 right-0 h-56 pointer-events-none z-[2] overflow-hidden">
    {/* Deep vignette */}
    <div className="absolute inset-0 bg-gradient-to-t from-[#090111]/90 via-[#18032c]/35 to-transparent" />
    {/* Rolling orange fog wave */}
    <div
      className="absolute -bottom-8 -left-[30%] w-[160%] h-40 bg-gradient-to-r from-orange-600/15 via-amber-500/20 to-orange-600/15 blur-3xl"
      style={{ animation: 'fog-drift 22s ease-in-out infinite alternate' }}
    />
    {/* Rolling purple fog wave */}
    <div
      className="absolute -bottom-4 -right-[30%] w-[160%] h-32 bg-gradient-to-r from-purple-700/15 via-purple-500/20 to-purple-800/15 blur-2xl"
      style={{ animation: 'fog-drift-reverse 18s ease-in-out infinite alternate' }}
    />
  </div>
));
SpookyFog.displayName = 'SpookyFog';

// Corner cobwebs for gothic Halloween vibe
const CornerCobwebs = memo(() => (
  <div className="fixed inset-0 pointer-events-none z-[3] overflow-hidden">
    {/* Top-Left Cobweb */}
    <div className="absolute top-0 left-0 w-36 h-36 sm:w-48 sm:h-48 opacity-45 transition-opacity">
      <svg viewBox="0 0 100 100" className="w-full h-full fill-none stroke-orange-400/40" strokeWidth="1.2">
        <path d="M 0 0 L 100 0" strokeDasharray="2,2" />
        <path d="M 0 0 L 0 100" strokeDasharray="2,2" />
        <line x1="0" y1="0" x2="90" y2="25" />
        <line x1="0" y1="0" x2="75" y2="55" />
        <line x1="0" y1="0" x2="55" y2="75" />
        <line x1="0" y1="0" x2="25" y2="90" />
        {/* Arcs */}
        <path d="M 25 0 Q 23 8 0 25" />
        <path d="M 50 0 Q 42 20 0 50" />
        <path d="M 75 0 Q 60 35 0 75" />
        <path d="M 100 0 Q 75 55 0 100" />
      </svg>
    </div>

    {/* Top-Right Cobweb */}
    <div className="absolute top-0 right-0 w-36 h-36 sm:w-48 sm:h-48 opacity-45 scale-x-[-1] transition-opacity">
      <svg viewBox="0 0 100 100" className="w-full h-full fill-none stroke-purple-400/40" strokeWidth="1.2">
        <path d="M 0 0 L 100 0" strokeDasharray="2,2" />
        <path d="M 0 0 L 0 100" strokeDasharray="2,2" />
        <line x1="0" y1="0" x2="90" y2="25" />
        <line x1="0" y1="0" x2="75" y2="55" />
        <line x1="0" y1="0" x2="55" y2="75" />
        <line x1="0" y1="0" x2="25" y2="90" />
        {/* Arcs */}
        <path d="M 25 0 Q 23 8 0 25" />
        <path d="M 50 0 Q 42 20 0 50" />
        <path d="M 75 0 Q 60 35 0 75" />
        <path d="M 100 0 Q 75 55 0 100" />
      </svg>
    </div>
  </div>
));
CornerCobwebs.displayName = 'CornerCobwebs';

// Subtle floating silhouettes of bats
const SpookyBats = memo(() => (
  <div className="fixed top-8 left-0 right-0 h-40 pointer-events-none z-[2] overflow-hidden">
    <div 
      className="absolute opacity-40 text-foreground/50 transition-all duration-1000"
      style={{
        top: '15%',
        left: '12%',
        animation: 'bat-flutter 8s ease-in-out infinite alternate',
      }}
    >
      <svg className="w-6 h-6 fill-current text-purple-300" viewBox="0 0 24 24">
        <path d="M12 4C9 4 8 7 4 8c-2 0.5-3 3-3 3s2.5 0.5 4 0c2-0.5 4-2 7-1 3-1 5 0.5 7 1 1.5 0.5 4 0 4 0s-1-2.5-3-3c-4-1-5-4-8-4z" />
      </svg>
    </div>

    <div 
      className="absolute opacity-35 text-foreground/50 transition-all duration-1000"
      style={{
        top: '35%',
        right: '18%',
        animation: 'bat-flutter-reverse 11s ease-in-out infinite alternate',
      }}
    >
      <svg className="w-4 h-4 fill-current text-orange-400" viewBox="0 0 24 24">
        <path d="M12 4C9 4 8 7 4 8c-2 0.5-3 3-3 3s2.5 0.5 4 0c2-0.5 4-2 7-1 3-1 5 0.5 7 1 1.5 0.5 4 0 4 0s-1-2.5-3-3c-4-1-5-4-8-4z" />
      </svg>
    </div>
  </div>
));
SpookyBats.displayName = 'SpookyBats';

// Master Halloween overlay — atmosphere, cobwebs, bats, fog & embers
export const HalloweenThemeOverlay = memo(() => (
  <>
    <HalloweenEmbersCanvas />
    <CornerCobwebs />
    <SpookyBats />
    <SpookyFog />
  </>
));

HalloweenThemeOverlay.displayName = 'HalloweenThemeOverlay';
