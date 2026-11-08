import { useState, useEffect } from 'react';
import { X, Gift, Sparkles } from 'lucide-react';
import type { AdventDoor } from '@/hooks/useAdventCalendar';
import { getRewardLabel } from '@/hooks/useAdventCalendar';
import { useSfx } from '@/hooks/useSfx';
import { cn } from '@/lib/utils';

// Reward image assets
import packStandardImg from '@/assets/pack-standard-5.png';
import packLuckyImg from '@/assets/pack-lucky-5.png';
import packUltraImg from '@/assets/pack-ultra-5.png';
import boostLuckImg from '@/assets/boost-luck.png';
import inventoryBagImg from '@/assets/inventory-bag.png';
import cardBackImg from '@/assets/card-back.png';
import packNoelImg from '@/assets/pack-noel.png';

interface AdventOpeningDialogProps {
  door: AdventDoor | null;
  onClose: () => void;
  onClaim: (day: number) => Promise<void>;
  isClaiming: boolean;
}

// Stage images:
// Stage 0: 1ère image (Cadeau intact avec ruban rouge)
// Stage 1: 2ème image (Premières fissures)
// Stage 2: 4ème image uploadée (Grosses fissures, boîte qui craque)
// Stage 3: 3ème image uploadée (Boîte ouverte avec rabats en carton)
// Stage images Day 1 (Yellow box #1)
const STAGE_IMAGES_DAY1 = [
  '/christmas/gift-opening/gift-stage-0.png',
  '/christmas/gift-opening/gift-stage-1.png',
  '/christmas/gift-opening/gift-stage-2.png',
  '/christmas/gift-opening/gift-stage-3.png',
] as const;

// Stage images Day 2 (Blue box #2 with cyan ribbons & stars)
const STAGE_IMAGES_DAY2 = [
  '/christmas/gift-opening/gift2-stage-0.png',
  '/christmas/gift-opening/gift2-stage-1.png',
  '/christmas/gift-opening/gift2-stage-2.png',
  '/christmas/gift-opening/gift2-stage-3.png',
] as const;

function getRewardImage(reward: AdventDoor['reward']): string {
  if (reward.booster) {
    if (reward.booster.type === 'lucky') return packLuckyImg;
    return packStandardImg;
  }
  if (reward.pack) {
    if (reward.pack.type === 'noel_legendary') return packUltraImg;
    if (reward.pack.type === 'noel_epic') return packLuckyImg;
    return packStandardImg;
  }
  if (reward.potion) {
    return boostLuckImg;
  }
  if (reward.shields) {
    return inventoryBagImg;
  }
  if (reward.badge) {
    return cardBackImg;
  }
  return packStandardImg;
}

