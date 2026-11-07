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
    <div className="w-full max-w-4xl mx-auto space-y-5">
      {/* Sleek Command Bar: Segmented Switch + Vault Wallet */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3.5 p-2 sm:p-2.5 rounded-2xl bg-slate-950/80 border border-purple-500/20 shadow-[0_4px_30px_rgba(0,0,0,0.6)] backdrop-blur-xl">
        {/* Tab Switcher: Défi vs Marché */}
        <div className="inline-flex p-1 rounded-xl bg-slate-900/90 border border-white/10 w-full sm:w-auto shadow-inner" role="group" aria-label="Défi ou marché">
          <button
            type="button"
            aria-pressed={activeTab === 'game'}
            onClick={() => {
              play('navClick');
              setActiveTab('game');
            }}
            className={cn(
              "flex-1 sm:flex-initial px-4 sm:px-6 py-2 rounded-lg text-xs font-black transition-all duration-300 flex items-center justify-center gap-2",
              activeTab === 'game'
                ? "bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 text-white shadow-[0_0_18px_rgba(168,85,247,0.45)] scale-[1.02]"
                : "text-muted-foreground hover:text-white"
            )}
          >
            <Flame className={cn("w-3.5 h-3.5 stroke-[2.5]", activeTab === 'game' ? "text-amber-300 animate-pulse" : "")} />
            <span>L'Arène du Défi</span>
          </button>

          <button
            type="button"
            aria-pressed={activeTab === 'market'}
            onClick={() => {
              play('navClick');
              setActiveTab('market');
            }}
            className={cn(
              "flex-1 sm:flex-initial px-4 sm:px-6 py-2 rounded-lg text-xs font-black transition-all duration-300 flex items-center justify-center gap-2",
              activeTab === 'market'
                ? "bg-gradient-to-r from-amber-600 via-orange-500 to-amber-600 text-white shadow-[0_0_18px_rgba(245,158,11,0.45)] scale-[1.02]"
                : "text-muted-foreground hover:text-white"
            )}
          >
            <ShoppingBag className={cn("w-3.5 h-3.5 stroke-[2.5]", activeTab === 'market' ? "text-amber-200" : "")} />
            <span>Le Marché (12 Articles)</span>
          </button>
        </div>

        {/* Exclusive Treasure Vault Wallet */}
        <div 
          className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-amber-500/20 border border-amber-500/50 shadow-[0_0_20px_rgba(245,158,11,0.25)] backdrop-blur-md"
          aria-label={`${coins} Pièces Défi`}
        >
          <ChallengeCoin className="h-5 w-5 drop-shadow-[0_0_8px_rgba(245,158,11,0.6)] animate-pulse-subtle" />
          <div className="flex items-baseline gap-1.5">
            <span className="font-display font-black text-sm sm:text-base text-amber-300 tabular-nums tracking-tight" data-testid="challenge-balance">
              {coins.toLocaleString('fr-FR')}
            </span>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300/80">
              Pièces
            </span>
          </div>
        </div>
      </div>

      {/* View Content */}
      <div className="animate-in fade-in duration-300" key={activeTab}>
        {activeTab === 'game' ? (
          <FlipStreakGame onMarket={() => setActiveTab('market')} />
        ) : (
          <MarketplaceView />
        )}
      </div>
    </div>
  );
};
