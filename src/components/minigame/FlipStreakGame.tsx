import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAllCards, saveCardObtainedAt } from '@/hooks/useCards';
import { useMinigame } from '@/hooks/useMinigame';
import { useInventory } from '@/hooks/useInventory';
import { useSfx } from '@/hooks/useSfx';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { GameCard, RARITY_CONFIG } from '@/types/card';
import { isChristmasRarity, cardDisplayColor } from '@/lib/boosterAppearance';
import { Button } from '@/components/ui/button';
import { Flame, ArrowUp, ArrowDown, ShieldCheck, Sparkles, Trophy, RotateCcw, Coins, Package, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import cardBackImage from '@/assets/card-back.png';
import { PackType } from '@/types/pack';

export interface TierReward {
  level: number;
  label: string;
  coins: number;
  potion?: {
    type: 'boost_luck' | 'boost_pack';
    multiplier?: number;
    bonus?: number;
    name: string;
    description: string;
  };
  pack?: {
    type: PackType;
    name: string;
    cardCount: number;
  };
  cardRarity?: 'epic' | 'legendary';
}

export const TIERS: TierReward[] = [
  { level: 1, label: 'Échauffement (1)', coins: 15 },
  { level: 2, label: 'Série x2', coins: 40 },
  { level: 3, label: 'Série x3', coins: 100 },
  {
    level: 4,
    label: 'Série x4',
    coins: 250,
    potion: {
      type: 'boost_luck',
      multiplier: 1.35,
      name: 'Grande Potion de Chance (+35%)',
      description: '+35% de chance de rareté supérieure',
    },
  },
  {
    level: 5,
    label: 'Série x5',
    coins: 600,
    pack: {
      type: 'lucky',
      name: 'Booster Chanceux',
      cardCount: 4,
    },
  },
  {
    level: 6,
    label: 'Série x6',
    coins: 1400,
    cardRarity: 'epic',
  },
  {
    level: 7,
    label: '👑 JACKPOT ULTIME',
    coins: 3500,
    pack: {
      type: 'ultra',
      name: 'Pack Ultra',
      cardCount: 5,
    },
    cardRarity: 'legendary',
  },
];

const getRarityValue = (card: GameCard): number => {
  if (isChristmasRarity(card.custom_rarity) || card.custom_rarity) return 5;
  switch (card.rarity) {
    case 'legendary': return 4;
    case 'epic': return 3;
    case 'rare': return 2;
    case 'common':
    default: return 1;
  }
};

const getRarityLabel = (card: GameCard): string => {
  if (isChristmasRarity(card.custom_rarity)) return 'Noël';
  if (card.custom_rarity) return card.custom_rarity;
  switch (card.rarity) {
    case 'legendary': return 'Légendaire';
    case 'epic': return 'Épique';
    case 'rare': return 'Rare';
    case 'common':
    default: return 'Commune';
  }
};

export const FlipStreakGame = () => {
  const { data: allCards = [] } = useAllCards();
  const { addCoins } = useMinigame();
  const { addPack, addPotion } = useInventory();
  const { play } = useSfx();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [currentCard, setCurrentCard] = useState<GameCard | null>(null);
  const [nextCard, setNextCard] = useState<GameCard | null>(null);
  const [streak, setStreak] = useState<number>(0);
  const [isFlipping, setIsFlipping] = useState<boolean>(false);
  const [isRevealed, setIsRevealed] = useState<boolean>(false);
  const [lastGuessResult, setLastGuessResult] = useState<'win' | 'lose' | null>(null);
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [gameWon, setGameWon] = useState<boolean>(false);
  const [cashedOut, setCashedOut] = useState<boolean>(false);
  const [claimedReward, setClaimedReward] = useState<TierReward | null>(null);

  // Pick random card from pool
  const getRandomCard = useCallback((): GameCard | null => {
    if (!allCards || allCards.length === 0) return null;
    return allCards[Math.floor(Math.random() * allCards.length)];
  }, [allCards]);

  // Start new game
  const initGame = useCallback(() => {
    if (!allCards || allCards.length === 0) return;
    const first = getRandomCard();
    const second = getRandomCard();
    setCurrentCard(first);
    setNextCard(second);
    setStreak(0);
    setIsFlipping(false);
    setIsRevealed(false);
    setLastGuessResult(null);
    setGameOver(false);
    setGameWon(false);
    setCashedOut(false);
    setClaimedReward(null);
  }, [allCards, getRandomCard]);

  // Init on mount or cards loaded
  useEffect(() => {
    if (allCards.length > 0 && !currentCard) {
      initGame();
    }
  }, [allCards, currentCard, initGame]);

  // Award rewards of given tier
  const awardTierRewards = useCallback(async (tier: TierReward, bonusCard?: GameCard | null) => {
    // 1. Coins
    if (tier.coins > 0) {
      addCoins(tier.coins);
    }

    // 2. Potions
    if (tier.potion) {
      addPotion({
        type: tier.potion.type,
        name: tier.potion.name,
        description: tier.potion.description,
        config: {
          multiplier: tier.potion.multiplier,
          bonus: tier.potion.bonus,
        },
      }, 1);
    }

    // 3. Packs
    if (tier.pack) {
      addPack({
        packId: `streak_${tier.pack.type}_${Date.now()}`,
        packType: tier.pack.type,
        name: tier.pack.name,
        cardCount: tier.pack.cardCount,
        cards: [],
      });
    }

    // 4. Cards
    if (tier.cardRarity) {
      let cardToAward = bonusCard;
      if (!cardToAward || (tier.cardRarity === 'epic' && cardToAward.rarity !== 'epic')) {
        const pool = allCards.filter(c => c.rarity === tier.cardRarity);
        if (pool.length > 0) {
          cardToAward = pool[Math.floor(Math.random() * pool.length)];
        }
      }

      if (cardToAward) {
        const nowIso = new Date().toISOString();
        saveCardObtainedAt(user?.id, cardToAward.id, nowIso);
        if (user?.id) {
          try {
            await supabase.from('user_cards').insert({
              user_id: user.id,
              card_id: cardToAward.id,
              obtained_at: nowIso,
            });
          } catch (e) {
            console.warn('user_cards insert error in streak game:', e);
          }
        }
      }
    }
  }, [addCoins, addPotion, addPack, allCards, user?.id]);

  // Player guesses: 'higher' or 'lower_or_equal'
  const handleGuess = useCallback(async (guess: 'higher' | 'lower_or_equal') => {
    if (isFlipping || gameOver || gameWon || cashedOut || !currentCard || !nextCard) return;

    setIsFlipping(true);
    play('cardFlip');

    const curVal = getRarityValue(currentCard);
    const nextVal = getRarityValue(nextCard);

    const isSuccess = guess === 'higher' ? nextVal > curVal : nextVal <= curVal;

    // Small delay to simulate card flipping
    await new Promise(r => setTimeout(r, 600));
    setIsRevealed(true);

    if (isSuccess) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setLastGuessResult('win');

      if (nextStreak >= 7) {
        // JACKPOT !
        play('legendaryReveal');
        setGameWon(true);
        const ultimateTier = TIERS[6];
        setClaimedReward(ultimateTier);
        await awardTierRewards(ultimateTier, nextCard);
        toast.success('👑 JACKPOT ULTIME DÉCROCHÉ ! 👑');
      } else {
        play('collectSuccess');
        toast.success(`Bonne intuition ! Palier ${nextStreak} atteint !`);
        // Prepare next round card
        setTimeout(() => {
          setCurrentCard(nextCard);
          setNextCard(getRandomCard());
          setIsRevealed(false);
          setIsFlipping(false);
        }, 1200);
      }
    } else {
      play('streakLost');
      setLastGuessResult('lose');
      setGameOver(true);
      setIsFlipping(false);
    }
  }, [isFlipping, gameOver, gameWon, cashedOut, currentCard, nextCard, streak, play, getRandomCard, awardTierRewards]);

  // Cash out current loot
  const handleCashOut = useCallback(async () => {
    if (streak < 1 || gameOver || gameWon || cashedOut) return;

    const currentTier = TIERS.find(t => t.level === streak) || TIERS[streak - 1];
    setCashedOut(true);
    setClaimedReward(currentTier);
    play('collectSuccess');

    await awardTierRewards(currentTier, currentCard);
    toast.success(`Butin sécurisé ! Récompenses du Palier ${streak} récupérées !`);
  }, [streak, gameOver, gameWon, cashedOut, awardTierRewards, currentCard, play]);

  // Current reward at current streak
  const currentTier = useMemo(() => {
    return TIERS.find(t => t.level === streak) || TIERS[0];
  }, [streak]);

  if (!currentCard || !nextCard) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <Sparkles className="w-8 h-8 text-amber-400 animate-spin mb-4" />
        <p className="text-muted-foreground text-sm">Préparation des cartes du Défi...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-xl mx-auto space-y-6">
      {/* Barre des Paliers (Ladder) */}
      <div className="p-3 rounded-2xl bg-slate-900/80 border border-purple-500/30 backdrop-blur-md">
        <div className="flex items-center justify-between mb-2 px-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
            <Flame className="w-4 h-4 text-orange-500 fill-orange-500" />
            <span>Série en cours : <span className="text-white text-sm">{streak} / 7</span></span>
          </div>
          {streak >= 2 && !gameOver && !gameWon && !cashedOut && (
            <span className="text-[11px] text-emerald-400 font-semibold animate-pulse">
              Gain actuel : +{currentTier.coins} pièces
            </span>
          )}
        </div>

        {/* 7 Tiers Progress Steps */}
        <div className="grid grid-cols-7 gap-1">
          {TIERS.map((tier) => {
            const isCompleted = streak >= tier.level;
            const isCurrent = streak + 1 === tier.level;

            return (
              <div
                key={tier.level}
                className={cn(
                  "flex flex-col items-center justify-center py-1.5 px-1 rounded-lg border text-center transition-all",
                  isCompleted && "bg-amber-500/20 border-amber-500/60 text-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.3)]",
                  isCurrent && !gameOver && "bg-purple-600/30 border-purple-400 text-purple-200 animate-pulse scale-105",
                  !isCompleted && !isCurrent && "bg-black/30 border-white/5 text-muted-foreground/60"
                )}
              >
                <span className="text-[10px] font-bold">#{tier.level}</span>
                <span className="text-[9px] truncate max-w-full font-mono">
                  {tier.level === 7 ? '👑 JACKPOT' : tier.coins > 0 ? `${tier.coins}p` : 'Start'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Arène de Cartes (Duel Higher / Lower) */}
      <div className="relative rounded-3xl p-6 bg-gradient-to-b from-slate-900/90 via-purple-950/40 to-slate-950/90 border border-purple-500/30 shadow-2xl overflow-hidden text-center">
        {/* Glow backdrop */}
        <div className="absolute inset-0 bg-radial from-purple-500/10 via-transparent to-transparent pointer-events-none" />

        <div className="flex items-center justify-center gap-4 sm:gap-8 my-2">
          {/* Active Card */}
          <div className="flex flex-col items-center space-y-2">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Carte Actuelle
            </span>
            <div 
              className="relative w-36 sm:w-44 aspect-[2.5/3.5] rounded-2xl border-2 p-2 bg-slate-950 shadow-xl flex flex-col justify-between overflow-hidden"
              style={{ borderColor: cardDisplayColor(currentCard) }}
            >
              <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-black/40">
                <img
                  src={currentCard.image_url}
                  alt={currentCard.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-0.5 mt-1">
                <p className="text-xs font-bold text-white truncate">{currentCard.title}</p>
                <span 
                  className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase"
                  style={{
                    backgroundColor: `${cardDisplayColor(currentCard)}25`,
                    color: cardDisplayColor(currentCard),
                    border: `1px solid ${cardDisplayColor(currentCard)}60`,
                  }}
                >
                  {getRarityLabel(currentCard)} ({getRarityValue(currentCard)}/5)
                </span>
              </div>
            </div>
          </div>

          {/* VS / Comparison Arrow */}
          <div className="flex flex-col items-center justify-center">
            <div className="w-8 h-8 rounded-full bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-xs font-bold text-purple-300">
              VS
            </div>
          </div>

          {/* Next Card (Face down or revealed) */}
          <div className="flex flex-col items-center space-y-2">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Prochaine Carte
            </span>
            <div
              className={cn(
                "relative w-36 sm:w-44 aspect-[2.5/3.5] rounded-2xl border-2 p-2 bg-slate-950 shadow-xl flex flex-col justify-between overflow-hidden transition-all duration-500",
                isFlipping && "scale-105 rotate-3",
                isRevealed ? "" : "border-purple-500/40"
              )}
              style={isRevealed ? { borderColor: cardDisplayColor(nextCard) } : undefined}
            >
              {isRevealed ? (
                <>
                  <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-black/40">
                    <img
                      src={nextCard.image_url}
                      alt={nextCard.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-0.5 mt-1">
                    <p className="text-xs font-bold text-white truncate">{nextCard.title}</p>
                    <span 
                      className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase"
                      style={{
                        backgroundColor: `${cardDisplayColor(nextCard)}25`,
                        color: cardDisplayColor(nextCard),
                        border: `1px solid ${cardDisplayColor(nextCard)}60`,
                      }}
                    >
                      {getRarityLabel(nextCard)} ({getRarityValue(nextCard)}/5)
                    </span>
                  </div>
                </>
              ) : (
                <div className="relative w-full h-full flex flex-col items-center justify-center rounded-xl bg-gradient-to-br from-purple-950 to-slate-900 border border-purple-500/30 p-3">
                  <img
                    src={cardBackImage}
                    alt="Dos de carte"
                    className="max-h-24 object-contain opacity-80 animate-pulse"
                  />
                  <span className="text-[11px] font-bold text-purple-300 mt-2">Mystère ?</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* State Banners */}
        {gameOver && (
          <div className="mt-6 p-5 rounded-2xl bg-destructive/15 border border-destructive/30 text-center animate-in fade-in">
            <p className="text-sm font-bold text-red-400">
              Aïe ! Série rompue !
            </p>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              La carte était {getRarityLabel(nextCard)} ({getRarityValue(nextCard)}/5). Le butin non encaissé a été perdu.
            </p>

            <div className="flex flex-col items-center gap-2.5 mt-4">
              <Button
                onClick={initGame}
                className="w-full max-w-xs h-11 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-[0_0_20px_rgba(147,51,234,0.3)] transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" /> Rejouer (Accès Illimité)
              </Button>

              <button
                type="button"
                onClick={() => navigate('/')}
                className="text-xs text-muted-foreground/75 hover:text-white transition-colors py-1 px-3"
              >
                Quitter le défi
              </button>
            </div>
          </div>
        )}

        {(gameWon || cashedOut) && claimedReward && (
          <div className="mt-6 p-5 rounded-2xl bg-gradient-to-r from-amber-950/80 via-emerald-950/80 to-slate-900/80 border border-amber-500/50 text-center animate-in zoom-in-95">
            <Trophy className="w-8 h-8 text-amber-400 mx-auto mb-1 animate-bounce" />
            <h3 className="text-base font-black text-amber-300">
              {gameWon ? '🎉 JACKPOT REMPORTÉ !' : '🎒 BUTIN ENCAISSÉ !'}
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Récompenses transférées avec succès dans votre Inventaire & Profil :
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
              {claimedReward.coins > 0 && (
                <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold">
                  <Coins className="w-3.5 h-3.5" /> +{claimedReward.coins} Pièces
                </span>
              )}
              {claimedReward.potion && (
                <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-bold">
                  <Zap className="w-3.5 h-3.5" /> {claimedReward.potion.name}
                </span>
              )}
              {claimedReward.pack && (
                <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-purple-500/20 border border-purple-500/40 text-purple-300 font-bold">
                  <Package className="w-3.5 h-3.5" /> {claimedReward.pack.name}
                </span>
              )}
              {claimedReward.cardRarity && (
                <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-yellow-500/20 border border-yellow-500/40 text-yellow-300 font-bold">
                  <Sparkles className="w-3.5 h-3.5" /> Carte {claimedReward.cardRarity === 'legendary' ? 'Légendaire' : 'Épique'}
                </span>
              )}
            </div>
            <Button
              onClick={initGame}
              className="mt-4 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-black font-bold rounded-xl"
            >
              <RotateCcw className="w-4 h-4 mr-1.5" /> Lancer une nouvelle série
            </Button>
          </div>
        )}

        {/* Action Controls */}
        {!gameOver && !gameWon && !cashedOut && (
          <div className="mt-6 space-y-3">
            <p className="text-xs text-muted-foreground">
              La prochaine carte sera-t-elle plus forte ou plus faible / égale ?
            </p>

            <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
              <Button
                size="lg"
                disabled={isFlipping}
                onClick={() => handleGuess('higher')}
                className="h-14 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all"
              >
                <ArrowUp className="w-5 h-5 stroke-[3]" />
                <span>Plus Forte</span>
              </Button>

              <Button
                size="lg"
                disabled={isFlipping}
                onClick={() => handleGuess('lower_or_equal')}
                className="h-14 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all"
              >
                <ArrowDown className="w-5 h-5 stroke-[3]" />
                <span>Plus Faible / Égale</span>
              </Button>
            </div>

            {/* Cash Out Button */}
            {streak >= 1 && (
              <div className="pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCashOut}
                  disabled={isFlipping}
                  className="rounded-xl border-amber-500/50 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 font-bold px-4 py-2"
                >
                  <ShieldCheck className="w-4 h-4 mr-1.5 text-amber-400" />
                  Sécuriser mon butin ({currentTier.coins} pièces)
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
