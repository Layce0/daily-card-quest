import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { CHALLENGE_TIERS, tierForStreak, CHALLENGE_MAX_STREAK, type ChallengeTier, rarityLabelFr } from '../../../supabase/functions/_shared/challenge/rules';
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
  RotateCcw, Package, Zap, Check, X, Flame, ShoppingBag, Crown, Play, Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useAdMob } from '@/hooks/useAdMob';
import { useAuth } from '@/contexts/AuthContext';
import { useGoogleBilling } from '@/hooks/useGoogleBilling';
import { useAppleBilling } from '@/hooks/useAppleBilling';
import { invokeEdgeFunction } from '@/lib/edgeFunctions';
import { supabase } from '@/integrations/supabase/client';
import { CardSelectorDialog } from './CardSelectorDialog';
import { saveCardObtainedAt } from '@/hooks/useCards';

export const TIERS = CHALLENGE_TIERS;

export const FlipStreakGame = ({ onMarket }: { onMarket: () => void }) => {
  const game = useMinigame();
  const { play } = useSfx();
  const navigate = useNavigate();
  const { user, isModerator } = useAuth();
  const { showRewardedAd, showFakeAd, fakeAdCountdown, dismissFakeAd, isLoading: isAdLoading } = useAdMob();
  const googleBilling = useGoogleBilling();
  const appleBilling = useAppleBilling();
  const [isReviving, setIsReviving] = useState(false);
  const [adReviveUsed, setAdReviveUsed] = useState(false);
  const [jokerOpen, setJokerOpen] = useState(false);
  const [jokerRarity, setJokerRarity] = useState<'rare' | 'epic' | 'legendary' | 'event'>('epic');
  const [chosenJokerCard, setChosenJokerCard] = useState<GameCard | null>(null);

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
  const nextTier = streak < CHALLENGE_MAX_STREAK ? tierForStreak(streak + 1) : null;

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
      setAdReviveUsed(false);
      setChosenJokerCard(null);
      setJokerOpen(false);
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

  // Relancer une partie avec gestion de la pub tous les 10 essais
  const handleReplay = useCallback(async () => {
    const ATTEMPTS_KEY = 'flipz_challenge_attempts_count';
    const currentAttempts = parseInt(localStorage.getItem(ATTEMPTS_KEY) || '0', 10) + 1;
    localStorage.setItem(ATTEMPTS_KEY, currentAttempts.toString());

    // Pub obligatoire tous les 10 essais (même ad unit que pour les packs)
    if (currentAttempts % 10 === 0) {
      toast.info('Petite pause pub (tous les 10 essais) !');
      await showRewardedAd();
    }

    await initGame();
  }, [initGame, showRewardedAd]);

  // Action atomique de reprise (restauration du streak)
  const doRevive = useCallback(async () => {
    if (!run?.id) return;
    setIsReviving(true);
    setBusy(true);
    try {
      const { error } = await supabase.rpc('challenge_revive_run', { _run_id: run.id });
      if (error) throw error;

      const fresh = await game.action({ action: 'state' });
      if (fresh.run) {
        setRun(fresh.run);
        setCurrentCard(fresh.run.currentCard);
        setNextCard(null);
        setIsFlipping(false);
        setIsRevealed(false);
        setLastGuessResult(null);
        setSelectedGuess(null);
        setClaimedReward(null);
        play('collectSuccess');
        toast.success("Série restaurée au Palier " + fresh.run.streak + " !");
      } else {
        throw new Error('Impossible de recharger la partie.');
      }
    } catch (err: any) {
      toast.error(err.message || 'Erreur lors de la reprise');
    } finally {
      setIsReviving(false);
      setBusy(false);
    }
  }, [run?.id, game.action, play]);

  const isAdAlreadyUsed = adReviveUsed || (run?.id ? localStorage.getItem(`flipz_ad_revived_${run.id}`) === '1' : false);

  // Option 1 : Reprendre en regardant une pub (1 seule fois par partie)
  const handleAdRevive = useCallback(async () => {
    if (!run?.id || isReviving) return;
    if (isAdAlreadyUsed) {
      toast.error("Tu as déjà utilisé la pub pour cette partie (1 max) ! Choisis l'option 0,99 €.");
      return;
    }
    setIsReviving(true);
    try {
      const watched = await showRewardedAd();
      if (!watched) {
        toast.error('Regarde la vidéo jusqu’au bout pour reprendre !');
        return;
      }
      setAdReviveUsed(true);
      if (run.id) {
        localStorage.setItem(`flipz_ad_revived_${run.id}`, '1');
      }
      await doRevive();
    } catch (err: any) {
      toast.error('Erreur lors de la publicité');
    } finally {
      setIsReviving(false);
    }
  }, [run?.id, isReviving, isAdAlreadyUsed, showRewardedAd, doRevive]);

  // Option 2 : Reprendre pour 0,99 € (même ID que le Pack Standard 5 cartes)
  const handlePayRevive = useCallback(async () => {
    if (!run?.id || isReviving) return;
    if (!user) {
      toast.error('Connexion requise.');
      return;
    }
    setIsReviving(true);
    const packId = 'standard_5'; // ID du pack 0.99 €
    try {
      if (appleBilling.isNativeIOS) {
        await appleBilling.purchase(packId, async () => {
          await doRevive();
        });
        return;
      }
      if (googleBilling.isNative) {
        await googleBilling.purchase(packId, async () => {
          await doRevive();
        });
        return;
      }
      if (isModerator) {
        await invokeEdgeFunction('simulate-payment', { body: { packId } });
        await doRevive();
        return;
      }
      const res = await invokeEdgeFunction('create-pack-checkout', { body: { packId } });
      if (res.data?.url) {
        window.location.href = res.data.url;
      } else {
        await doRevive();
      }
    } catch (err: any) {
      toast.error(err.message || 'Paiement annulé');
    } finally {
      setIsReviving(false);
    }
  }, [run?.id, isReviving, user, appleBilling, googleBilling, isModerator, doRevive]);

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

    play(result.win ? (result.run.streak === CHALLENGE_MAX_STREAK ? 'legendaryReveal' : 'collectSuccess') : 'streakLost');

    if (result.run.status === 'won') {
      setClaimedReward(tierForStreak(result.run.streak || CHALLENGE_MAX_STREAK));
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
      {/* 1. PROGRESSION TRACK (10 PALIERS CLAIRS & SANS CHEVAUCHEMENT) */}
      <div className="w-full p-2.5 rounded-2xl bg-card border border-border shadow-sm flex flex-col gap-2">
        {/* Top header row: Streak count & Target Jackpot */}
        <div className="flex items-center justify-between text-xs px-0.5">
          <div className="flex items-center gap-1.5 font-black text-muted-foreground">
            <Flame className="w-4 h-4 text-orange-400 fill-orange-400 animate-pulse" />
            <span>Série <b className="text-foreground text-sm">{streak}/10</b></span>
          </div>

          <div className="flex items-center gap-1 font-black text-amber-400 bg-amber-500/10 border border-amber-500/25 px-2 py-0.5 rounded-full text-[11px]">
            <Trophy className="w-3.5 h-3.5" />
            <span>Objectif : 50 000</span>
            <ChallengeCoin className="h-3.5 w-3.5" />
          </div>
        </div>

        {/* 10-Step Track: Full width grid, structured capsules, zero clipping or overlap */}
        <div className="grid grid-cols-10 gap-0.5 w-full">
          {TIERS.map((tier) => {
            const isCompleted = streak >= tier.level;
            const isCurrent = streak + 1 === tier.level;

            return (
              <div 
                key={tier.level}
                className={cn(
                  "flex flex-col items-center justify-center py-1 px-0 rounded-lg border transition-all text-center",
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
                  ) : tier.level === CHALLENGE_MAX_STREAK ? (
                    <Crown className="w-3.5 h-3.5 text-amber-400/80" />
                  ) : (
                    <span className="text-[11px] font-bold text-muted-foreground/80">{tier.level}</span>
                  )}
                </div>

                {/* Coin Reward */}
                <span className={cn(
                  "text-[9px] font-black tabular-nums leading-none mt-1",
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
                  "flex-1 h-12 sm:h-13 px-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-black flex flex-col items-center justify-center transition-all select-none shadow-sm",
                  (busy || isRevealed) && "opacity-50 cursor-not-allowed pointer-events-none",
                  selectedGuess === 'higher' && "ring-2 ring-white scale-[0.98]"
                )}
              >
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black tracking-wide">
                  <ArrowUp className="w-4 h-4 stroke-[3]" />
                  <span>PLUS FORTE</span>
                </div>
                <span className="text-[10px] sm:text-[11px] font-semibold text-emerald-100/90 leading-tight mt-0.5">
                  Rareté supérieure
                </span>
              </button>

              {/* Moins Forte ou Égale Button */}
              <button
                type="button"
                disabled={busy || isRevealed}
                onClick={() => handleGuess('lower_or_equal')}
                className={cn(
                  "flex-1 h-12 sm:h-13 px-3 rounded-2xl bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white font-black flex flex-col items-center justify-center transition-all select-none shadow-sm",
                  (busy || isRevealed) && "opacity-50 cursor-not-allowed pointer-events-none",
                  selectedGuess === 'lower_or_equal' && "ring-2 ring-white scale-[0.98]"
                )}
              >
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black tracking-wide">
                  <ArrowDown className="w-4 h-4 stroke-[3]" />
                  <span>MOINS FORTE</span>
                </div>
                <span className="text-[10px] sm:text-[11px] font-bold text-amber-300 leading-tight mt-0.5">
                  ≤ Ou égale (victoire !)
                </span>
              </button>
            </div>

            {/* Cash Out Button (Only if streak >= 1) - Exact style as Rejouer button */}
            {streak >= 1 && (
              <div className="w-full pt-0.5">
                <Button
                  disabled={busy || isFlipping}
                  onClick={handleCashOut}
                  className={cn(
                    "w-full h-11 sm:h-12 rounded-2xl bg-primary hover:bg-primary/90 active:scale-[0.98] text-primary-foreground font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-sm select-none",
                    (busy || isFlipping) && "opacity-50 cursor-not-allowed pointer-events-none"
                  )}
                >
                  <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-primary-foreground" />
                  <span>Sécuriser mon butin : <b className="text-primary-foreground ml-0.5 font-black">{loot.toLocaleString('fr-FR')}</b> pièces</span>
                  <ChallengeCoin className="h-4 w-4 drop-shadow-sm" />
                </Button>
              </div>
            )}

            {/* ── ODDS LIVE ── */}
            {run?.odds && !isRevealed && (
              <div className="w-full rounded-2xl bg-card border border-border p-3 flex flex-col gap-2">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground text-center">Probabilités en direct</p>
                <div className="flex gap-2">
                  {/* Plus Forte */}
                  <div className="flex-1 flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="flex items-center gap-1 text-emerald-400"><ArrowUp className="w-3 h-3 stroke-[3]"/>Plus forte</span>
                      <span className="text-emerald-300 font-black">{Math.round(run.odds.higher * 100)}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${Math.round(run.odds.higher * 100)}%` }}
                      />
                    </div>
                  </div>
                  {/* Moins forte */}
                  <div className="flex-1 flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="flex items-center gap-1 text-blue-400"><ArrowDown className="w-3 h-3 stroke-[3]"/>Moins / =</span>
                      <span className="text-blue-300 font-black">{Math.round(run.odds.lowerOrEqual * 100)}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-500 transition-all duration-500"
                        style={{ width: `${Math.round(run.odds.lowerOrEqual * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── UPCOMING REWARDS ── */}
            <div className="w-full rounded-2xl bg-card border border-border p-3 flex flex-col gap-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground text-center">Prochaines récompenses</p>
              <div className="grid grid-cols-5 gap-1">
                {TIERS.filter(t => t.level > streak && t.level <= Math.min(streak + 5, CHALLENGE_MAX_STREAK)).map((tier) => (
                  <div
                    key={tier.level}
                    className={cn(
                      "flex flex-col items-center gap-1 p-1.5 rounded-xl border text-center transition-all",
                      tier.level === streak + 1
                        ? "bg-amber-500/15 border-amber-500/50 shadow-[0_0_8px_rgba(245,158,11,0.2)]"
                        : "bg-secondary/30 border-border/40"
                    )}
                  >
                    <span className={cn(
                      "text-[9px] font-black uppercase",
                      tier.level === streak + 1 ? "text-amber-300" : "text-muted-foreground"
                    )}>P{tier.level}</span>
                    <span className={cn(
                      "text-[10px] font-black tabular-nums",
                      tier.level === streak + 1 ? "text-amber-200" : "text-foreground/70"
                    )}>
                      {tier.coins >= 1000 ? `${(tier.coins / 1000).toFixed(0)}k` : tier.coins}
                    </span>
                    <div className="flex flex-col items-center gap-0.5">
                      {tier.cardRarity && (
                        <span className={cn(
                          "text-[8px] font-bold px-1 py-0.5 rounded-md leading-none",
                          tier.cardRarity === 'legendary'
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-purple-500/20 text-purple-300"
                        )}>
                          {tier.cardRarity === 'legendary' ? '👑 Légen.' : '✨ Épique'}
                        </span>
                      )}
                      {tier.pack && (
                        <span className="text-[8px] font-bold px-1 py-0.5 rounded-md bg-blue-500/15 text-blue-300 leading-none flex items-center gap-0.5">
                          <Package className="w-2 h-2"/>Pack
                        </span>
                      )}
                      {tier.potion && (
                        <span className="text-[8px] font-bold px-1 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 leading-none flex items-center gap-0.5">
                          <Zap className="w-2 h-2"/>Potion
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          /* Result Card */
          <div className="p-4 rounded-2xl bg-card border border-border text-center space-y-2.5 w-full shadow-xl animate-in zoom-in-95">
            {gameOver ? (
              <>
                {streak >= 1 ? (
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-card border border-amber-500/30 text-center space-y-3 w-full shadow-2xl animate-in zoom-in-95">
                    {/* Header Seconde chance */}
                    <div className="flex items-center justify-center gap-1.5 text-amber-400 font-black text-base">
                      <Sparkles className="w-5 h-5 text-amber-400 fill-amber-400 animate-pulse" />
                      <span>Seconde Chance !</span>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      Ne perds pas ta série ! Reprends directement au <b className="text-foreground">Palier {streak}</b> ({loot.toLocaleString('fr-FR')} pièces en jeu).
                    </p>

                    {/* Options de reprise */}
                    <div className="flex flex-col gap-2 pt-1">
                      {/* Option 1 : Regarder une pub (Gratuit - 1 seule fois par partie) */}
                      {isAdAlreadyUsed ? (
                        <div className="w-full py-2.5 px-3 rounded-xl bg-secondary/50 border border-border text-muted-foreground text-xs flex items-center justify-center gap-1.5 font-bold">
                          <Check className="w-4 h-4 text-emerald-400 stroke-[3]" />
                          <span>Pub déjà utilisée pour cette partie (1 max)</span>
                        </div>
                      ) : (
                        <Button
                          size="lg"
                          disabled={busy || isReviving || isAdLoading}
                          onClick={handleAdRevive}
                          className="w-full h-12 bg-gradient-to-r from-emerald-600 via-green-600 to-emerald-600 hover:from-emerald-500 hover:to-green-500 text-white font-black text-sm rounded-xl shadow-lg border border-emerald-400/40 flex items-center justify-center gap-2"
                        >
                          {isReviving ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Play className="w-4 h-4 fill-white" />
                          )}
                          <span>Reprendre avec une Pub (Gratuit • 1 fois max)</span>
                        </Button>
                      )}

                      {/* Option 2 : 0,99 € (Illimité) */}
                      <Button
                        size="lg"
                        disabled={busy || isReviving}
                        onClick={handlePayRevive}
                        className="w-full h-12 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 hover:from-amber-400 hover:to-orange-400 text-white font-black text-sm rounded-xl shadow-lg border border-amber-400/40 flex items-center justify-center gap-2"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Reprendre pour 0,99 € (Illimité)</span>
                      </Button>

                      {/* Option 3 : Recommencer à zéro */}
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busy || isReviving}
                        onClick={handleReplay}
                        className="w-full text-muted-foreground hover:text-foreground text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 mt-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Recommencer à zéro (Palier 1)</span>
                      </Button>
                    </div>

                    <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground pt-1 font-semibold border-t border-border/50">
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
                ) : (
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
                        onClick={handleReplay}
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
                )}
              </>
            ) : (
              <>
                <div className="text-base font-black text-amber-400 flex items-center justify-center gap-1.5">
                  <Trophy className="w-5 h-5" />
                  <span>{gameWon ? `🎉 Victoire ultime (${CHALLENGE_MAX_STREAK}/${CHALLENGE_MAX_STREAK}) !` : '🎒 Butin sécurisé !'}</span>
                </div>

                <div className="flex items-center justify-center gap-1.5 text-sm text-foreground font-black">
                  <span>+{(claimedReward?.coins || loot).toLocaleString('fr-FR')}</span>
                  <ChallengeCoin className="h-4 w-4" />
                  <span className="text-muted-foreground font-normal">ajoutées à votre cagnotte</span>
                </div>

                {claimedReward?.cardRarity && (
                  <div className="pt-1">
                    {chosenJokerCard ? (
                      <div className="flex items-center gap-2 p-2 rounded-xl bg-purple-500/15 border border-purple-400/40 text-purple-200 text-xs font-bold">
                        <img src={chosenJokerCard.image_url} alt={chosenJokerCard.title} className="w-8 h-10 object-cover rounded-md border border-purple-400/50" />
                        <div className="flex flex-col text-left">
                          <span className="text-[10px] text-purple-400 uppercase">Joker {rarityLabelFr(claimedReward.cardRarity)} Choisi</span>
                          <span className="font-extrabold text-foreground">{chosenJokerCard.title}</span>
                        </div>
                      </div>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => {
                          setJokerRarity(claimedReward.cardRarity || 'epic');
                          setJokerOpen(true);
                        }}
                        className="w-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 hover:from-amber-400 hover:to-orange-400 text-black font-black text-xs h-10 rounded-xl shadow-lg flex items-center justify-center gap-1.5 animate-pulse"
                      >
                        <Crown className="w-4 h-4 fill-black" />
                        <span>👑 Choisir ma Carte {rarityLabelFr(claimedReward.cardRarity)} (Joker) !</span>
                      </Button>
                    )}
                  </div>
                )}

                {claimedReward && (claimedReward.potion || claimedReward.pack) && (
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

      {/* Joker Card Selector Dialog */}
      <CardSelectorDialog
        open={jokerOpen}
        onOpenChange={setJokerOpen}
        targetRarity={jokerRarity}
        title={`Joker Palier ${streak} : Choisissez votre Carte ${rarityLabelFr(jokerRarity)}`}
        onCardSelected={async (card) => {
          try {
            if (user?.id) {
              await supabase.from('user_cards').insert({ user_id: user.id, card_id: card.id });
            }
            saveCardObtainedAt(card.id);
            setChosenJokerCard(card);
            play('collectSuccess');
            toast.success(`🎉 Carte ${card.title} ajoutée à votre collection !`);
          } catch (e) {
            console.warn('Failed to insert user card', e);
          }
        }}
      />

      {/* Fake Ad Overlay for Web Testing */}
      {showFakeAd && (
        <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center">
          <div className="absolute top-4 right-4 flex items-center gap-2">
            {fakeAdCountdown <= 0 ? (
              <Button variant="ghost" size="icon" onClick={dismissFakeAd} className="text-white border border-white/30">
                <X className="w-5 h-5" />
              </Button>
            ) : (
              <span className="text-white/60 text-sm font-mono bg-white/10 rounded-full w-8 h-8 flex items-center justify-center">
                {fakeAdCountdown}
              </span>
            )}
          </div>
          <div className="border-2 border-dashed border-white/20 rounded-2xl p-12 flex flex-col items-center gap-4 max-w-sm mx-4">
            <Play className="w-16 h-16 text-primary" />
            <p className="text-white text-xl font-display text-center">Visionnage de la pub...</p>
            <p className="text-white/50 text-sm text-center">Votre série sera restaurée à la fin.</p>
            <div className="w-full bg-white/10 rounded-full h-2 mt-4">
              <div 
                className="bg-primary h-2 rounded-full transition-all duration-1000 ease-linear" 
                style={{ width: ((5 - fakeAdCountdown) / 5) * 100 + "%" }} 
              />
            </div>
          </div>
        </div>
      )}

      <ChallengeRewardDialog result={prize} onClose={() => setPrize(null)} />
    </section>
  );
};
