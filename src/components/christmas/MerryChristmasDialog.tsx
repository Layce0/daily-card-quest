import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Sparkles, Gift, Trophy, Star } from 'lucide-react';
import { useSfx } from '@/hooks/useSfx';
import { cn } from '@/lib/utils';

interface MerryChristmasDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

/** Lightweight 60fps celebratory confetti & sparkling stars canvas */
const ConfettiCanvas = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    const updateSize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    updateSize();
    window.addEventListener('resize', updateSize);

    const colors = ['#f59e0b', '#fbbf24', '#ef4444', '#10b981', '#ffffff', '#e0e7ff'];
    const particles = Array.from({ length: 70 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height * 0.5,
      w: Math.random() * 9 + 4,
      h: Math.random() * 6 + 3,
      color: colors[Math.floor(Math.random() * colors.length)],
      vy: Math.random() * 2.8 + 1.2,
      vx: (Math.random() - 0.5) * 1.8,
      rot: Math.random() * 360,
      vrot: (Math.random() - 0.5) * 7,
      opacity: Math.random() * 0.5 + 0.5,
    }));

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.y += p.vy;
        p.x += p.vx;
        p.rot += p.vrot;
        if (p.y > canvas.height + 20) {
          p.y = -20;
          p.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.opacity;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      animId = requestAnimationFrame(render);
    };

    render();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-[60]" />;
};

export const MerryChristmasDialog = ({ isOpen, onClose }: MerryChristmasDialogProps) => {
  const { t } = useTranslation();
  const { play } = useSfx();

  useEffect(() => {
    if (isOpen) {
      play('legendaryReveal');
    }
  }, [isOpen, play]);

  if (!isOpen) return null;

  return (
    <>
      <ConfettiCanvas />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="merry-christmas-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300 select-none"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "relative w-full max-w-sm sm:max-w-md rounded-3xl overflow-hidden",
            "bg-gradient-to-b from-[#1c0e04] via-[#241206] to-[#0d0502]",
            "border-2 border-amber-400/80 shadow-[0_0_60px_rgba(245,158,11,0.5)]",
            "p-6 text-white text-center flex flex-col items-center",
            "animate-in zoom-in-95 duration-400"
          )}
        >
          {/* Ambient Warm Golden Glow behind modal */}
          <div className="absolute -top-28 left-1/2 -translate-x-1/2 w-80 h-80 bg-gradient-to-b from-amber-400/35 via-yellow-500/20 to-transparent rounded-full blur-3xl pointer-events-none" />

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-black/60 hover:bg-black/90 border border-amber-400/40 text-amber-200 hover:text-white flex items-center justify-center transition-colors active:scale-95"
            aria-label={t('common.close', 'Fermer')}
          >
            <X className="w-4 h-4" />
          </button>

          {/* Festive Golden Ribbon Badge */}
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-amber-500/20 via-yellow-400/30 to-amber-500/20 border border-amber-400/60 text-amber-300 text-[10px] sm:text-[11px] font-black tracking-widest uppercase mb-3 shadow-[0_0_12px_rgba(245,158,11,0.4)]">
            <Sparkles className="w-3.5 h-3.5 text-yellow-300 animate-spin" style={{ animationDuration: '6s' }} />
            <span>★ ÉVÉNEMENT NOËL FLIPZ ★</span>
            <Sparkles className="w-3.5 h-3.5 text-yellow-300 animate-spin" style={{ animationDuration: '6s' }} />
          </div>

          {/* Main Title: 3D Metallic Gold typography */}
          <h2
            id="merry-christmas-title"
            className="text-2xl sm:text-3xl font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-amber-300 to-yellow-400 drop-shadow-[0_2px_12px_rgba(234,179,8,0.8)]"
          >
            🎄 JOYEUX NOËL ! 🎅
          </h2>

          <p className="text-xs sm:text-sm text-amber-200/90 font-semibold mt-1">
            {t('christmas.merryChristmasSubtitle', 'Toutes les fenêtres du Calendrier ont été ouvertes !')}
          </p>

          {/* 3 Celebration Accomplishment Tiles */}
          <div className="grid grid-cols-3 gap-2 sm:gap-2.5 my-4 w-full">
            <div className="flex flex-col items-center justify-center p-3 rounded-2xl bg-gradient-to-b from-amber-950/70 via-black/50 to-amber-950/70 border border-amber-400/40 shadow-md">
              <Gift className="w-5 h-5 text-amber-300 mb-1" />
              <span className="text-lg sm:text-xl font-black text-yellow-300 drop-shadow">25 / 25</span>
              <span className="text-[10px] font-bold text-amber-200/80 uppercase tracking-wide">Cadeaux</span>
            </div>

            <div className="flex flex-col items-center justify-center p-3 rounded-2xl bg-gradient-to-b from-amber-950/70 via-black/50 to-amber-950/70 border border-amber-400/40 shadow-md">
              <Trophy className="w-5 h-5 text-yellow-400 mb-1" />
              <span className="text-lg sm:text-xl font-black text-amber-300 drop-shadow">100%</span>
              <span className="text-[10px] font-bold text-amber-200/80 uppercase tracking-wide">Complété</span>
            </div>

            <div className="flex flex-col items-center justify-center p-3 rounded-2xl bg-gradient-to-b from-amber-950/70 via-black/50 to-amber-950/70 border border-amber-400/40 shadow-md">
              <Star className="w-5 h-5 text-yellow-300 mb-1 fill-yellow-400" />
              <span className="text-lg sm:text-xl font-black text-yellow-300 drop-shadow">Étoile F</span>
              <span className="text-[10px] font-bold text-amber-200/80 uppercase tracking-wide">Illuminée</span>
            </div>
          </div>

          {/* Congratulations Card Message */}
          <div className="w-full p-3 sm:p-3.5 rounded-2xl bg-white/[0.04] border border-amber-400/25 text-xs sm:text-sm text-slate-200/90 leading-relaxed mb-5 shadow-inner">
            {t(
              'christmas.merryChristmasMessage',
              "Félicitations pour avoir complété le Calendrier de l'Avent FLIPZ ! Que la magie des fêtes illumine votre collection de cartes."
            )}
          </div>

          {/* Action Button: Admire the tree */}
          <button
            type="button"
            onClick={() => {
              play('navClick');
              onClose();
            }}
            className={cn(
              "w-full py-3.5 px-6 rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wider",
              "bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-400 hover:to-yellow-300",
              "text-amber-950 shadow-[0_8px_25px_rgba(245,158,11,0.5)] border border-amber-200/90",
              "active:scale-95 transition-all flex items-center justify-center gap-2 group cursor-pointer"
            )}
          >
            <Sparkles className="w-4 h-4 text-amber-950 group-hover:rotate-45 transition-transform" />
            <span>{t('christmas.admireTree', 'Admirer le Sapin 🌟')}</span>
          </button>
        </div>
      </div>
    </>
  );
};
