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

const MILESTONE_ICONS: Record<number, any> = {
  4: Zap,
  5: Package,
  6: Sparkles,
  7: Crown,
};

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
      /* fallback to new game */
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
    const t = setTimeout(() => nextRound(), 950);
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
      <div className="flex min-h-80 flex-col items-center justify-center gap-4 text-center p-8">
        {busy || game.isLoading ? (
          <div className="flex flex-col items-center gap-3">
            <Sparkles className="w-8 h-8 text-amber-400 animate-spin" />
            <p className="text-sm font-bold text-purple-200">Préparation de l'arène du Défi...</p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Le défi est momentanément indisponible.</p>
            <Button onClick={initGame} className="rounded-xl font-bold bg-purple-600 hover:bg-purple-500">
              <RotateCcw className="w-4 h-4 mr-2" /> Réessayer
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <section className="w-full max-w-xl mx-auto space-y-5 select-none" aria-label="Le Défi Plus ou Moins">
      {/* 1. LADDER PROGRESSION TRACK (7 PALIERS CYBER-ARCADE) */}
      <div className="relative p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-slate-950/90 via-purple-950/40 to-slate-950/90 border border-purple-500/25 shadow-[0_4px_25px_rgba(0,0,0,0.5)] backdrop-blur-xl">
        <div className="flex items-center justify-between mb-3 px-1 text-xs">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-200 font-extrabold text-[11px]">
              <Flame className="w-3.5 h-3.5 text-orange-400 fill-orange-400 animate-pulse" />
              <span>Série : <b className="text-white text-xs">{streak}/7</b></span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
            <Trophy className="w-4 h-4 text-amber-400 drop-shadow-[0_0_6px_#fbbf24]" />
            <span>Jackpot : <b>{TIERS[TIERS.length - 1]?.coins.toLocaleString('fr-FR')}</b></span>
            <ChallengeCoin className="h-4 w-4" />
          </div>
        </div>

        {/* The 7 Nodes */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {TIERS.map((tier) => {
            const isCompleted = streak >= tier.level;
            const isCurrent = streak + 1 === tier.level;
            const MilestoneIcon = MILESTONE_ICONS[tier.level];

            return (
              <div
                key={tier.level}
                className={cn(
                  "relative flex flex-col items-center justify-between py-1.5 px-1 rounded-xl border text-center transition-all duration-300",
                  isCompleted && "bg-gradient-to-b from-emerald-500/20 to-emerald-950/40 border-emerald-500/60 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.3)]",
                  isCurrent && "bg-gradient-to-b from-amber-500/25 to-purple-950/60 border-amber-400 text-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.45)] scale-[1.04] ring-1 ring-amber-400/50",
                  !isCompleted && !isCurrent && "bg-slate-900/60 border-white/5 text-muted-foreground/50 opacity-70"
                )}
              >
                {/* Step badge */}
                <span className={cn(
                  "text-[9px] font-black uppercase tracking-wider",
                  isCompleted ? "text-emerald-400" : isCurrent ? "text-amber-300" : "text-muted-foreground"
                )}>
                  P{tier.level}
                </span>

                {/* Center Icon or Coin */}
                <div className="my-1 flex items-center justify-center">
                  {isCompleted ? (
                    <Check className="w-4 h-4 text-emerald-400 stroke-[3]" />
                  ) : MilestoneIcon ? (
                    <MilestoneIcon className={cn("w-3.5 h-3.5", isCurrent ? "text-amber-300 animate-bounce" : "text-purple-400")} />
                  ) : (
                    <ChallengeCoin className="h-3.5 w-3.5" />
                  )}
                </div>

                {/* Coin value */}
                <span className={cn(
                  "text-[10px] font-black tabular-nums leading-tight",
                  isCompleted ? "text-emerald-300" : isCurrent ? "text-amber-200 font-extrabold" : "text-muted-foreground"
                )}>
                  {tier.coins >= 1000 ? `${(tier.coins / 1000).toFixed(1)}k` : tier.coins}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. THE CARD ARENA (TABLE DE JEU DE CARTES) */}
      <div className={cn(
        "relative rounded-3xl p-4 sm:p-6 bg-gradient-to-b from-slate-950/90 via-purple-950/20 to-slate-950/95 border border-purple-500/30 shadow-[0_10px_40px_rgba(0,0,0,0.7)] backdrop-blur-2xl transition-all duration-300",
        lastGuessResult === 'win' && "ring-2 ring-emerald-500/60 shadow-[0_0_35px_rgba(16,185,129,0.3)]",
        lastGuessResult === 'lose' && "ring-2 ring-destructive/60 shadow-[0_0_35px_rgba(239,68,68,0.3)]"
      )}>
        {/* Arena Grid: Left Card + VS Emblem + Right Card */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
          {/* LEFT: Current Card */}
          <div className="flex flex-col items-center gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              Carte Actuelle
            </span>

            <div className="w-full aspect-[2.8/4.1] max-w-[210px] rounded-2xl overflow-hidden shadow-2xl border-2 transition-all duration-300 hover:scale-[1.02]">
              <ChallengeCardFace card={currentCard} />
            </div>
          </div>

          {/* CENTER: Floating VS Emblem */}
          <div className="flex flex-col items-center justify-center gap-2">
            <div className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-purple-600 via-indigo-600 to-amber-500 p-[2px] shadow-[0_0_20px_rgba(168,85,247,0.5)]">
              <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center">
                <span className="font-display font-black text-xs sm:text-sm bg-gradient-to-r from-amber-300 to-yellow-400 bg-clip-text text-transparent">
                  VS
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT: Next Card (Mystery or Revealed) */}
          <div className="flex flex-col items-center gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-purple-300 flex items-center gap-1">
              {nextCard ? 'Révélée' : 'Prochaine Carte'}
            </span>

            <div className="w-full aspect-[2.8/4.1] max-w-[210px] rounded-2xl overflow-hidden shadow-2xl transition-all duration-300">
              <ChallengeFlipCard 
                key={round} 
                card={nextCard || currentCard} 
                revealed={isRevealed} 
                onComplete={finishFlip} 
              />
            </div>
          </div>
        </div>

        {/* Status text */}
        <div className="mt-5 text-center min-h-[32px] flex items-center justify-center">
          {busy && selectedGuess ? (
            <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5 animate-pulse">
              <Sparkles className="w-3.5 h-3.5" />
              Pari : {selectedGuess === 'higher' ? 'PLUS FORTE' : 'MOINS FORTE / ÉGALE'}...
            </span>
          ) : isFlipping ? (
            <span className="text-xs font-bold text-purple-300 animate-pulse">
              Révélation de la carte...
            </span>
          ) : lastGuessResult === 'win' ? (
            <span className="text-xs sm:text-sm font-black text-emerald-400 flex items-center gap-1.5 animate-in zoom-in-95">
              <Check className="w-4 h-4 stroke-[3]" /> Bien vu ! Étape {streak} franchie !
            </span>
          ) : lastGuessResult === 'lose' && nextCard ? (
            <span className="text-xs sm:text-sm font-black text-destructive flex items-center gap-1.5 animate-in zoom-in-95">
              <X className="w-4 h-4 stroke-[3]" />
              {getRarityLabel(nextCard)} · {rarityValue(nextCard) === rarityValue(currentCard) ? 'Rareté identique' : rarityValue(nextCard) > rarityValue(currentCard) ? 'Elle était plus forte' : 'Elle était moins forte'}
            </span>
          ) : (
            <span className="text-xs sm:text-sm font-extrabold text-slate-300">
              La prochaine carte sera-t-elle plus rare ?
            </span>
          )}
        </div>

        {/* 3. ACTION BUTTONS (CHOIX ARCADE) */}
        {!finished && (
          <div className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 max-w-md mx-auto">
              {/* Higher Button */}
              <button
                type="button"
                disabled={busy || isRevealed}
                onClick={() => handleGuess('higher')}
                className={cn(
                  "relative h-16 sm:h-18 px-4 rounded-2xl font-black transition-all duration-200 flex items-center justify-center gap-3 text-white border-2 shadow-lg active:scale-95 group",
                  "bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-400 border-emerald-400/50 shadow-[0_6px_25px_rgba(16,185,129,0.35)]",
                  (busy || isRevealed) && "opacity-60 cursor-not-allowed",
                  selectedGuess === 'higher' && "ring-2 ring-white scale-98"
                )}
              >
                <div className="w-9 h-9 rounded-xl bg-black/25 flex items-center justify-center border border-white/20 group-hover:scale-110 transition-transform">
                  <ArrowUp className="w-5 h-5 stroke-[3] text-emerald-200" />
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-xs sm:text-sm tracking-wide">PLUS FORTE</span>
                  <span className="text-[10px] text-emerald-200 font-semibold opacity-85">Rareté supérieure</span>
                </div>
              </button>

              {/* Lower / Equal Button */}
              <button
                type="button"
                disabled={busy || isRevealed}
                onClick={() => handleGuess('lower_or_equal')}
                className={cn(
                  "relative h-16 sm:h-18 px-4 rounded-2xl font-black transition-all duration-200 flex items-center justify-center gap-3 text-white border-2 shadow-lg active:scale-95 group",
                  "bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-indigo-500 border-blue-400/50 shadow-[0_6px_25px_rgba(59,130,246,0.35)]",
                  (busy || isRevealed) && "opacity-60 cursor-not-allowed",
                  selectedGuess === 'lower_or_equal' && "ring-2 ring-white scale-98"
                )}
              >
                <div className="w-9 h-9 rounded-xl bg-black/25 flex items-center justify-center border border-white/20 group-hover:scale-110 transition-transform">
                  <ArrowDown className="w-5 h-5 stroke-[3] text-blue-200" />
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-xs sm:text-sm tracking-wide">MOINS FORTE</span>
                  <span className="text-[10px] text-blue-200 font-semibold opacity-85">Ou identique</span>
                </div>
              </button>
            </div>

            {/* CASH OUT BUTTON (SÉCURISER MON BUTIN) */}
            {streak >= 1 && (
              <div className="pt-1 flex justify-center animate-in fade-in zoom-in-95">
                <button
                  type="button"
                  disabled={busy || isFlipping}
                  onClick={handleCashOut}
                  className={cn(
                    "w-full max-w-md h-12 rounded-xl flex items-center justify-center gap-2 font-black text-xs sm:text-sm transition-all duration-200 active:scale-95 border",
                    "bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-amber-500/20 border-amber-500/60 hover:border-amber-400 hover:bg-amber-500/30 text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.25)]",
                    (busy || isFlipping) && "opacity-60 cursor-not-allowed"
                  )}
                >
                  <ShieldCheck className="w-4 h-4 text-amber-400 animate-pulse" />
                  <span>Sécuriser mon butin actuel : <b className="text-white ml-1 font-extrabold">{loot.toLocaleString('fr-FR')}</b></span>
                  <ChallengeCoin className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* 4. RESULT BANNER (VICTOIRE / DÉFAITE / ENCAISSEMENT) */}
        {finished && (
          <div className="mt-6 p-5 sm:p-6 rounded-2xl bg-slate-950/95 border border-white/15 text-center animate-in zoom-in-95 shadow-2xl">
            {gameOver ? (
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-full bg-destructive/20 border border-destructive/40 flex items-center justify-center mx-auto text-destructive shadow-[0_0_20px_rgba(239,68,68,0.3)]">
                  <X className="w-6 h-6 stroke-[3]" />
                </div>
                <div>
                  <h3 className="text-xl sm:text-2xl font-display font-black text-white">
                    La série s'arrête ici !
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                    Le butin de cette série a été perdu. Mais l'accès est illimité : retente ta chance !
                  </p>
                </div>

                <div className="flex flex-col items-center gap-3 pt-2">
                  <Button
                    size="lg"
                    disabled={busy}
                    onClick={initGame}
                    className="w-full max-w-sm h-12 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-sm rounded-xl shadow-[0_0_25px_rgba(168,85,247,0.45)] transition-all active:scale-95 flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" /> Rejouer (Accès Illimité)
                  </Button>

                  <div className="flex items-center justify-center gap-4">
                    <button
                      type="button"
                      onClick={onMarket}
                      className="text-xs text-purple-300/80 hover:text-white transition-colors flex items-center gap-1 py-1 px-2"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" /> Aller au Marché
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate('/packs')}
                      className="text-xs text-muted-foreground/70 hover:text-white transition-colors py-1 px-2"
                    >
                      Quitter le défi
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-full bg-amber-500/20 border border-amber-500/50 flex items-center justify-center mx-auto text-amber-300 shadow-[0_0_25px_rgba(245,158,11,0.4)] animate-bounce">
                  <Trophy className="w-7 h-7" />
                </div>

                <div>
                  <h3 className="text-xl sm:text-2xl font-display font-black bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 bg-clip-text text-transparent">
                    {gameWon ? '🎉 JACKPOT ULTIME (7/7) !' : '🎒 BUTIN ENCAISSÉ !'}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Récompenses transférées avec succès dans votre Inventaire & Profil :
                  </p>
                </div>

                {claimedReward && (
                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 inline-block">
                    <div className="flex items-center justify-center gap-2 text-2xl font-black text-amber-300 tabular-nums">
                      <span>+{claimedReward.coins.toLocaleString('fr-FR')}</span>
                      <ChallengeCoin className="h-6 w-6" />
                    </div>

                    <div className="flex flex-wrap justify-center gap-2 mt-2 text-xs">
                      {claimedReward.potion && (
                        <span className="px-2 py-0.5 rounded-md bg-purple-500/20 border border-purple-500/40 text-purple-200 font-bold flex items-center gap-1">
                          <Zap className="w-3 h-3 text-cyan-300" /> {claimedReward.potion.name}
                        </span>
                      )}
                      {claimedReward.pack && (
                        <span className="px-2 py-0.5 rounded-md bg-blue-500/20 border border-blue-500/40 text-blue-200 font-bold flex items-center gap-1">
                          <Package className="w-3 h-3 text-blue-300" /> {claimedReward.pack.name}
                        </span>
                      )}
                      {claimedReward.cardRarity && (
                        <span className="px-2 py-0.5 rounded-md bg-yellow-500/20 border border-yellow-500/40 text-yellow-200 font-bold flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-yellow-300" /> Carte {claimedReward.cardRarity === 'epic' ? 'Épique' : 'Légendaire'}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <Button
                    size="lg"
                    onClick={initGame}
                    className="w-full sm:w-auto h-11 px-6 rounded-xl font-black bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" /> Lancer une nouvelle série
                  </Button>

                  <Button
                    size="lg"
                    variant="outline"
                    onClick={onMarket}
                    className="w-full sm:w-auto h-11 px-6 rounded-xl font-bold border-amber-500/50 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300"
                  >
                    <ShoppingBag className="w-4 h-4 mr-2" /> Dépenser au Marché
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <ChallengeRewardDialog result={prize} onClose={() => setPrize(null)} />
    </section>
  );
};
