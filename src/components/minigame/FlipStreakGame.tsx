import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { CHALLENGE_TIERS, tierForStreak, type ChallengeTier } from '../../../supabase/functions/_shared/challenge/rules';
import { useMinigame, type ChallengeRun, type ChallengeState } from '@/hooks/useMinigame';
import { useSfx } from '@/hooks/useSfx';
import { GameCard } from '@/types/card';
import { rarityLabel as getRarityLabel, RarityGuess } from '@/lib/minigameRules';
import { ChallengeFlipCard } from './ChallengeFlipCard';
import { useIsMobile } from '@/hooks/use-mobile';
import { ChallengeRewardDialog } from './ChallengeRewardDialog';
import { ChallengeCoin } from './ChallengeCoin';
import { Button } from '@/components/ui/button';
import { ArrowUp, ArrowDown, ShieldCheck, Sparkles, Trophy, RotateCcw, Coins, Package, Zap, Check, X, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export const TIERS = CHALLENGE_TIERS;
export const FlipStreakGame = ({ onMarket }: { onMarket: () => void }) => {
  const game = useMinigame(); const isMobile = useIsMobile();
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
  const nextTier = streak < 7 ? tierForStreak(streak + 1) : null;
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
  // A run changed elsewhere (other tab/device): adopt the server's run or start fresh instead of erroring.
  const resync = useCallback(async () => {
    try {
      const fresh = await game.action({ action: 'state' });
      if (fresh.run && fresh.run.status === 'active') {
        setRun(fresh.run); setCurrentCard(fresh.run.currentCard); setNextCard(null);
        setIsFlipping(false); setIsRevealed(false); setLastGuessResult(null); setRound(r => r + 1);
        return;
      }
    } catch { /* fall through to a new game */ }
    actionLock.current = false; await initGame();
  }, [game.action, initGame]);
  const isStale = (e: unknown) => e instanceof Error && /actualisée/i.test(e.message);
  const handleGuess = useCallback(async (guess: RarityGuess) => {
    if (actionLock.current || !run || finished || isRevealed) return;
    actionLock.current = true; setBusy(true);
    try {
      const result = await game.action({ action: 'guess', runId: run.id, streak: run.streak, guess });
      if (!result.revealedCard) throw new Error('Révélation indisponible.');
      pending.current = result; setNextCard(result.revealedCard); setIsFlipping(true); setIsRevealed(true);
    } catch (e) { actionLock.current = false; if (isStale(e)) { pending.current = null; await resync(); } else toast.error(e instanceof Error ? e.message : 'Pari indisponible.'); }
    finally { setBusy(false); }
  }, [run, finished, isRevealed, game.action, play, resync]);
  const finishFlip = useCallback(() => {
    const result = pending.current;
    if (!result?.run) return;
    pending.current = null; setRun(result.run); setIsFlipping(false); setLastGuessResult(result.win ? 'win' : 'lose');
    play(result.win ? result.run.streak === 7 ? 'legendaryReveal' : 'collectSuccess' : 'streakLost');
    if (result.run.status === 'won') { setClaimedReward(tierForStreak(7)); setPrize(result); }
    actionLock.current = false;
  }, [play]);
  useEffect(() => { if (!isFlipping) return; const t = setTimeout(finishFlip, 950); return () => clearTimeout(t); }, [isFlipping, finishFlip]);
  // After a win, show the result briefly then deal a new hidden card automatically.
  useEffect(() => { if (lastGuessResult !== 'win' || run?.status !== 'active') return; const t = setTimeout(() => nextRound(), 1300); return () => clearTimeout(t); }, [lastGuessResult, run]);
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
    } catch (e) { if (isStale(e)) { actionLock.current = false; await resync(); } else toast.error(e instanceof Error ? e.message : 'Encaissement indisponible.'); }
    finally { actionLock.current = false; setBusy(false); }
  }, [run, streak, finished, game.action, play, resync]);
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
      <ol className="challenge-dots" aria-label={`Série ${streak} sur 7`}>
        {TIERS.map(tier => <li key={tier.level} className={cn(streak >= tier.level && 'is-complete', streak + 1 === tier.level && !finished && 'is-next')} />)}
      </ol>
      <p className="challenge-status" aria-live="polite">
        {isFlipping ? <span className="text-foreground/60">…</span> : lastGuessResult === 'win' ? <span className="challenge-win-pop">+{loot.toLocaleString('fr-FR')} <ChallengeCoin className="h-6 w-6" /> · Bien vu !</span> : lastGuessResult === 'lose' ? <span className="text-destructive">{getRarityLabel(nextCard || currentCard)} · Perdu</span> : <span>Plus rare ou moins rare que la carte précédente ?</span>}
      </p>
      <div className="challenge-stage2">
        <div className="challenge-prev2" data-rarity={currentCard.custom_rarity ? 'special' : currentCard.rarity}>
          <span>Carte précédente</span>
          <div className="challenge-prev2-card"><img src={currentCard.image_url} alt={`Carte précédente : ${currentCard.title}`} /></div>
          <em>{getRarityLabel(currentCard)}</em>
        </div>
        <ChallengeFlipCard key={round} card={nextCard || currentCard} revealed={isRevealed} className="challenge-main-card" />
      </div>
      {!finished && <div className="challenge-bottom">
        <div className="challenge-gains">
          <div className="challenge-gain2"><span>Étape actuelle ({streak})</span><b><ChallengeCoin className="h-5 w-5" />{loot.toLocaleString('fr-FR')}</b></div>
          {nextTier && <div className="challenge-gain2 is-next"><span>Suivant ({streak + 1})</span><b><ChallengeCoin className="h-5 w-5" />{nextTier.coins.toLocaleString('fr-FR')}</b></div>}
        </div>
        {streak >= 1 && <button className="challenge-keep" disabled={busy || isFlipping} onClick={handleCashOut}><ShieldCheck className="h-4 w-4" />Conserver {loot.toLocaleString('fr-FR')}</button>}
        <div className="challenge-picks">
          <button className="challenge-pick is-up" disabled={busy || isRevealed} onClick={() => handleGuess('higher')} aria-label="Plus rare"><ArrowUp /><span>Plus rare</span></button>
          <button className="challenge-pick is-down" disabled={busy || isRevealed} onClick={() => handleGuess('lower_or_equal')} aria-label="Moins rare ou égale"><ArrowDown /><span>Moins / égale</span></button>
        </div>
      </div>}
      {finished ? (
        <div className="challenge-result animate-in fade-in slide-in-from-bottom-2" aria-live="polite">
          {gameOver ? <X className="h-7 w-7 text-destructive mx-auto" /> : <Trophy className="h-7 w-7 text-primary mx-auto" />}
          <h2 className="text-2xl font-display mt-2">{gameOver ? 'La série s’arrête ici' : gameWon ? 'Jackpot !' : 'Butin sécurisé'}</h2>
          {gameOver ? <p className="text-sm text-muted-foreground mt-1">Le butin de cette série est perdu.</p> : claimedReward && <>
            <p className="text-primary text-3xl font-display my-2">+{claimedReward.coins.toLocaleString('fr-FR')} <ChallengeCoin className="h-7 w-7" /></p>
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
      ) : null}
      <ChallengeRewardDialog result={prize} onClose={() => setPrize(null)} />
    </section>
  );
};
