import { useState, useMemo } from 'react';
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
import { ChevronLeft, Sparkles, Check, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import christmasTreeImg from '/christmas-tree-gifts.jpg';

// Focal coordinates (x%, y%) for each gift in the 1024x576 scene
const DAY_FOCUS: Record<number, { x: number; y: number }> = {
  1:  { x: 10, y: 82 },
  2:  { x: 22, y: 82 },
  3:  { x: 33, y: 82 },
  4:  { x: 44, y: 82 },
  5:  { x: 55, y: 82 },
  6:  { x: 67, y: 82 },
  7:  { x: 12, y: 70 },
  8:  { x: 21, y: 68 },
  9:  { x: 30, y: 70 },
  10: { x: 39, y: 68 },
  11: { x: 27, y: 56 },
  12: { x: 37, y: 56 },
  13: { x: 50, y: 60 },
  14: { x: 75, y: 82 },
  15: { x: 84, y: 82 },
  16: { x: 93, y: 82 },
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

  const activeDay = todayDay || 1;
  const currentFocus = DAY_FOCUS[activeDay] || { x: 10, y: 82 };

  // Door #1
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

  // Click on Gift #1
  const handleOpenGift1 = () => {
    play('navClick');
    if (isDoor1Claimed) {
      toast.info(`Cadeau n°1 déjà récupéré : ${getRewardLabel(door1.reward)} ✓`);
    } else {
      setOpeningDoor(door1);
    }
  };

  // Click on any other gift in the pile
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
    <div className="min-h-screen flex flex-col bg-[#0a1628] text-white overflow-x-hidden pb-20 select-none">
      {/* Snowflake ambient particles */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        {[...Array(14)].map((_, i) => (
          <span
            key={i}
            className="absolute text-white/20 animate-bounce select-none pointer-events-none"
            style={{
              left: `${(i * 7.5 + 3) % 100}%`,
              top: `${(i * 9 + 4) % 80}%`,
              fontSize: `${10 + (i % 4) * 4}px`,
              animationDuration: `${3.2 + (i % 3)}s`,
              animationDelay: `${i * 0.35}s`,
            }}
          >
            ❄
          </span>
        ))}
      </div>

      {/* Top Header */}
      <header className="relative z-10 flex items-center justify-between px-4 pt-3 pb-2 shrink-0">
        <button
          onClick={() => {
            play('navClick');
            navigate('/');
          }}
          className="flex items-center gap-1 text-xs font-bold text-red-300 hover:text-red-200 transition-colors bg-red-950/40 border border-red-500/30 px-2.5 py-1.5 rounded-xl backdrop-blur-md active:scale-95"
        >
          <ChevronLeft className="w-4 h-4" />
          Retour
        </button>

        <div className="flex flex-col items-center">
          <h1 className="text-sm font-black uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 drop-shadow-md">
            🎄 Calendrier de l'Avent
          </h1>
          <p className="text-[10px] text-red-200 font-bold tracking-wide">FLIPZ Noël 2024</p>
        </div>

        {/* Claimed badge */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-700/60 text-[11px] font-bold">
          <span className="text-yellow-300 font-black">Jour {activeDay}</span>
          {isDoor1Claimed && <span className="text-emerald-400 font-black">✓</span>}
        </div>
      </header>

      {/* Main Interactive Scene: fills portrait phone screen dynamically */}
      <div className="relative z-10 w-full max-w-md mx-auto px-2 flex-1 flex flex-col justify-center">
        {/* Immersive Viewport */}
        <div 
          onClick={handleOtherGiftsClick}
          className="relative w-full h-[52vh] sm:h-[58vh] max-h-[520px] rounded-3xl overflow-hidden border-2 border-red-900/60 shadow-[0_0_40px_rgba(220,38,38,0.4)] bg-black cursor-pointer"
        >
          {/* Zoom & Pan Camera Stage */}
          <div
            className="w-full h-full relative transition-all duration-700 ease-out"
            style={{
              transform: isZoomed ? 'scale(1.9)' : 'scale(1)',
              transformOrigin: isZoomed ? `${currentFocus.x}% ${currentFocus.y}%` : '50% 50%',
            }}
          >
            {/* Background image */}
            <img
              src={christmasTreeImg}
              alt="Sapin de Noël FLIPZ avec tous les cadeaux"
              className="w-full h-full object-cover select-none pointer-events-none"
            />

            {/* Completely Invisible Hitbox ONLY on Gift #1 (Bottom Left) */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleOpenGift1();
              }}
              style={{
                left: '1%',
                top: '72%',
                width: '14.8%',
                height: '22%',
              }}
              className="absolute z-20 select-none cursor-pointer bg-transparent border-0 outline-none ring-0 focus:outline-none focus:ring-0 active:opacity-70 transition-opacity"
              title={isDoor1Claimed ? "Cadeau n°1 (Déjà récupéré ✓)" : "Cadeau n°1"}
              aria-label="Cadeau numéro 1"
            />
          </div>

          {/* Zoom Toggle Pill (Top-Right of Scene) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              play('navClick');
              setIsZoomed(z => !z);
            }}
            className="absolute top-3 right-3 z-30 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/70 hover:bg-black/90 border border-white/20 backdrop-blur-md text-white text-[11px] font-bold shadow-lg active:scale-95 transition-all"
          >
            {isZoomed ? (
              <>
                <ZoomOut className="w-3.5 h-3.5 text-yellow-300" />
                <span>Dézoomer</span>
              </>
            ) : (
              <>
                <ZoomIn className="w-3.5 h-3.5 text-yellow-300" />
                <span>Zoom Jour {activeDay}</span>
              </>
            )}
          </button>

          {/* Vignette Gradients */}
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-black/40 to-transparent pointer-events-none" />
        </div>

        {/* Action Button & Instructions: docked cleanly below the scene */}
        <div className="w-full mt-3 flex flex-col items-center gap-1.5 shrink-0">
          {!isDoor1Claimed ? (
            <button
              type="button"
              onClick={handleOpenGift1}
              className="w-full bg-gradient-to-b from-[#ffea38] via-[#ffd000] to-[#f59e0b] hover:brightness-110 active:translate-y-1 text-black font-black text-xs sm:text-sm uppercase px-6 py-3.5 rounded-2xl border-2 border-black border-b-[6px] border-b-amber-700 shadow-[0_8px_25px_rgba(245,158,11,0.6)] tracking-wide flex items-center justify-center gap-2 select-none transition-all active:border-b-2"
            >
              <Sparkles className="w-5 h-5 fill-black stroke-black animate-pulse" />
              <span>OUVRIR LE CADEAU 1 🎁</span>
            </button>
          ) : (
            <div className="w-full bg-emerald-950/85 border border-emerald-500/50 text-emerald-300 font-black text-xs uppercase px-4 py-3 rounded-2xl flex items-center justify-center gap-2 backdrop-blur-md shadow-lg">
              <Check className="w-4 h-4 text-emerald-400 stroke-[3]" />
              <span>CADEAU 1 DÉJÀ RÉCUPÉRÉ (BOOSTER STANDARD) ✓</span>
            </div>
          )}

          <p className="text-[11px] text-red-200/80 font-semibold text-center">
            Touche le cadeau n°1 ou clique sur le bouton pour récupérer ta récompense !
          </p>

          {/* Test / Reset Button for dev */}
          {isDevOrMod && (
            <div className="flex items-center gap-3 mt-1 text-[11px] text-amber-300/80">
              <button
                onClick={() => {
                  resetAdventTestClaims(user?.id);
                  toast.info('Cadeau n°1 réinitialisé (mode test) !');
                }}
                className="hover:text-amber-200 flex items-center gap-1 underline transition-colors"
              >
                <RotateCcw className="w-3 h-3" /> Réinitialiser
              </button>
              <span>•</span>
              <button
                onClick={() => {
                  const nextDay = activeDay === 1 ? 2 : activeDay === 2 ? 25 : 1;
                  setAdventDayOverride(nextDay);
                  toast.info(`Test focus : Jour ${nextDay}`);
                }}
                className="hover:text-amber-200 underline transition-colors"
              >
                Changer jour focus (J{activeDay})
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Opening Dialog Animation */}
      <AdventOpeningDialog
        door={openingDoor}
        onClose={() => setOpeningDoor(null)}
        onClaim={handleClaim}
        isClaiming={isClaiming}
      />

      <Navigation />
    </div>
  );
}
