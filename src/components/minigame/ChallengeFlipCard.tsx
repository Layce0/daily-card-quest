import cardBackImage from '@/assets/card-back.png';
import type { GameCard } from '@/types/card';
import { RARITY_CONFIG } from '@/types/card';
import { cardDisplayColor } from '@/lib/boosterAppearance';
import { useSfx } from '@/hooks/useSfx';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useLocalizedCard } from '@/hooks/useLocalizedCard';
import { useTranslation } from 'react-i18next';

/** Clean, authentic FLIPZ collectible card face */
export function ChallengeCardFace({ card }: { card: GameCard }) {
  const { t } = useTranslation();
  const { getTitle, getRarityLabel } = useLocalizedCard();
  const rarityConfig = RARITY_CONFIG[card.rarity] || RARITY_CONFIG.common;
  const borderColor = cardDisplayColor(card);
  const title = getTitle(card);

  return (
    <div 
      className="relative w-full h-full bg-card rounded-2xl overflow-hidden border-[2.5px] flex flex-col justify-between shadow-lg select-none"
      style={{ borderColor }}
    >
      {/* Top Header Badge */}
      <div className="absolute top-2 left-2 z-10">
        <span 
          className={cn(
            "px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider text-white shadow-md",
            card.custom_rarity ? 'rarity-special' : rarityConfig.bgClass
          )}
        >
          {card.custom_rarity ? t('rarity.event') : getRarityLabel(card)}
        </span>
      </div>

      {/* Main Artwork */}
      <div className="relative flex-1 w-full overflow-hidden bg-black/40 min-h-0">
        <img 
          src={card.image_url} 
          alt={title} 
          className="w-full h-full object-cover" 
          draggable={false}
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent opacity-85" />
      </div>

      {/* Bottom Title Bar */}
      <div className="p-2 sm:p-2.5 pt-1 bg-card shrink-0">
        <h4 className="text-xs sm:text-sm font-black text-foreground truncate" title={title}>
          {title}
        </h4>
        <div className="flex items-center justify-between text-[10px] text-muted-foreground font-bold mt-0.5">
          <span className="tracking-widest opacity-60">FLIPZ</span>
          <span style={{ color: borderColor }} className="font-extrabold">{getRarityLabel(card)}</span>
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
  const { t } = useTranslation();
  const { getTitle, getRarityLabel } = useLocalizedCard();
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
      aria-label={showFace ? `${getTitle(card)}, ${getRarityLabel(card)}` : t('collection.mysteryCard')}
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
            className="w-full h-full object-cover rounded-2xl select-none" 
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
