import { cardDisplayColor, rarityBadgeStyle, isChristmasRarity } from '@/lib/boosterAppearance';
import { ChristmasCardSnowOverlay } from '@/components/christmas/ChristmasCardSnowOverlay';
import { ChristmasCardBorder } from '@/components/christmas/ChristmasCardBorder';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { X, ChevronLeft, ChevronRight, Rotate3d, Sparkles, Flame } from 'lucide-react';
import { GameCard, RARITY_CONFIG, Rarity } from '@/types/card';
import { cn } from '@/lib/utils';
import { useLocalizedCard } from '@/hooks/useLocalizedCard';

interface CardDetailDialogProps {
  card: GameCard | null;
  count: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}

export const CardDetailDialog = ({ 
  card, 
  count, 
  open, 
  onOpenChange,
  onPrev,
  onNext,
  hasPrev = false,
  hasNext = false
}: CardDetailDialogProps) => {
  const { t } = useTranslation();
  const { getTitle, getDescription } = useLocalizedCard();

  // État de rotation 3D pour l'ensemble du corps de la carte
  const [rotation, setRotation] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [glarePos, setGlarePos] = useState<{ x: number; y: number; opacity: number }>({ x: 50, y: 50, opacity: 0 });
  const [isInteracting, setIsInteracting] = useState(false);
  const cardBodyRef = useRef<HTMLDivElement>(null);

  // Remise à zéro à l'ouverture ou au changement de carte
  useEffect(() => {
    setRotation({ x: 0, y: 0 });
    setGlarePos({ x: 50, y: 50, opacity: 0 });
    setIsInteracting(false);
  }, [card?.id, open]);

  // Navigation clavier
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && hasPrev) onPrev?.();
      if (e.key === 'ArrowRight' && hasNext) onNext?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, hasPrev, hasNext, onPrev, onNext]);

  // Calculer l'angle 3D
  const calculate3D = useCallback((clientX: number, clientY: number) => {
    const el = cardBodyRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = -((y - centerY) / centerY) * 22;
    const rotateY = ((x - centerX) / centerX) * 22;

    const glareX = (x / rect.width) * 100;
    const glareY = (y / rect.height) * 100;

    setRotation({ x: rotateX, y: rotateY });
    setGlarePos({ x: glareX, y: glareY, opacity: 0.65 });
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    setIsInteracting(true);
    calculate3D(e.clientX, e.clientY);
  };

  const handleMouseLeave = () => {
    setIsInteracting(false);
    setRotation({ x: 0, y: 0 });
    setGlarePos(prev => ({ ...prev, opacity: 0 }));
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length > 0) {
      setIsInteracting(true);
      calculate3D(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  const handleTouchEnd = () => {
    setIsInteracting(false);
    setRotation({ x: 0, y: 0 });
    setGlarePos(prev => ({ ...prev, opacity: 0 }));
  };

  if (!card) return null;

  // Détection robuste des cartes légendaires (ou ultra rares customisées)
  const isLegendary = card.rarity === 'legendary' || 
    (typeof card.custom_rarity === 'string' && card.custom_rarity.toLowerCase().includes('légend'));

  const config = RARITY_CONFIG[card.rarity as Rarity] || RARITY_CONFIG.common;
  const isChristmas = isChristmasRarity(card.custom_rarity);
  const cardBorderColor = isLegendary ? '#fbbf24' : isChristmas ? '#dc2626' : (card.custom_rarity_color || config.color);

  const navBtnClass = "absolute top-1/2 -translate-y-1/2 z-40 w-10 h-10 rounded-full bg-background/80 backdrop-blur-md flex items-center justify-center hover:bg-background transition-transform active:scale-90 shadow-xl border border-white/15 text-foreground";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        className="max-w-sm p-4 overflow-visible bg-transparent border-none shadow-none focus:outline-none"
      >
        {/* Navigation Précédent / Suivant (Fixes par rapport au modal) */}
        {hasPrev && (
          <button
            onClick={(e) => { e.stopPropagation(); onPrev?.(); }}
            aria-label="Carte précédente"
            className={cn(navBtnClass, "-left-4 sm:-left-6")}
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}
        {hasNext && (
          <button
            onClick={(e) => { e.stopPropagation(); onNext?.(); }}
            aria-label="Carte suivante"
            className={cn(navBtnClass, "-right-4 sm:-right-6")}
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}

        {/* Indicateur 3D au-dessus de la carte */}
        <div className="flex items-center justify-between px-1 mb-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md text-[11px] font-semibold text-white/90 border border-white/10 shadow-lg">
            <Rotate3d className="w-3.5 h-3.5 text-primary animate-pulse" />
            <span>Faites glisser pour bouger la carte en 3D</span>
          </div>

          {/* Bouton fermer */}
          <button
            onClick={() => onOpenChange(false)}
            className="w-8 h-8 rounded-full bg-black/70 backdrop-blur-md flex items-center justify-center hover:bg-black/90 transition-colors border border-white/10 text-white shadow-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scène 3D avec perspective */}
        <div 
          className="relative w-full select-none"
          style={{ perspective: 1100 }}
        >
          {/* HALO LUMINEUX & GLOW SURPUISSANT POUR LES LÉGENDAIRES */}
          {isLegendary && (
            <>
              {/* Grand halo d'ambiance intense pulsant */}
              <div 
                className="absolute -inset-8 rounded-full pointer-events-none blur-3xl opacity-90 transition-all duration-300"
                style={{
                  background: 'radial-gradient(ellipse at 50% 50%, rgba(251, 191, 36, 0.85) 0%, rgba(245, 158, 11, 0.6) 40%, rgba(217, 119, 6, 0.3) 70%, transparent 90%)',
                  transform: `rotateX(${rotation.x * 0.5}deg) rotateY(${rotation.y * 0.5}deg) scale(${isInteracting ? 1.15 : 1.05})`,
                  animation: 'pulse 2.5s ease-in-out infinite alternate',
                }}
              />

              {/* Deuxième couche de flammes dorées */}
              <div 
                className="absolute -inset-3 rounded-2xl pointer-events-none blur-xl opacity-80"
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 215, 0, 0.7), rgba(255, 140, 0, 0.8), rgba(255, 215, 0, 0.7))',
                  transform: `rotateX(${rotation.x * 0.8}deg) rotateY(${rotation.y * 0.8}deg) scale(${isInteracting ? 1.05 : 1.02})`,
                }}
              />
            </>
          )}

          {/* ENTIRETÉ DE LA CARTE EN 3D (IMAGE + HEADER + INFOS) */}
          {isChristmas ? (
            /* Wrapper 3D pour Noël */
            <div
              ref={cardBodyRef}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              style={{
                transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg) scale(${isInteracting ? 1.03 : 1})`,
                transition: isInteracting
                  ? 'box-shadow 0.15s ease-out'
                  : 'transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.45s ease-out',
                transformStyle: 'preserve-3d',
                touchAction: 'none',
                cursor: 'grab',
              }}
            >
              <ChristmasCardBorder className="w-full">
                <div className="relative w-full rounded-[10px] overflow-hidden bg-card cursor-grab active:cursor-grabbing">
                  <ChristmasCardSnowOverlay />
                  {/* Image */}
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-black/40">
                    <img
                      src={card.image_url}
                      alt={getTitle(card)}
                      className="w-full h-full object-cover pointer-events-none select-none"
                      draggable={false}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent pointer-events-none" />
                    {/* Badge exemplaires */}
                    <div className="absolute top-3 left-3 z-10 px-3 py-1 rounded-full text-xs font-black shadow-lg pointer-events-none bg-primary text-primary-foreground">
                      ×{count}
                    </div>
                    {/* Badge rareté */}
                    <div
                      className={cn(
                        "absolute top-3 right-3 z-10 px-3 py-1 rounded-full text-xs font-bold uppercase shadow-md pointer-events-none",
                        card.custom_rarity ? 'rarity-special' : config.bgClass
                      )}
                      style={rarityBadgeStyle(card)}
                    >
                      {card.custom_rarity || t(`rarity.${card.rarity}`)}
                    </div>
                  </div>
                  {/* Infos */}
                  <div className="p-4 space-y-2 border-t bg-gradient-to-b from-card/90 to-card border-border/50">
                    <h2 className="font-display text-xl font-black truncate text-foreground">
                      {getTitle(card)}
                    </h2>
                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                      {getDescription(card) || 'Carte de collection FLIPZ.'}
                    </p>
                  </div>
                  {/* Reflet */}
                  <div
                    className="absolute inset-0 pointer-events-none transition-opacity duration-200"
                    style={{
                      background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(255,255,255,${glarePos.opacity}) 0%, rgba(255,255,255,${glarePos.opacity * 0.35}) 35%, transparent 70%)`,
                      mixBlendMode: 'overlay',
                    }}
                  />
                </div>
              </ChristmasCardBorder>
            </div>
          ) : (
            <div
              ref={cardBodyRef}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              className={cn(
                "relative w-full rounded-2xl overflow-hidden cursor-grab active:cursor-grabbing bg-card transition-all border-2",
                isLegendary && "border-amber-400"
              )}
              style={{
                borderColor: cardBorderColor,
                boxShadow: isLegendary
                  ? isInteracting
                    ? '0 0 45px rgba(251, 191, 36, 0.95), 0 0 90px rgba(245, 158, 11, 0.6), 0 25px 50px -10px rgba(0,0,0,0.9)'
                    : '0 0 35px rgba(251, 191, 36, 0.85), 0 0 70px rgba(245, 158, 11, 0.45), 0 20px 40px -10px rgba(0,0,0,0.8)'
                  : isInteracting
                    ? `0 25px 50px -10px rgba(0,0,0,0.8), 0 0 30px ${cardBorderColor}70`
                    : `0 15px 35px -10px rgba(0,0,0,0.6), 0 0 20px ${cardBorderColor}40`,
                transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg) scale(${isInteracting ? 1.03 : 1})`,
                transition: isInteracting
                  ? 'box-shadow 0.15s ease-out'
                  : 'transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.45s ease-out',
                transformStyle: 'preserve-3d',
                touchAction: 'none',
              }}
            >
              {/* Image de la carte */}
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-black/40">
                <img
                  src={card.image_url}
                  alt={getTitle(card)}
                  className="w-full h-full object-cover pointer-events-none select-none"
                  draggable={false}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent pointer-events-none" />
                {/* Badge Nombre d'exemplaires */}
                <div className={cn(
                  "absolute top-3 left-3 z-10 px-3 py-1 rounded-full text-xs font-black shadow-lg pointer-events-none",
                  isLegendary ? "bg-amber-400 text-black shadow-amber-500/50" : "bg-primary text-primary-foreground"
                )}>
                  ×{count}
                </div>
                {/* Badge Rareté */}
                <div
                  className={cn(
                    "absolute top-3 right-3 z-10 px-3 py-1 rounded-full text-xs font-bold uppercase shadow-md pointer-events-none",
                    isLegendary
                      ? "bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-black font-extrabold shadow-amber-400/50"
                      : (card.custom_rarity ? 'rarity-special' : config.bgClass)
                  )}
                  style={!isLegendary ? { ...rarityBadgeStyle(card) } : undefined}
                >
                  {card.custom_rarity || t(`rarity.${card.rarity}`)}
                </div>
                {/* Shimmer légendaire */}
                {isLegendary && (
                  <div className="shimmer absolute inset-0 pointer-events-none" />
                )}
              </div>
              {/* Partie Infos */}
              <div className={cn(
                "p-4 space-y-2 border-t transition-colors",
                isLegendary
                  ? "bg-gradient-to-b from-amber-950/40 via-card to-card border-amber-500/30"
                  : "bg-gradient-to-b from-card/90 to-card border-border/50"
              )}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className={cn(
                    "font-display text-xl font-black truncate",
                    isLegendary ? "text-amber-200 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]" : "text-foreground"
                  )}>
                    {getTitle(card)}
                  </h2>
                  {isLegendary && (
                    <Sparkles className="w-5 h-5 text-amber-300 shrink-0 animate-pulse drop-shadow-[0_0_10px_rgba(251,191,36,0.8)]" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                  {getDescription(card) || 'Carte de collection FLIPZ.'}
                </p>
              </div>
              {/* Reflet de lumière */}
              <div
                className="absolute inset-0 pointer-events-none transition-opacity duration-200"
                style={{
                  background: isLegendary
                    ? `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(255, 230, 150, ${glarePos.opacity * 0.9}) 0%, rgba(255, 200, 50, ${glarePos.opacity * 0.4}) 35%, transparent 75%)`
                    : `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(255, 255, 255, ${glarePos.opacity}) 0%, rgba(255, 255, 255, ${glarePos.opacity * 0.35}) 35%, transparent 70%)`,
                  mixBlendMode: isLegendary ? 'screen' : 'overlay',
                }}
              />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
