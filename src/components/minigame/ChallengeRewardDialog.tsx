import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { PackRevealFlow } from '@/components/shop/PackRevealFlow';
import { useMinigame, type ChallengeState } from '@/hooks/useMinigame';
import type { StoredPack } from '@/types/inventory';
import { Package, Zap, Archive, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

export function ChallengeRewardDialog({ result, onClose }: { result: ChallengeState | null; onClose: () => void }) {
  const { action } = useMinigame();
  const [busy, setBusy] = useState<string | null>(null);
  const [opened, setOpened] = useState<StoredPack | null>(null);
  const entries = result?.inventory.filter(entry => !entry.consumed_at) || [];
  // Show only newly delivered entries, not the player's older inventory.
  const fresh = entries.filter(entry => Date.now() - new Date(entry.created_at).getTime() < 15000);
  const useItem = async (id: string, kind: 'pack' | 'potion') => {
    if (busy) return;
    setBusy(id);
    try {
      const reply = await action({ action: kind === 'pack' ? 'open' : 'activate', inventoryId: id });
      if (kind === 'pack' && reply.opened) { setOpened(reply.opened); onClose(); }
      else { toast.success('Potion activée.'); onClose(); }
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Action impossible.'); }
    finally { setBusy(null); }
  };
  return <>
    <Dialog open={!!result && fresh.length > 0} onOpenChange={open => { if (!open && !busy) onClose(); }}>
      <DialogContent className="max-w-md"><DialogHeader><DialogTitle>Votre butin</DialogTitle></DialogHeader>
        <div className="space-y-4">{fresh.map(entry => <div key={entry.id} className="border-b border-border pb-4">
          <p className="font-bold flex items-center gap-2">{entry.kind === 'pack' ? <Package className="h-5 w-5 text-primary" /> : <Zap className="h-5 w-5 text-primary" />}{entry.payload.name}</p>
          <Button className="w-full mt-3" disabled={!!busy} onClick={() => useItem(entry.id, entry.kind)}><Sparkles />{entry.kind === 'pack' ? 'Ouvrir maintenant' : 'Utiliser maintenant'}</Button>
        </div>)}</div>
        <Button variant="outline" disabled={!!busy} onClick={onClose}><Archive />Garder dans l’inventaire</Button>
      </DialogContent>
    </Dialog>
    {opened && <PackRevealFlow isOpen cards={opened.cards} packType={opened.packType} packName={opened.name} onClose={() => setOpened(null)} />}
  </>;
}