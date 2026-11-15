import { useState, useEffect, useRef, useMemo } from 'react';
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
  type AdventDoor 
} from '@/hooks/useAdventCalendar';
import { useAuth } from '@/contexts/AuthContext';
import { useSfx } from '@/hooks/useSfx';
import { useAllCards } from '@/hooks/useCards';
import { saveCardsToUserCollection } from '@/hooks/useCollectBoosterDailyCard';
import type { PackAnimationType } from '@/components/PackOpeningAnimation';
import type { GameCard } from '@/types/card';
import { toast } from 'sonner';
import { ChevronLeft, ZoomIn, ZoomOut, RotateCcw, Check, Snowflake } from 'lucide-react';
import { Button } from '@/components/ui/button';
import midnightImg from '@/assets/christmas-midnight.jpg';
import christmasTreeImg from '/christmas-tree-gifts.jpg';
import christmasTreeDay2Img from '/christmas-tree-gifts-day2.jpg';
import christmasTreeDay3Img from '/christmas-tree-gifts-day3.jpg';

// Pack assets
import packStandardImg from '@/assets/pack-standard-5.png';
import packLuckyImg from '@/assets/pack-lucky-5.png';
import packUltraImg from '@/assets/pack-ultra-5.png';
import packNoelImg from '@/assets/pack-noel.png';

