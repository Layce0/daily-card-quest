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

/* ═══════════════════════════════════════════════════════════════════════
   PALETTE MATÉRIAU — Chaque couleur a 3 faces + ruban + reflet + halo
   ═══════════════════════════════════════════════════════════════════════ */
const MAT: Record<GiftBoxColor, {
  front: string; top: string; right: string;
  ribbon: string; ribbonDark: string; bowHL: string;
  glow: string; glowStrong: string;
}> = {
  red: {
    front: 'linear-gradient(155deg, #fb7185 0%, #e11d48 30%, #be123c 60%, #881337 100%)',
    top:   'linear-gradient(180deg, #fda4af 0%, #f43f5e 50%, #be123c 100%)',
    right: 'linear-gradient(180deg, #9f1239 0%, #4c0519 100%)',
    ribbon: '#facc15', ribbonDark: '#a16207', bowHL: '#fef9c3',
    glow: 'rgba(244,63,94,0.45)', glowStrong: 'rgba(244,63,94,0.7)',
  },
  green: {
    front: 'linear-gradient(155deg, #86efac 0%, #22c55e 30%, #16a34a 60%, #14532d 100%)',
    top:   'linear-gradient(180deg, #bbf7d0 0%, #4ade80 50%, #15803d 100%)',
    right: 'linear-gradient(180deg, #166534 0%, #052e16 100%)',
    ribbon: '#facc15', ribbonDark: '#a16207', bowHL: '#fef9c3',
    glow: 'rgba(34,197,94,0.45)', glowStrong: 'rgba(34,197,94,0.7)',
  },
  blue: {
    front: 'linear-gradient(155deg, #93c5fd 0%, #3b82f6 30%, #2563eb 60%, #1e3a8a 100%)',
    top:   'linear-gradient(180deg, #bfdbfe 0%, #60a5fa 50%, #1d4ed8 100%)',
    right: 'linear-gradient(180deg, #1e40af 0%, #172554 100%)',
    ribbon: '#facc15', ribbonDark: '#a16207', bowHL: '#fef9c3',
    glow: 'rgba(59,130,246,0.45)', glowStrong: 'rgba(59,130,246,0.7)',
  },
  gold: {
    front: 'linear-gradient(155deg, #fef9c3 0%, #facc15 30%, #eab308 60%, #854d0e 100%)',
    top:   'linear-gradient(180deg, #fef08a 0%, #fbbf24 50%, #b45309 100%)',
    right: 'linear-gradient(180deg, #92400e 0%, #451a03 100%)',
    ribbon: '#ef4444', ribbonDark: '#991b1b', bowHL: '#fecaca',
    glow: 'rgba(234,179,8,0.45)', glowStrong: 'rgba(234,179,8,0.7)',
  },
};

/* Dimensions cube — perspective plus courte = 3D plus prononcée */
const DIM = {
  sm: { cube: 36, half: 18, font: 12, rw: 4, br: 5, persp: 280 },
  md: { cube: 52, half: 26, font: 18, rw: 5, br: 6, persp: 340 },
  lg: { cube: 70, half: 35, font: 25, rw: 7, br: 7, persp: 400 },
};

/* Angles de rotation du cube — plus agressifs pour un vrai effet 3D */
const ROT_DEFAULT = 'rotateX(-18deg) rotateY(24deg)';
const ROT_SPOT    = 'rotateX(-14deg) rotateY(18deg)';
const ROT_HOVER   = 'rotateX(-20deg) rotateY(28deg) translateY(-4px)';

/* ═══════════════════════════════════════════════════════════════════════
   COMPOSANT : BOÎTE CADEAU 3D — VRAI CUBE CSS AVEC PERSPECTIVE FORTE
   ═══════════════════════════════════════════════════════════════════════ */
