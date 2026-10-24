import React from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Zap } from 'lucide-react';
import { PotionBottle } from './PotionIcons';
import inventoryBagImg from '@/assets/inventory-bag.png';

interface ReceivePotionDialogProps {
  open: boolean;
  type: 'boost_luck' | 'boost_pack';
  name: string;
  description: string;
  config: Record<string, any>;
  onUseNow: () => void;
  onSendToInventory: () => void;
}

export const ReceivePotionDialog: React.FC<ReceivePotionDialogProps> = ({
  open,
  type,
  name,
  description,
  config,
  onUseNow,
  onSendToInventory,
}) => {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent 
        className="max-w-[320px] p-5 rounded-2xl border border-border bg-card/95 backdrop-blur-xl shadow-xl text-center"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogTitle className="text-base font-bold text-foreground">
          {name}
        </DialogTitle>
        <DialogDescription className="text-xs text-muted-foreground -mt-1 leading-snug">
          {description}
        </DialogDescription>

        {/* Clean Potion Bottle */}
        <div className="my-3 flex items-center justify-center">
          <PotionBottle type={type} config={config} size={64} />
        </div>

        {/* Simple actions in app style */}
        <div className="space-y-2 mt-1">
          <Button
            onClick={onUseNow}
            className="w-full h-10 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            <Zap className="w-4 h-4" />
            <span>{t('inventory.useNow', 'Utiliser maintenant')}</span>
          </Button>

          <Button
            onClick={onSendToInventory}
            variant="outline"
            className="w-full h-10 rounded-xl border border-border bg-muted/40 hover:bg-muted text-foreground font-medium text-xs transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            <img src={inventoryBagImg} alt="Inventaire" className="w-4 h-4 object-contain" />
            <span>{t('inventory.sendToInventory', 'Garder dans l\'inventaire')}</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
