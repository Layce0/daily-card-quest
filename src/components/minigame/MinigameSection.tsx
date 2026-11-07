import { useState } from 'react';
import { FlipStreakGame } from '@/components/minigame/FlipStreakGame';
import { MarketplaceView } from '@/components/minigame/MarketplaceView';
import { useMinigame } from '@/hooks/useMinigame';
import { Coins, Flame, ShoppingBag } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSfx } from '@/hooks/useSfx';

/**
 * Section complète du mini-jeu : solde de Pièces Défi, switch Jeu / Marché
 * et contenu (Défi Plus ou Moins + Marché Éphémère).
 * Utilisée dans l'onglet Packs et sur la page /minigame.
 */
export const MinigameSection = () => {
  const { coins } = useMinigame();
  const { play } = useSfx();
  const [activeTab, setActiveTab] = useState<'game' | 'market'>('game');

  return (
    <div className="w-full">
      {/* Solde de Pièces Défi */}
      <div className="flex justify-center mb-5">
        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-amber-500/20 border border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
          <Coins className="w-4 h-4 text-amber-400 fill-amber-400 animate-pulse" />
          <span className="text-xs font-bold text-amber-300 tabular-nums">
            {coins.toLocaleString()}
          </span>
          <span className="text-[10px] text-amber-300/70 font-semibold uppercase tracking-wider">
            Pièces Défi
          </span>
        </div>
      </div>

      {/* Switch Jeu / Marché */}
      <div className="max-w-md mx-auto mb-6 p-1 rounded-2xl bg-slate-900/90 border border-purple-500/30 flex items-center justify-between">
        <button
          onClick={() => {
            play('navClick');
            setActiveTab('game');
          }}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all",
            activeTab === 'game'
              ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md scale-[1.02]"
              : "text-muted-foreground hover:text-white"
          )}
        >
          <Flame className={cn("w-4 h-4", activeTab === 'game' ? "text-amber-300" : "text-muted-foreground")} />
          <span>Le Défi Plus/Moins</span>
        </button>

        <button
          onClick={() => {
            play('navClick');
            setActiveTab('market');
          }}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all",
            activeTab === 'market'
              ? "bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-md scale-[1.02]"
              : "text-muted-foreground hover:text-white"
          )}
        >
          <ShoppingBag className={cn("w-4 h-4", activeTab === 'market' ? "text-amber-300" : "text-muted-foreground")} />
          <span>Le Marché (12 Items)</span>
        </button>
      </div>

      {/* Contenu */}
      <main className="max-w-4xl mx-auto">
        {activeTab === 'game' ? <FlipStreakGame /> : <MarketplaceView />}
      </main>
    </div>
  );
};
