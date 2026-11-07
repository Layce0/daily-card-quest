import { useState, useMemo, memo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Sparkles, Check, Crown } from 'lucide-react';
import { GameCard } from '@/types/card';
import { useAllCards, saveCardObtainedAt } from '@/hooks/useCards';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useSfx } from '@/hooks/useSfx';
import { cardDisplayColor, isChristmasRarity } from '@/lib/boosterAppearance';
import { toast } from 'sonner';

interface CardSelectorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetRarity: 'rare' | 'epic' | 'legendary' | 'event';
  title?: string;
  onCardSelected?: (card: GameCard) => void;
}

export const CardSelectorDialog = memo(({
  open,
  onOpenChange,
  targetRarity,
  title,
  onCardSelected,
}: CardSelectorDialogProps) => {
  const { data: allCards = [] } = useAllCards();
  const { user } = useAuth();
  const { play } = useSfx();
  const [search, setSearch] = useState('');
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filter cards by rarity
  const eligibleCards = useMemo(() => {
    return allCards.filter(card => {
      const isEvent = isChristmasRarity(card.custom_rarity) || !!card.custom_rarity || !!card.booster_id;
      if (targetRarity === 'event') {
        return isEvent;
      }
      return card.rarity === targetRarity;
    });
  }, [allCards, targetRarity]);

  // Search filter
  const filteredCards = useMemo(() => {
    if (!search.trim()) return eligibleCards;
    const q = search.toLowerCase();
    return eligibleCards.filter(c => 
      c.title.toLowerCase().includes(q) || 
      (c.description && c.description.toLowerCase().includes(q))
    );
  }, [eligibleCards, search]);

  const handleClaim = async () => {
    const card = eligibleCards.find(c => c.id === selectedCardId);
    if (!card) return;

    setIsSubmitting(true);
    try {
      const nowIso = new Date().toISOString();
      saveCardObtainedAt(user?.id, card.id, nowIso);

      if (user?.id) {
        try {
          const { error: insErr } = await supabase
            .from('user_cards')
            .insert({ user_id: user.id, card_id: card.id, obtained_at: nowIso });
          if (insErr && insErr.code === '23505') {
            await supabase
              .from('user_cards')
              .update({ obtained_at: nowIso })
              .eq('user_id', user.id)
              .eq('card_id', card.id);
          }
        } catch (e) {
          console.warn('user_cards save error:', e);
        }
      }

      play(card.rarity === 'legendary' ? 'legendaryReveal' : 'collectSuccess');
      toast.success(`🎉 Carte « ${card.title} » ajoutée avec succès à votre collection !`);
      
      if (onCardSelected) {
        onCardSelected(card);
      }
      onOpenChange(false);
      setSelectedCardId(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const rarityName = targetRarity === 'event' ? 'Événement' : targetRarity.charAt(0).toUpperCase() + targetRarity.slice(1);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-4 sm:p-6 bg-popover border-border text-foreground backdrop-blur-xl">
        <DialogHeader className="pb-2 border-b border-border">
          <DialogTitle className="flex items-center gap-2 text-lg sm:text-xl font-bold text-primary">
            <Crown className="w-5 h-5 text-primary" />
            {title || `Joker : Choisissez votre Carte ${rarityName}`}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Parcourez les cartes disponibles et sélectionnez celle qui rejoindra votre collection.
          </DialogDescription>

          {/* Search bar */}
          <div className="relative mt-3">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher une carte par nom..."
              className="pl-9 h-9 text-xs bg-background border-border rounded-md"
            />
          </div>
        </DialogHeader>

        {/* Card Grid */}
        <div className="flex-1 overflow-y-auto py-3 px-1">
          {filteredCards.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              Aucune carte trouvée pour cette recherche.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filteredCards.map((card) => {
                const isSelected = card.id === selectedCardId;
                const borderColor = cardDisplayColor(card);

                return (
                  <Button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      play('navClick');
                      setSelectedCardId(card.id);
                    }}
                    variant="ghost"
                    className="relative h-auto whitespace-normal flex flex-col items-center p-2 rounded-lg border-2 transition-all duration-200 text-left bg-card active:scale-95 group"
                    style={{
                      borderColor: isSelected ? 'hsl(var(--primary))' : borderColor,
                      boxShadow: isSelected ? 'var(--shadow-glow-gold)' : undefined,
                    }}
                  >
                    {/* Visual Card Image */}
                    <div className="relative w-full aspect-[3/4] rounded-lg overflow-hidden bg-background mb-2">
                      <img
                        src={card.image_url}
                        alt={card.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                      {isSelected && (
                        <div className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg font-bold">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      )}
                    </div>

                    {/* Card Title & Rarity */}
                    <div className="w-full space-y-0.5">
                      <p className="text-xs font-bold text-foreground truncate" title={card.title}>
                        {card.title}
                      </p>
                      <span
                        className="inline-block text-[9px] font-semibold px-1.5 py-0.5 rounded-full uppercase truncate max-w-full"
                        style={{
                          backgroundColor: `${borderColor}25`,
                          color: borderColor,
                        }}
                      >
                        {card.rarity}
                      </span>
                    </div>
                  </Button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="pt-3 border-t border-border flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">
            {selectedCardId ? "1 carte sélectionnée" : "Sélectionnez une carte"}
          </span>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs rounded-xl"
            >
              Annuler
            </Button>
            <Button
              size="sm"
              disabled={!selectedCardId || isSubmitting}
              onClick={handleClaim}
              className="text-xs font-bold rounded-lg"
            >
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              Réclamer cette carte
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
});

CardSelectorDialog.displayName = 'CardSelectorDialog';
