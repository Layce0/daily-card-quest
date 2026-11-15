import React from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Package } from 'lucide-react';
import inventoryBagImg from '@/assets/inventory-bag.png';

// Pack images
import packStandard5Img from '@/assets/pack-standard-5.png';
import packStandard10Img from '@/assets/pack-standard-10.png';
import packStandard20Img from '@/assets/pack-standard-20.png';
import packStandard50Img from '@/assets/pack-standard-50.png';
import packLucky5Img from '@/assets/pack-lucky-5.png';
import packLucky10Img from '@/assets/pack-lucky-10.png';
import packLucky20Img from '@/assets/pack-lucky-20.png';
import packLucky50Img from '@/assets/pack-lucky-50.png';
import packUltra5Img from '@/assets/pack-ultra-5.png';
import packUltra10Img from '@/assets/pack-ultra-10.png';
import packUltra20Img from '@/assets/pack-ultra-20.png';
import packUltra50Img from '@/assets/pack-ultra-50.png';
import packHalloween10Img from '@/assets/pack-halloween-10.png';
import packHalloween50Img from '@/assets/pack-halloween-50.png';
import { CHRISTMAS_BOOSTER_IMAGE_URL } from '@/lib/christmasBooster';

export const getPackImage = (packId: string): string => {
  switch (packId) {
    case 'standard_5': return packStandard5Img;
    case 'standard_10': return packStandard10Img;
    case 'standard_20': return packStandard20Img;
    case 'standard_50': return packStandard50Img;
    case 'lucky_5': return packLucky5Img;
    case 'lucky_10': return packLucky10Img;
    case 'lucky_20': return packLucky20Img;
    case 'lucky_50': return packLucky50Img;
    case 'ultra_5': return packUltra5Img;
    case 'ultra_10': return packUltra10Img;
    case 'ultra_20': return packUltra20Img;
    case 'ultra_50': return packUltra50Img;
    // Halloween packs
    case 'halloween_10':
    case 'halloween_lucky_10':
      return packHalloween10Img;
    case 'halloween_50':
    case 'halloween_lucky_50':
      return packHalloween50Img;
    default:
      if (packId.startsWith('noel_') || packId === 'noel') return CHRISTMAS_BOOSTER_IMAGE_URL;
      return packStandard5Img;
  }
};

interface PackPurchasedDialogProps {
  open: boolean;
  packId: string;
  packName?: string;
  cardCount?: number;
  onOpenNow: () => void;
  onSendToInventory: () => void;
}

export const PackPurchasedDialog: React.FC<PackPurchasedDialogProps> = ({
  open,
  packId,
  packName,
  cardCount,
  onOpenNow,
  onSendToInventory,
}) => {
  const { t } = useTranslation();
  const packImage = getPackImage(packId);

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent 
        className="max-w-[320px] p-5 rounded-2xl border border-border bg-card/95 backdrop-blur-xl shadow-xl text-center"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogTitle className="text-base font-bold text-foreground">
          {packName || t('shop.packPurchasedTitle')}
        </DialogTitle>
        <DialogDescription className="text-xs text-muted-foreground -mt-1">
          {cardCount ? `${cardCount} cartes` : t('shop.packPurchasedDesc')}
        </DialogDescription>

        {/* Pack visual */}
        <div className="my-3 flex items-center justify-center">
          <img
            src={packImage}
            alt={packName || 'Booster'}
            className="w-28 h-auto object-contain drop-shadow-md transition-transform hover:scale-105"
            draggable={false}
          />
        </div>

        {/* Simple actions in app style */}
        <div className="space-y-2 mt-1">
          <Button
            onClick={onOpenNow}
            className="w-full h-10 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            <Package className="w-4 h-4" />
            <span>{t('inventory.openNow')}</span>
          </Button>

          <Button
            onClick={onSendToInventory}
            variant="outline"
            className="w-full h-10 rounded-xl border border-border bg-muted/40 hover:bg-muted text-foreground font-medium text-xs transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            <img src={inventoryBagImg} alt="Inventaire" className="w-4 h-4 object-contain" />
            <span>{t('inventory.sendToInventory')}</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
