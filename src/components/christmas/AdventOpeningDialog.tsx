import { useState, useEffect } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X, Gift, Loader2 } from 'lucide-react';
import type { AdventDoor } from '@/hooks/useAdventCalendar';
import { getRewardLabel } from '@/hooks/useAdventCalendar';
import { useSfx } from '@/hooks/useSfx';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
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

const STAGE_IMAGES_DAY1 = [
  '/christmas/gift-opening/gift-stage-0.png',
  '/christmas/gift-opening/gift-stage-1.png',
  '/christmas/gift-opening/gift-stage-2.png',
  '/christmas/gift-opening/gift-stage-3.png',
] as const;
const STAGE_IMAGES_DAY2 = [
  '/christmas/gift-opening/gift2-stage-0.png',
  '/christmas/gift-opening/gift2-stage-1.png',
  '/christmas/gift-opening/gift2-stage-2.png',
  '/christmas/gift-opening/gift2-stage-3.png',
] as const;

function getRewardImage(reward: AdventDoor['reward']): string {
  if (reward.pack || reward.booster) return packNoelImg;
  if (reward.potion) return boostLuckImg;
  if (reward.shields) return inventoryBagImg;
  if (reward.badge) return cardBackImg;
  return packNoelImg;
}

export const AdventOpeningDialog = ({ door, onClose, onClaim, isClaiming }: AdventOpeningDialogProps) => {
  const { play } = useSfx();
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);

  useEffect(() => {
    [...STAGE_IMAGES_DAY1, ...STAGE_IMAGES_DAY2].forEach(src => {
      const image = new Image();
      image.src = src;
    });
  }, []);
  useEffect(() => { setStep(0); }, [door?.day]);

  if (!door) return null;
  const rewardLabel = getRewardLabel(door.reward);
  const stageImages = door.day === 2 ? STAGE_IMAGES_DAY2 : STAGE_IMAGES_DAY1;
  const handleGiftClick = () => {
    if (step >= 3) return;
    play(step === 0 ? 'packTap' : step === 1 ? 'packTear' : 'collectSuccess');
    setStep(step === 0 ? 1 : step === 1 ? 2 : 3);
  };

  return (
    <DialogPrimitive.Root open onOpenChange={open => { if (!open && !isClaiming) onClose(); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="christmas-opening-veil fixed inset-0 z-[200] motion-safe:animate-in motion-safe:fade-in duration-200" />
        <DialogPrimitive.Content aria-describedby={undefined} className="christmas-opening-content fixed left-1/2 top-1/2 z-[201] flex w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-5 text-center outline-none">
          <div className="flex w-full items-center justify-between gap-3">
            <DialogPrimitive.Title className="christmas-subtitle font-display text-sm font-bold">Jour {door.day}{door.day === 25 ? ' · Joyeux Noël' : ''}</DialogPrimitive.Title>
            <Button variant="ghost" size="icon" className="christmas-tool" aria-label="Fermer" onClick={onClose} disabled={isClaiming}><X /></Button>
          </div>
          <div className="christmas-opening-art flex w-full items-center justify-center">
            {step < 3 ? (
              <Button variant="ghost" className="christmas-opening-gift h-full w-full p-0 active:scale-95" onClick={handleGiftClick} aria-label={`Ouvrir le cadeau, étape ${step + 1} sur 3`}>
                <img src={stageImages[step]} alt="Cadeau de Noël" className="h-full w-full object-contain" draggable={false} />
              </Button>
            ) : (
              <img src={getRewardImage(door.reward)} alt={rewardLabel} className="christmas-opening-pack h-full w-full object-contain motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 duration-300" draggable={false} />
            )}
          </div>
          {step < 3 ? (
            <div className="flex gap-2" aria-hidden="true">{[0, 1, 2].map(index => <span key={index} className={cn('christmas-opening-dot', index <= step && 'is-lit')} />)}</div>
          ) : (
            <div className="flex w-full flex-col items-center gap-4">
              <h2 className="christmas-heading font-display text-lg font-bold">{rewardLabel}</h2>
              <Button variant="christmas" className="min-h-11 w-full whitespace-normal" disabled={isClaiming} onClick={() => onClaim(door.day)}>
                {isClaiming ? <Loader2 className="motion-safe:animate-spin" /> : <Gift />}
                {isClaiming ? 'Ouverture…' : door.reward.pack || door.reward.booster ? 'Ouvrir mon booster' : 'Récupérer mon cadeau'}
              </Button>
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
