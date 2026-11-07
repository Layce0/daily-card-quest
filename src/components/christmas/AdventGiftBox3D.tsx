import { memo } from 'react';
import { cn } from '@/lib/utils';
import { Check, Lock, Play } from 'lucide-react';

export type GiftBoxColor = 'red' | 'green' | 'blue' | 'gold';

interface AdventGiftBox3DProps {
  day: number;
  color?: GiftBoxColor;
  status: 'available' | 'claimed' | 'catchup' | 'locked';
  isSelected?: boolean;
  isMainSpotlight?: boolean;
  rewardIcon?: string;
  rewardTitle?: string;
  onClick?: () => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

/* ═══════════════════════════════════════════════════════════
   PALETTE DE COULEURS POUR CHAQUE THÈME DE BOÎTE
   ═══════════════════════════════════════════════════════════ */
const PALETTE: Record<GiftBoxColor, {
  front: string;
  top: string;
  right: string;
  ribbon: string;
  ribbonDark: string;
  bowLight: string;
  glow: string;
}> = {
  red: {
    front: 'linear-gradient(160deg, #f87171 0%, #dc2626 35%, #991b1b 100%)',
    top:   'linear-gradient(180deg, #fca5a5 0%, #ef4444 50%, #b91c1c 100%)',
    right: 'linear-gradient(180deg, #b91c1c 0%, #7f1d1d 100%)',
    ribbon: '#facc15', ribbonDark: '#b45309', bowLight: '#fef08a',
    glow: 'rgba(239,68,68,0.5)',
  },
  green: {
    front: 'linear-gradient(160deg, #4ade80 0%, #16a34a 35%, #14532d 100%)',
    top:   'linear-gradient(180deg, #86efac 0%, #22c55e 50%, #15803d 100%)',
    right: 'linear-gradient(180deg, #15803d 0%, #052e16 100%)',
    ribbon: '#facc15', ribbonDark: '#b45309', bowLight: '#fef08a',
    glow: 'rgba(34,197,94,0.5)',
  },
  blue: {
    front: 'linear-gradient(160deg, #60a5fa 0%, #2563eb 35%, #1e3a8a 100%)',
    top:   'linear-gradient(180deg, #93c5fd 0%, #3b82f6 50%, #1d4ed8 100%)',
    right: 'linear-gradient(180deg, #1d4ed8 0%, #172554 100%)',
    ribbon: '#facc15', ribbonDark: '#b45309', bowLight: '#fef08a',
    glow: 'rgba(59,130,246,0.5)',
  },
  gold: {
    front: 'linear-gradient(160deg, #fef08a 0%, #eab308 35%, #854d0e 100%)',
    top:   'linear-gradient(180deg, #fef9c3 0%, #facc15 50%, #a16207 100%)',
    right: 'linear-gradient(180deg, #a16207 0%, #451a03 100%)',
    ribbon: '#ef4444', ribbonDark: '#991b1b', bowLight: '#fca5a5',
    glow: 'rgba(234,179,8,0.5)',
  },
};

/* Dimensions du cube par taille */
const DIM = {
  sm: { cube: 40, half: 20, font: 13, rw: 4, br: 3, bow: 0.85 },
  md: { cube: 56, half: 28, font: 19, rw: 5, br: 4, bow: 1 },
  lg: { cube: 74, half: 37, font: 26, rw: 7, br: 5, bow: 1.15 },
};

/* ═══════════════════════════════════════════════════════════
   COMPOSANT : BOÎTE CADEAU 3D (VRAI CUBE CSS EN PERSPECTIVE)
   ═══════════════════════════════════════════════════════════ */
export const AdventGiftBox3D = memo(({
  day,
  color = 'red',
  status,
  isSelected = false,
  isMainSpotlight = false,
  rewardIcon,
  rewardTitle,
  onClick,
  className,
  size = 'md',
}: AdventGiftBox3DProps) => {
  const c = PALETTE[color];
  const d = DIM[size];
  const isAvailable = status === 'available';
  const isClaimed = status === 'claimed';
  const isLocked = status === 'locked';
  const isCatchup = status === 'catchup';

  /* Taille du conteneur (cube + espace pour l'ombre et le nœud) */
  const containerW = d.cube + d.half * 0.65;
  const containerH = d.cube + d.half * 0.5 + d.cube * 0.28;

  return (
    <div
      onClick={onClick}
      className={cn(
        "relative cursor-pointer select-none transition-all duration-300 group",
        isAvailable && !isClaimed && "animate-gift-shake",
        isSelected && !isMainSpotlight && "z-20 -translate-y-1.5 scale-110",
        isMainSpotlight && "z-30",
        isClaimed && "opacity-80",
        className,
      )}
      style={{ width: containerW, height: containerH }}
      title={`Jour ${day}${rewardTitle ? ` : ${rewardTitle}` : ''}`}
    >
      {/* ═══ HALO LUMINEUX DERRIÈRE LA BOÎTE (actif/sélectionné) ═══ */}
      {(isSelected || isAvailable || isMainSpotlight) && !isClaimed && (
        <div
          className="absolute rounded-full blur-xl animate-pulse pointer-events-none"
          style={{
            inset: -d.cube * 0.3,
            background: `radial-gradient(circle, ${c.glow}, transparent 70%)`,
          }}
        />
      )}

      {/* ═══ RAYONS DORÉS ROTATIFS POUR LE SPOTLIGHT CENTRAL ═══ */}
      {isMainSpotlight && !isClaimed && (
        <div
          className="absolute rounded-full animate-sunburst-spin pointer-events-none opacity-25"
          style={{
            inset: -d.cube * 0.8,
            background: 'conic-gradient(from 0deg, transparent, rgba(251,191,36,0.4) 10%, transparent 20%,transparent, rgba(251,191,36,0.3) 35%, transparent 45%, transparent, rgba(251,191,36,0.35) 60%, transparent 70%, transparent, rgba(251,191,36,0.3) 85%, transparent 95%)',
          }}
        />
      )}

      {/* ═══ NŒUD PAPILLON 3D AU-DESSUS DU COUVERCLE ═══ */}
      {!isClaimed && (
        <div
          className="absolute z-40 flex items-center pointer-events-none"
          style={{
            top: d.cube * 0.04,
            left: '50%',
            transform: `translateX(-40%) scale(${d.bow})`,
          }}
        >
          {/* Boucle gauche */}
          <div
            className="-rotate-[40deg] rounded-[50%] border border-black/25"
            style={{
              width: 18, height: 14,
              background: `linear-gradient(140deg, ${c.bowLight}, ${c.ribbon})`,
              boxShadow: `inset -2px -2px 3px ${c.ribbonDark}, 0 2px 4px rgba(0,0,0,0.4)`,
            }}
          />
          {/* Nœud central */}
          <div
            className="rounded-full -mx-1.5 z-10 border border-black/30"
            style={{
              width: 12, height: 11,
              background: `radial-gradient(circle at 30% 30%, ${c.bowLight}, ${c.ribbon} 60%, ${c.ribbonDark})`,
              boxShadow: `0 2px 3px rgba(0,0,0,0.5)`,
            }}
          />
          {/* Boucle droite */}
          <div
            className="rotate-[40deg] rounded-[50%] border border-black/25"
            style={{
              width: 18, height: 14,
              background: `linear-gradient(220deg, ${c.bowLight}, ${c.ribbon})`,
              boxShadow: `inset 2px -2px 3px ${c.ribbonDark}, 0 2px 4px rgba(0,0,0,0.4)`,
            }}
          />
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════
          LE CUBE CSS 3D — 3 FACES VISIBLES (FRONT, TOP, RIGHT)
          ═══════════════════════════════════════════════════════════ */}
      <div
        style={{
          perspective: 500 + d.cube * 3,
          position: 'absolute',
          bottom: d.cube * 0.15,
          left: 0,
          width: d.cube,
          height: d.cube,
        }}
      >
        <div
          className="relative transition-transform duration-300"
          style={{
            transformStyle: 'preserve-3d',
            transform: isMainSpotlight
              ? 'rotateX(-12deg) rotateY(18deg)'
              : isSelected
              ? 'rotateX(-14deg) rotateY(22deg)'
              : 'rotateX(-15deg) rotateY(20deg)',
            width: d.cube,
            height: d.cube,
          }}
        >
          {/* ─────────── FACE AVANT (FRONT) ─────────── */}
          <div
            className="absolute overflow-hidden"
            style={{
              width: d.cube,
              height: d.cube,
              transform: `translateZ(${d.half}px)`,
              background: c.front,
              borderRadius: d.br,
              boxShadow: 'inset 0 2px 6px rgba(255,255,255,0.35), inset 0 -4px 6px rgba(0,0,0,0.3)',
              backfaceVisibility: 'hidden',
            }}
          >
            {/* Ruban horizontal */}
            <div
              className="absolute left-0 right-0"
              style={{
                top: `calc(50% - ${d.rw / 2}px)`,
                height: d.rw,
                background: `linear-gradient(to bottom, ${c.bowLight} 0%, ${c.ribbon} 40%, ${c.ribbonDark} 100%)`,
                boxShadow: '0 1px 3px rgba(0,0,0,0.35)',
              }}
            />
            {/* Ruban vertical */}
            <div
              className="absolute top-0 bottom-0"
              style={{
                left: `calc(50% - ${d.rw / 2}px)`,
                width: d.rw,
                background: `linear-gradient(to right, ${c.bowLight} 0%, ${c.ribbon} 40%, ${c.ribbonDark} 100%)`,
                boxShadow: '1px 0 3px rgba(0,0,0,0.35)',
              }}
            />
            {/* Reflet spéculaire 3D */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: 'linear-gradient(135deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.08) 30%, transparent 55%, rgba(0,0,0,0.2) 100%)',
                borderRadius: d.br,
              }}
            />

            {/* ── NUMÉRO DU JOUR / ÉTAT ── */}
            <div className="absolute inset-0 flex items-center justify-center z-10">
              {isClaimed ? (
                <div className="flex flex-col items-center gap-0.5">
                  <span style={{ fontSize: d.font * 0.85 }} className="drop-shadow-lg">{rewardIcon || '✅'}</span>
                  <span
                    className="flex items-center gap-0.5 px-1 rounded bg-emerald-500 text-black font-black shadow-md"
                    style={{ fontSize: Math.max(7, d.font * 0.35) }}
                  >
                    <Check className="inline" style={{ width: d.font * 0.35, height: d.font * 0.35, strokeWidth: 3 }} />
                    {day}
                  </span>
                </div>
              ) : isLocked ? (
                <div className="flex flex-col items-center gap-0.5 opacity-70">
                  <span
                    className="font-display font-black text-white/60"
                    style={{ fontSize: d.font, textShadow: '0 2px 0 #000, 0 4px 8px rgba(0,0,0,0.8)' }}
                  >
                    {day}
                  </span>
                  <Lock className="text-white/50" style={{ width: d.font * 0.55, height: d.font * 0.55 }} />
                </div>
              ) : isCatchup ? (
                <div className="flex flex-col items-center gap-0.5">
                  <span
                    className="font-display font-black text-white"
                    style={{ fontSize: d.font, textShadow: '0 2px 0 #000, 0 4px 8px rgba(0,0,0,0.9)', WebkitTextStroke: '0.8px rgba(0,0,0,0.6)' }}
                  >
                    {day}
                  </span>
                  <span className="flex items-center gap-0.5 px-1 py-px rounded-full bg-amber-400 text-black font-extrabold shadow-sm" style={{ fontSize: Math.max(7, d.font * 0.32) }}>
                    <Play className="fill-current" style={{ width: 7, height: 7 }} /> Pub
                  </span>
                </div>
              ) : (
                <span
                  className="font-display font-black text-white"
                  style={{
                    fontSize: d.font * 1.25,
                    textShadow: '0 2px 0 #000, 2px 2px 0 rgba(0,0,0,0.5), 0 0 12px rgba(0,0,0,0.9)',
                    WebkitTextStroke: size === 'sm' ? '0.5px #000' : '1px rgba(0,0,0,0.7)',
                  }}
                >
                  {day}
                </span>
              )}
            </div>
          </div>

          {/* ─────────── FACE DU DESSUS (TOP / COUVERCLE) ─────────── */}
          <div
            className="absolute overflow-hidden"
            style={{
              width: d.cube,
              height: d.cube,
              transform: `rotateX(90deg) translateZ(${d.half}px)`,
              background: c.top,
              borderRadius: d.br,
              backfaceVisibility: 'hidden',
            }}
          >
            {/* Couverture de neige épaisse 3D */}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
              <defs>
                <linearGradient id={`snow-${day}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="60%" stopColor="#e0f2fe" />
                  <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.4" />
                </linearGradient>
              </defs>
              <path
                d="M0 0 L100 0 L100 55 Q85 68 70 50 Q60 40 50 58 Q40 72 30 52 Q20 38 10 55 Q5 62 0 52 Z"
                fill={`url(#snow-${day})`}
              />
              {/* Gouttes de neige organiques */}
              <circle cx="15" cy="58" r="4" fill="white" />
              <circle cx="45" cy="65" r="3.5" fill="white" />
              <circle cx="75" cy="55" r="3" fill="white" />
              <circle cx="88" cy="62" r="4" fill="white" />
            </svg>
            {/* Ruban sur le couvercle */}
            <div
              className="absolute top-0 bottom-0"
              style={{
                left: `calc(50% - ${d.rw / 2}px)`,
                width: d.rw,
                background: `linear-gradient(to right, ${c.ribbon}88, ${c.ribbonDark}88)`,
              }}
            />
          </div>

          {/* ─────────── FACE DROITE (RIGHT SIDE) ─────────── */}
          <div
            className="absolute"
            style={{
              width: d.cube,
              height: d.cube,
              transform: `rotateY(90deg) translateZ(${d.half}px)`,
              background: c.right,
              borderRadius: d.br,
              backfaceVisibility: 'hidden',
            }}
          >
            {/* Ruban vertical sur le côté */}
            <div
              className="absolute top-0 bottom-0"
              style={{
                left: `calc(50% - ${d.rw / 2}px)`,
                width: d.rw,
                background: `linear-gradient(to right, ${c.ribbonDark}, ${c.ribbon}cc)`,
                boxShadow: '1px 0 2px rgba(0,0,0,0.3)',
              }}
            />
            {/* Vignette d'ombrage pour l'effet de profondeur */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: 'linear-gradient(to right, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.35) 100%)',
                borderRadius: d.br,
              }}
            />
          </div>
        </div>
      </div>

      {/* ═══ OMBRE PORTÉE AU SOL ═══ */}
      <div
        className="absolute pointer-events-none rounded-[50%]"
        style={{
          bottom: 0,
          left: '50%',
          transform: 'translateX(-45%)',
          width: d.cube * 0.95,
          height: Math.max(4, d.cube * 0.08),
          background: 'radial-gradient(ellipse, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.15) 60%, transparent 85%)',
          filter: 'blur(2px)',
        }}
      />

      {/* ═══ ANNEAU DE SÉLECTION BRILLANT ═══ */}
      {isSelected && (
        <div
          className="absolute pointer-events-none rounded-2xl animate-pulse"
          style={{
            inset: -4,
            border: '2px solid rgba(251,191,36,0.75)',
            boxShadow: '0 0 14px rgba(251,191,36,0.6), inset 0 0 8px rgba(251,191,36,0.15)',
            borderRadius: 14,
          }}
        />
      )}
    </div>
  );
});

AdventGiftBox3D.displayName = 'AdventGiftBox3D';
