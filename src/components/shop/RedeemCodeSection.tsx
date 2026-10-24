import { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Capacitor } from '@capacitor/core';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Ticket, Loader2, Check } from 'lucide-react';
import { toast } from 'sonner';
import { invokeEdgeFunction } from '@/lib/edgeFunctions';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { GameCard } from '@/types/card';
import { PackRevealFlow } from '@/components/shop/PackRevealFlow';
import { UserCardWithCount } from '@/hooks/useCards';
import { useInventory, getPotionLabel, getPotionDescription } from '@/hooks/useInventory';
import { ReceivePotionDialog } from '@/components/inventory/ReceivePotionDialog';

interface RedeemCodeSectionProps {
  userCards: UserCardWithCount[];
}

export const RedeemCodeSection = ({ userCards }: RedeemCodeSectionProps) => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [isRedeeming, setIsRedeeming] = useState(false);
  const queryClient = useQueryClient();

  // On iOS, only free gift codes are accepted (App Store Guideline 3.1.1):
  // the backend rejects any code not flagged as a free gift.
  const isNativeIOS = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios';

  // Pack reveal state
  const [revealedCards, setRevealedCards] = useState<GameCard[]>([]);
  const [isRevealing, setIsRevealing] = useState(false);
  const [ownedSnapshotForReveal, setOwnedSnapshotForReveal] = useState<Set<string>>(new Set());
  const [revealPackType, setRevealPackType] = useState<'standard' | 'lucky' | 'ultra' | 'free'>('free');
  const [revealBooster, setRevealBooster] = useState<{ name: string; image_url: string | null } | null>(null);
  const redeemingRef = useRef(false);
  const { addPotion, activatePotionDirectly } = useInventory();
  const [pendingPotion, setPendingPotion] = useState<{
    type: 'boost_luck' | 'boost_pack';
    name: string;
    description: string;
    config: Record<string, any>;
  } | null>(null);

  const handleRedeem = async () => {
    if (!code.trim() || !user || redeemingRef.current) return;
    redeemingRef.current = true;

    setIsRedeeming(true);
    try {
      const ownedIdsBeforeRedeem = new Set(
        userCards
          .filter(card => card.count > 0)
          .map(card => card.id)
      );

      const { data, error } = await invokeEdgeFunction('redeem-code', {
        body: { code: code.trim(), platform: Capacitor.getPlatform() }
      });

      if (error) throw error;

      if (data.error) {
        toast.error(data.error);
        return;
      }

      const reward = data.reward;

      if (reward?.type === 'boost_luck' || reward?.type === 'boost_pack' || (reward?.type && reward.type.startsWith('boost'))) {
        const config = reward.config || {};
        const pName = getPotionLabel(reward.type, config);
        const pDesc = getPotionDescription(reward.type, config);
        setPendingPotion({
          type: reward.type,
          name: pName,
          description: pDesc,
          config,
        });
      } else if (reward?.type === 'pack' || reward?.type === 'pack_lucky' || reward?.type === 'pack_ultra' || reward?.type === 'booster' || (reward?.type === 'card' && reward?.cards?.length)) {
        const cards = (reward.cards || []) as GameCard[];
        const animType = reward.type === 'pack_ultra' ? 'ultra' : reward.type === 'pack_lucky' ? 'lucky' : reward.type === 'card' ? 'free' : 'standard';
        setRevealPackType(animType);
        setRevealBooster(reward.type === 'booster' ? reward.booster ?? null : null);
        setOwnedSnapshotForReveal(ownedIdsBeforeRedeem);
        setRevealedCards(cards);
        setIsRevealing(true);
        toast.success(data.message || (reward.type === 'card' ? 'Carte reçue !' : 'Pack reçu !'));
      } else {
        toast.success(data.message || 'Code utilisé avec succès !');
      }

      setCode('');
      queryClient.invalidateQueries({ queryKey: ['user-cards'] });
      // If it is not a boost, invalidate active-boosts. If it is a boost, the user chooses in ReceivePotionDialog!
      if (!reward?.type?.startsWith('boost')) {
        queryClient.invalidateQueries({ queryKey: ['active-boosts'] });
      }
    } catch (error: any) {
      toast.error('Erreur lors de l\'utilisation du code');
    } finally {
      setIsRedeeming(false);
      redeemingRef.current = false;
    }
  };

  const handleCloseReveal = () => {
    setIsRevealing(false);
    setRevealedCards([]);
    setOwnedSnapshotForReveal(new Set());
    setRevealBooster(null);
  };

  return (
    <>
      <section className="mt-8">
        <div className="flex items-center gap-2 mb-3">
          <Ticket className="w-5 h-5 text-primary" />
          <h2 className="font-display text-lg text-foreground">
            {t('shop.redeemCodeTitle', 'Code Promo')}
          </h2>
        </div>
        <div className="p-4 rounded-2xl bg-card/60 border border-border">
          <p className="text-xs text-muted-foreground mb-3 leading-snug">
            {isNativeIOS
              ? t('shop.redeemCodeDescIOS', "Entre un code cadeau gratuit offert par l'équipe FLIPZ ou lors d'un événement.")
              : t('shop.redeemCodeDesc', "Entre un code cadeau distribué sur nos réseaux sociaux ou caché dans l'application.")}
          </p>
          <div className="flex gap-2">
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder={t('shop.redeemPlaceholder', 'Entrer un code...')}
              className="bg-background border-border uppercase font-mono tracking-wider"
              maxLength={30}
              onKeyDown={(e) => e.key === 'Enter' && handleRedeem()}
              disabled={isRedeeming}
            />
            <Button
              onClick={handleRedeem}
              disabled={!code.trim() || isRedeeming}
              variant="gold"
              className="shrink-0"
            >
              {isRedeeming ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </section>

      <PackRevealFlow
        cards={revealedCards}
        isOpen={isRevealing}
        onClose={handleCloseReveal}
        initialOwnedCardIds={ownedSnapshotForReveal}
        packType={revealPackType}
        packImageUrl={revealBooster?.image_url}
        packName={revealBooster?.name}
      />

      {pendingPotion && (
        <ReceivePotionDialog
          open={!!pendingPotion}
          type={pendingPotion.type}
          name={pendingPotion.name}
          description={pendingPotion.description}
          config={pendingPotion.config}
          onUseNow={() => {
            const p = pendingPotion;
            setPendingPotion(null);
            activatePotionDirectly(p);
            toast.success(`${p.name} activée pour 1h !`);
          }}
          onSendToInventory={() => {
            const p = pendingPotion;
            setPendingPotion(null);
            addPotion(p);
            toast.success(`${p.name} ajoutée à votre inventaire !`);
          }}
        />
      )}
    </>
  );
};
