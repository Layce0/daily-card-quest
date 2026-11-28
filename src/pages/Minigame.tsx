import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Flame, ShoppingBag } from 'lucide-react';
import { Seo } from '@/components/Seo';
import { Navigation } from '@/components/Navigation';
import { MinigameSection } from '@/components/minigame/MinigameSection';
import { ChallengeCoin } from '@/components/minigame/ChallengeCoin';
import { useMinigame } from '@/hooks/useMinigame';
import { useSfx } from '@/hooks/useSfx';
import { cn } from '@/lib/utils';

const Minigame = () => {
  const { t, i18n } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { coins } = useMinigame();
  const { play } = useSfx();
  const currentTab = searchParams.get('tab') === 'marche' ? 'marche' : 'defi';

  return (
    <>
      <Seo
        title="Mini-jeu : Le Défi & Le Marché — FLIPZ"
        description="Défiez le hasard dans le Défi Plus ou Moins et échangez vos Pièces Défi au Marché Éphémère !"
        path="/minigame"
      />

      <div className="winter-page min-h-screen flex flex-col bg-gradient-to-b from-slate-950 via-purple-950/20 to-slate-950 text-foreground pb-24 px-3 sm:px-4 pt-3">
        <header className="flex flex-wrap items-center justify-center gap-2 max-w-md mx-auto w-full pb-3 mb-1 z-20">
          <div className="winter-packs-tabs flex items-center p-1 rounded-full bg-card/90 border border-border shadow-sm backdrop-blur-md" role="group" aria-label={t('minigame.challengeAria')}>
            <button
              type="button"
              aria-pressed={currentTab === 'defi'}
              onClick={() => { play('navClick'); setSearchParams({}); }}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5",
                currentTab === 'defi'
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Flame className={cn("w-3.5 h-3.5", currentTab === 'defi' ? "text-amber-900" : "text-orange-400")} />
              <span>{t('minigame.theChallenge')}</span>
            </button>

            <button
              type="button"
              aria-pressed={currentTab === 'marche'}
              onClick={() => { play('navClick'); setSearchParams({ tab: 'marche' }); }}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5",
                currentTab === 'marche'
                  ? "bg-amber-500 text-black font-black shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{t('minigame.marketShort')}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 shrink-0 shadow-sm">
            <ChallengeCoin className="h-4 w-4" />
            <span className="font-bold text-xs tabular-nums">{coins.toLocaleString(i18n.language)}</span>
            <span className="text-[10px] text-amber-400/80">{t('minigame.coins')}</span>
          </div>
        </header>

        <main className="flex-1 w-full">
          <MinigameSection />
        </main>

        <Navigation />
      </div>
    </>
  );
};

export default Minigame;
