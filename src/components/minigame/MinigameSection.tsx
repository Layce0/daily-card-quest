import { useState } from 'react';
import { FlipStreakGame } from './FlipStreakGame';
import { MarketplaceView } from './MarketplaceView';
import { useMinigame } from '@/hooks/useMinigame';
import { ChallengeCoin } from './ChallengeCoin';
import { Flame, ShoppingBag } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSfx } from '@/hooks/useSfx';

export const MinigameSection = () => {
  const { coins } = useMinigame();
  const { play } = useSfx();
  const [activeTab, setActiveTab] = useState<'game' | 'market'>('game');

  return (
    <div className="w-full max-w-sm sm:max-w-md mx-auto space-y-2">
      {/* Sleek, lightweight sub-header */}
      <div className="flex items-center justify-between gap-2 px-1">
        {/* Sub-tabs: Défi vs Marché */}
        <div className="inline-flex p-0.5 rounded-lg bg-card border border-border shadow-sm" role="group" aria-label="Défi ou marché">
          <button
            type="button"
            aria-pressed={activeTab === 'game'}
            onClick={() => {
              play('navClick');
              setActiveTab('game');
            }}
            className={cn(
              "px-3 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1.5",
              activeTab === 'game'
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Défi</span>
          </button>

          <button
            type="button"
            aria-pressed={activeTab === 'market'}
            onClick={() => {
              play('navClick');
              setActiveTab('market');
            }}
            className={cn(
              "px-3 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1.5",
              activeTab === 'market'
                ? "bg-amber-500 text-white shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Marché</span>
          </button>
        </div>

        {/* Compact Wallet */}
        <div 
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300"
          aria-label={`${coins} Pièces Défi`}
        >
          <ChallengeCoin className="h-4 w-4" />
          <span className="font-bold text-xs tabular-nums" data-testid="challenge-balance">
            {coins.toLocaleString('fr-FR')}
          </span>
          <span className="text-[10px] text-amber-400/80">pièces</span>
        </div>
      </div>

      {/* View Content */}
      <div className="animate-in fade-in duration-200" key={activeTab}>
        {activeTab === 'game' ? (
          <FlipStreakGame onMarket={() => setActiveTab('market')} />
        ) : (
          <MarketplaceView />
        )}
      </div>
    </div>
  );
};