export const AdventGiftBox3D = memo(({
  day, color = 'red', status, isSelected = false, isMainSpotlight = false,
  rewardIcon, rewardTitle, onClick, className, size = 'md',
}: AdventGiftBox3DProps) => {
  const m = MAT[color];
  const d = DIM[size];
  const isAvailable = status === 'available';
  const isClaimed   = status === 'claimed';
  const isLocked    = status === 'locked';
  const isCatchup   = status === 'catchup';

  const outerW = d.cube + d.half * 0.75;
  const outerH = d.cube + d.half * 0.55 + d.cube * 0.32;

  return (
    <div
      onClick={onClick}
      className={cn(
        "relative cursor-pointer select-none group transition-transform duration-300",
        isAvailable && !isClaimed && "animate-gift-shake",
        isSelected && !isMainSpotlight && "z-20 -translate-y-1 scale-[1.12]",
        isMainSpotlight && "z-30",
        className,
      )}
      style={{ width: outerW, height: outerH }}
      title={`Jour ${day}${rewardTitle ? ` – ${rewardTitle}` : ''}`}
    >
      {/* ══════ HALO + RAYONS DORÉS ROTATIFS (spotlight) ══════ */}
      {(isSelected || isAvailable || isMainSpotlight) && !isClaimed && (
        <>
          <div className="absolute rounded-full blur-xl animate-pulse pointer-events-none"
            style={{ inset: -d.cube * 0.35, background: `radial-gradient(circle, ${m.glow}, transparent 65%)` }} />
          {isMainSpotlight && (
            <div className="absolute animate-sunburst-spin pointer-events-none opacity-20"
              style={{
                inset: -d.cube * 0.9,
                background: `conic-gradient(from 0deg, transparent, ${m.glowStrong} 8%, transparent 16%, transparent, ${m.glowStrong} 33%, transparent 41%, transparent, ${m.glowStrong} 58%, transparent 66%, transparent, ${m.glowStrong} 83%, transparent 91%)`,
                borderRadius: '50%',
              }} />
          )}
        </>
      )}

      {/* ══════ NŒUD PAPILLON 3D AVEC BOUCLES & QUEUES DE RUBAN ══════ */}
      {!isClaimed && (
        <div className="absolute z-40 pointer-events-none"
          style={{ top: d.cube * 0.01, left: '46%', transform: `translateX(-50%) scale(${size === 'sm' ? 0.75 : size === 'md' ? 0.95 : 1.15})` }}>
          <div className="flex items-center">
            {/* Boucle gauche — ovale ombré */}
            <div className="-rotate-[42deg] rounded-[55%] border border-black/20"
              style={{ width: 20, height: 15,
                background: `linear-gradient(140deg, ${m.bowHL}, ${m.ribbon} 60%, ${m.ribbonDark})`,
                boxShadow: `inset -2px -1px 3px ${m.ribbonDark}, 0 2px 5px rgba(0,0,0,0.45)`,
              }} />
            {/* Nœud central — sphère satinée */}
            <div className="rounded-full -mx-[5px] z-10 border border-black/25"
              style={{ width: 13, height: 12,
                background: `radial-gradient(circle at 32% 28%, ${m.bowHL}, ${m.ribbon} 55%, ${m.ribbonDark})`,
                boxShadow: `0 2px 4px rgba(0,0,0,0.5)`,
              }} />
            {/* Boucle droite */}
            <div className="rotate-[42deg] rounded-[55%] border border-black/20"
              style={{ width: 20, height: 15,
                background: `linear-gradient(220deg, ${m.bowHL}, ${m.ribbon} 60%, ${m.ribbonDark})`,
                boxShadow: `inset 2px -1px 3px ${m.ribbonDark}, 0 2px 5px rgba(0,0,0,0.45)`,
              }} />
          </div>
          {/* Queues de ruban descendantes */}
          <div className="flex justify-center -mt-[2px] gap-[6px]">
            <div className="rotate-[-15deg] rounded-b-full origin-top"
              style={{ width: 4, height: 14, background: `linear-gradient(to bottom, ${m.ribbon}, ${m.ribbonDark})` }} />
            <div className="rotate-[15deg] rounded-b-full origin-top"
              style={{ width: 4, height: 14, background: `linear-gradient(to bottom, ${m.ribbon}, ${m.ribbonDark})` }} />
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          CUBE CSS 3D — PERSPECTIVE COURTE POUR UN RENDU DRAMATIQUE
          ══════════════════════════════════════════════════════════════ */}
      <div style={{ perspective: d.persp, position: 'absolute', bottom: d.cube * 0.12, left: 0, width: d.cube, height: d.cube }}>
        <div
          className="relative transition-transform duration-300 ease-out"
          style={{
            transformStyle: 'preserve-3d',
            transform: isMainSpotlight ? ROT_SPOT : ROT_DEFAULT,
            width: d.cube, height: d.cube,
          }}
          /* Hover : rotation plus prononcée + lift */
          onMouseEnter={e => { if (!isMainSpotlight) (e.currentTarget as HTMLDivElement).style.transform = ROT_HOVER; }}
          onMouseLeave={e => { if (!isMainSpotlight) (e.currentTarget as HTMLDivElement).style.transform = isMainSpotlight ? ROT_SPOT : ROT_DEFAULT; }}
        >
          {/* ──── FACE AVANT (FRONT) ──── */}
          <div className="absolute overflow-hidden"
            style={{
              width: d.cube, height: d.cube,
              transform: `translateZ(${d.half}px)`,
              background: m.front, borderRadius: d.br,
              boxShadow: `inset 0 2px 6px rgba(255,255,255,0.4), inset 0 -4px 8px rgba(0,0,0,0.35), 0 0 1px rgba(0,0,0,0.3)`,
              backfaceVisibility: 'hidden',
            }}>
            {/* Ruban horizontal (avec dégradé satiné) */}
            <div className="absolute left-0 right-0"
              style={{ top: `calc(50% - ${d.rw / 2}px)`, height: d.rw,
                background: `linear-gradient(to bottom, ${m.bowHL}cc, ${m.ribbon}, ${m.ribbonDark})`,
                boxShadow: `0 1px 3px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.3)`,
              }} />
            {/* Ruban vertical */}
            <div className="absolute top-0 bottom-0"
              style={{ left: `calc(50% - ${d.rw / 2}px)`, width: d.rw,
                background: `linear-gradient(to right, ${m.bowHL}cc, ${m.ribbon}, ${m.ribbonDark})`,
                boxShadow: `1px 0 3px rgba(0,0,0,0.4), inset 1px 0 0 rgba(255,255,255,0.3)`,
              }} />
            {/* Croisement ruban (nœud carré central) */}
            <div className="absolute z-[5]"
              style={{
                top: `calc(50% - ${d.rw * 0.65}px)`, left: `calc(50% - ${d.rw * 0.65}px)`,
                width: d.rw * 1.3, height: d.rw * 1.3, borderRadius: 2,
                background: `radial-gradient(circle at 35% 35%, ${m.bowHL}, ${m.ribbon})`,
                boxShadow: `0 1px 2px rgba(0,0,0,0.4)`,
              }} />
            {/* Reflet spéculaire double-couche (edge highlight + soft bloom) */}
            <div className="absolute inset-0 pointer-events-none" style={{
              background: `linear-gradient(140deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.12) 25%, transparent 50%, rgba(0,0,0,0.18) 80%, rgba(0,0,0,0.3) 100%)`,
              borderRadius: d.br,
            }} />

            {/* ── NUMÉRO / STATUT ── */}
            <div className="absolute inset-0 flex items-center justify-center z-10">
              {isClaimed ? (
                <div className="flex flex-col items-center gap-px">
                  <span className="drop-shadow-lg" style={{ fontSize: d.font * 0.8 }}>{rewardIcon || '✅'}</span>
                  <span className="flex items-center gap-px px-1 rounded bg-emerald-500/90 text-black font-black shadow-md"
                    style={{ fontSize: Math.max(7, d.font * 0.33) }}>
                    <Check className="inline" style={{ width: 8, height: 8, strokeWidth: 3 }} /> {day}
                  </span>
                </div>
              ) : isLocked ? (
                <div className="flex flex-col items-center gap-px opacity-65">
                  <span className="font-display font-black text-white/50"
                    style={{ fontSize: d.font, textShadow: '0 2px 0 #000, 0 4px 8px rgba(0,0,0,0.9)' }}>{day}</span>
                  <Lock className="text-white/40" style={{ width: d.font * 0.5, height: d.font * 0.5 }} />
                </div>
              ) : isCatchup ? (
                <div className="flex flex-col items-center gap-px">
                  <span className="font-display font-black text-white"
                    style={{ fontSize: d.font, textShadow: '0 2px 0 #000, 0 4px 8px rgba(0,0,0,0.9)', WebkitTextStroke: '0.8px rgba(0,0,0,0.5)' }}>{day}</span>
                  <span className="flex items-center gap-px px-1 py-px rounded-full bg-amber-400 text-black font-extrabold shadow-sm"
                    style={{ fontSize: Math.max(7, d.font * 0.3) }}>
                    <Play className="fill-current" style={{ width: 6, height: 6 }} /> AD
                  </span>
                </div>
              ) : (
                /* NUMÉRO CARTOON ÉPAIS AVEC CONTOUR NOIR */
                <span className="font-display font-black text-white"
                  style={{
                    fontSize: d.font * 1.3,
                    textShadow: '0 3px 0 #000, 1px 1px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 0 0 12px rgba(0,0,0,0.9)',
                    letterSpacing: '-0.5px',
                  }}>{day}</span>
              )}
            </div>
          </div>

          {/* ──── FACE DU DESSUS (COUVERCLE + NEIGE) ──── */}
          <div className="absolute overflow-hidden"
            style={{
              width: d.cube, height: d.cube,
              transform: `rotateX(90deg) translateZ(${d.half}px)`,
              background: m.top, borderRadius: d.br,
              backfaceVisibility: 'hidden',
            }}>
            {/* Neige 3D organique — SVG avec gouttes et ondulations */}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
              <defs>
                <linearGradient id={`sn${day}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fff" />
                  <stop offset="50%" stopColor="#e0f2fe" />
                  <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.3" />
                </linearGradient>
              </defs>
              <path d={`M0 0 L100 0 L100 48 Q88 62 76 46 Q68 36 58 52 Q50 62 42 48 Q34 36 24 50 Q16 60 8 46 Q4 40 0 48 Z`}
                fill={`url(#sn${day})`} />
              <circle cx="12" cy="52" r="4.5" fill="#fff" /><circle cx="38" cy="56" r="3.5" fill="#fff" />
              <circle cx="62" cy="50" r="4" fill="#fff" /><circle cx="85" cy="55" r="5" fill="#fff" />
              <circle cx="50" cy="58" r="3" fill="#f0f9ff" opacity="0.8" />
            </svg>
            {/* Ruban sur le couvercle */}
            <div className="absolute top-0 bottom-0" style={{
              left: `calc(50% - ${d.rw / 2}px)`, width: d.rw,
              background: `linear-gradient(to right, ${m.ribbon}88, ${m.ribbonDark}88)`,
            }} />
          </div>

          {/* ──── FACE DROITE (CÔTÉ OMBRÉ) ──── */}
          <div className="absolute" style={{
            width: d.cube, height: d.cube,
            transform: `rotateY(90deg) translateZ(${d.half}px)`,
            background: m.right, borderRadius: d.br,
            backfaceVisibility: 'hidden',
          }}>
            <div className="absolute top-0 bottom-0" style={{
              left: `calc(50% - ${d.rw / 2}px)`, width: d.rw,
              background: `linear-gradient(to right, ${m.ribbonDark}aa, ${m.ribbon}88)`,
            }} />
            {/* Vignette latérale pour simuler l'ombrage */}
            <div className="absolute inset-0 pointer-events-none" style={{
              background: 'linear-gradient(to right, rgba(0,0,0,0.06), rgba(0,0,0,0.4))',
              borderRadius: d.br,
            }} />
          </div>
        </div>
      </div>

      {/* ══════ OMBRE PORTÉE AU SOL ══════ */}
      <div className="absolute pointer-events-none rounded-[50%]" style={{
        bottom: -1, left: '48%', transform: 'translateX(-50%)',
        width: d.cube * 0.85, height: Math.max(4, d.cube * 0.07),
        background: 'radial-gradient(ellipse, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.1) 60%, transparent 80%)',
        filter: 'blur(2.5px)',
      }} />

      {/* ══════ ANNEAU DE SÉLECTION DORÉ ══════ */}
      {isSelected && (
        <div className="absolute pointer-events-none animate-pulse" style={{
          inset: -5, borderRadius: 16,
          border: '2.5px solid rgba(251,191,36,0.7)',
          boxShadow: '0 0 18px rgba(251,191,36,0.55), inset 0 0 10px rgba(251,191,36,0.1)',
        }} />
      )}
    </div>
  );
});

AdventGiftBox3D.displayName = 'AdventGiftBox3D';
