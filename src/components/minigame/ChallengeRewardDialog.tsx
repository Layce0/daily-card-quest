import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { PackRevealFlow } from '@/components/shop/PackRevealFlow';
import { useMinigame, type ChallengeState } from '@/hooks/useMinigame';
import type { StoredPack } from '@/types/inventory';
import { Package, Zap, Archive, Sparkles, Layers } from 'lucide-react';
import { toast } from 'sonner';
import { localizePackName, localizePotionName } from '@/lib/catalogI18n';

export function ChallengeRewardDialog({ result, onClose }: { result: ChallengeState | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { action } = useMinigame();
  const [busy, setBusy] = useState<string | null>(null);
  const [opened, setOpened] = useState<StoredPack | null>(null);

  const entries = result?.inventory.filter(entry => !entry.consumed_at) || [];
  // Show only newly delivered entries, not the player's older inventory.
  const fresh = entries.filter(entry => result?.deliveredIds?.includes(entry.id));
  const directCards = (result as any)?.cards || [];

  const useItem = async (id: string, kind: 'pack' | 'potion') => {
    if (busy) return;
    setBusy(id);
    try {
      const reply = await action({ action: kind === 'pack' ? 'open' : 'activate', inventoryId: id });
      if (kind === 'pack' && reply.opened) { 
        setOpened(reply.opened); 
        onClose(); 
      } else { 
        toast.success(t('minigame.potionActivated')); 
        onClose(); 
      }
    } catch (error) { 
      toast.error(error instanceof Error ? error.message : t('minigame.errorAction')); 
    } finally { 
      setBusy(null); 
    }
  };

  const handleRevealDirectCards = () => {
    setOpened({
      instanceId: 'direct_' + Date.now(),
      packId: 'direct_reward',
      packType: 'standard',
      name: directCards.length > 1 ? t('minigame.directPackMany', { count: directCards.length }) : t('minigame.directPackOne'),
      cardCount: directCards.length,
      cards: directCards,
      obtainedAt: new Date().toISOString()
    });
    onClose();
  };

  const hasLoot = fresh.length > 0 || directCards.length > 0;

  return <>
    <Dialog open={!!result && hasLoot} onOpenChange={open => { if (!open && !busy) onClose(); }}>
      <DialogContent className="max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-primary font-black">
            <Sparkles className="w-5 h-5 text-primary" />
            <span>{t('minigame.claimReward')}</span>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-2">
          {/* Direct cards (Duos, Trios garantis) */}
          {directCards.length > 0 && (
            <div className="border-b border-border pb-4">
              <p className="font-bold flex items-center gap-2 text-foreground text-sm">
                <Layers className="h-5 w-5 text-amber-400" />
                <span>{t('minigame.cardsGuaranteed', { count: directCards.length })}</span>
              </p>
              <Button 
                className="w-full mt-3 bg-amber-500 hover:bg-amber-400 text-black font-black text-xs gap-1.5" 
                onClick={handleRevealDirectCards}
              >
                <Sparkles className="w-4 h-4" />
                <span>{t('minigame.openAndDiscover', { count: directCards.length })}</span>
              </Button>
            </div>
          )}

          {/* Fresh inventory items (Packs & Potions) */}
          {fresh.map(entry => (
            <div key={entry.id} className="border-b border-border pb-4 last:border-b-0">
              <p className="font-bold flex items-center gap-2 text-foreground text-sm">
                {entry.kind === 'pack' ? <Package className="h-5 w-5 text-primary" /> : <Zap className="h-5 w-5 text-amber-400" />}
                <span>{entry.kind === 'pack' ? localizePackName(entry.payload.name, t) : localizePotionName(entry.payload.name, t)}</span>
              </p>
              <Button 
                className="w-full mt-3 font-bold text-xs gap-1.5" 
                disabled={!!busy} 
                onClick={() => useItem(entry.id, entry.kind)}
              >
                <Sparkles className="w-4 h-4" />
                <span>{entry.kind === 'pack' ? t('inventory.openNow') : t('inventory.useNow')}</span>
              </Button>
            </div>
          ))}
        </div>

        <Button variant="outline" disabled={!!busy} onClick={onClose} className="w-full text-xs font-semibold">
          <Archive className="w-4 h-4 mr-1.5" />
          <span>{t('minigame.closeKeepInReserve')}</span>
        </Button>
      </DialogContent>
    </Dialog>
    {opened && (
      <PackRevealFlow 
        isOpen 
        cards={opened.cards} 
        packType={opened.packType} 
        packName={opened.name} 
        onClose={() => setOpened(null)} 
      />
    )}
  </>;
}
