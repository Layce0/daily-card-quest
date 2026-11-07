import cardBackImage from '@/assets/card-back.png';
import type { GameCard } from '@/types/card';
import { RARITY_CONFIG } from '@/types/card';
import { cardDisplayColor } from '@/lib/boosterAppearance';
import { rarityLabel } from '@/lib/minigameRules';
import { useSfx } from '@/hooks/useSfx';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useLocalizedCard } from '@/hooks/useLocalizedCard';

/** Clean, authentic FLIPZ collectible card face */
export function ChallengeCardFace({ card }: { card: GameCard }) {
  const { getTitle } = useLocalizedCard();
  const rarityConfig = RARITY_CONFIG[card.rarity] || RARITY_CONFIG.common;
  const borderColor = cardDisplayColor(card);
  const title = getTitle(card);

  return (
    <div 
      className="relative w-full h-full bg-card rounded-xl overflow-hidden border-2 flex flex-col justify-between shadow-md select-none"
      style={{ borderColor }}
    >
      {/* Top Header Badge */}
      <div className="absolute top-1.5 left-1.5 z-10">
        <span 
          className={cn(
            "px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider text-white shadow-sm",
            card.custom_rarity ? 'rarity-special' : rarityConfig.bgClass
          )}
        >
          {card.custom_rarity ? 'Événement' : rarityConfig.label}
        </span>
      </div>

      {/* Main Artwork */}
      <div className="relative flex-1 w-full overflow-hidden bg-black/30 min-h-0">
        <img 
          src={card.image_url} 
          alt={title} 
          className="w-full h-full object-cover" 
          draggable={false}
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent opacity-90" />
      </div>

      {/* Bottom Title Bar */}
      <div className="p-2 pt-1 bg-card shrink-0">
        <h4 className="text-xs font-bold text-foreground truncate" title={title}>
          {title}
        </h4>
        <div className="flex items-center justify-between text-[9px] text-muted-foreground font-semibold mt-0.5">
          <span>FLIPZ</span>
          <span style={{ color: borderColor }}>{rarityLabel(card)}</span>
        </div>
      </div>
    </div>
  );
}

/** 3D Flip Card with iconic FLIPZ card back */
export function ChallengeFlipCard({ 
  card, 
  revealed, 
  className, 
  onComplete 
}: { 
  card: GameCard; 
  revealed: boolean; 
  className?: string; 
  onComplete?: () => void;
}) {
  const { play } = useSfx();
  const [readyUrl, setReadyUrl] = useState('');
  const complete = useRef(onComplete);
  complete.current = onComplete;

  useEffect(() => {
    let cancelled = false;
    const image = new Image();
    image.src = card.image_url;
    void image.decode().catch(() => undefined).then(() => {
      if (!cancelled) setReadyUrl(card.image_url);
    });
    return () => { cancelled = true; };
  }, [card.image_url]);

  const was = useRef(revealed);
  useEffect(() => {
    if (revealed && !was.current) {
      play('cardFlip');
      if (card.rarity === 'legendary' || card.rarity === 'epic') {
        play('legendaryReveal');
      }
    }
    was.current = revealed;
  }, [revealed, card.rarity, play]);

  const showFace = revealed && readyUrl === card.image_url;

  useEffect(() => {
    if (!showFace) return;
    const fallback = setTimeout(() => complete.current?.(), 700);
    return () => clearTimeout(fallback);
  }, [showFace]);

  return (
    <div 
      className={cn('cflip', className)} 
      aria-label={showFace ? `${card.title}, ${rarityLabel(card)}` : 'Carte mystère'}
    >
      <div 
        className={cn('cflip-inner', showFace && 'is-flipped')} 
        onTransitionEnd={event => {
          if (event.target === event.currentTarget && event.propertyName === 'transform' && showFace) {
            complete.current?.();
          }
        }}
      >
        {/* Back face: Iconic FLIPZ purple mystery card */}
        <div className="cflip-face cflip-back" aria-hidden={showFace}>
          <img 
            src={card.card_back_url || cardBackImage} 
            alt="Dos de carte FLIPZ" 
            className="w-full h-full object-cover rounded-xl select-none" 
            draggable={false}
          />
        </div>

        {/* Front face: Revealed card */}
        <div className="cflip-face cflip-front" aria-hidden={!showFace}>
          {revealed && <ChallengeCardFace card={card} />}
        </div>
      </div>
    </div>
  );
}
