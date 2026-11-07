import { memo } from 'react';
import { cn } from '@/lib/utils';
import { Check, Lock, Play, Sparkles } from 'lucide-react';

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

const COLOR_STYLES: Record<GiftBoxColor, {
  body: string;
  lid: string;
  ribbon: string;
  ribbonShine: string;
  shadow: string;
}> = {
  red: {
    body: 'from-[#f43f5e] via-[#dc2626] to-[#991b1b]',
    lid: 'from-[#fb7185] to-[#b91c1c]',
    ribbon: '#facc15',
    ribbonShine: '#fef08a',
    shadow: 'rgba(153,27,27,0.7)',
  },
  green: {
    body: 'from-[#22c55e] via-[#16a34a] to-[#14532d]',
    lid: 'from-[#4ade80] to-[#15803d]',
    ribbon: '#facc15',
    ribbonShine: '#fef08a',
    shadow: 'rgba(20,83,45,0.7)',
  },
  blue: {
    body: 'from-[#38bdf8] via-[#2563eb] to-[#1e3a8a]',
    lid: 'from-[#60a5fa] to-[#1d4ed8]',
    ribbon: '#facc15',
    ribbonShine: '#fef08a',
    shadow: 'rgba(30,58,138,0.7)',
  },
  gold: {
    body: 'from-[#fde047] via-[#eab308] to-[#854d0e]',
    lid: 'from-[#fef08a] to-[#a16207]',
    ribbon: '#ef4444',
    ribbonShine: '#fca5a5',
    shadow: 'rgba(161,98,7,0.8)',
  },
};

