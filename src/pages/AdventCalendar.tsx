import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navigation } from '@/components/Navigation';
import { SceneNumberedGift } from '@/components/christmas/SceneNumberedGift';
import { AdventOpeningDialog } from '@/components/christmas/AdventOpeningDialog';
import { 
  useAdventCalendar, 
  useClaimAdventDoor, 
  getTodayAdventDay, 
  setAdventDayOverride, 
  resetAdventTestClaims, 
  getRewardLabel,
  type AdventDoor 
} from '@/hooks/useAdventCalendar';
import { useAuth } from '@/contexts/AuthContext';
import { useSfx } from '@/hooks/useSfx';
import { toast } from 'sonner';
import { ChevronLeft, Sparkles, Check, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import christmasTreeImg from '/christmas-tree-scene-f.jpg';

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

  const handleGiftClick = (door: AdventDoor) => {
    if (door.status === 'available') {
      play('navClick');
      setOpeningDoor(door);
    } else if (door.status === 'claimed') {
      play('navClick');
      toast.info(`Cadeau n°${door.day} déjà récupéré : ${getRewardLabel(door.reward)} ✓`);
    } else {
      play('navClick');
      toast(`Patience ! Ce cadeau s'ouvrira le ${door.day} décembre 🎄`);
    }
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

      {/* Main Interactive Scene: Tree with Golden 'F' & 25 Numbered Gifts */}
      <div className="relative z-10 w-full max-w-lg mx-auto px-2 pt-1 flex-1 flex flex-col items-center">
        <div className="relative w-full aspect-[4/5] sm:aspect-[3/4] max-h-[580px] rounded-3xl overflow-hidden border-2 border-red-900/60 shadow-[0_0_35px_rgba(220,38,38,0.35)] bg-gradient-to-b from-red-950 via-[#0a1628] to-[#060e1a]">
          {/* Background Illustration with Tree & Golden F */}
          <img
            src={christmasTreeImg}
            alt="Sapin de Noël FLIPZ avec logo F doré"
            className="absolute inset-0 w-full h-full object-cover object-top select-none pointer-events-none"
          />

          {/* Vignette Gradients */}
          <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#0a1628] via-[#0a1628]/60 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/40 to-transparent pointer-events-none" />

          {/* 25 Numbered Gifts positioned directly in the scene */}
          {doors.map((door) => (
            <SceneNumberedGift
              key={door.day}
              door={door}
              onClick={handleGiftClick}
              isZooming={openingDoor?.day === door.day}
            />
          ))}

          {/* Large Arcade "OPEN GIFTS!" Button anchored at bottom of scene */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-full max-w-xs px-3 z-30 flex justify-center">
            {availableDoor ? (
              <button
                type="button"
                onClick={() => handleGiftClick(availableDoor)}
                className="w-full bg-gradient-to-b from-[#ffea38] via-[#ffd000] to-[#f59e0b] hover:brightness-110 active:translate-y-1 text-black font-black text-xs sm:text-sm uppercase px-5 py-3 rounded-2xl border-2 border-black border-b-[6px] border-b-amber-700 shadow-[0_8px_25px_rgba(245,158,11,0.6)] tracking-wide flex items-center justify-center gap-2 select-none transition-all active:border-b-2"
              >
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 fill-black stroke-black animate-pulse" />
                <span>OUVRIR LE CADEAU DU JOUR #{availableDoor.day} !</span>
              </button>
            ) : isTodayClaimed ? (
              <div className="w-full bg-emerald-950/85 border border-emerald-500/50 text-emerald-300 font-black text-xs uppercase px-4 py-2.5 rounded-2xl flex items-center justify-center gap-2 backdrop-blur-md shadow-lg">
                <Check className="w-4 h-4 text-emerald-400 stroke-[3]" />
                <span>Cadeau #{todayDay} déjà récupéré !</span>
              </div>
            ) : (
              <div className="w-full bg-slate-900/85 border border-slate-700/50 text-slate-300 font-bold text-xs uppercase px-4 py-2.5 rounded-2xl flex items-center justify-center gap-1.5 backdrop-blur-md shadow-lg">
                <span>Rendez-vous demain pour le prochain cadeau !</span>
              </div>
            )}
          </div>
        </div>

        {/* Small hint label */}
        <p className="text-[11px] text-red-200/70 font-semibold text-center mt-2">
          🎁 Touche un cadeau numéroté pour l'ouvrir selon l'ordre des jours !
        </p>

        {/* Dev / Moderator Quick Day Switcher */}
        {isDevOrMod && (
          <div className="w-full mt-3 p-2.5 rounded-2xl bg-slate-900/90 border border-amber-500/40 text-xs">
            <div className="flex items-center justify-between gap-2 mb-1.5 text-[11px] font-bold text-amber-300">
              <span className="flex items-center gap-1">
                🛠️ <b>Mode Test</b> (Jour simulé : J{todayDay})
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
                    toast.success(`Jour simulé : ${d} Décembre`);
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
      </div>

      {/* Opening Animation Dialog (Gift zooms in to center and reveals reward!) */}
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