export const AdventOpeningDialog = ({ door, onClose, onClaim, isClaiming }: AdventOpeningDialogProps) => {
  const { play } = useSfx();
  // step: 0 = intact, 1 = cracked, 2 = breaking, 3 = opened
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [isWobbling, setIsWobbling] = useState(false);

  // Preload all 4 images on mount to ensure zero lag on click
  useEffect(() => {
    [...STAGE_IMAGES_DAY1, ...STAGE_IMAGES_DAY2].forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // Reset to step 0 whenever a new door is opened
  useEffect(() => {
    if (door) {
      setStep(0);
      setIsWobbling(false);
    }
  }, [door?.day]);

  if (!door) return null;

  const isGrand = door.day === 25;
  const rewardLabel = getRewardLabel(door.reward);
  const rewardImg = getRewardImage(door.reward);
  const stageImages = door.day === 2 ? STAGE_IMAGES_DAY2 : STAGE_IMAGES_DAY1;
  const isDay2 = door.day === 2;

  // Handle clicking the gift box to advance stages
  const handleGiftClick = () => {
    if (step >= 3) return; // already open

    setIsWobbling(true);
    setTimeout(() => setIsWobbling(false), 240);

    if (step === 0) {
      play('packTap');
      setStep(1);
    } else if (step === 1) {
      play('packTear');
      setStep(2);
    } else if (step === 2) {
      play('collectSuccess');
      setStep(3);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-200 select-none">
      {/* Background ambient snowflakes */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[...Array(12)].map((_, i) => (
          <span
            key={i}
            className="absolute text-white/15 select-none pointer-events-none"
            style={{
              left: `${(i * 8.5 + 4) % 96}%`,
              top: `${(i * 9.5 + 5) % 85}%`,
              fontSize: `${12 + (i % 3) * 5}px`,
            }}
          >
            ❄
          </span>
        ))}
      </div>

      {/* Pinned Day Header Badge: Always fully visible at top center, never obstructed */}
      <div className={cn(
        "absolute top-5 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-5 py-2 rounded-full text-white font-black text-xs sm:text-sm uppercase tracking-widest border backdrop-blur-md transition-all",
        isDay2
          ? "bg-gradient-to-r from-blue-700 via-cyan-600 to-blue-700 border-cyan-300/60 shadow-[0_4px_20px_rgba(14,165,233,0.5)]"
          : "bg-gradient-to-r from-red-600 via-rose-600 to-red-600 border-amber-300/50 shadow-[0_4px_20px_rgba(220,38,38,0.5)]"
      )}>
        <span className="text-base">🎄</span>
        <span className="drop-shadow-sm">JOUR {door.day} DE L'AVENT</span>
        {isGrand && <span className="text-yellow-300 font-bold ml-1">★ GRAND JOUR ★</span>}
      </div>

      {/* Close Button */}
      <button 
        onClick={onClose} 
        className="absolute top-4 right-4 z-50 text-white/60 hover:text-white p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors shadow-lg active:scale-95"
        aria-label="Fermer"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Tap Instruction / Progress Indicator (Steps 0, 1, 2) */}
      {step < 3 && (
        <div className="relative z-10 mb-3 flex flex-col items-center gap-1.5 animate-in fade-in duration-300">
          <p className={cn(
            "text-xs font-black uppercase tracking-wider drop-shadow",
            isDay2 ? "text-cyan-300" : "text-yellow-300"
          )}>
            {step === 0 && "Touche le cadeau pour l'ouvrir ! (1/3)"}
            {step === 1 && "Continue d'appuyer ! (2/3)"}
            {step === 2 && "Encore un coup ! (3/3)"}
          </p>
          <div className="flex gap-2">
            <span className={cn(
              "w-2 h-2 rounded-full transition-all duration-300", 
              step >= 0 
                ? (isDay2 ? "bg-cyan-400 scale-125 shadow-[0_0_8px_rgba(34,211,238,0.8)]" : "bg-yellow-400 scale-125 shadow-[0_0_8px_rgba(250,204,21,0.8)]")
                : "bg-white/30"
            )} />
            <span className={cn(
              "w-2 h-2 rounded-full transition-all duration-300", 
              step >= 1 
                ? (isDay2 ? "bg-cyan-400 scale-125 shadow-[0_0_8px_rgba(34,211,238,0.8)]" : "bg-yellow-400 scale-125 shadow-[0_0_8px_rgba(250,204,21,0.8)]")
                : "bg-white/30"
            )} />
            <span className={cn(
              "w-2 h-2 rounded-full transition-all duration-300", 
              step >= 2 
                ? (isDay2 ? "bg-cyan-400 scale-125 shadow-[0_0_8px_rgba(34,211,238,0.8)]" : "bg-yellow-400 scale-125 shadow-[0_0_8px_rgba(250,204,21,0.8)]")
                : "bg-white/30"
            )} />
          </div>
        </div>
      )}

      {/* Main Interactive Gift Stage */}
      <div 
        onClick={handleGiftClick}
        className={cn(
          "relative z-10 flex flex-col items-center justify-center transition-transform duration-150 select-none",
          step < 3 ? "cursor-pointer active:scale-95" : "cursor-default",
          isWobbling && (
            step === 1 
              ? "scale-105 rotate-2" 
              : step === 2 
                ? "scale-108 -rotate-2" 
                : "scale-110 rotate-2"
          )
        )}
      >
        {/* Step 3: Emerging Reward Object floating UP out of the box */}
        {step === 3 && (
          <div className="absolute -top-16 sm:-top-20 left-1/2 -translate-x-1/2 flex flex-col items-center animate-in zoom-in-90 slide-in-from-bottom-8 duration-500 ease-out z-30 pointer-events-none">
            {/* Subtle gentle float keyframes */}
            <style>{`
              @keyframes subtleRewardFloat {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(-5px); }
              }
            `}</style>

            {/* Won Reward Item Image (Clean natural shadow, subtle float) */}
            <img
              src={rewardImg}
              alt={rewardLabel}
              className="w-28 sm:w-36 h-auto object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)]"
              style={{ animation: 'subtleRewardFloat 3s ease-in-out infinite' }}
              draggable={false}
            />
          </div>
        )}

        {/* Gift Box Image for Current Step */}
        <div className="relative w-[270px] sm:w-[330px] aspect-[1024/682]">
          <img
            src={stageImages[step]}
            alt={`Cadeau étape ${step}`}
            className="w-full h-full object-contain select-none pointer-events-none drop-shadow-[0_20px_45px_rgba(0,0,0,0.85)]"
            draggable={false}
          />
        </div>
      </div>

      {/* Step 3: Reward Reveal Info & Beautiful Gaming Claim Button */}
      {step === 3 && (
        <div className="relative z-10 w-full max-w-xs mt-4 flex flex-col items-center gap-3 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div>
            <p className="text-[11px] font-black uppercase tracking-widest text-amber-300">Récompense Débloquée !</p>
            <h2 className="text-xl sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-yellow-400 to-amber-300 drop-shadow-md">
              {rewardLabel}
            </h2>
          </div>

          {door.reward.message && (
            <p className="text-xs text-red-200/90 italic">{door.reward.message}</p>
          )}

          {/* Reward Badges */}
          <div className="flex flex-wrap justify-center gap-1.5">
            {door.reward.booster && (
              <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/40 shadow-sm">
                📦 {door.reward.booster.name}
              </span>
            )}
            {door.reward.pack && (
              <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-green-500/20 text-green-300 border border-green-500/40 shadow-sm">
                🎄 {door.reward.pack.cardCount} cartes Noël · luck ×{door.reward.pack.luck}
              </span>
            )}
            {door.reward.potion && (
              <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm">
                ⚗️ {door.reward.potion.name}
              </span>
            )}
            {door.reward.shields && door.reward.shields > 0 && (
              <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm">
                🛡️ {door.reward.shields} Bouclier{door.reward.shields > 1 ? 's' : ''}
              </span>
            )}
          </div>

          {/* Premium Holiday 3D Claim Button */}
          <button
            type="button"
            onClick={() => onClaim(door.day)}
            disabled={isClaiming}
            className={cn(
              "group relative w-full h-14 rounded-2xl select-none font-black text-sm uppercase tracking-wider",
              "bg-gradient-to-b from-[#ffe053] via-[#ffb800] to-[#e68a00]",
              "border-t-2 border-white/70 border-x border-amber-300/40 border-b-[5px] border-b-[#8f4e00]",
              "text-[#3a1d00] shadow-[0_10px_25px_rgba(245,158,11,0.45)]",
              "hover:brightness-105 active:translate-y-1 active:border-b-2 active:shadow-md",
              "transition-all duration-150 flex items-center justify-center gap-2.5 overflow-hidden",
              "disabled:opacity-60 disabled:cursor-not-allowed mt-1"
            )}
          >
            {/* Glassy top shine reflection */}
            <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/40 to-transparent pointer-events-none rounded-t-xl" />

            {/* Shimmer light sweep */}
            <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

            {isClaiming ? (
              <span className="relative z-10 flex items-center gap-2 text-[#3a1d00]">
                <Sparkles className="w-5 h-5 animate-spin fill-current" />
                <span>OUVERTURE...</span>
              </span>
            ) : (
              <span className="relative z-10 flex items-center gap-2.5 text-[#3a1d00] drop-shadow-[0_1px_1px_rgba(255,255,255,0.6)]">
                <Gift className="w-5 h-5 fill-[#3a1d00] stroke-none" />
                <span>{(door.reward.booster || door.reward.pack) ? 'OUVRIR MON BOOSTER' : 'RÉCUPÉRER MON CADEAU'}</span>
                <Sparkles className="w-4 h-4 text-[#8f4e00] fill-current" />
              </span>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
