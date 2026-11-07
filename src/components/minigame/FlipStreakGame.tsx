import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAllCards, saveCardObtainedAt } from '@/hooks/useCards';
import { useMinigame } from '@/hooks/useMinigame';
import { useInventory } from '@/hooks/useInventory';
import { useSfx } from '@/hooks/useSfx';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { GameCard } from '@/types/card';
import { rarityLabel as getRarityLabel, winsRarityGuess, RarityGuess } from '@/lib/minigameRules';
import { CardTableScene } from './CardTableScene';
import { Button } from '@/components/ui/button';
import { ArrowUp, ArrowDown, ShieldCheck, Sparkles, Trophy, RotateCcw, Coins, Package, Zap, Check, X, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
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

export const FlipStreakGame = ({ onMarket }: { onMarket: () => void }) => {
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
  const [round, setRound] = useState(0);
  const pendingGuess = useRef<RarityGuess | null>(null);
  const actionLock = useRef(false);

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
    actionLock.current = false;
    pendingGuess.current = null;
    setRound(r => r + 1);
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

  const handleGuess = useCallback((guess: RarityGuess) => {
    if (actionLock.current || isFlipping || isRevealed || gameOver || gameWon || cashedOut || !currentCard || !nextCard) return;
    actionLock.current = true;
    pendingGuess.current = guess;
    setIsFlipping(true);
    setIsRevealed(true);
    play('cardFlip');
  }, [isFlipping, isRevealed, gameOver, gameWon, cashedOut, currentCard, nextCard, play]);

  const finishFlip = useCallback(() => {
    const guess = pendingGuess.current;
    if (!guess || !currentCard || !nextCard) return;
    pendingGuess.current = null;
    setIsFlipping(false);
    if (winsRarityGuess(currentCard, nextCard, guess)) {
      const level = streak + 1;
      setStreak(level);
      setLastGuessResult('win');
      play(level === 7 ? 'legendaryReveal' : 'collectSuccess');
      if (level === 7) {
        setGameWon(true);
        setClaimedReward(TIERS[6]);
        void awardTierRewards(TIERS[6], nextCard);
      }
    } else {
      setLastGuessResult('lose');
      setGameOver(true);
      play('streakLost');
    }
    actionLock.current = false;
  }, [currentCard, nextCard, streak, play, awardTierRewards]);

  const nextRound = () => {
    if (actionLock.current || isFlipping || !nextCard) return;
    setCurrentCard(nextCard);
    setNextCard(getRandomCard());
    setIsRevealed(false);
    setLastGuessResult(null);
    setRound(r => r + 1);
  };

  // Cash out current loot
  const handleCashOut = useCallback(async () => {
    if (actionLock.current || isFlipping || streak < 1 || gameOver || gameWon || cashedOut) return;
    actionLock.current = true;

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

  const finished = gameOver || gameWon || cashedOut;
  const loot = streak > 0 ? currentTier.coins : 0;

  if (!currentCard || !nextCard) return (
    <div className="flex h-96 items-center justify-center gap-3 text-muted-foreground">
      <Sparkles className="h-5 w-5 animate-pulse" /> Préparation des cartes…
    </div>
  );

  return (
    <section className="challenge-game" aria-label="Le Défi Plus ou Moins">
      <header className="flex items-end justify-between gap-4 pb-5">
        <div><p className="challenge-eyebrow">LE DÉFI</p><h1 className="font-display text-3xl sm:text-4xl">Plus ou moins</h1></div>
        <div className="text-right"><p className="text-xs text-muted-foreground">Série</p><p className="font-display text-2xl">{streak}<span className="text-sm text-muted-foreground"> / 7</span></p></div>
      </header>
      <ol className="challenge-ladder" aria-label="Paliers de récompense">
        {TIERS.map(tier => <li key={tier.level} className={cn('challenge-step', streak >= tier.level && 'is-complete', streak + 1 === tier.level && !finished && 'is-next')}>
          <span className="challenge-step-dot">{streak >= tier.level ? <Check className="h-3 w-3" /> : tier.level === 7 ? <Trophy className="h-3 w-3" /> : tier.level}</span>
          <span className="tabular-nums">{tier.coins.toLocaleString('fr-FR')}</span>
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
        <CardTableScene card={nextCard} revealed={isRevealed} round={round} onComplete={finishFlip} />
        <div className="challenge-table-caption" aria-live="polite">
          {isFlipping ? 'Révélation…' : lastGuessResult === 'win' ? <span className="text-success flex items-center justify-center gap-2"><Check className="h-4 w-4" /> Bien joué · {getRarityLabel(nextCard)}</span> : lastGuessResult === 'lose' ? <span className="text-destructive">{getRarityLabel(nextCard)} · Série terminée</span> : 'Plus rare ou moins rare que la précédente ?'}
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
          <Button size="lg" onClick={initGame} className="w-full max-w-sm mt-4"><RotateCcw />Rejouer</Button>
          <div className="flex justify-center gap-3 mt-2">
            {!gameOver && <Button variant="ghost" onClick={onMarket}><Package />Marché</Button>}
            <Button variant="ghost" onClick={() => navigate('/packs')}>Quitter</Button>
          </div>
        </div>
      ) : (
        <div className="challenge-controls">
          {isRevealed && !isFlipping ? <Button size="lg" onClick={nextRound} className="w-full"><ArrowRight />Continuer la série</Button> : <div className="grid grid-cols-2 gap-3">
            <Button variant="challengeHigher" size="lg" className="px-3" disabled={isFlipping} onClick={() => handleGuess('higher')}><ArrowUp />Plus rare</Button>
            <Button variant="challengeLower" size="lg" className="px-3" disabled={isFlipping} onClick={() => handleGuess('lower_or_equal')}><ArrowDown /><span>Moins rare<span className="block text-[10px] font-normal opacity-75">ou égale</span></span></Button>
          </div>}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground"><Coins className="h-4 w-4 text-primary" />Butin <span className="text-primary font-bold tabular-nums">{loot.toLocaleString('fr-FR')}</span></div>
            <Button variant="outline" disabled={streak < 1 || isFlipping} onClick={handleCashOut}><ShieldCheck />Sécuriser mon butin</Button>
          </div>
        </div>
      )}
    </section>
  );
};
