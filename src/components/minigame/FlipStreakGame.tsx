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
  const nextTier = streak < 7 ? tierForStreak(streak + 1) : null;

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
      className="flex flex-col items-center gap-2.5 sm:gap-3 w-full max-w-md mx-auto px-1 select-none pb-4"
      aria-label="Le Défi Plus ou Moins"
    >
      {/* 1. PROGRESSION TRACK (7 PALIERS CLAIRS & SANS CHEVAUCHEMENT) */}
      <div className="w-full p-2.5 rounded-2xl bg-card border border-border shadow-sm flex flex-col gap-2">
        {/* Top header row: Streak count & Target Jackpot */}
        <div className="flex items-center justify-between text-xs px-0.5">
          <div className="flex items-center gap-1.5 font-black text-muted-foreground">
            <Flame className="w-4 h-4 text-orange-400 fill-orange-400 animate-pulse" />
            <span>Série <b className="text-foreground text-sm">{streak}/7</b></span>
          </div>

          <div className="flex items-center gap-1 font-black text-amber-400 bg-amber-500/10 border border-amber-500/25 px-2 py-0.5 rounded-full text-[11px]">
            <Trophy className="w-3.5 h-3.5" />
            <span>Objectif : 3 500</span>
            <ChallengeCoin className="h-3.5 w-3.5" />
          </div>
        </div>

        {/* 7-Step Track: Full width grid, structured capsules, zero clipping or overlap */}
        <div className="grid grid-cols-7 gap-1 w-full">
          {TIERS.map((tier) => {
            const isCompleted = streak >= tier.level;
            const isCurrent = streak + 1 === tier.level;

            return (
              <div 
                key={tier.level}
                className={cn(
                  "flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl border transition-all text-center",
                  isCompleted && "bg-emerald-500/15 border-emerald-500/40 text-emerald-300",
                  isCurrent && "bg-amber-500/20 border-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.25)] text-amber-300",
                  !isCompleted && !isCurrent && "bg-secondary/40 border-border/40 text-muted-foreground/60"
                )}
              >
                {/* Step indicator */}
                <div className="h-5 flex items-center justify-center">
                  {isCompleted ? (
                    <Check className="w-3.5 h-3.5 stroke-[3] text-emerald-400" />
                  ) : isCurrent ? (
                    <span className="w-5 h-5 rounded-full bg-amber-400 text-black font-black text-[11px] flex items-center justify-center leading-none shadow-sm">
                      {tier.level}
                    </span>
                  ) : tier.level === 7 ? (
                    <Crown className="w-3.5 h-3.5 text-amber-400/80" />
                  ) : (
                    <span className="text-[11px] font-bold text-muted-foreground/80">{tier.level}</span>
                  )}
                </div>

                {/* Coin Reward */}
                <span className={cn(
                  "text-[10px] font-black tabular-nums leading-none mt-1",
                  isCurrent ? "text-amber-300" : isCompleted ? "text-emerald-400" : "text-muted-foreground/70"
                )}>
                  {tier.coins >= 1000 ? `${(tier.coins / 1000).toFixed(1)}k` : tier.coins}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. THE CARD TABLE (GRAND FORMAT, COHÉSIF, SANS GAP DÉMESURÉ) */}
      <div className="w-full flex items-center justify-center gap-3 sm:gap-5 px-1 py-1">
        {/* Current Card */}
        <div className="flex flex-col items-center flex-1 max-w-[170px] sm:max-w-[195px] min-h-0">
          <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1">
            Carte Actuelle
          </span>
          <div className="w-full aspect-[2.5/3.5] rounded-2xl overflow-hidden shadow-xl border-2 transition-transform hover:scale-[1.02]">
            <ChallengeCardFace card={currentCard} />
          </div>
        </div>

        {/* VS Center Emblem */}
        <div className="flex flex-col items-center justify-center shrink-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-card border-2 border-border/80 shadow-md flex items-center justify-center">
            <span className="text-xs sm:text-sm font-black text-amber-400">VS</span>
          </div>
        </div>

        {/* Next Card */}
        <div className="flex flex-col items-center flex-1 max-w-[170px] sm:max-w-[195px] min-h-0">
          <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-primary mb-1 flex items-center gap-1">
            {nextCard ? 'Révélée' : 'Prochaine'}
          </span>
          <div className="w-full aspect-[2.5/3.5] rounded-2xl overflow-hidden shadow-xl transition-transform hover:scale-[1.02]">
            <ChallengeFlipCard 
              key={round} 
              card={nextCard || currentCard} 
              revealed={isRevealed} 
              onComplete={finishFlip} 
            />
          </div>
        </div>
      </div>

      {/* 3. NEXT GAIN CALLOUT (ON SAIT EXACTEMENT CE QU'ON GAGNE SI ON CONTINUE !) */}
      {!finished && (
        <div className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-card border border-border shadow-sm text-xs">
          <div className="flex items-center gap-1.5 font-bold text-muted-foreground">
            <span className="text-[11px] uppercase tracking-wider">Objectif :</span>
            <span className="text-foreground font-black">Palier {streak + 1}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground font-semibold">Si tu réussis :</span>
            <div className="flex items-center gap-1 font-black text-amber-300 text-sm">
              <span>+{nextTier?.coins.toLocaleString('fr-FR')}</span>
              <ChallengeCoin className="h-4 w-4" />
            </div>
            {streak >= 1 && nextTier && (
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 rounded-md">
                (+{nextTier.coins - loot} net)
              </span>
            )}
            {nextTier?.potion && (
              <span className="text-[10px] font-bold text-purple-300 bg-purple-500/15 border border-purple-500/30 px-1.5 py-0.5 rounded-md flex items-center gap-1">
                <Zap className="w-3 h-3 text-cyan-300" /> Potion
              </span>
            )}
            {nextTier?.pack && (
              <span className="text-[10px] font-bold text-blue-300 bg-blue-500/15 border border-blue-500/30 px-1.5 py-0.5 rounded-md flex items-center gap-1">
                <Package className="w-3 h-3 text-blue-300" /> Booster
              </span>
            )}
          </div>
        </div>
      )}

      {/* Compact Feedback text when guess is happening */}
      {busy && selectedGuess ? (
        <div className="h-5 flex items-center justify-center text-xs font-black text-amber-400 animate-pulse gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          {selectedGuess === 'higher' ? 'Pari en cours : PLUS FORTE...' : 'Pari en cours : MOINS FORTE OU ÉGALE...'}
        </div>
      ) : lastGuessResult === 'lose' && nextCard ? (
        <div className="h-5 flex items-center justify-center text-xs sm:text-sm font-black text-destructive gap-1 animate-in zoom-in-95">
          <X className="w-4 h-4 stroke-[3]" />
          {getRarityLabel(nextCard)} · {rarityValue(nextCard) === rarityValue(currentCard) ? 'Rareté identique' : rarityValue(nextCard) > rarityValue(currentCard) ? 'Plus forte' : 'Moins forte'}
        </div>
      ) : null}

      {/* 4. ARCADE ACTION BUTTONS (DIRECTEMENT SOUS LES CARTES, ZÉRO VIDE) */}
      <div className="w-full space-y-2 pt-0.5">
        {!finished ? (
          <>
            {/* Higher / Lower Buttons */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 w-full">
              {/* Plus Forte Button */}
              <button
                type="button"
                disabled={busy || isRevealed}
                onClick={() => handleGuess('higher')}
                className={cn(
                  "arcade-btn-green relative h-15 sm:h-16 px-3.5 rounded-2xl text-white flex items-center justify-start gap-3 group select-none",
                  (busy || isRevealed) && "opacity-50 cursor-not-allowed pointer-events-none",
                  selectedGuess === 'higher' && "ring-2 ring-white scale-[0.98]"
                )}
              >
                {/* Bold directional game badge */}
                <div className="w-10 h-10 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0 shadow-sm">
                  <ArrowUp className="w-6 h-6 stroke-[3.5] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)]" />
                </div>
                <div className="flex flex-col items-start leading-none text-left">
                  <span className="font-display font-black text-xs sm:text-sm tracking-wider text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
                    PLUS FORTE
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-bold text-emerald-100 mt-1">
                    Rareté supérieure
                  </span>
                </div>
              </button>

              {/* Moins Forte ou Égale Button */}
              <button
                type="button"
                disabled={busy || isRevealed}
                onClick={() => handleGuess('lower_or_equal')}
                className={cn(
                  "arcade-btn-blue relative h-15 sm:h-16 px-3.5 rounded-2xl text-white flex items-center justify-start gap-3 group select-none",
                  (busy || isRevealed) && "opacity-50 cursor-not-allowed pointer-events-none",
                  selectedGuess === 'lower_or_equal' && "ring-2 ring-white scale-[0.98]"
                )}
              >
                {/* Bold directional game badge */}
                <div className="w-10 h-10 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0 shadow-sm">
                  <ArrowDown className="w-6 h-6 stroke-[3.5] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)]" />
                </div>
                <div className="flex flex-col items-start leading-none text-left">
                  <span className="font-display font-black text-xs sm:text-sm tracking-wider text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
                    MOINS FORTE
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-bold text-sky-100 mt-1 flex items-center gap-0.5">
                    ≤ Ou égale <span className="font-black text-amber-200">(gagnant !)</span>
                  </span>
                </div>
              </button>
            </div>

            {/* Cash Out Button (Only if streak >= 1) */}
            {streak >= 1 && (
              <div className="w-full pt-0.5">
                <button
                  type="button"
                  disabled={busy || isFlipping}
                  onClick={handleCashOut}
                  className={cn(
                    "arcade-btn-gold w-full h-12 rounded-2xl font-black text-xs sm:text-sm text-amber-950 flex items-center justify-center gap-2 select-none",
                    (busy || isFlipping) && "opacity-50 cursor-not-allowed pointer-events-none"
                  )}
                >
                  <ShieldCheck className="w-5 h-5 text-amber-950" />
                  <span className="text-amber-950 font-black">
                    Sécuriser mon butin : <b className="text-white ml-0.5 font-black">{loot.toLocaleString('fr-FR')}</b>
                  </span>
                  <ChallengeCoin className="h-4 w-4 sm:h-5 sm:w-5 drop-shadow" />
                </button>
              </div>
            )}
          </>
        ) : (
          /* Result Card */
          <div className="p-4 rounded-2xl bg-card border border-border text-center space-y-2.5 w-full shadow-xl animate-in zoom-in-95">
            {gameOver ? (
              <>
                <div className="text-base font-black text-foreground">
                  Série terminée !
                </div>
                <p className="text-xs text-muted-foreground">
                  Le butin de cette série a été perdu. L'accès est gratuit et illimité !
                </p>

                <div className="flex flex-col items-center gap-2 pt-1">
                  <Button
                    size="lg"
                    disabled={busy}
                    onClick={initGame}
                    className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-black text-sm rounded-xl shadow-md flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" /> Rejouer (Accès Illimité)
                  </Button>

                  <div className="flex items-center gap-4 text-xs text-muted-foreground pt-0.5 font-semibold">
                    <button
                      type="button"
                      onClick={onMarket}
                      className="hover:text-foreground transition-colors flex items-center gap-1"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" /> Aller au Marché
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
                <div className="text-base font-black text-amber-400 flex items-center justify-center gap-1.5">
                  <Trophy className="w-5 h-5" />
                  <span>{gameWon ? '🎉 Victoire ultime (7/7) !' : '🎒 Butin sécurisé !'}</span>
                </div>

                <div className="flex items-center justify-center gap-1.5 text-sm text-foreground font-black">
                  <span>+{(claimedReward?.coins || loot).toLocaleString('fr-FR')}</span>
                  <ChallengeCoin className="h-4 w-4" />
                  <span className="text-muted-foreground font-normal">ajoutées à votre cagnotte</span>
                </div>

                {claimedReward && (claimedReward.potion || claimedReward.pack || claimedReward.cardRarity) && (
                  <div className="flex flex-wrap justify-center gap-1.5 text-[11px] pt-0.5">
                    {claimedReward.potion && (
                      <span className="px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-300 font-bold flex items-center gap-1">
                        <Zap className="w-3 h-3" /> {claimedReward.potion.name}
                      </span>
                    )}
                    {claimedReward.pack && (
                      <span className="px-2 py-0.5 rounded-md bg-blue-500/15 text-blue-300 font-bold flex items-center gap-1">
                        <Package className="w-3 h-3" /> {claimedReward.pack.name}
                      </span>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2.5 pt-1">
                  <Button
                    onClick={initGame}
                    className="flex-1 h-11 bg-primary hover:bg-primary/90 text-primary-foreground font-black text-xs sm:text-sm rounded-xl"
                  >
                    <RotateCcw className="w-4 h-4 mr-1.5" /> Rejouer
                  </Button>
                  <Button
                    variant="outline"
                    onClick={onMarket}
                    className="flex-1 h-11 font-black text-xs sm:text-sm rounded-xl border-amber-500/40 text-amber-300 hover:bg-amber-500/10"
                  >
                    <ShoppingBag className="w-4 h-4 mr-1.5" /> Marché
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
