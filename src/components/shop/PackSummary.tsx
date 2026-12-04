import { cardDisplayColor, rarityBadgeStyle } from '@/lib/boosterAppearance';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { GameCard, RARITY_CONFIG, Rarity } from '@/types/card';
import { Button } from '@/components/ui/button';
import { useTranslation } from 'react-i18next';
import { useLocalizedCard } from '@/hooks/useLocalizedCard';
import { cn } from '@/lib/utils';
import { ShareBestCard } from '@/components/shop/ShareBestCard';
import { useActiveDailyBooster } from '@/hooks/useActiveDailyBooster';

interface PackSummaryProps {
  cards: GameCard[];
  ownedSnapshot: Set<string>;
  onClose: () => void;
}

export const PackSummary = ({ cards, ownedSnapshot, onClose }: PackSummaryProps) => {
  const { t } = useTranslation();
  const { getTitle, getDescription } = useLocalizedCard();
  const { data: activeDailyBooster } = useActiveDailyBooster();
  const isHalloween = !!activeDailyBooster?.is_daily_replacement;
  const [selectedCard, setSelectedCard] = useState<GameCard | null>(null);

  const seen = new Set<string>();
  const enriched = cards.map((c) => {
    const isNew = !ownedSnapshot.has(c.id) && !seen.has(c.id);
    seen.add(c.id);
    return { card: c, isNew };
  });
  const newCount = enriched.filter((e) => e.isNew).length;

  const counts = cards.reduce<Record<string, number>>((acc, c) => {
    acc[c.id] = (acc[c.id] || 0) + 1;
    return acc;
  }, {});

  const content = (
    <div data-pack-reveal="true" className="fixed inset-0 z-[115] bg-background flex flex-col items-center px-4 overflow-y-auto">
      <div className="w-full max-w-md flex flex-col items-center pt-[calc(env(safe-area-inset-top,16px)+1.25rem)] pb-[calc(env(safe-area-inset-bottom,16px)+6.5rem)]">
        <h2 className="font-display text-2xl font-bold text-gradient-gold mb-1">
          {t('packs.summaryTitle')}
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          {t('packs.summarySubtitle', { newCount, total: cards.length })}
        </p>

        {/* Bloc de partage de la meilleure carte & parrainage */}
        <ShareBestCard cards={cards} isHalloween={isHalloween} />

        <div className="grid grid-cols-3 gap-3 w-full mt-2">
          {enriched.map(({ card, isNew }, idx) => {
            const rarity = RARITY_CONFIG[card.rarity];
            const rarityColor = card.custom_rarity_color && card.custom_rarity ? cardDisplayColor(card) : card.custom_rarity ? 'hsl(var(--rarity-special))' : `hsl(var(--rarity-${card.rarity}))`;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedCard(card)}
                className="flex flex-col items-center focus:outline-none transition-transform active:scale-95 hover:scale-105"
              >
                <div
                  className="relative w-full aspect-[3/4] rounded-lg overflow-hidden border-2"
                  style={{
                    borderColor: rarityColor,
                    boxShadow: `0 0 12px ${rarityColor}`,
                  }}
                >
                  {card.image_url ? (
                    <img src={card.image_url} alt={getTitle(card)} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-card flex items-center justify-center text-2xl">?</div>
                  )}
                  {isNew && (
                    <span className="absolute top-1 left-1 bg-primary text-primary-foreground text-[9px] font-bold px-1.5 py-0.5 rounded">
                      {t('common.new')}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-center mt-1 truncate w-full" style={{ color: rarityColor }}>
                  {card.custom_rarity || rarity?.label}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-4 pb-[calc(env(safe-area-inset-bottom,12px)+1rem)] bg-gradient-to-t from-background via-background to-transparent z-10">
        <div className="max-w-md mx-auto">
          <Button variant="gold" size="xl" className="w-full" onClick={onClose}>
            {t('common.finish')}
          </Button>
        </div>
      </div>

      {selectedCard && (() => {
        const config = RARITY_CONFIG[selectedCard.rarity as Rarity];
        const count = counts[selectedCard.id] || 1;
        return (
          <div
            className="fixed inset-0 z-[125] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
            onClick={() => setSelectedCard(null)}
          >
            <div
              className="relative w-full max-w-sm rounded-2xl overflow-hidden bg-card border-2 shadow-2xl animate-scale-in"
              style={{ borderColor: config.color }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setSelectedCard(null)}
                className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-background/80 flex items-center justify-center hover:bg-background transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="relative aspect-[3/4] w-full">
                <img
                  src={selectedCard.image_url}
                  alt={getTitle(selectedCard)}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent" />

                <div className="absolute top-3 left-3 bg-primary text-primary-foreground px-3 py-1.5 rounded-full text-sm font-bold shadow-lg">
                  ×{count}
                </div>

                <div
                  className={cn(
                    "absolute top-3 right-12 px-3 py-1 rounded-full text-xs font-semibold uppercase",
                    selectedCard.custom_rarity ? 'rarity-special' : config.bgClass
                  )}
                  style={{ color: selectedCard.rarity === 'legendary' ? 'hsl(240, 20%, 6%)' : 'white', ...rarityBadgeStyle(selectedCard) }}
                >
                  {selectedCard.custom_rarity || t(`rarity.${selectedCard.rarity}`)}
                </div>

                {selectedCard.rarity === 'legendary' && (
                  <div className="shimmer absolute inset-0 pointer-events-none" />
                )}
              </div>

              <div className="p-4 space-y-4">
                <div>
                  <h2 className="font-display text-xl text-foreground">{getTitle(selectedCard)}</h2>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                    {getDescription(selectedCard)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
