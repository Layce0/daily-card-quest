import cardBackImage from '@/assets/card-back.png';
import type { GameCard } from '@/types/card';
import { rarityLabel } from '@/lib/minigameRules';
import { useSfx } from '@/hooks/useSfx';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useLocalizedCard } from '@/hooks/useLocalizedCard';
import { Sparkles, Crown } from 'lucide-react';

const RARITY_COLORS: Record<string, { chip: string; dot: string; glow: string; text: string }> = {
  common: {
    chip: 'bg-slate-700/80 border-slate-500/60 text-slate-200',
    dot: 'bg-slate-400',
    glow: 'shadow-[0_0_15px_rgba(148,163,184,0.3)]',
    text: 'text-slate-200',
  },
  rare: {
    chip: 'bg-blue-900/85 border-blue-400/70 text-blue-200',
    dot: 'bg-blue-400 shadow-[0_0_8px_#60a5fa]',
    glow: 'shadow-[0_0_20px_rgba(59,130,246,0.45)]',
    text: 'text-blue-300',
  },
  epic: {
    chip: 'bg-purple-900/85 border-purple-400/80 text-purple-200',
    dot: 'bg-purple-400 shadow-[0_0_10px_#c084fc]',
    glow: 'shadow-[0_0_25px_rgba(168,85,247,0.55)]',
    text: 'text-purple-300',
  },
  legendary: {
    chip: 'bg-amber-950/90 border-amber-400/90 text-amber-200',
    dot: 'bg-amber-400 shadow-[0_0_12px_#fbbf24]',
    glow: 'shadow-[0_0_30px_rgba(245,158,11,0.65)]',
    text: 'text-amber-300',
  },
  special: {
    chip: 'bg-teal-950/90 border-teal-400/90 text-teal-200',
    dot: 'bg-teal-400 shadow-[0_0_12px_#2dd4bf]',
    glow: 'shadow-[0_0_25px_rgba(20,184,166,0.55)]',
    text: 'text-teal-300',
  },
};

/** Preserve the original image; only its decorative duplicate is cropped. */
export function ChallengeArtwork({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="cg-artwork">
      <img className="cg-artwork-fill" src={src} alt="" aria-hidden="true" draggable={false} />
      <img className="cg-artwork-original" src={src} alt={alt} draggable={false} />
    </div>
  );
}

/** Glorious collectible-style card face with rich visuals & glowing rarity styling. */
export function ChallengeCardFace({ card }: { card: GameCard }) {
  const { getTitle } = useLocalizedCard();
  const rarityKey = card.custom_rarity ? 'special' : card.rarity;
  const colors = RARITY_COLORS[rarityKey] || RARITY_COLORS.common;
  const title = getTitle(card);

  return (
    <div 
      className="cg-card-frame group" 
      data-rarity={rarityKey}
    >
      {/* Top Header Badge */}
      <div className="cg-card-header">
        <span className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border backdrop-blur-md shadow-sm",
          colors.chip
        )}>
          <span className={cn("w-1.5 h-1.5 rounded-full animate-pulse", colors.dot)} />
          {rarityLabel(card)}
        </span>

        {card.rarity === 'legendary' && (
          <Crown className="w-3.5 h-3.5 text-amber-400 drop-shadow-[0_0_6px_#fbbf24]" />
        )}
      </div>

      {/* Main Artwork */}
      <div className="relative flex-1 w-full h-full min-h-0 overflow-hidden">
        <ChallengeArtwork src={card.image_url} alt={title} />
      </div>

      {/* Bottom Footer Title */}
      <div className="cg-card-footer">
        <h3 className="text-xs sm:text-sm font-black text-white truncate drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] tracking-tight">
          {title}
        </h3>
        <div className="flex items-center justify-between text-[10px] text-muted-foreground/80 font-bold">
          <span className="uppercase tracking-widest text-[9px] text-white/50">FLIPZ</span>
          <span className={cn("font-extrabold uppercase", colors.text)}>
            {card.custom_rarity ? '★ Événement' : `★ ${rarityLabel(card)}`}
          </span>
        </div>
      </div>
    </div>
  );
}

/** Two compositor-backed faces; decode the artwork before beginning the reveal. */
export function ChallengeFlipCard({ 
  card, 
  revealed, 
  className, 
  onComplete 
}: { 
  card: GameCard; 
  revealed: boolean; 
  className?: string; 
  onComplete?: () => void 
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

  const rarity = card.custom_rarity ? 'special' : card.rarity;
  const showFace = revealed && readyUrl === card.image_url;

  useEffect(() => {
    if (!showFace) return;
    const fallback = setTimeout(() => complete.current?.(), 850);
    return () => clearTimeout(fallback);
  }, [showFace]);

  return (
    <div 
      className={cn('cflip', className)} 
      data-rarity={rarity} 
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
        {/* Back face: Iconic FLIPZ card back */}
        <div className="cflip-face cflip-back" aria-hidden={showFace}>
          <img 
            src={card.card_back_url || cardBackImage} 
            alt="Dos de carte FLIPZ" 
            className="w-full h-full object-contain p-1 drop-shadow-md select-none" 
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
