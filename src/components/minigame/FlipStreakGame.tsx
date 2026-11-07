import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { CHALLENGE_TIERS, tierForStreak, type ChallengeTier } from '../../../supabase/functions/_shared/challenge/rules';
import { useMinigame, type ChallengeRun, type ChallengeState } from '@/hooks/useMinigame';
import { useSfx } from '@/hooks/useSfx';
import { GameCard } from '@/types/card';
import { rarityLabel as getRarityLabel, rarityValue, RarityGuess } from '@/lib/minigameRules';
import { ChallengeCardFace, ChallengeFlipCard } from './ChallengeFlipCard';
import { ChallengeRewardDialog } from './ChallengeRewardDialog';
import { ChallengeCoin } from './ChallengeCoin';
import { Button } from '@/components/ui/button';
import { 
  ArrowUp, ArrowDown, ShieldCheck, Sparkles, Trophy, 
  RotateCcw, Package, Zap, Check, X, Flame, ShoppingBag, Crown
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export const TIERS = CHALLENGE_TIERS;

export const FlipStreakGame = ({ onMarket }: { onMarket: () => void }) => {
  const game = useMinigame();
  const { play } = useSfx();
  const navigate = useNavigate();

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

  const pending = useRef<ChallengeState | null>(null);
  const actionLock = useRef(false);

  const streak = run?.streak || 0;
  const gameOver = run?.status === 'lost';
  const gameWon = run?.status === 'won';
  const cashedOut = run?.status === 'cashed';
  const finished = gameOver || gameWon || cashedOut;

  const loot = tierForStreak(streak)?.coins || 0;

  // Initialize fresh game session
  const initGame = useCallback(async () => {
    if (actionLock.current) return;
    actionLock.current = true;
    setBusy(true);
    try {
      const result = await game.action({ action: 'start' });
      if (!result.run) throw new Error('Partie indisponible.');
      setRun(result.run);
      setCurrentCard(result.run.currentCard);
      setNextCard(null);
      setIsFlipping(false);
      setIsRevealed(false);
      setLastGuessResult(null);
      setSelectedGuess(null);
      setClaimedReward(null);
      setRound(r => r + 1);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Partie indisponible.');
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }, [game.action]);

  useEffect(() => {
    void initGame();
  }, [initGame]);

  // Resync with server state if desynchronized
  const resync = useCallback(async () => {
    try {
      const fresh = await game.action({ action: 'state' });
      if (fresh.run && fresh.run.status === 'active') {
        setRun(fresh.run);
        setCurrentCard(fresh.run.currentCard);
        setNextCard(null);
        setIsFlipping(false);
        setIsRevealed(false);
        setLastGuessResult(null);
        setSelectedGuess(null);
        setRound(r => r + 1);
        return;
      }
    } catch {
      /* fallback */
    }
    actionLock.current = false;
    await initGame();
  }, [game.action, initGame]);

  const isStale = (e: unknown) => e instanceof Error && /actualisée/i.test(e.message);

  // Handle guessing higher or lower
  const handleGuess = useCallback(async (guess: RarityGuess) => {
    if (actionLock.current || !run || finished || isRevealed) return;
    actionLock.current = true;
    setBusy(true);
    setSelectedGuess(guess);

    try {
      const result = await game.action({ 
        action: 'guess', 
        runId: run.id, 
        streak: run.streak, 
        guess 
      });

      if (result.stale) {
        actionLock.current = false;
        await resync();
        return;
      }

      if (!result.revealedCard) throw new Error('Révélation indisponible.');

      pending.current = result;
      setNextCard(result.revealedCard);
      setIsFlipping(true);
      setIsRevealed(true);
    } catch (e) {
      actionLock.current = false;
      setSelectedGuess(null);
      if (isStale(e)) {
        pending.current = null;
        await resync();
      } else {
        toast.error(e instanceof Error ? e.message : 'Pari indisponible.');
      }
    } finally {
      setBusy(false);
    }
  }, [run, finished, isRevealed, game.action, resync]);

  // Callback when 3D flip card animation finishes
  const finishFlip = useCallback(() => {
    const result = pending.current;
    if (!result?.run) return;
    pending.current = null;
    setRun(result.run);
    setIsFlipping(false);
    setLastGuessResult(result.win ? 'win' : 'lose');

    play(result.win ? (result.run.streak === 7 ? 'legendaryReveal' : 'collectSuccess') : 'streakLost');

    if (result.run.status === 'won') {
      setClaimedReward(tierForStreak(7));
      setPrize(result);
    }
    actionLock.current = false;
  }, [play]);

  // Advance to next round on win
  const nextRound = useCallback(() => {
    if (actionLock.current || !run) return;
    setCurrentCard(run.currentCard);
    setNextCard(null);
    setIsRevealed(false);
    setLastGuessResult(null);
    setSelectedGuess(null);
    setRound(r => r + 1);
  }, [run]);

  useEffect(() => {
    if (lastGuessResult !== 'win' || run?.status !== 'active') return;
    const t = setTimeout(() => nextRound(), 850);
    return () => clearTimeout(t);
  }, [lastGuessResult, run, nextRound]);

  // Cash out current loot
  const handleCashOut = useCallback(async () => {
    if (actionLock.current || !run || streak < 1 || finished) return;
    actionLock.current = true;
    setBusy(true);

    try {
      const result = await game.action({ action: 'cashout', runId: run.id, streak });
      if (result.stale) {
        actionLock.current = false;
        await resync();
        return;
      }
      setRun(result.run);
      setClaimedReward(tierForStreak(streak));
      setPrize(result);
      play('collectSuccess');
    } catch (e) {
      if (isStale(e)) {
        actionLock.current = false;
        await resync();
      } else {
        toast.error(e instanceof Error ? e.message : 'Encaissement indisponible.');
      }
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }, [run, streak, finished, game.action, play, resync]);

  // Keyboard controls
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement || 
        event.target instanceof HTMLTextAreaElement || 
        document.querySelector('[role="dialog"]')
      ) return;

      if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
        event.preventDefault();
        void handleGuess(event.code === 'ArrowUp' ? 'higher' : 'lower_or_equal');
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [handleGuess]);

  if (!currentCard) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-center p-4">
        <Sparkles className="w-6 h-6 text-primary animate-spin" />
        <p className="text-xs font-semibold text-muted-foreground">Préparation de la partie...</p>
      </div>
    );
  }

  return (
    <section 
      className="flex flex-col justify-between w-full max-w-sm mx-auto h-[calc(100vh-140px)] max-h-[580px] min-h-[460px] px-1 select-none"
      aria-label="Le Défi Plus ou Moins"
    >
      {/* 1. COMPACT PROGRESSION TRACK (7 PALIERS ÉPURÉS FLIPZ) */}
      <div className="shrink-0 flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-xl bg-card border border-border shadow-sm">
        {/* Streak indicator */}
        <div className="flex items-center gap-1 text-[11px] font-bold text-muted-foreground shrink-0">
          <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
          <span>Série <b className="text-foreground">{streak}/7</b></span>
        </div>

        {/* 7 Compact Dots */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {TIERS.map((tier) => {
            const isCompleted = streak >= tier.level;
            const isCurrent = streak + 1 === tier.level;

            return (
              <div
                key={tier.level}
                title={`Palier ${tier.level} : ${tier.coins} pièces`}
                className={cn(
                  "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black transition-all",
                  isCompleted && "bg-emerald-500 text-white shadow-sm",
                  isCurrent && "bg-amber-500 text-black ring-2 ring-amber-400 ring-offset-1 ring-offset-background scale-110",
                  !isCompleted && !isCurrent && "bg-muted text-muted-foreground/60"
                )}
              >
                {isCompleted ? (
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                ) : tier.level === 7 ? (
                  <Crown className="w-3 h-3 text-amber-400" />
                ) : (
                  <span>{tier.level}</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Jackpot target */}
        <div className="flex items-center gap-1 text-[11px] font-bold text-amber-400 shrink-0">
          <Trophy className="w-3.5 h-3.5" />
          <span className="tabular-nums">{TIERS[TIERS.length - 1]?.coins}</span>
        </div>
      </div>

      {/* 2. THE CARD TABLE (TABLE DE JEU FLIPZ SANS OVERFLOW) */}
      <div className="flex-1 flex flex-col justify-center my-auto min-h-0 py-2">
        <div className="flex items-center justify-center gap-3 sm:gap-4 w-full">
          {/* Current Card */}
          <div className="flex flex-col items-center flex-1 max-w-[145px] sm:max-w-[160px] min-h-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
              Actuelle
            </span>
            <div className="w-full aspect-[2.5/3.5] rounded-xl overflow-hidden shadow-md">
              <ChallengeCardFace card={currentCard} />
            </div>
          </div>

          {/* VS Divider */}
          <div className="flex flex-col items-center justify-center shrink-0">
            <div className="w-7 h-7 rounded-full bg-card border border-border shadow-sm flex items-center justify-center">
              <span className="text-[10px] font-black text-muted-foreground">VS</span>
            </div>
          </div>

          {/* Next Card */}
          <div className="flex flex-col items-center flex-1 max-w-[145px] sm:max-w-[160px] min-h-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-primary mb-1">
              {nextCard ? 'Révélée' : 'Prochaine'}
            </span>
            <div className="w-full aspect-[2.5/3.5] rounded-xl overflow-hidden shadow-md">
              <ChallengeFlipCard 
                key={round} 
                card={nextCard || currentCard} 
                revealed={isRevealed} 
                onComplete={finishFlip} 
              />
            </div>
          </div>
        </div>

        {/* Compact Feedback Line */}
        <div className="h-6 mt-2 flex items-center justify-center text-center">
          {busy && selectedGuess ? (
            <span className="text-xs font-bold text-amber-400 animate-pulse">
              {selectedGuess === 'higher' ? '▲ Plus forte...' : '▼ Moins forte...'}
            </span>
          ) : isFlipping ? (
            <span className="text-xs font-semibold text-primary animate-pulse">
              Révélation de la carte...
            </span>
          ) : lastGuessResult === 'win' ? (
            <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 animate-in zoom-in-95">
              <Check className="w-3.5 h-3.5 stroke-[3]" /> Bien vu ! Étape {streak} validée (+{loot} pièces)
            </span>
          ) : lastGuessResult === 'lose' && nextCard ? (
            <span className="text-xs font-bold text-destructive flex items-center gap-1 animate-in zoom-in-95">
              <X className="w-3.5 h-3.5 stroke-[3]" />
              {getRarityLabel(nextCard)} · {rarityValue(nextCard) === rarityValue(currentCard) ? 'Rareté identique' : rarityValue(nextCard) > rarityValue(currentCard) ? 'Plus forte' : 'Moins forte'}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">
              La prochaine carte sera-t-elle plus rare ?
            </span>
          )}
        </div>
      </div>

      {/* 3. ACTION CONTROLS / RESULT (EN BAS DE L'ÉCRAN, ZÉRO SCROLL) */}
      <div className="shrink-0 space-y-2 pt-1">
        {!finished ? (
          <>
            {/* Higher / Lower Buttons */}
            <div className="grid grid-cols-2 gap-2.5 max-w-sm mx-auto">
              {/* Plus Forte */}
              <button
                type="button"
                disabled={busy || isRevealed}
                onClick={() => handleGuess('higher')}
                className={cn(
                  "h-12 rounded-xl font-bold text-xs sm:text-sm text-white flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm",
                  "bg-emerald-600 hover:bg-emerald-500 border-b-2 border-emerald-800",
                  (busy || isRevealed) && "opacity-50 cursor-not-allowed"
                )}
              >
                <ArrowUp className="w-4 h-4 stroke-[3]" />
                <span>Plus forte</span>
              </button>

              {/* Moins Forte / Égale */}
              <button
                type="button"
                disabled={busy || isRevealed}
                onClick={() => handleGuess('lower_or_equal')}
                className={cn(
                  "h-12 rounded-xl font-bold text-xs sm:text-sm text-white flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm",
                  "bg-indigo-600 hover:bg-indigo-500 border-b-2 border-indigo-800",
                  (busy || isRevealed) && "opacity-50 cursor-not-allowed"
                )}
              >
                <ArrowDown className="w-4 h-4 stroke-[3]" />
                <span>Moins forte</span>
              </button>
            </div>

            {/* Cash Out Button (Only if streak >= 1) */}
            {streak >= 1 && (
              <div className="max-w-sm mx-auto">
                <button
                  type="button"
                  disabled={busy || isFlipping}
                  onClick={handleCashOut}
                  className={cn(
                    "w-full h-10 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95",
                    "bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/25 shadow-sm",
                    (busy || isFlipping) && "opacity-50 cursor-not-allowed"
                  )}
                >
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  <span>Sécuriser mon butin : <b className="text-white ml-0.5">{loot.toLocaleString('fr-FR')}</b></span>
                  <ChallengeCoin className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        ) : (
          /* Result Card (Replaces buttons directly without expanding screen!) */
          <div className="p-3.5 rounded-xl bg-card border border-border text-center space-y-2 max-w-sm mx-auto shadow-md animate-in zoom-in-95">
            {gameOver ? (
              <>
                <div className="text-sm font-bold text-foreground">
                  Série terminée !
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Le butin de cette série a été perdu. L'accès est gratuit et illimité !
                </p>

                <div className="flex flex-col items-center gap-2 pt-1">
                  <Button
                    size="default"
                    disabled={busy}
                    onClick={initGame}
                    className="w-full h-11 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs rounded-xl shadow-sm flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" /> Rejouer
                  </Button>

                  <div className="flex items-center gap-4 text-[11px] text-muted-foreground pt-0.5">
                    <button
                      type="button"
                      onClick={onMarket}
                      className="hover:text-foreground transition-colors"
                    >
                      Aller au Marché
                    </button>
                    <span>•</span>
                    <button
                      type="button"
                      onClick={() => navigate('/packs')}
                      className="hover:text-foreground transition-colors"
                    >
                      Quitter
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="text-sm font-bold text-amber-400 flex items-center justify-center gap-1.5">
                  <Trophy className="w-4 h-4" />
                  <span>{gameWon ? '🎉 Victoire ultime (7/7) !' : '🎒 Butin sécurisé !'}</span>
                </div>

                <div className="flex items-center justify-center gap-1.5 text-xs text-foreground font-bold">
                  <span>+{(claimedReward?.coins || loot).toLocaleString('fr-FR')}</span>
                  <ChallengeCoin className="h-4 w-4" />
                  <span className="text-muted-foreground font-normal">ajoutées à votre cagnotte</span>
                </div>

                {claimedReward && (claimedReward.potion || claimedReward.pack || claimedReward.cardRarity) && (
                  <div className="flex flex-wrap justify-center gap-1 text-[10px] pt-0.5">
                    {claimedReward.potion && (
                      <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 font-semibold flex items-center gap-1">
                        <Zap className="w-3 h-3" /> {claimedReward.potion.name}
                      </span>
                    )}
                    {claimedReward.pack && (
                      <span className="px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 font-semibold flex items-center gap-1">
                        <Package className="w-3 h-3" /> {claimedReward.pack.name}
                      </span>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <Button
                    onClick={initGame}
                    className="flex-1 h-10 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs rounded-xl"
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1" /> Rejouer
                  </Button>
                  <Button
                    variant="outline"
                    onClick={onMarket}
                    className="flex-1 h-10 font-bold text-xs rounded-xl border-amber-500/40 text-amber-300 hover:bg-amber-500/10"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 mr-1" /> Marché
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <ChallengeRewardDialog result={prize} onClose={() => setPrize(null)} />
    </section>
  );
};
