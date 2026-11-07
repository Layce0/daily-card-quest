import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { CHALLENGE_TIERS, tierForStreak, type ChallengeTier } from '../../../supabase/functions/_shared/challenge/rules';
import { useMinigame, type ChallengeRun, type ChallengeState } from '@/hooks/useMinigame';
import { useSfx } from '@/hooks/useSfx';
import { GameCard } from '@/types/card';
import { rarityLabel as getRarityLabel, rarityValue, RarityGuess } from '@/lib/minigameRules';
import { ChallengeArtwork, ChallengeFlipCard } from './ChallengeFlipCard';
import { ChallengeRewardDialog } from './ChallengeRewardDialog';
import { ChallengeCoin } from './ChallengeCoin';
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
  const [selectedGuess, setSelectedGuess] = useState<RarityGuess | null>(null);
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
      setIsFlipping(false); setIsRevealed(false); setLastGuessResult(null); setSelectedGuess(null); setClaimedReward(null); setRound(r => r + 1);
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
        setIsFlipping(false); setIsRevealed(false); setLastGuessResult(null); setSelectedGuess(null); setRound(r => r + 1);
        return;
      }
    } catch { /* fall through to a new game */ }
    actionLock.current = false; await initGame();
  }, [game.action, initGame]);
  const isStale = (e: unknown) => e instanceof Error && /actualisée/i.test(e.message);
  const handleGuess = useCallback(async (guess: RarityGuess) => {
    if (actionLock.current || !run || finished || isRevealed) return;
    actionLock.current = true; setBusy(true); setSelectedGuess(guess);
    try {
      const result = await game.action({ action: 'guess', runId: run.id, streak: run.streak, guess });
      if (result.stale) { actionLock.current = false; await resync(); return; }
      if (!result.revealedCard) throw new Error('Révélation indisponible.');
      pending.current = result; setNextCard(result.revealedCard); setIsFlipping(true); setIsRevealed(true);
    } catch (e) { actionLock.current = false; setSelectedGuess(null); if (isStale(e)) { pending.current = null; await resync(); } else toast.error(e instanceof Error ? e.message : 'Pari indisponible.'); }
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
  // After a win, show the result briefly then deal a new hidden card automatically.
  useEffect(() => { if (lastGuessResult !== 'win' || run?.status !== 'active') return; const t = setTimeout(() => nextRound(), 900); return () => clearTimeout(t); }, [lastGuessResult, run]);
  const nextRound = () => {
    if (actionLock.current || !run) return;
    setCurrentCard(run.currentCard); setNextCard(null); setIsRevealed(false); setLastGuessResult(null); setSelectedGuess(null); setRound(r => r + 1);
  };
  const handleCashOut = useCallback(async () => {
    if (actionLock.current || !run || streak < 1 || finished) return;
    actionLock.current = true; setBusy(true);
    try {
      const result = await game.action({ action: 'cashout', runId: run.id, streak });
      if (result.stale) { actionLock.current = false; await resync(); return; }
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
      <div className={cn('cg-arena', lastGuessResult === 'win' && 'is-win', lastGuessResult === 'lose' && 'is-lose')}>
        <figure className="cg-prev" data-rarity={currentCard.custom_rarity ? 'special' : currentCard.rarity}>
          <figcaption>CARTE ACTUELLE</figcaption>
          <div className="cg-prev-card"><ChallengeArtwork src={currentCard.image_url} alt={`Carte précédente : ${currentCard.title}`} /></div>
          <span className="cg-chip">{getRarityLabel(currentCard)}</span>
        </figure>
        <span className="cg-vs" aria-hidden="true">VS</span>
        <figure className="cg-next" data-rarity={lastGuessResult && nextCard ? nextCard.custom_rarity ? 'special' : nextCard.rarity : 'epic'}>
          <figcaption>PROCHAINE CARTE</figcaption>
          <ChallengeFlipCard key={round} card={nextCard || currentCard} revealed={isRevealed} onComplete={finishFlip} className="cg-main" />
          <div className="cg-rarity-slot">{lastGuessResult && nextCard && <span className="cg-chip">{getRarityLabel(nextCard)}</span>}</div>
        </figure>
      </div>
      <p className="cg-status" aria-live="polite" aria-atomic="true">
        {busy && selectedGuess ? <span className="text-muted-foreground">Choix enregistré · {selectedGuess === 'higher' ? 'Plus rare' : 'Moins rare / identique'}</span> : isFlipping ? <span className="text-muted-foreground">Révélation…</span> : lastGuessResult === 'win' ? <span className="cg-win"><Check className="h-5 w-5" />Bien vu ! Étape {streak} réussie</span> : lastGuessResult === 'lose' && nextCard ? <span className="text-destructive">{getRarityLabel(nextCard)} · {rarityValue(nextCard) === rarityValue(currentCard) ? 'Rareté identique' : rarityValue(nextCard) > rarityValue(currentCard) ? 'Elle était plus rare' : 'Elle était moins rare'}</span> : <>La prochaine carte sera-t-elle plus rare ?</>}
      </p>
      {!finished && <div className="cg-dock">
        <div className="cg-picks">
          <Button variant="secondary" className={cn('cg-pick', selectedGuess === 'higher' && 'is-selected')} disabled={busy || isRevealed} onClick={() => handleGuess('higher')} aria-pressed={selectedGuess === 'higher'} aria-label="Plus rare"><ArrowUp /><span>PLUS RARE</span></Button>
          <Button variant="secondary" className={cn('cg-pick', selectedGuess === 'lower_or_equal' && 'is-selected')} disabled={busy || isRevealed} onClick={() => handleGuess('lower_or_equal')} aria-pressed={selectedGuess === 'lower_or_equal'} aria-label="Moins rare ou identique"><ArrowDown /><span>MOINS RARE<small>OU IDENTIQUE</small></span></Button>
        </div>
        <div className="cg-hud">
          <div className="cg-hud-top"><span>Étapes réussies <b>{streak}/7</b></span><span>{streak < 7 ? `Étape ${streak + 1}` : 'Défi terminé'}</span></div>
          <ol className="cg-track" aria-label={`${streak} étapes réussies sur 7`}>
            {TIERS.map(tier => <li key={tier.level} aria-label={`Étape ${tier.level}${streak >= tier.level ? ', réussie' : ''}`} aria-current={streak + 1 === tier.level ? 'step' : undefined} className={cn(streak >= tier.level && 'is-done', streak + 1 === tier.level && 'is-next')}>{tier.level}</li>)}
          </ol>
        </div>
        <div className="cg-goal"><Trophy /><span>Butin à 7/7</span><b>{TIERS[TIERS.length - 1]?.coins.toLocaleString('fr-FR')}</b><ChallengeCoin /></div>
        <div className="cg-gains">
          <div className="cg-gain"><span>Butin actuel</span><b key={loot}><ChallengeCoin className="h-5 w-5" />{loot.toLocaleString('fr-FR')}</b></div>
          <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
          {nextTier ? <div className="cg-gain is-next"><span>Prochaine récompense</span><b><ChallengeCoin className="h-5 w-5" />{nextTier.coins.toLocaleString('fr-FR')}</b></div> : <div className="cg-gain is-next"><span>Jackpot</span><b><Trophy className="h-5 w-5" /></b></div>}
        </div>
        <div className="cg-keep-slot">{streak >= 1 && <Button variant="outline" className="cg-keep" disabled={busy || isFlipping} onClick={handleCashOut}><ShieldCheck className="h-4 w-4" />Conserver {loot.toLocaleString('fr-FR')}<ChallengeCoin className="h-4 w-4" /></Button>}</div>
      </div>}
      {finished ? (
        <div className="cg-result challenge-result animate-in fade-in slide-in-from-bottom-2" aria-live="polite">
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