// Focal coordinates (x%, y%) for each gift in the 1024x576 scene
const DAY_FOCUS: Record<number, { x: number; y: number }> = {
  1:  { x: 8.5, y: 83 },
  2:  { x: 22, y: 83 },
  3:  { x: 33, y: 83 },
  4:  { x: 44, y: 83 },
  5:  { x: 55, y: 83 },
  6:  { x: 67, y: 83 },
  7:  { x: 12, y: 70 },
  8:  { x: 21, y: 68 },
  9:  { x: 30, y: 70 },
  10: { x: 39, y: 68 },
  11: { x: 27, y: 56 },
  12: { x: 37, y: 56 },
  13: { x: 50, y: 60 },
  14: { x: 75, y: 83 },
  15: { x: 84, y: 83 },
  16: { x: 93, y: 83 },
  17: { x: 84, y: 72 },
  18: { x: 91, y: 70 },
  19: { x: 71, y: 70 },
  20: { x: 70, y: 56 },
  21: { x: 80, y: 58 },
  22: { x: 78, y: 70 },
  23: { x: 62, y: 66 },
  24: { x: 61, y: 56 },
  25: { x: 50, y: 68 },
};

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
  const [isZoomed, setIsZoomed] = useState(false);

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

  const containerRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 390,
    height: typeof window !== 'undefined' ? window.innerHeight - 120 : 700,
  });

  // Track container dimensions dynamically on resize and orientation changes
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setContainerSize({
          width: rect.width,
          height: rect.height,
        });
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  // Door #1 data
  const door1 = doors.find(d => d.day === 1) || {
    day: 1,
    reward: { 
      pack: { type: 'noel_common' as const, cardCount: 5, luck: 1.0, name: 'Booster de Noël' }, 
      message: "🎄 Joyeux 1er Décembre ! Le Calendrier de l'Avent FLIPZ est ouvert !" 
    },
    claimed: false,
    status: 'available' as const,
  };
  const isDoor1Claimed = door1.status === 'claimed';

  // Door #2 data
  const door2 = doors.find(d => d.day === 2) || {
    day: 2,
    reward: { 
      pack: { type: 'noel_common' as const, cardCount: 5, luck: 1.2, name: 'Booster de Noël Chanceux' },
      message: "✨ Booster de Noël Chanceux pour ce 2ème jour !" 
    },
    claimed: false,
    status: 'available' as const,
  };
  const isDoor2Claimed = door2.status === 'claimed';

  // Door #3 data
  const door3 = doors.find(d => d.day === 3) || {
    day: 3,
    reward: { 
      pack: { type: 'noel_common' as const, cardCount: 5, luck: 1.0, name: 'Booster de Noël' },
      message: "🎄 Cadeau du 3 Décembre : Booster de Noël !" 
    },
    claimed: false,
    status: 'available' as const,
  };
  const isDoor3Claimed = door3.status === 'claimed';

  // Active day focus:
  // If todayDay is explicitly set > 1, use it.
  // Otherwise, automatically progress based on claimed doors:
  // - If J2 claimed -> focus on J3
  // - If J1 claimed -> focus on J2
  // - Otherwise -> focus on J1
  const activeDay = (todayDay && todayDay > 1)
    ? todayDay
    : (isDoor2Claimed ? 3 : isDoor1Claimed ? 2 : 1);
  const focus = DAY_FOCUS[activeDay] || (activeDay === 3 ? { x: 31, y: 84 } : activeDay === 2 ? { x: 21, y: 83 } : { x: 8.5, y: 83 });

  // Background scene progression:
  // - After claiming Day 2: christmas-tree-gifts-day3.jpg (gifts 1 and 2 are collected!)
  // - After claiming Day 1: christmas-tree-gifts-day2.jpg (gift 1 collected)
  // - Before claiming Day 1: christmas-tree-gifts.jpg (all intact)
  const currentBgImage = isDoor2Claimed 
    ? christmasTreeDay3Img 
    : isDoor1Claimed 
      ? christmasTreeDay2Img 
      : christmasTreeImg;

  // Compute camera stage transform:
  // - In Full View (!isZoomed): fit entire 1024x576 scene (contain) so ALL 25 gifts + tree are 100% visible
  // - In Zoom View (isZoomed): cover entire screen + extra zoom focused on the day's gift
  const { scale, tx, ty } = useMemo(() => {
    const W = containerSize.width;
    const H = containerSize.height;

    if (!isZoomed) {
      // Full view (contain): fit the entire 1024x576 scene inside the viewport
      const fullScale = Math.min(W / 1024, H / 576);
      const renderedW = 1024 * fullScale;
      const renderedH = 576 * fullScale;
      const tx = (W - renderedW) / 2;
      const ty = (H - renderedH) / 2;
      return { scale: fullScale, tx, ty };
    }

    // Zoomed view: cover 100% of the screen + 1.35x zoom on the day's gift
    const coverScale = Math.max(W / 1024, H / 576);
    const zoomScale = coverScale * 1.35;
    const renderedW = 1024 * zoomScale;
    const renderedH = 576 * zoomScale;

    const targetX = (focus.x / 100) * renderedW;
    const targetY = (focus.y / 100) * renderedH;

    // Center gift horizontally in viewport
    const desiredX = W * 0.5;
    // Position gift comfortably in lower area (approx 74% of viewport height) so the tree is framed above
    const desiredY = H * 0.74;

    let tx = desiredX - targetX;
    let ty = desiredY - targetY;

    // Clamp so stage edges never reveal empty background when zoomed
    tx = Math.min(0, Math.max(W - renderedW, tx));
    ty = Math.min(0, Math.max(H - renderedH, ty));

    return { scale: zoomScale, tx, ty };
  }, [containerSize, isZoomed, focus]);

  // Click on Gift #1
  const handleOpenGift1 = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    play('navClick');
    if (isDoor1Claimed) {
      toast.info(`Cadeau n°1 déjà récupéré : ${getRewardLabel(door1.reward)} ✓`);
    } else {
      setOpeningDoor(door1);
    }
  };

  // Click on Gift #2
  const handleOpenGift2 = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    play('navClick');
    if (!isDoor1Claimed) {
      toast.info("Ouvre d'abord le cadeau du Jour 1 ! 🎁");
      return;
    }
    if (isDoor2Claimed) {
      toast.info(`Cadeau n°2 déjà récupéré : ${getRewardLabel(door2.reward)} ✓`);
    } else {
      setOpeningDoor(door2);
    }
  };

  // Click on Gift #3
  const handleOpenGift3 = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    play('navClick');
    if (!isDoor1Claimed || !isDoor2Claimed) {
      toast.info("Ouvre d'abord les cadeaux précédents ! 🎁");
      return;
    }
    if (isDoor3Claimed) {
      toast.info(`Cadeau n°3 déjà récupéré : ${getRewardLabel(door3.reward)} ✓`);
    } else {
      setOpeningDoor(door3);
    }
  };

  // Click anywhere else on the scene / other gifts
  const handleOtherGiftsClick = () => {
    play('navClick');
    toast.info("Il faut attendre encore un peu");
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

        // Generate the 5 cards with proper rarity weights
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
      <header className="relative z-10 flex items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <Button variant="ghost" size="icon" aria-label="Retour" title="Retour" onClick={() => { play('navClick'); navigate('/'); }} className="christmas-tool"><ChevronLeft /></Button>
        <span className="christmas-eyebrow">1 — 25 DÉCEMBRE</span>
        <span className="christmas-count tabular-nums"><Check className="w-3.5 h-3.5" />{doors.filter(d => d.claimed).length}/25</span>
      </header>
      <div className="relative z-10 text-center px-4 pt-2 pb-5 sm:pt-6">
        <div className="christmas-kicker"><span /><Snowflake className="w-4 h-4" /><span /></div>
        <h1 className="font-display font-bold text-3xl sm:text-5xl mt-3 christmas-heading">FLIPZ Noël</h1>
        <p className="christmas-subtitle text-sm mt-2">Calendrier de l’Avent</p>
      </div>
      <div ref={containerRef} onClick={handleOtherGiftsClick} className="christmas-scene relative w-full overflow-hidden cursor-pointer">
        <div className="absolute top-0 left-0 transition-transform duration-700 motion-reduce:transition-none ease-out origin-top-left will-change-transform" style={{ width: '1024px', height: '576px', transform: `translate3d(${tx}px, ${ty}px, 0) scale(${scale})` }}>
          <img src={currentBgImage} alt="Sapin de Noël FLIPZ avec tous les cadeaux" width={1024} height={576} className="w-full h-full object-fill select-none pointer-events-none" draggable={false} />
          {!isDoor1Claimed && <Button variant="ghost" onClick={handleOpenGift1} style={{ left: '1%', top: '72%', width: '14.8%', height: '22%' }} className="christmas-gift-hitbox absolute z-20" title="Cadeau n°1" aria-label="Cadeau numéro 1" />}
          {!isDoor2Claimed && <Button variant="ghost" onClick={handleOpenGift2} style={{ left: '15.2%', top: '72.5%', width: '12.2%', height: '21.5%' }} className="christmas-gift-hitbox absolute z-20" title="Cadeau n°2" aria-label="Cadeau numéro 2" />}
          <Button variant="ghost" onClick={handleOpenGift3} style={{ left: '25.5%', top: '73%', width: '11.8%', height: '21%' }} className="christmas-gift-hitbox absolute z-20" title="Cadeau n°3" aria-label="Cadeau numéro 3" />
        </div>
        <div className="christmas-scene-shade absolute inset-0 pointer-events-none" />
        <Button variant="ghost" size="icon" onClick={e => { e.stopPropagation(); play('navClick'); setIsZoomed(z => !z); }} className="christmas-tool absolute top-3 right-4 z-30" title={isZoomed ? 'Vue complète' : `Zoom jour ${activeDay}`} aria-label={isZoomed ? 'Vue complète' : `Zoom jour ${activeDay}`}>
          {isZoomed ? <ZoomOut /> : <ZoomIn />}
        </Button>
      </div>
      <section className="relative z-10 mx-auto w-full max-w-xl px-5 pt-4 pb-5 text-center">
        <div className="christmas-day-line"><span /><p className="christmas-eyebrow">JOUR {activeDay.toString().padStart(2, '0')}</p><span /></div>
        <div className="flex items-center justify-center gap-3 mt-4">
          <img src={packNoelImg} alt="" width={48} height={64} className="w-12 h-16 object-contain -rotate-6" />
          <div className="text-left min-w-0"><p className="font-display text-base font-bold christmas-heading">{getRewardLabel(doors.find(d => d.day === activeDay)?.reward || door1.reward)}</p><p className="text-xs christmas-subtitle mt-1">{doors.find(d => d.day === activeDay)?.claimed ? 'Cadeau récupéré' : 'Un peu de magie, chaque jour.'}</p></div>
        </div>
      </section>
      {isDevOrMod && <div className="relative z-10 flex justify-center gap-2 pb-4">
        <Button variant="ghost" size="icon" className="christmas-tool" title="Réinitialiser les tests" aria-label="Réinitialiser les tests" onClick={() => { resetAdventTestClaims(user?.id); setAdventDayOverride(null); toast.info('Récompenses de test réinitialisées !'); }}><RotateCcw /></Button>
        <Button variant="ghost" size="sm" className="christmas-tool" onClick={() => { const nextDay = activeDay === 1 ? 2 : activeDay === 2 ? 3 : activeDay === 3 ? 25 : 1; setAdventDayOverride(nextDay); toast.info(`Focus : Jour ${nextDay}`); }}>Focus J{activeDay}</Button>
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
