import { useState, useEffect } from 'react';
import { X, Gift, Sparkles, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
const STAGE_IMAGES = [
  '/christmas/gift-opening/gift-stage-0.png',
  '/christmas/gift-opening/gift-stage-1.png',
  '/christmas/gift-opening/gift-stage-2.png',
  '/christmas/gift-opening/gift-stage-3.png',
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
    STAGE_IMAGES.forEach((src) => {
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
            className="absolute text-white/20 animate-bounce select-none pointer-events-none"
            style={{
              left: `${(i * 8.5 + 4) % 96}%`,
              top: `${(i * 9.5 + 5) % 85}%`,
              fontSize: `${12 + (i % 3) * 5}px`,
              animationDuration: `${3.2 + (i % 3)}s`,
              animationDelay: `${i * 0.3}s`,
            }}
          >
            ❄
          </span>
        ))}
      </div>

      {/* Close Button */}
      <button 
        onClick={onClose} 
        className="absolute top-4 right-4 z-50 text-white/60 hover:text-white p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors shadow-lg active:scale-95"
        aria-label="Fermer"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Day pill header */}
      <div className="relative z-10 mb-4 flex flex-col items-center gap-1">
        <div
          className={cn(
            'px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest shadow-lg backdrop-blur-md',
            isGrand 
              ? 'bg-gradient-to-r from-yellow-400 to-amber-500 text-red-950 border border-yellow-300' 
              : 'bg-red-950/80 text-yellow-300 border border-red-500/40'
          )}
        >
          {isGrand ? '🎅 25 Décembre' : `🎄 Jour ${door.day} de l'Avent`}
        </div>

        {step < 3 && (
          <p className="text-xs font-bold text-white/70">
            {step === 0 && "Touche le cadeau pour l'ouvrir ! (1/3)"}
            {step === 1 && "Continue d'appuyer ! (2/3)"}
            {step === 2 && "Encore un coup ! (3/3)"}
          </p>
        )}
      </div>

      {/* Main Interactive Gift Stage */}
      <div 
        onClick={handleGiftClick}
        className={cn(
          "relative z-10 flex flex-col items-center justify-center transition-transform duration-150 select-none",
          step < 3 ? "cursor-pointer active:scale-95" : "cursor-default",
          isWobbling && (
            step === 1 
              ? "scale-105 rotate-3" 
              : step === 2 
                ? "scale-110 -rotate-4" 
                : "scale-115 rotate-4"
          )
        )}
      >
        {/* Step 3: Emerging Reward Object floating UP out of the box */}
        {step === 3 && (
          <div className="absolute -top-24 sm:-top-28 left-1/2 -translate-x-1/2 flex flex-col items-center animate-in zoom-in-50 slide-in-from-bottom-20 duration-700 ease-out z-30">
            {/* Golden Starburst Rays */}
            <div className="absolute inset-0 -m-12 bg-gradient-to-tr from-yellow-400/50 via-amber-300/50 to-yellow-500/30 blur-2xl rounded-full scale-150 animate-pulse pointer-events-none" />

            {/* Won Reward Item Image */}
            <img
              src={rewardImg}
              alt={rewardLabel}
              className="w-32 sm:w-40 h-auto object-contain drop-shadow-[0_12px_35px_rgba(251,191,36,0.8)] animate-bounce"
              style={{ animationDuration: '2.5s' }}
              draggable={false}
            />
          </div>
        )}

        {/* Gift Box Image for Current Step */}
        <div className="relative w-[270px] sm:w-[330px] aspect-[1024/682]">
          <img
            src={STAGE_IMAGES[step]}
            alt={`Cadeau étape ${step}`}
            className="w-full h-full object-contain select-none pointer-events-none drop-shadow-[0_20px_45px_rgba(0,0,0,0.85)]"
            draggable={false}
          />
        </div>

        {/* Tap Pulse Indicator (Steps 0, 1, 2) */}
        {step < 3 && (
          <div className="flex items-center gap-2 mt-2 px-3 py-1 rounded-full bg-black/60 border border-white/10 text-xs font-bold text-yellow-300 animate-pulse">
            <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
            <span>Touche le paquet</span>
            <div className="flex gap-1 ml-1">
              <span className={cn("w-1.5 h-1.5 rounded-full", step >= 0 ? "bg-yellow-400" : "bg-white/30")} />
              <span className={cn("w-1.5 h-1.5 rounded-full", step >= 1 ? "bg-yellow-400" : "bg-white/30")} />
              <span className={cn("w-1.5 h-1.5 rounded-full", step >= 2 ? "bg-yellow-400" : "bg-white/30")} />
            </div>
          </div>
        )}
      </div>

      {/* Step 3: Reward Reveal Info & Claim Button */}
      {step === 3 && (
        <div className="relative z-10 w-full max-w-xs mt-6 flex flex-col items-center gap-3 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div>
            <p className="text-[11px] font-black uppercase tracking-widest text-amber-300">Récompense Débloquée !</p>
            <h2 className="text-xl sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 drop-shadow-md">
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

          {/* Claim Action Button */}
          <Button
            onClick={() => onClaim(door.day)}
            disabled={isClaiming}
            className={cn(
              'w-full h-12 font-black text-sm uppercase tracking-wider rounded-2xl select-none shadow-xl active:scale-95 transition-all mt-2',
              'bg-gradient-to-b from-[#ffea38] via-[#ffd000] to-[#f59e0b] hover:brightness-110 text-black border-2 border-black border-b-[5px] border-b-amber-700 shadow-[0_8px_25px_rgba(245,158,11,0.5)]'
            )}
          >
            {isClaiming ? (
              <span className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 animate-spin fill-black" />
                <span>RÉCUPÉRATION...</span>
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Gift className="w-4 h-4" />
                <span>RÉCUPÉRER MON CADEAU !</span>
              </span>
            )}
          </Button>
        </div>
      )}
    </div>
  );
};
