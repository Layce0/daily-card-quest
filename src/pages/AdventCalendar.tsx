import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navigation } from '@/components/Navigation';
import { AdventOpeningDialog } from '@/components/christmas/AdventOpeningDialog';
import { 
  useAdventCalendar, 
  useClaimAdventDoor, 
  resetAdventTestClaims, 
  setAdventDayOverride,
  getRewardLabel,
  type AdventDoor 
} from '@/hooks/useAdventCalendar';
import { useAuth } from '@/contexts/AuthContext';
import { useSfx } from '@/hooks/useSfx';
import { toast } from 'sonner';
import { ChevronLeft, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import christmasTreeImg from '/christmas-tree-gifts.jpg';

// Focal coordinates (x%, y%) for each gift in the 1024x576 scene
const DAY_FOCUS: Record<number, { x: number; y: number }> = {
  1:  { x: 8.5, y: 83 },
  2:  { x: 22, y: 83 },
  3:  { x: 33, y: 83 },
  4:  { x: 44, y: 83 },
  5:  { x: 55, y: 83 },
  6:  { x: 67, y: 83 },
  7:  { x: 12, y: 70 },
  8:  { x: 21, y: 68 },
  9:  { x: 30, y: 70 },
  10: { x: 39, y: 68 },
  11: { x: 27, y: 56 },
  12: { x: 37, y: 56 },
  13: { x: 50, y: 60 },
  14: { x: 75, y: 83 },
  15: { x: 84, y: 83 },
  16: { x: 93, y: 83 },
  17: { x: 84, y: 72 },
  18: { x: 91, y: 70 },
  19: { x: 71, y: 70 },
  20: { x: 70, y: 56 },
  21: { x: 80, y: 58 },
  22: { x: 78, y: 70 },
  23: { x: 62, y: 66 },
  24: { x: 61, y: 56 },
  25: { x: 50, y: 68 },
};

export default function AdventCalendarPage() {
  const navigate = useNavigate();
  const { user, isAdmin, isModerator } = useAuth();
  const { play } = useSfx();
  const { doors, todayDay } = useAdventCalendar();
  const { mutateAsync: claimDoor, isPending: isClaiming } = useClaimAdventDoor();

  const [openingDoor, setOpeningDoor] = useState<AdventDoor | null>(null);
  const [isZoomed, setIsZoomed] = useState(true);

  const containerRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 390,
    height: typeof window !== 'undefined' ? window.innerHeight - 120 : 700,
  });

  // Track container dimensions dynamically on resize and orientation changes
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setContainerSize({
          width: rect.width,
          height: rect.height,
        });
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  const activeDay = todayDay || 1;
  const focus = DAY_FOCUS[activeDay] || { x: 8.5, y: 83 };

  // Door #1 data
  const door1 = doors.find(d => d.day === 1) || {
    day: 1,
    reward: { 
      booster: { type: 'standard' as const, count: 1, name: 'Booster Standard' }, 
      message: "🎄 Joyeux 1er Décembre ! Le Calendrier de l'Avent FLIPZ est ouvert !" 
    },
    claimed: false,
    status: 'available' as const,
  };
  const isDoor1Claimed = door1.status === 'claimed';

  // Compute camera stage transform:
  // - In Full View (!isZoomed): fit entire 1024x576 scene (contain) so ALL 25 gifts + tree are 100% visible
  // - In Zoom View (isZoomed): cover entire screen + extra zoom focused on the day's gift
  const { scale, tx, ty } = useMemo(() => {
    const W = containerSize.width;
    const H = containerSize.height;

    if (!isZoomed) {
      // Full view (contain): fit the entire 1024x576 scene inside the viewport
      const fullScale = Math.min(W / 1024, H / 576);
      const renderedW = 1024 * fullScale;
      const renderedH = 576 * fullScale;
      const tx = (W - renderedW) / 2;
      const ty = (H - renderedH) / 2;
      return { scale: fullScale, tx, ty };
    }

    // Zoomed view: cover 100% of the screen + 1.35x zoom on the day's gift
    const coverScale = Math.max(W / 1024, H / 576);
    const zoomScale = coverScale * 1.35;
    const renderedW = 1024 * zoomScale;
    const renderedH = 576 * zoomScale;

    const targetX = (focus.x / 100) * renderedW;
    const targetY = (focus.y / 100) * renderedH;

    // Center gift horizontally in viewport
    const desiredX = W * 0.5;
    // Position gift comfortably in lower area (approx 74% of viewport height) so the tree is framed above
    const desiredY = H * 0.74;

    let tx = desiredX - targetX;
    let ty = desiredY - targetY;

    // Clamp so stage edges never reveal empty background when zoomed
    tx = Math.min(0, Math.max(W - renderedW, tx));
    ty = Math.min(0, Math.max(H - renderedH, ty));

    return { scale: zoomScale, tx, ty };
  }, [containerSize, isZoomed, focus]);

  // Click on Gift #1
  const handleOpenGift1 = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    play('navClick');
    if (isDoor1Claimed) {
      toast.info(`Cadeau n°1 déjà récupéré : ${getRewardLabel(door1.reward)} ✓`);
    } else {
      setOpeningDoor(door1);
    }
  };

  // Click anywhere else on the scene / other gifts
  const handleOtherGiftsClick = () => {
    play('navClick');
    toast.info("Il faut attendre encore un peu");
  };

  const handleClaim = async (day: number) => {
    try {
      await claimDoor(day);
      play('collectSuccess');
      setOpeningDoor(null);
      toast.success('🎄 Cadeau n°1 récupéré avec succès ! (Booster Standard ajouté)');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Impossible de récupérer ce cadeau.');
    }
  };

  const isDevOrMod = import.meta.env.DEV || isAdmin || isModerator;

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#0a1628] text-white overflow-hidden pb-16 select-none relative">
      {/* Floating Header */}
      <header className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-4 pt-3 pb-3 bg-gradient-to-b from-black/85 via-black/40 to-transparent backdrop-blur-[2px] pointer-events-auto">
        <button
          onClick={() => {
            play('navClick');
            navigate('/');
          }}
          className="flex items-center gap-1 text-xs font-bold text-red-200 hover:text-white transition-colors bg-red-950/60 border border-red-500/30 px-3 py-1.5 rounded-xl backdrop-blur-md active:scale-95 shadow-md"
        >
          <ChevronLeft className="w-4 h-4" />
          Retour
        </button>

        <div className="flex flex-col items-center pointer-events-none">
          <h1 className="text-sm font-black uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
            🎄 Calendrier de l'Avent
          </h1>
          <p className="text-[10px] text-red-200 font-bold tracking-wide drop-shadow-md">FLIPZ Noël 2024</p>
        </div>

        {/* Claimed badge */}
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/80 border border-slate-700/60 text-[11px] font-bold shadow-md">
          <span className="text-yellow-300 font-black">Jour {activeDay}</span>
          {isDoor1Claimed && <span className="text-emerald-400 font-black">✓</span>}
        </div>
      </header>

      {/* Full-Screen Interactive Viewport: fills 100% of space between header & bottom nav */}
      <div 
        ref={containerRef}
        onClick={handleOtherGiftsClick}
        className="relative flex-1 w-full h-full overflow-hidden bg-[#070e1b] cursor-pointer"
      >
        {/* Ambient Falling Snowflakes */}
        <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
          {[...Array(16)].map((_, i) => (
            <span
              key={i}
              className="absolute text-white/30 animate-bounce select-none pointer-events-none drop-shadow"
              style={{
                left: `${(i * 6.5 + 2) % 98}%`,
                top: `${(i * 8.5 + 3) % 85}%`,
                fontSize: `${11 + (i % 4) * 4}px`,
                animationDuration: `${3.0 + (i % 3) * 0.8}s`,
                animationDelay: `${i * 0.25}s`,
              }}
            >
              ❄
            </span>
          ))}
        </div>

        {/* Zoom & Pan Camera Stage (1024x576 native, hardware-accelerated transform) */}
        <div
          className="absolute top-0 left-0 transition-transform duration-700 ease-out origin-top-left will-change-transform"
          style={{
            width: '1024px',
            height: '576px',
            transform: `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`,
          }}
        >
          {/* Christmas Tree & Gifts Background Image */}
          <img
            src={christmasTreeImg}
            alt="Sapin de Noël FLIPZ avec tous les cadeaux"
            className="w-full h-full object-fill select-none pointer-events-none"
            draggable={false}
          />

          {/* Completely Invisible Hitbox ONLY on Gift #1 (Bottom Left) */}
          <button
            type="button"
            onClick={handleOpenGift1}
            style={{
              left: '1%',
              top: '72%',
              width: '14.8%',
              height: '22%',
            }}
            className="absolute z-20 select-none cursor-pointer bg-transparent border-0 outline-none ring-0 focus:outline-none focus:ring-0 active:opacity-60 transition-opacity"
            title={isDoor1Claimed ? "Cadeau n°1 (Déjà récupéré ✓)" : "Cadeau n°1"}
            aria-label="Cadeau numéro 1"
          />
        </div>

        {/* Floating Zoom Toggle Pill (Top-Right under header) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            play('navClick');
            setIsZoomed(z => !z);
          }}
          className="absolute top-16 right-3 z-30 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/70 hover:bg-black/90 border border-white/25 backdrop-blur-md text-white text-[11px] font-bold shadow-xl active:scale-95 transition-all"
        >
          {isZoomed ? (
            <>
              <ZoomOut className="w-3.5 h-3.5 text-yellow-300" />
              <span>Vue complète</span>
            </>
          ) : (
            <>
              <ZoomIn className="w-3.5 h-3.5 text-yellow-300" />
              <span>Zoom J{activeDay}</span>
            </>
          )}
        </button>

        {/* Dev / Test Controls (Floating Bottom-Left) */}
        {isDevOrMod && (
          <div 
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-3 left-3 z-30 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/75 border border-amber-500/30 text-[11px] text-amber-300 backdrop-blur-md shadow-lg"
          >
            <button
              onClick={() => {
                resetAdventTestClaims(user?.id);
                toast.info('Cadeau n°1 réinitialisé (mode test) !');
              }}
              className="hover:text-amber-100 flex items-center gap-1 underline transition-colors"
            >
              <RotateCcw className="w-3 h-3" /> Reset J1
            </button>
            <span>•</span>
            <button
              onClick={() => {
                const nextDay = activeDay === 1 ? 2 : activeDay === 2 ? 25 : 1;
                setAdventDayOverride(nextDay);
                toast.info(`Test focus : Jour ${nextDay}`);
              }}
              className="hover:text-amber-100 underline transition-colors"
            >
              Focus J{activeDay}
            </button>
          </div>
        )}

        {/* Subtle Top & Bottom Vignettes */}
        <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/60 to-transparent pointer-events-none z-20" />
      </div>

      {/* Opening Dialog Animation */}
      <AdventOpeningDialog
        door={openingDoor}
        onClose={() => setOpeningDoor(null)}
        onClaim={handleClaim}
        isClaiming={isClaiming}
      />

      {/* Bottom Navigation */}
      <Navigation />
    </div>
  );
}
