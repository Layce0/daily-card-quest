import { useNavigate } from 'react-router-dom';
import { Navigation } from '@/components/Navigation';
import { useSfx } from '@/hooks/useSfx';
import { ChevronLeft } from 'lucide-react';
import christmasTreeImg from '/christmas-tree-bg.png';

export default function AdventCalendarPage() {
  const navigate = useNavigate();
  const { play } = useSfx();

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

        <div className="w-16" />
      </header>

      {/* Main Scene: Full display of the Christmas Tree Background */}
      <div className="relative z-10 w-full max-w-2xl mx-auto px-2 pt-2 flex-1 flex flex-col items-center justify-center">
        <div className="relative w-full rounded-3xl overflow-hidden border-2 border-red-900/60 shadow-[0_0_40px_rgba(220,38,38,0.35)] bg-black">
          <img
            src={christmasTreeImg}
            alt="Sapin de Noël FLIPZ avec logo F doré"
            className="w-full h-auto object-contain select-none"
          />
        </div>
      </div>

      <Navigation />
    </div>
  );
}
