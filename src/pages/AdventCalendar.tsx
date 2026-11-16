import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Navigation } from '@/components/Navigation';
import { AdventOpeningDialog } from '@/components/christmas/AdventOpeningDialog';
import { PackRevealFlow } from '@/components/shop/PackRevealFlow';
import {
  useAdventCalendar,
  isChristmasEventActive,
  useClaimAdventDoor,
  resetAdventTestClaims,
  setAdventDayOverride,
  getRewardLabel,
  getRewardEmoji,
  type AdventDoor,
} from '@/hooks/useAdventCalendar';
import { useAuth } from '@/contexts/AuthContext';
import { useSfx } from '@/hooks/useSfx';
import { useAllCards } from '@/hooks/useCards';
import { saveCardsToUserCollection } from '@/hooks/useCollectBoosterDailyCard';
import type { PackAnimationType } from '@/components/PackOpeningAnimation';
import type { GameCard } from '@/types/card';
import { toast } from 'sonner';
import { ChevronLeft, RotateCcw, Check, Snowflake, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import midnightImg from '@/assets/christmas-midnight.jpg';
import packNoelImg from '@/assets/pack-noel.png';

// Generates cards with weighted rarities for booster opening
async function fetchAndGenerateBoosterCards(
  cachedCards: GameCard[],
  count = 5,
  luckMultiplier = 1
): Promise<GameCard[]> {
  let pool = cachedCards;
  if (!pool || pool.length === 0) {
    const { data } = await supabase.from('cards').select('*');
    pool = (data || []) as GameCard[];
  }
  if (!pool || pool.length === 0) return [];

  const weights: Record<string, number> = {
    common: 60,
    rare: Math.round(25 * luckMultiplier),
    epic: Math.round(12 * luckMultiplier),
    legendary: Math.round(3 * luckMultiplier),
  };

  const cardsByRarity: Record<string, GameCard[]> = {
    common: [],
    rare: [],
    epic: [],
    legendary: [],
  };

  pool.forEach(c => {
    const r = (c.rarity || 'common').toLowerCase();
    if (cardsByRarity[r]) {
      cardsByRarity[r].push(c);
    } else {
      cardsByRarity.common.push(c);
    }
  });

  const availableRarities = Object.keys(weights).filter(r => cardsByRarity[r].length > 0);
  const totalWeight = availableRarities.reduce((sum, r) => sum + (weights[r] || 0), 0);

  const pickRarity = (): string => {
    let roll = Math.random() * totalWeight;
    for (const r of availableRarities) {
      roll -= weights[r];
      if (roll <= 0) return r;
    }
    return availableRarities[0] || 'common';
  };

  const selected: GameCard[] = [];
  for (let i = 0; i < count; i++) {
    const rarity = pickRarity();
    const subPool = cardsByRarity[rarity];
    const card = subPool[Math.floor(Math.random() * subPool.length)];
    selected.push(card);
  }

  return selected;
}

export default function AdventCalendarPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isAdmin, isModerator } = useAuth();
  const { play } = useSfx();
  const { doors, todayDay } = useAdventCalendar();
  const { mutateAsync: claimDoor, isPending: isClaiming } = useClaimAdventDoor();
  const { data: allCards = [] } = useAllCards();

  const [openingDoor, setOpeningDoor] = useState<AdventDoor | null>(null);

  useEffect(() => {
    if (!isChristmasEventActive()) {
      toast.info("L'événement de Noël n'est pas actif actuellement.");
      navigate('/', { replace: true });
    }
  }, [navigate]);

  // Pack reveal state (opens full booster flow)
  const [packRevealCards, setPackRevealCards] = useState<GameCard[]>([]);
  const [isPackRevealing, setIsPackRevealing] = useState(false);
  const [packRevealType, setPackRevealType] = useState<PackAnimationType>('standard');
  const [packRevealName, setPackRevealName] = useState<string>('Booster Standard');
  const [packRevealImage, setPackRevealImage] = useState<string | null>(null);

  const activeDoor = doors.find(d => d.status === 'available') || null;
  const claimedCount = doors.filter(d => d.claimed).length;

  // Click on any gift
  const handleGiftClick = (door: AdventDoor) => {
    play('navClick');
    if (door.status === 'claimed') {
      toast.info(`Cadeau n°${door.day} déjà récupéré : ${getRewardLabel(door.reward)} ✓`);
      return;
    }
    if (door.status === 'future') {
      toast.info(`Le cadeau n°${door.day} s'ouvre le ${door.day} décembre ❄️`);
      return;
    }
    if (door.status === 'missed') {
      toast.info(`Le cadeau n°${door.day} est passé… mais il t'attend encore ! 🎁`);
      setOpeningDoor(door);
      return;
    }
    setOpeningDoor(door);
  };

  // Claim reward -> immediately opens the Booster Pack reveal flow!
  const handleClaim = async (day: number) => {
    try {
      await claimDoor(day);
      play('collectSuccess');
      setOpeningDoor(null);

      const door = doors.find(d => d.day === day);
      const isBoosterOrPack = !!(door?.reward.booster || door?.reward.pack);

      if (isBoosterOrPack) {
        let cardCount = 5;
        let luck = 1;
        let pType: PackAnimationType = 'noel';
        let pName = 'Booster de Noël';
        let pImage = packNoelImg;

        if (door?.reward.pack) {
          cardCount = door.reward.pack.cardCount || 5;
          luck = door.reward.pack.luck || 1;
          pName = door.reward.pack.name || 'Booster de Noël';
          pType = 'noel';
          pImage = packNoelImg;
        } else if (door?.reward.booster) {
          cardCount = 5 * (door.reward.booster.count || 1);
          luck = door.reward.booster.type === 'lucky' ? 1.5 : 1;
          pName = door.reward.booster.name || 'Booster de Noël';
          pType = 'noel';
          pImage = packNoelImg;
        }

        // Generate the cards with proper rarity weights
        const generatedCards = await fetchAndGenerateBoosterCards(allCards, cardCount, luck);

        if (generatedCards.length > 0) {
          if (user) {
            await saveCardsToUserCollection(user.id, generatedCards, queryClient);
          }
          setPackRevealCards(generatedCards);
          setPackRevealType(pType);
          setPackRevealName(pName);
          setPackRevealImage(pImage);
          setIsPackRevealing(true);
          play('packTear');
        } else {
          toast.success(`🎄 Cadeau n°${day} récupéré avec succès !`);
        }
      } else {
        toast.success(`🎄 Cadeau n°${day} récupéré avec succès !`);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Impossible de récupérer ce cadeau.');
    }
  };

  const isDevOrMod = import.meta.env.DEV || isAdmin || isModerator;

  return (
    <div className="christmas-calendar min-h-[100dvh] w-full flex flex-col text-foreground pb-20 select-none relative overflow-hidden">
      <img src={midnightImg} alt="" width={1536} height={1024} className="absolute inset-0 h-full w-full object-cover pointer-events-none" />

      <header className="relative z-10 flex items-center justify-between gap-3 px-4 py-3 sm:px-8">
        <Button variant="ghost" size="icon" aria-label="Retour" title="Retour" onClick={() => { play('navClick'); navigate('/'); }} className="christmas-tool"><ChevronLeft /></Button>
        <div className="flex items-center gap-2 christmas-eyebrow"><Snowflake className="w-3.5 h-3.5" /><span>1 — 25 DÉCEMBRE</span></div>
        <span className="christmas-count tabular-nums"><Check className="w-3.5 h-3.5" />{claimedCount}/25</span>
      </header>

      <div className="relative z-10 text-center px-4 pb-3">
        <h1 className="font-display font-bold text-2xl sm:text-4xl christmas-heading">FLIPZ Noël</h1>
      </div>

      {/* Full-page gift grid: the 25 gifts fill the screen */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-3 sm:px-6 pb-4">
        <div className="christmas-gift-grid grid grid-cols-5 gap-2 sm:gap-3 w-full max-w-2xl">
          {doors.map(door => {
            const isAvailable = door.status === 'available';
            const isClaimed = door.status === 'claimed';
            const isLocked = door.status === 'future';
            const isMissed = door.status === 'missed';
            const isGrandPrize = door.day === 25;

            return (
              <button
                key={door.day}
                type="button"
                onClick={() => handleGiftClick(door)}
                aria-label={
                  isAvailable ? `Ouvrir le cadeau du jour ${door.day}` :
                  isClaimed ? `Cadeau ${door.day} déjà ouvert` :
                  isLocked ? `Cadeau ${door.day}, disponible le ${door.day} décembre` :
                  `Cadeau ${door.day} manqué, encore récupérable`
                }
                className={cn(
                  'christmas-gift relative aspect-square rounded-2xl flex flex-col items-center justify-center font-display font-black transition-all duration-300 active:scale-95',
                  isGrandPrize && 'christmas-gift-grand',
                  isAvailable && 'christmas-gift-available',
                  isClaimed && 'christmas-gift-claimed',
                  isLocked && 'christmas-gift-locked',
                  isMissed && 'christmas-gift-missed'
                )}
              >
                {/* Ribbon cross */}
                <span className="christmas-gift-ribbon-h absolute inset-x-0 top-1/2 -translate-y-1/2 h-[12%] pointer-events-none" />
                <span className="christmas-gift-ribbon-v absolute inset-y-0 left-1/2 -translate-x-1/2 w-[12%] pointer-events-none" />

                <span className="relative z-10 flex flex-col items-center justify-center leading-none gap-0.5">
                  {isClaimed ? (
                    <span className="text-lg sm:text-2xl drop-shadow-sm">{getRewardEmoji(door.reward)}</span>
                  ) : isLocked ? (
                    <>
                      <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 opacity-70" />
                      <span className="text-base sm:text-2xl tabular-nums">{door.day}</span>
                    </>
                  ) : isGrandPrize ? (
                    <>
                      <span className="text-lg sm:text-2xl">🎅</span>
                      <span className="text-base sm:text-2xl tabular-nums">25</span>
                    </>
                  ) : (
                    <span className="text-base sm:text-2xl tabular-nums">{door.day}</span>
                  )}
                </span>

                {isAvailable && (
                  <span className="absolute -top-1.5 -right-1.5 text-xs sm:text-sm animate-spin" style={{ animationDuration: '3s' }}>⭐</span>
                )}
                {isClaimed && (
                  <span className="christmas-gift-check absolute -top-1 -right-1 w-4 h-4 rounded-full text-[9px] font-black flex items-center justify-center shadow">✓</span>
                )}
              </button>
            );
          })}
        </div>
      </main>

      {/* Current day hint */}
      <section className="relative z-10 mx-auto w-full max-w-xl px-5 pb-3 text-center">
        {activeDoor ? (
          <div className="flex items-center justify-center gap-3">
            <img src={packNoelImg} alt="" width={36} height={48} className="w-9 h-12 object-contain -rotate-6" />
            <div className="text-left min-w-0">
              <p className="font-display text-sm font-bold christmas-heading">Jour {activeDoor.day} : {getRewardLabel(activeDoor.reward)}</p>
              <p className="text-xs christmas-subtitle mt-0.5">Touche le cadeau brillant pour l'ouvrir.</p>
            </div>
          </div>
        ) : (
          <p className="text-xs christmas-subtitle">
            {claimedCount === 25 ? '🎅 Les 25 cadeaux sont ouverts. Joyeux Noël !' : 'Reviens demain pour le prochain cadeau.'}
          </p>
        )}
      </section>

      {isDevOrMod && <div className="relative z-10 flex justify-center gap-2 pb-3">
        <Button variant="ghost" size="icon" className="christmas-tool" title="Réinitialiser les tests" aria-label="Réinitialiser les tests" onClick={() => { resetAdventTestClaims(user?.id); setAdventDayOverride(null); toast.info('Récompenses de test réinitialisées !'); }}><RotateCcw /></Button>
        <Button variant="ghost" size="sm" className="christmas-tool" onClick={() => { const next = (todayDay || 1) >= 25 ? 1 : (todayDay || 1) + 1; setAdventDayOverride(next); toast.info(`Focus : Jour ${next}`); }}>Focus J{todayDay || 1}</Button>
      </div>}

      {/* Opening Dialog Animation */}
      <AdventOpeningDialog
        door={openingDoor}
        onClose={() => setOpeningDoor(null)}
        onClaim={handleClaim}
        isClaiming={isClaiming}
      />

      {/* Pack Reveal Flow: Sachet tearing + Card-by-card reveal */}
      <PackRevealFlow
        cards={packRevealCards}
        isOpen={isPackRevealing}
        onClose={() => {
          setIsPackRevealing(false);
          setPackRevealCards([]);
        }}
        packType={packRevealType}
        packName={packRevealName}
        packImageUrl={packRevealImage}
      />

      {/* Bottom Navigation */}
      <Navigation />
    </div>
  );
}
