import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navigation } from '@/components/Navigation';
import { AdventDoorCard } from '@/components/christmas/AdventDoorCard';
import { AdventOpeningDialog } from '@/components/christmas/AdventOpeningDialog';
import { 
  useAdventCalendar, 
  useClaimAdventDoor, 
  getTodayAdventDay, 
  setAdventDayOverride, 
  resetAdventTestClaims, 
  type AdventDoor 
} from '@/hooks/useAdventCalendar';
import { useAuth } from '@/contexts/AuthContext';
import { useSfx } from '@/hooks/useSfx';
import { toast } from 'sonner';
import { ChevronLeft, Snowflake, Sparkles, Check, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import christmasTreeImg from '/christmas-tree-scene.jpg';

export default function AdventCalendarPage() {
  const navigate = useNavigate();
  const { user, isAdmin, isModerator } = useAuth();
  const { play } = useSfx();
  const { doors, isLoading, todayDay } = useAdventCalendar();
  const { mutateAsync: claimDoor, isPending: isClaiming } = useClaimAdventDoor();
  const [openingDoor, setOpeningDoor] = useState<AdventDoor | null>(null);

  const daysLeft = todayDay ? 25 - todayDay : null;
  const claimedCount = doors.filter(d => d.status === 'claimed').length;
  const availableDoor = doors.find(d => d.status === 'available');
  const todayDoor = todayDay ? doors.find(d => d.day === todayDay) : null;
  const isTodayClaimed = todayDoor?.status === 'claimed';

  const handleDoorOpen = (door: AdventDoor) => {
    if (door.status !== 'available') return;
    play('navClick');
    setOpeningDoor(door);
  };

  const handleClaim = async (day: number) => {
    try {
      await claimDoor(day);
      play('collectSuccess');
      setOpeningDoor(null);
      toast.success('🎄 Cadeau de Noël récupéré avec succès !');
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
            className="absolute text-white/25 animate-bounce select-none pointer-events-none"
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

      {/* Header */}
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
          {daysLeft !== null && daysLeft > 0 ? (
            <p className="text-[10px] text-red-200 font-bold tracking-wide">J-{daysLeft} avant Noël</p>
          ) : daysLeft === 0 ? (
            <p className="text-[10px] text-yellow-300 font-black animate-pulse tracking-wide">🎅 C'EST NOËL !</p>
          ) : (
            <p className="text-[10px] text-slate-400 font-bold">Événement de Noël</p>
          )}
        </div>

        {/* Progress pill */}
        <div className="flex flex-col items-end">
          <span className="text-[10px] font-black text-emerald-300 font-mono tabular-nums">{claimedCount}/25</span>
          <div className="w-14 h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700/60 mt-0.5">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-green-400 rounded-full transition-all duration-500"
              style={{ width: `${(claimedCount / 25) * 100}%` }}
            />
          </div>
        </div>
      </header>

      {/* Tree Scene with Cartoon 3D Look */}
      <div className="relative z-10 w-full px-4 pt-1">
        <div className="relative rounded-3xl overflow-hidden border-2 border-red-900/60 shadow-[0_0_35px_rgba(220,38,38,0.3)] bg-gradient-to-b from-red-950 to-[#0a1628]">
          <img
            src={christmasTreeImg}
            alt="Sapin de Noël FLIPZ"
            className="w-full object-cover select-none"
            style={{ maxHeight: '250px', objectPosition: 'center 20%' }}
          />

          {/* Vignette / Bottom fade */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a1628] via-transparent to-transparent pointer-events-none" />

          {/* Big Cartoon "OPEN GIFTS!" style button (matching user reference) */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-full max-w-xs px-4 flex justify-center">
            {availableDoor ? (
              <button
                type="button"
                onClick={() => handleDoorOpen(availableDoor)}
                className="w-full bg-gradient-to-b from-[#ffea38] via-[#ffd000] to-[#f59e0b] hover:brightness-110 active:translate-y-1 text-black font-black text-sm uppercase px-6 py-3 rounded-2xl border-2 border-black border-b-[6px] border-b-amber-700 shadow-[0_8px_25px_rgba(245,158,11,0.6)] tracking-wide flex items-center justify-center gap-2 select-none transition-all active:border-b-2"
              >
                <Sparkles className="w-5 h-5 fill-black stroke-black animate-pulse" />
                <span>OUVRIR MES CADEAUX !</span>
              </button>
            ) : isTodayClaimed ? (
              <div className="w-full bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 font-black text-xs uppercase px-4 py-2.5 rounded-2xl flex items-center justify-center gap-2 backdrop-blur-md">
                <Check className="w-4 h-4 text-emerald-400 stroke-[3]" />
                <span>Cadeau d'aujourd'hui déjà récupéré !</span>
              </div>
            ) : (
              <div className="w-full bg-slate-900/80 border border-slate-700/50 text-slate-400 font-bold text-xs uppercase px-4 py-2.5 rounded-2xl flex items-center justify-center gap-1.5 backdrop-blur-md">
                <span>Rendez-vous demain pour le prochain cadeau !</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dev / Moderator Quick Day Switcher */}
      {isDevOrMod && (
        <div className="relative z-10 mx-4 mt-3 p-2.5 rounded-2xl bg-slate-900/90 border border-amber-500/40 text-xs">
          <div className="flex items-center justify-between gap-2 mb-1.5 text-[11px] font-bold text-amber-300">
            <span className="flex items-center gap-1">
              🛠️ <b>Mode Test Calendrier</b> (Actuel : Jour {todayDay})
            </span>
            <button
              onClick={() => {
                resetAdventTestClaims(user?.id);
                toast.info('Réinitialisation des ouvertures de test effectuée !');
              }}
              className="text-[10px] text-muted-foreground hover:text-white flex items-center gap-1 underline"
            >
              <RotateCcw className="w-3 h-3" /> Réinitialiser
            </button>
          </div>
          <div className="flex flex-wrap gap-1">
            {[1, 5, 10, 12, 17, 21, 23, 24, 25].map((d) => (
              <button
                key={d}
                onClick={() => {
                  setAdventDayOverride(d);
                  toast.success(`Simulé : ${d} Décembre`);
                }}
                className={cn(
                  'px-2 py-0.5 rounded-md font-mono text-[10px] font-black border transition-all',
                  todayDay === d
                    ? 'bg-amber-400 text-black border-amber-300 font-black shadow-sm'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                )}
              >
                J{d}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Grid of 25 Doors */}
      <div className="relative z-10 flex-1 px-4 pb-20 pt-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-12 gap-2 text-red-300">
            <Snowflake className="w-5 h-5 animate-spin" />
            <span className="text-sm font-bold">Chargement du calendrier...</span>
          </div>
        ) : (
          <>
            {/* Legend */}
            <div className="flex items-center justify-center gap-3 mb-3 text-[9px] font-bold text-slate-400 uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                Disponible
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                Ouvert
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-700 inline-block" />
                Fermé
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {doors.slice(0, 24).map((door) => (
                <AdventDoorCard
                  key={door.day}
                  door={door}
                  onOpen={handleDoorOpen}
                />
              ))}

              {/* Day 25 — Grand Cadeau de Noël */}
              {doors[24] && (
                <AdventDoorCard
                  key={25}
                  door={doors[24]}
                  onOpen={handleDoorOpen}
                  isGrandPrize
                />
              )}
            </div>
          </>
        )}
      </div>

      {/* Opening animation dialog */}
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
