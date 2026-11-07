import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { CHALLENGE_TIERS, tierForStreak, type ChallengeTier } from '../../../supabase/functions/_shared/challenge/rules';
import { useMinigame, type ChallengeRun, type ChallengeState } from '@/hooks/useMinigame';
import { useSfx } from '@/hooks/useSfx';
import { GameCard } from '@/types/card';
import { rarityLabel as getRarityLabel, RarityGuess } from '@/lib/minigameRules';
import { CardTableScene } from './CardTableScene';
import { ChallengeRewardDialog } from './ChallengeRewardDialog';
import { Button } from '@/components/ui/button';
import { ArrowUp, ArrowDown, ShieldCheck, Sparkles, Trophy, RotateCcw, Coins, Package, Zap, Check, X, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export const TIERS = CHALLENGE_TIERS;
export const FlipStreakGame = ({ onMarket }: { onMarket: () => void }) => {
  const game = useMinigame();
  const { play } = useSfx(); const navigate = useNavigate();
  const [run, setRun] = useState<ChallengeRun | null>(null);
  const [currentCard, setCurrentCard] = useState<GameCard | null>(null);
  const [nextCard, setNextCard] = useState<GameCard | null>(null);
  const [busy, setBusy] = useState(false);
  const [isFlipping, setIsFlipping] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);
  const [lastGuessResult, setLastGuessResult] = useState<'win' | 'lose' | null>(null);
  const [claimedReward, setClaimedReward] = useState<ChallengeTier | null>(null);
  const [round, setRound] = useState(0);
  const [prize, setPrize] = useState<ChallengeState | null>(null);
  const pending = useRef<ChallengeState | null>(null); const actionLock = useRef(false);
  const streak = run?.streak || 0;
  const gameOver = run?.status === 'lost'; const gameWon = run?.status === 'won'; const cashedOut = run?.status === 'cashed';
  const finished = gameOver || gameWon || cashedOut;
  const loot = tierForStreak(streak)?.coins || 0;
  const initGame = useCallback(async () => {
    if (actionLock.current) return;
    actionLock.current = true; setBusy(true);
    try {
      const result = await game.action({ action: 'start' });
      if (!result.run) throw new Error('Partie indisponible.');
      setRun(result.run); setCurrentCard(result.run.currentCard); setNextCard(null);
      setIsFlipping(false); setIsRevealed(false); setLastGuessResult(null); setClaimedReward(null); setRound(r => r + 1);
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Partie indisponible.'); }
    finally { actionLock.current = false; setBusy(false); }
  }, [game.action]);
  useEffect(() => { void initGame(); }, [initGame]);
  const handleGuess = useCallback(async (guess: RarityGuess) => {
    if (actionLock.current || !run || finished || isRevealed) return;
    actionLock.current = true; setBusy(true);
    try {
      const result = await game.action({ action: 'guess', runId: run.id, streak: run.streak, guess });
      if (!result.revealedCard) throw new Error('Révélation indisponible.');
      pending.current = result; setNextCard(result.revealedCard); setIsFlipping(true); setIsRevealed(true); play('cardFlip');
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Pari indisponible.'); actionLock.current = false; }
    finally { setBusy(false); }
  }, [run, finished, isRevealed, game.action, play]);
  const finishFlip = useCallback(() => {
    const result = pending.current;
    if (!result?.run) return;
    pending.current = null; setRun(result.run); setIsFlipping(false); setLastGuessResult(result.win ? 'win' : 'lose');
    play(result.win ? result.run.streak === 7 ? 'legendaryReveal' : 'collectSuccess' : 'streakLost');
    if (result.run.status === 'won') { setClaimedReward(tierForStreak(7)); setPrize(result); }
    actionLock.current = false;
  }, [play]);
  const nextRound = () => {
    if (actionLock.current || !run) return;
    setCurrentCard(run.currentCard); setNextCard(null); setIsRevealed(false); setLastGuessResult(null); setRound(r => r + 1);
  };
  const handleCashOut = useCallback(async () => {
    if (actionLock.current || !run || streak < 1 || finished) return;
    actionLock.current = true; setBusy(true);
    try {
      const result = await game.action({ action: 'cashout', runId: run.id, streak });
      setRun(result.run); setClaimedReward(tierForStreak(streak)); setPrize(result); play('collectSuccess');
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Encaissement indisponible.'); }
    finally { actionLock.current = false; setBusy(false); }
  }, [run, streak, finished, game.action, play]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || document.querySelector('[role="dialog"]')) return;
      if (event.code === 'ArrowUp' || event.code === 'ArrowDown') { event.preventDefault(); void handleGuess(event.code === 'ArrowUp' ? 'higher' : 'lower_or_equal'); }
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [handleGuess]);
  if (!currentCard) return <div className="flex min-h-80 flex-col items-center justify-center gap-4">{busy || game.isLoading ? <><Sparkles className="animate-pulse" />Préparation des cartes…</> : <><p className="text-muted-foreground">Le défi est momentanément indisponible.</p><Button onClick={initGame}><RotateCcw />Réessayer</Button></>}</div>;

  return (
    <section className="challenge-game" aria-label="Le Défi Plus ou Moins">
      <header className="flex items-end justify-between gap-4 pb-5">
        <div><p className="challenge-eyebrow">LE DÉFI</p><h1 className="font-display text-3xl sm:text-4xl">Plus ou moins</h1></div>
        <div className="text-right"><p className="text-xs text-muted-foreground">Série</p><p className="font-display text-2xl">{streak}<span className="text-sm text-muted-foreground"> / 7</span></p></div>
      </header>
      <ol className="challenge-ladder" aria-label="Paliers de récompense">
        {TIERS.map(tier => <li key={tier.level} className={cn('challenge-step', streak >= tier.level && 'is-complete', streak + 1 === tier.level && !finished && 'is-next')}>
          <span className="challenge-step-dot">{streak >= tier.level ? <Check className="h-3 w-3" /> : tier.level === 7 ? <Trophy className="h-3 w-3" /> : tier.level}</span>
          <span className="tabular-nums">{tier.coins.toLocaleString('fr-FR')}</span>{tier.potion ? <Zap className="h-3 w-3" /> : tier.pack ? <Package className="h-3 w-3" /> : tier.cardRarity ? <Sparkles className="h-3 w-3" /> : null}
        </li>)}
      </ol>
      <div className="challenge-table">
        <aside className="challenge-reference">
          <p className="challenge-eyebrow">PRÉCÉDENTE</p>
          <div className="challenge-reference-card" data-rarity={currentCard.custom_rarity ? 'special' : currentCard.rarity}>
            <img src={currentCard.image_url} alt={currentCard.title} />
          </div>
          <p className="text-xs font-bold line-clamp-2">{currentCard.title}</p>
          <span className="challenge-rarity" data-rarity={currentCard.custom_rarity ? 'special' : currentCard.rarity}>{getRarityLabel(currentCard)}</span>
        </aside>
        <CardTableScene previous={currentCard} card={nextCard || currentCard} revealed={isRevealed} round={round} onComplete={finishFlip} />
        <div className="challenge-table-caption" aria-live="polite">
          {isFlipping ? 'Révélation…' : lastGuessResult === 'win' ? <span className="text-success flex items-center justify-center gap-2"><Check className="h-4 w-4" /> Bien joué · {getRarityLabel(nextCard || currentCard)}</span> : lastGuessResult === 'lose' ? <span className="text-destructive">{getRarityLabel(nextCard || currentCard)} · Série terminée</span> : 'Plus rare ou moins rare que la précédente ?'}
        </div>
      </div>
      {finished ? (
        <div className="challenge-result animate-in fade-in slide-in-from-bottom-2" aria-live="polite">
          {gameOver ? <X className="h-7 w-7 text-destructive mx-auto" /> : <Trophy className="h-7 w-7 text-primary mx-auto" />}
          <h2 className="text-2xl font-display mt-2">{gameOver ? 'La série s’arrête ici' : gameWon ? 'Jackpot !' : 'Butin sécurisé'}</h2>
          {gameOver ? <p className="text-sm text-muted-foreground mt-1">Le butin de cette série est perdu.</p> : claimedReward && <>
            <p className="text-primary text-3xl font-display my-2">+{claimedReward.coins.toLocaleString('fr-FR')} <Coins className="inline h-5 w-5" /></p>
            <div className="flex flex-wrap justify-center gap-3 text-xs text-muted-foreground mb-3">
              {claimedReward.potion && <span className="flex items-center gap-1"><Zap className="h-4 w-4" />{claimedReward.potion.name}</span>}
              {claimedReward.pack && <span className="flex items-center gap-1"><Package className="h-4 w-4" />{claimedReward.pack.name}</span>}
              {claimedReward.cardRarity && <span className="flex items-center gap-1"><Sparkles className="h-4 w-4" />Carte {claimedReward.cardRarity === 'epic' ? 'Épique' : 'Légendaire'}</span>}
            </div>
          </>}
          <Button size="lg" disabled={busy} onClick={initGame} className="w-full max-w-sm mt-4"><RotateCcw />Rejouer</Button>
          <div className="flex justify-center gap-3 mt-2">
            {!gameOver && <Button variant="ghost" onClick={onMarket}><Package />Marché</Button>}
            <Button variant="ghost" onClick={() => navigate('/packs')}>Quitter</Button>
          </div>
        </div>
      ) : (
        <div className="challenge-controls">
          {isRevealed && !isFlipping ? <Button size="lg" onClick={nextRound} className="w-full"><ArrowRight />Continuer la série</Button> : <div className="grid grid-cols-2 gap-3">
            <Button variant="challengeHigher" size="lg" className="px-3" disabled={busy || isFlipping} onClick={() => handleGuess('higher')}><ArrowUp /><span>Plus rare<span className="block text-[10px] font-normal opacity-75">{Math.round((run?.odds.higher || 0) * 100)} %</span></span></Button>
            <Button variant="challengeLower" size="lg" className="px-3" disabled={busy || isFlipping} onClick={() => handleGuess('lower_or_equal')}><ArrowDown /><span>Moins rare<span className="block text-[10px] font-normal opacity-75">ou égale · {Math.round((run?.odds.lowerOrEqual || 0) * 100)} %</span></span></Button>
          </div>}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground"><Coins className="h-4 w-4 text-primary" />Butin <span className="text-primary font-bold tabular-nums">{loot.toLocaleString('fr-FR')}</span></div>
            <Button variant="outline" disabled={busy || streak < 1 || isFlipping} onClick={handleCashOut}><ShieldCheck />Sécuriser mon butin</Button>
          </div>
        </div>
      )}
      <ChallengeRewardDialog result={prize} onClose={() => setPrize(null)} />
    </section>
  );
};
