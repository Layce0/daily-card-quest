import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navigation } from '@/components/Navigation';
import { AdventOpeningDialog } from '@/components/christmas/AdventOpeningDialog';
import { 
  useAdventCalendar, 
  useClaimAdventDoor, 
  resetAdventTestClaims, 
  getRewardLabel,
  type AdventDoor 
} from '@/hooks/useAdventCalendar';
import { useAuth } from '@/contexts/AuthContext';
import { useSfx } from '@/hooks/useSfx';
import { toast } from 'sonner';
import { ChevronLeft, Sparkles, Check, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import christmasTreeImg from '/christmas-tree-gifts.jpg';

export default function AdventCalendarPage() {
  const navigate = useNavigate();
  const { user, isAdmin, isModerator } = useAuth();
  const { play } = useSfx();
  const { doors } = useAdventCalendar();
  const { mutateAsync: claimDoor, isPending: isClaiming } = useClaimAdventDoor();

  const [openingDoor, setOpeningDoor] = useState<AdventDoor | null>(null);

  // Door #1
  const door1 = doors.find(d => d.day === 1) || {
    day: 1,
    reward: { booster: { type: 'standard' as const, count: 1, name: 'Booster Standard' }, message: "🎄 Joyeux 1er Décembre ! Le Calendrier de l'Avent FLIPZ est ouvert !" },
    claimed: false,
    status: 'available' as const,
  };
  const isDoor1Claimed = door1.status === 'claimed';

  const handleOpenGift1 = () => {
    play('navClick');
    if (isDoor1Claimed) {
      toast.info(`Cadeau n°1 déjà récupéré : ${getRewardLabel(door1.reward)} ✓`);
    } else {
      setOpeningDoor(door1);
    }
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
    <div className="min-h-screen flex flex-col bg-[#0a1628] text-white overflow-x-hidden pb-24 select-none">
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
      <header className="relative z-10 flex items-center justify-between px-4 pt-4 pb-2">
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
          <h1 className="text-sm sm:text-base font-black uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 drop-shadow-md">
            🎄 Calendrier de l'Avent
          </h1>
          <p className="text-[10px] text-red-200 font-bold tracking-wide">FLIPZ Noël 2024</p>
        </div>

        {/* Claimed badge */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-700/60 text-[11px] font-bold">
          <span className="text-yellow-300 font-black">Jour 1</span>
          {isDoor1Claimed && <span className="text-emerald-400 font-black">✓</span>}
        </div>
      </header>

      {/* Main Interactive Scene */}
      <div className="relative z-10 w-full max-w-3xl mx-auto px-2 pt-1 flex-1 flex flex-col items-center">
        {/* 16:9 Image Container with Hitbox */}
        <div className="relative w-full aspect-[16/9] rounded-3xl overflow-hidden border-2 border-red-900/60 shadow-[0_0_35px_rgba(220,38,38,0.35)] bg-black">
          {/* Exact Background with 25 gifts and F on the tree */}
          <img
            src={christmasTreeImg}
            alt="Sapin de Noël FLIPZ avec tous les cadeaux"
            className="w-full h-full object-cover select-none pointer-events-none"
          />

          {/* Hitbox ONLY on Gift #1 (Bottom Left) */}
          <button
            type="button"
            onClick={handleOpenGift1}
            style={{
              left: '1%',
              top: '72%',
              width: '14.8%',
              height: '22%',
            }}
            className={cn(
              'absolute z-20 rounded-2xl transition-all duration-200 select-none cursor-pointer group',
              !isDoor1Claimed
                ? 'ring-2 ring-yellow-400 shadow-[0_0_25px_rgba(251,191,36,0.85)] hover:scale-105 active:scale-95 animate-pulse bg-yellow-400/10'
                : 'hover:bg-white/10'
            )}
            title={isDoor1Claimed ? "Cadeau n°1 (Déjà récupéré ✓)" : "Cadeau n°1 : Touche pour ouvrir !"}
            aria-label="Cadeau numéro 1"
          >
            {/* Pulsing Star when available */}
            {!isDoor1Claimed && (
              <span className="absolute -top-2.5 -right-2.5 text-base sm:text-lg animate-bounce drop-shadow">
                ⭐
              </span>
            )}

            {/* Claimed Checkmark */}
            {isDoor1Claimed && (
              <span className="absolute top-1 right-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-emerald-500 text-black font-black text-[10px] sm:text-xs flex items-center justify-center shadow-lg border border-white">
                ✓
              </span>
            )}
          </button>
        </div>

        {/* Action Button: Click hitbox OR click button */}
        <div className="w-full max-w-sm mt-4 flex flex-col items-center gap-2">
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
            Touche le cadeau n°1 sur l'image ou clique sur le bouton pour récupérer ta récompense !
          </p>

          {/* Test / Reset Button for dev */}
          {isDevOrMod && (
            <button
              onClick={() => {
                resetAdventTestClaims(user?.id);
                toast.info('Cadeau n°1 réinitialisé (mode test) !');
              }}
              className="mt-2 text-[11px] text-amber-300/80 hover:text-amber-200 flex items-center gap-1 underline transition-colors"
            >
              <RotateCcw className="w-3 h-3" /> Réinitialiser le cadeau n°1 pour re-tester
            </button>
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
