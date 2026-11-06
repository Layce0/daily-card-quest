import { cardDisplayColor, rarityBadgeStyle, isChristmasRarity } from '@/lib/boosterAppearance';
import { ChristmasCardSnowOverlay } from '@/components/christmas/ChristmasCardSnowOverlay';
import { ChristmasCardBorder } from '@/components/christmas/ChristmasCardBorder';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { GameCard, RARITY_CONFIG } from '@/types/card';
import { cn } from '@/lib/utils';
import { useLocalizedCard } from '@/hooks/useLocalizedCard';

interface CollectionCardProps {
  card: GameCard;
  onClick?: () => void;
}

export const CollectionCard = memo(({ card, onClick }: CollectionCardProps) => {
  const { t } = useTranslation();
  const { getTitle } = useLocalizedCard();
  const rarityConfig = RARITY_CONFIG[card.rarity];
  const isChristmas = isChristmasRarity(card.custom_rarity);

  return (
    <div 
      className="relative group cursor-pointer transition-transform duration-300 hover:scale-105"
      onClick={onClick}
    >
      {/* Halo externe */}
      <div 
        className={cn(
          "absolute -inset-2 rounded-xl opacity-40 group-hover:opacity-90 transition-opacity duration-500 blur-md",
          card.rarity === 'legendary' && "animate-glow-pulse"
        )}
        style={{ background: isChristmas ? 'linear-gradient(135deg, #dc2626, #f59e0b)' : cardDisplayColor(card) }}
      />
      
      {isChristmas ? (
        <ChristmasCardBorder className="relative card-shadow">
          <div className="relative rounded-[10px] overflow-hidden bg-card aspect-[3/4]">
            <ChristmasCardSnowOverlay />
            <img 
              src={card.image_url} 
              alt={getTitle(card)}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0117]/90 via-transparent to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-[#0a0117]/95 to-transparent">
              <span 
                className={cn(
                  "inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider mb-1",
                  card.custom_rarity ? 'rarity-special' : rarityConfig.bgClass
                )}
                style={{ color: card.rarity === 'legendary' ? 'hsl(240, 20%, 6%)' : 'white', ...rarityBadgeStyle(card) }}
              >
                {card.custom_rarity || t(`rarity.${card.rarity}`)}
              </span>
              <h4 className="font-display text-sm text-foreground truncate">
                {getTitle(card)}
              </h4>
            </div>
          </div>
        </ChristmasCardBorder>
      ) : (
        <div
          className="relative rounded-xl overflow-hidden bg-card card-shadow border-2 aspect-[3/4]"
          style={{ borderColor: cardDisplayColor(card) }}
        >
          <img 
            src={card.image_url} 
            alt={getTitle(card)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0117]/90 via-transparent to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-[#0a0117]/95 to-transparent">
            <span 
              className={cn(
                "inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider mb-1",
                card.custom_rarity ? 'rarity-special' : rarityConfig.bgClass
              )}
              style={{ color: card.rarity === 'legendary' ? 'hsl(240, 20%, 6%)' : 'white', ...rarityBadgeStyle(card) }}
            >
              {card.custom_rarity || t(`rarity.${card.rarity}`)}
            </span>
            <h4 className="font-display text-sm text-foreground truncate">
              {getTitle(card)}
            </h4>
          </div>
          {card.rarity === 'legendary' && (
            <div className="shimmer absolute inset-0 pointer-events-none" />
          )}
        </div>
      )}
    </div>
  );
});

CollectionCard.displayName = 'CollectionCard';
