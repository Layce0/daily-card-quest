import { ChallengeCoin } from './ChallengeCoin';
import { useState } from 'react';
import { FlipStreakGame } from './FlipStreakGame';
import { MarketplaceView } from './MarketplaceView';
import { useMinigame } from '@/hooks/useMinigame';
import { Layers, ShoppingBag } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSfx } from '@/hooks/useSfx';
import { Button } from '@/components/ui/button';

export const MinigameSection = () => {
  const { coins } = useMinigame();
  const { play } = useSfx();
  const [activeTab, setActiveTab] = useState<'game' | 'market'>('game');
  return (
    <div className="w-full max-w-4xl mx-auto challenge-shell">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-border/50">
        <div className="flex items-center gap-1" role="group" aria-label="Défi ou marché">
          <Button variant="ghost" aria-pressed={activeTab === 'game'} onClick={() => { play('navClick'); setActiveTab('game'); }} className={cn('challenge-tab', activeTab === 'game' && 'is-active')}><Layers />Défi</Button>
          <Button variant="ghost" aria-pressed={activeTab === 'market'} onClick={() => { play('navClick'); setActiveTab('market'); }} className={cn('challenge-tab', activeTab === 'market' && 'is-active')}><ShoppingBag />Marché</Button>
        </div>
        <div className="cg-wallet" aria-label={`${coins} Pièces Défi`}><ChallengeCoin className="h-5 w-5" /><span className="font-bold tabular-nums" data-testid="challenge-balance">{coins.toLocaleString('fr-FR')}</span></div>
      </div>
      <div className="animate-in fade-in duration-300" key={activeTab}>
        {activeTab === 'game' ? <FlipStreakGame onMarket={() => setActiveTab('market')} /> : <MarketplaceView />}
      </div>
    </div>
  );
};