export const AdventGiftBox3D = memo(({
  day,
  color = 'red',
  status,
  isSelected = false,
  isMainSpotlight = false,
  rewardIcon = '🎁',
  rewardTitle,
  onClick,
  className,
  size = 'md',
}: AdventGiftBox3DProps) => {
  const styles = COLOR_STYLES[color] || COLOR_STYLES.red;
  const isAvailable = status === 'available';
  const isClaimed = status === 'claimed';
  const isCatchup = status === 'catchup';
  const isLocked = status === 'locked';

  const sizeDimensions = {
    sm: 'w-14 h-16 text-lg',
    md: 'w-20 h-22 text-2xl',
    lg: 'w-32 h-34 text-4xl',
  }[size];

  return (
    <div
      onClick={onClick}
      className={cn(
        "relative flex flex-col items-center justify-center cursor-pointer select-none transition-all duration-300 group",
        isMainSpotlight && "scale-105 z-20",
        isSelected && !isMainSpotlight && "scale-110 -translate-y-1 z-30",
        className
      )}
      title={`Jour ${day} : ${rewardTitle || 'Cadeau'}`}
    >
      {/* Halo & Rayons dorés divins pour le cadeau actif ou sélectionné */}
      {(isMainSpotlight || isSelected || isAvailable) && !isClaimed && (
        <div className="absolute inset-0 -m-6 pointer-events-none flex items-center justify-center">
          {/* Rayons rotatifs dorés */}
          <div className="absolute w-44 h-44 rounded-full bg-[radial-gradient(circle,_rgba(251,191,36,0.35)_0%,_transparent_70%)] animate-sunburst-spin opacity-80" />
          <div className="absolute w-28 h-28 rounded-full bg-amber-400/30 blur-xl animate-pulse" />
        </div>
      )}

      {/* Ombre portée au sol sous le cadeau */}
      <div
        className="absolute -bottom-2 w-[85%] h-3.5 rounded-full blur-[3px] pointer-events-none transition-all"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.1) 60%, transparent 80%)',
          transform: isSelected ? 'scale(1.2)' : 'scale(1)',
        }}
      />

      {/* NŒUD DU RUBAN EN 3D SUR LE COUVERCLE (Bow) */}
      <div className="relative -mb-1 z-20 flex items-center justify-center">
        {/* Boucle gauche */}
        <div
          className="w-4 h-3.5 rounded-full -rotate-45 shadow-md border border-black/20"
          style={{
            background: `linear-gradient(135deg, ${styles.ribbonShine}, ${styles.ribbon})`,
          }}
        />
        {/* Nœud central */}
        <div
          className="w-3 h-3 rounded-full -mx-1 z-10 shadow-sm border border-black/30"
          style={{
            background: `radial-gradient(circle at 35% 35%, ${styles.ribbonShine}, ${styles.ribbon})`,
          }}
        />
        {/* Boucle droite */}
        <div
          className="w-4 h-3.5 rounded-full rotate-45 shadow-md border border-black/20"
          style={{
            background: `linear-gradient(225deg, ${styles.ribbonShine}, ${styles.ribbon})`,
          }}
        />
      </div>

      {/* BOÎTE DU CADEAU 3D (Couvercle + Neige + Corps) */}
      <div
        className={cn(
          "relative rounded-2xl flex flex-col items-center justify-center shadow-2xl transition-all duration-300 border",
          sizeDimensions,
          isAvailable && "animate-gift-shake",
          isClaimed && "opacity-85 grayscale-[15%]"
        )}
        style={{
          boxShadow: `0 8px 18px ${styles.shadow}, inset 0 2px 3px rgba(255,255,255,0.4), inset 0 -3px 5px rgba(0,0,0,0.4)`,
          borderColor: isSelected ? '#fbbf24' : 'rgba(0,0,0,0.25)',
        }}
      >
        {/* COUVERCLE AVEC NEIGE ÉPAISSE */}
        <div className="absolute top-0 left-0 right-0 h-4 rounded-t-2xl z-10 overflow-visible">
          {/* Couche de neige 3D ondulée */}
          <div className="absolute -top-1.5 -left-1 -right-1 h-3.5 bg-gradient-to-b from-white via-[#f0f9ff] to-[#e0f2fe] rounded-t-2xl border-b border-sky-200/50 shadow-[0_2px_3px_rgba(0,0,0,0.2)]">
            {/* Gouttes de neige organiques qui débordent */}
            <div className="absolute -bottom-1 left-2 w-2 h-2 rounded-full bg-white shadow-sm" />
            <div className="absolute -bottom-1.5 left-5 w-2.5 h-2.5 rounded-full bg-white shadow-sm" />
            <div className="absolute -bottom-1 right-3 w-2 h-2 rounded-full bg-white shadow-sm" />
            <div className="absolute -bottom-1.5 right-6 w-2 h-2 rounded-full bg-white shadow-sm" />
          </div>
        </div>

        {/* FOND DÉGRADÉ 3D DU CORPS DE LA BOÎTE */}
        <div className={cn("absolute inset-0 rounded-2xl bg-gradient-to-b", styles.body)} />

        {/* RUBANS 3D EN CROIX (Vertical & Horizontal) */}
        {/* Ruban horizontal */}
        <div
          className="absolute left-0 right-0 h-2.5 shadow-sm z-[2]"
          style={{
            top: '50%',
            transform: 'translateY(-50%)',
            background: `linear-gradient(to bottom, ${styles.ribbonShine}, ${styles.ribbon})`,
            boxShadow: '0 1px 2px rgba(0,0,0,0.3)',
          }}
        />
        {/* Ruban vertical */}
        <div
          className="absolute top-0 bottom-0 w-2.5 shadow-sm z-[2]"
          style={{
            left: '50%',
            transform: 'translateX(-50%)',
            background: `linear-gradient(to right, ${styles.ribbonShine}, ${styles.ribbon})`,
            boxShadow: '0 1px 2px rgba(0,0,0,0.3)',
          }}
        />

        {/* REFLET LUMINEUX SPÉCULAIRE 3D SUR LA BOÎTE */}
        <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/30 via-transparent to-black/35 pointer-events-none z-[3]" />

        {/* NUMÉRO DU JOUR EN 3D CARTOON */}
        <div className="relative z-10 flex flex-col items-center justify-center">
          {isClaimed ? (
            /* Badge Réclamé avec icône de récompense */
            <div className="flex flex-col items-center">
              <span className="text-xl sm:text-2xl drop-shadow-md transition-transform group-hover:scale-110">
                {rewardIcon}
              </span>
              <span className="px-1.5 py-0.2 rounded-full bg-emerald-500 text-black text-[9px] font-black uppercase shadow-md flex items-center gap-0.5">
                <Check className="w-2.5 h-2.5 stroke-[3]" /> {day}
              </span>
            </div>
          ) : isLocked ? (
            /* Badge Verrouillé */
            <div className="flex flex-col items-center">
              <span className="font-display font-black text-white drop-shadow-[0_2px_0_#000] drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]">
                {day}
              </span>
              <Lock className="w-3 h-3 text-amber-200/90 -mt-0.5 drop-shadow-sm" />
            </div>
          ) : isCatchup ? (
            /* Badge Rattrapage (Pub) */
            <div className="flex flex-col items-center">
              <span className="font-display font-black text-white drop-shadow-[0_2px_0_#000] drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]">
                {day}
              </span>
              <span className="px-1 py-0.2 rounded-full bg-amber-400 text-black text-[8px] font-extrabold flex items-center gap-0.5 shadow-sm">
                <Play className="w-2 h-2 fill-current" /> Pub
              </span>
            </div>
          ) : (
            /* Jour Actif / Disponible */
            <div className="flex flex-col items-center">
              <span className="font-display font-black text-white drop-shadow-[0_3px_0_#000] drop-shadow-[0_6px_10px_rgba(0,0,0,0.9)] tracking-tighter">
                {day}
              </span>
              {isAvailable && (
                <span className="px-1.5 py-0.2 rounded-md bg-amber-300 text-black text-[8px] font-black uppercase tracking-tight shadow-md animate-pulse">
                  Prêt !
                </span>
              )}
            </div>
          )}
        </div>

        {/* INDICATEUR DE SÉLECTION */}
        {isSelected && (
          <div className="absolute -inset-1 rounded-2xl border-2 border-amber-300 pointer-events-none shadow-[0_0_12px_rgba(251,191,36,0.9)] animate-pulse" />
        )}
      </div>
    </div>
  );
});

AdventGiftBox3D.displayName = 'AdventGiftBox3D';
