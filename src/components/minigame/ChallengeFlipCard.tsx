import cardBackImage from '@/assets/card-back.png';
import type { GameCard } from '@/types/card';
import { rarityLabel } from '@/lib/minigameRules';
import { useSfx } from '@/hooks/useSfx';
import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

/** Real 3D card flip (rotateY 0 -> 180 with a lift), same feel as booster reveals. */
export function ChallengeFlipCard({ card, revealed, className }: { card: GameCard; revealed: boolean; className?: string }) {
  const { play } = useSfx();
  const was = useRef(revealed);
  useEffect(() => {
    if (revealed && !was.current) { play('cardFlip'); if (card.rarity === 'legendary' || card.rarity === 'epic') play('legendaryReveal'); }
    was.current = revealed;
  }, [revealed, card.rarity, play]);
  const rarity = card.custom_rarity ? 'special' : card.rarity;
  return (
    <div className={cn('cflip', className)} data-rarity={rarity}>
      <div className={cn('cflip-inner', revealed && 'is-flipped')}>
        <div className="cflip-face cflip-back">
          <img src={card.card_back_url || cardBackImage} alt="" draggable={false} />
        </div>
        <div className="cflip-face cflip-front">
          <img src={card.image_url} alt={card.title} draggable={false} />
          <div className="cflip-info">
            <span className="cflip-badge">{rarityLabel(card)}</span>
            <p className="cflip-title">{card.title}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
