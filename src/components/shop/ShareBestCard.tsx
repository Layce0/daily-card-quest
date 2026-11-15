import React, { useState } from 'react';
import { GameCard } from '@/types/card';
import { Button } from '@/components/ui/button';
import { Share2, Copy, Check, Gift, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useReferral } from '@/hooks/useReferral';
import { useTranslation } from 'react-i18next';
import { useLocalizedCard } from '@/hooks/useLocalizedCard';

interface ShareBestCardProps {
  cards: GameCard[];
  isHalloween?: boolean;
}

const RARITY_POWER: Record<string, number> = {
  legendary: 4,
  epic: 3,
  rare: 2,
  common: 1,
};

export const ShareBestCard: React.FC<ShareBestCardProps> = ({ cards, isHalloween = false }) => {
  const { t } = useTranslation();
  const { getTitle, getRarityLabel } = useLocalizedCard();
  const { myReferralCode } = useReferral();
  const [copied, setCopied] = useState(false);

  if (!cards || cards.length === 0) return null;

  // Trouver la meilleure carte du tirage
  const bestCard = [...cards].sort((a, b) => {
    const aCustom = a.custom_rarity ? 5 : 0;
    const bCustom = b.custom_rarity ? 5 : 0;
    if (aCustom !== bCustom) return bCustom - aCustom;

    const pA = RARITY_POWER[a.rarity] || 1;
    const pB = RARITY_POWER[b.rarity] || 1;
    return pB - pA;
  })[0];

  const rarityLabel = getRarityLabel(bestCard);
  const bestTitle = getTitle(bestCard);

  const shareText = t('shop.shareBestText', {
    title: bestTitle,
    rarity: rarityLabel,
    code: myReferralCode,
    reward: isHalloween ? t('shop.shareHalloweenReward') : t('shop.shareStandardReward'),
  });
  const shareUrl = `${window.location.origin}/auth?ref=${encodeURIComponent(myReferralCode)}`;

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: t('shop.shareBestShareTitle', { title: bestTitle }),
          text: shareText,
          url: shareUrl,
        });
        toast.success(t('shop.cardAndInviteShared'));
        return;
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          console.warn('Share error:', err);
        }
      }
    }
    handleCopy();
  };

  const handleCopy = () => {
    const fullMessage = `${shareText}\n${shareUrl}`;
    navigator.clipboard.writeText(fullMessage);
    setCopied(true);
    toast.success(t('shop.linkAndCodeCopied'));
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className={cn(
      'w-full max-w-md mx-auto my-2 px-3 py-2 rounded-xl border transition-all duration-300 backdrop-blur-sm',
      isHalloween
        ? 'bg-orange-950/20 border-orange-500/20 hover:border-orange-500/35'
        : 'bg-card/40 border-border/50 hover:border-primary/30'
    )}>
      <div className="flex items-center justify-between gap-3">
        {/* Petite miniature & détails discrets */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-10 rounded-md overflow-hidden bg-black/40 flex-shrink-0 border border-white/10 shadow-sm">
            {bestCard.image_url ? (
              <img src={bestCard.image_url} alt={bestTitle} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[10px] font-bold">?</div>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-foreground truncate max-w-[140px] sm:max-w-[180px]">
                {bestTitle}
              </span>
              <span className={cn(
                'text-[9px] font-semibold px-1.5 py-0.2 rounded-full border shrink-0',
                isHalloween
                  ? 'bg-orange-500/15 border-orange-500/30 text-orange-300'
                  : 'bg-primary/15 border-primary/30 text-primary'
              )}>
                {rarityLabel}
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
              <Gift className="w-2.5 h-2.5 text-primary shrink-0" />
              <span>{t('shop.shareCta', { count: isHalloween ? 5 : 15 })}</span>
            </p>
          </div>
        </div>

        {/* Boutons d'action compacts */}
        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            onClick={handleShare}
            size="sm"
            variant={isHalloween ? 'halloween' : 'gold'}
            className="h-7 px-2.5 text-[11px] font-bold gap-1 rounded-lg shadow-sm"
          >
            <Share2 className="w-3 h-3" />
            <span>{t('shop.share')}</span>
          </Button>

          <Button
            onClick={handleCopy}
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-lg"
            title={t('shop.copyReferralCode')}
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          </Button>
        </div>
      </div>
    </div>
  );
};
