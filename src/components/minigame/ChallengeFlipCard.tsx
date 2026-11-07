import cardBackImage from '@/assets/card-back.png';
import type { GameCard } from '@/types/card';
import { rarityLabel } from '@/lib/minigameRules';
import { useSfx } from '@/hooks/useSfx';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useLocalizedCard } from '@/hooks/useLocalizedCard';

/** Preserve the original image; only its decorative duplicate is cropped. */
export function ChallengeArtwork({ src, alt }: { src: string; alt: string }) {
  return <div className="cg-artwork">
    <img className="cg-artwork-fill" src={src} alt="" aria-hidden="true" draggable={false} />
    <img className="cg-artwork-original" src={src} alt={alt} draggable={false} />
  </div>;
}

/** Collection-style presentation, without collection actions or inventory data. */
export function ChallengeCardFace({ card }: { card: GameCard }) {
  const { getTitle, getDescription } = useLocalizedCard();
  return <div className="cg-collection-face" data-rarity={card.custom_rarity ? 'special' : card.rarity}>
    <div className="cg-collection-image"><ChallengeArtwork src={card.image_url} alt={getTitle(card)} /></div>
    <div className="cg-collection-info">
      <span className="cg-chip">{rarityLabel(card)}</span>
      <h3>{getTitle(card)}</h3>
      <p tabIndex={0} aria-label={`Description de ${getTitle(card)}`}>{getDescription(card)}</p>
    </div>
  </div>;
}

/** Two compositor-backed faces; decode the artwork before beginning the reveal. */
export function ChallengeFlipCard({ card, revealed, className, onComplete }: { card: GameCard; revealed: boolean; className?: string; onComplete?: () => void }) {
  const { play } = useSfx();
  const [readyUrl, setReadyUrl] = useState('');
  const complete = useRef(onComplete);
  complete.current = onComplete;
  useEffect(() => {
    let cancelled = false;
    const image = new Image();
    image.src = card.image_url;
    void image.decode().catch(() => undefined).then(() => { if (!cancelled) setReadyUrl(card.image_url); });
    return () => { cancelled = true; };
  }, [card.image_url]);
  const was = useRef(revealed);
  useEffect(() => {
    if (revealed && !was.current) { play('cardFlip'); if (card.rarity === 'legendary' || card.rarity === 'epic') play('legendaryReveal'); }
    was.current = revealed;
  }, [revealed, card.rarity, play]);
  const rarity = card.custom_rarity ? 'special' : card.rarity;
  const showFace = revealed && readyUrl === card.image_url;
  useEffect(() => {
    if (!showFace) return;
    const fallback = setTimeout(() => complete.current?.(), 850);
    return () => clearTimeout(fallback);
  }, [showFace]);
  return (
    <div className={cn('cflip', className)} data-rarity={rarity} aria-label={showFace ? `${card.title}, ${rarityLabel(card)}` : 'Carte mystère'}>
      <div className={cn('cflip-inner', showFace && 'is-flipped')} onTransitionEnd={event => { if (event.target === event.currentTarget && event.propertyName === 'transform' && showFace) complete.current?.(); }}>
        <div className="cflip-face cflip-back" aria-hidden={showFace}>
          <ChallengeArtwork src={card.card_back_url || cardBackImage} alt="" />
        </div>
        <div className="cflip-face cflip-front" aria-hidden={!showFace}>
          {revealed && <ChallengeCardFace card={card} />}
        </div>
      </div>
    </div>
  );
}
