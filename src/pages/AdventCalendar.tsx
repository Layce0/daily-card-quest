import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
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
  type AdventDoor 
} from '@/hooks/useAdventCalendar';
import { useAuth } from '@/contexts/AuthContext';
import { useSfx } from '@/hooks/useSfx';
import { useAllCards } from '@/hooks/useCards';
import { saveCardsToUserCollection } from '@/hooks/useCollectBoosterDailyCard';
import type { PackAnimationType } from '@/components/PackOpeningAnimation';
import type { GameCard } from '@/types/card';
import { toast } from 'sonner';
import { ChevronLeft, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import christmasTreeImg from '/christmas-tree-gifts.jpg';
import christmasTreeDay2Img from '/christmas-tree-gifts-day2.jpg';
import christmasTreeDay3Img from '/christmas-tree-gifts-day3.jpg';
import christmasTreeDay4Img from '/christmas-tree-gifts-day4.jpg';
import christmasTreeDay5Img from '/christmas-tree-gifts-day5.jpg';
import christmasTreeDay6Img from '/christmas-tree-gifts-day6.jpg';
import christmasTreeDay7Img from '/christmas-tree-gifts-day7.jpg';
import christmasTreeDay8Img from '/christmas-tree-gifts-day8.jpg';
import christmasTreeDay9Img from '/christmas-tree-gifts-day9.jpg';
import christmasTreeDay10Img from '/christmas-tree-gifts-day10.jpg';
import christmasTreeDay11Img from '/christmas-tree-gifts-day11.jpg';
import christmasTreeDay12Img from '/christmas-tree-gifts-day12.jpg';
import christmasTreeDay13Img from '/christmas-tree-gifts-day13.jpg';

// Pack assets
import packStandardImg from '@/assets/pack-standard-5.png';
import packLuckyImg from '@/assets/pack-lucky-5.png';
import packUltraImg from '@/assets/pack-ultra-5.png';
import packNoelImg from '@/assets/pack-noel.png';
import { drawChristmasPackCards, CHRISTMAS_BOOSTER_IMAGE_URL } from '@/lib/christmasBooster';
import { localizePackName, localizePotionName } from '@/lib/catalogI18n';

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
  11: { x: 21.5, y: 68 },
  12: { x: 31, y: 68 },
  13: { x: 37, y: 70 },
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
  const { t } = useTranslation();
  const { user, isAdmin, isModerator } = useAuth();
  const { play } = useSfx();
  const { doors, todayDay } = useAdventCalendar();
  const { mutateAsync: claimDoor, isPending: isClaiming } = useClaimAdventDoor();
  const { data: allCards = [] } = useAllCards();

  const [openingDoor, setOpeningDoor] = useState<AdventDoor | null>(null);
  const [isZoomed, setIsZoomed] = useState(true);

  useEffect(() => {
    if (!isChristmasEventActive()) {
      toast.info(t('christmas.notActive'));
      navigate('/', { replace: true });
    }
  }, [navigate, t]);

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
      pack: { type: 'noel_common' as const, cardCount: 10, luck: 1.0, name: 'Double Booster de Noël (10 cartes)' }, 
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
      pack: { type: 'noel_common' as const, cardCount: 10, luck: 1.0, name: 'Double Booster de Noël (10 cartes)' },
      message: "🎄 Cadeau du 3 Décembre : Double Booster de Noël (10 cartes) !" 
    },
    claimed: false,
    status: 'available' as const,
  };
  const isDoor3Claimed = door3.status === 'claimed';

  // Door #4 data
  const door4 = doors.find(d => d.day === 4) || {
    day: 4,
    reward: { 
      pack: { type: 'noel_common' as const, cardCount: 5, luck: 1.2, name: 'Booster de Noël Chanceux' },
      message: "✨ Booster de Noël Chanceux pour ce 4ème jour !" 
    },
    claimed: false,
    status: 'available' as const,
  };
  const isDoor4Claimed = door4.status === 'claimed';

  // Door #5 data
  const door5 = doors.find(d => d.day === 5) || {
    day: 5,
    reward: { 
      pack: { type: 'noel_common' as const, cardCount: 5, luck: 1.2, name: 'Booster de Noël Chanceux' },
      message: "✨ Booster de Noël Chanceux pour ce 5ème jour !" 
    },
    claimed: false,
    status: 'available' as const,
  };
  const isDoor5Claimed = door5.status === 'claimed';

  // Door #6 data
  const door6 = doors.find(d => d.day === 6) || {
    day: 6,
    reward: { 
      pack: { type: 'noel_common' as const, cardCount: 5, luck: 1.2, name: 'Booster de Noël Chanceux' },
      message: "✨ Booster de Noël Chanceux pour ce 6ème jour !" 
    },
    claimed: false,
    status: 'available' as const,
  };
  const isDoor6Claimed = door6.status === 'claimed';

  // Door #7 data
  const door7 = doors.find(d => d.day === 7) || {
    day: 7,
    reward: { 
      pack: { type: 'noel_common' as const, cardCount: 5, luck: 1.2, name: 'Booster de Noël Chanceux' },
      message: "✨ Booster de Noël Chanceux pour ce 7ème jour !" 
    },
    claimed: false,
    status: 'available' as const,
  };
  const isDoor7Claimed = door7.status === 'claimed';

  // Door #8 data
  const door8 = doors.find(d => d.day === 8) || {
    day: 8,
    reward: { 
      pack: { type: 'noel_common' as const, cardCount: 5, luck: 1.2, name: 'Booster de Noël Chanceux' },
      message: "✨ Booster de Noël Chanceux pour ce 8ème jour !" 
    },
    claimed: false,
    status: 'available' as const,
  };
  const isDoor8Claimed = door8.status === 'claimed';

  // Door #9 data
  const door9 = doors.find(d => d.day === 9) || {
    day: 9,
    reward: { 
      pack: { type: 'noel_common' as const, cardCount: 5, luck: 1.2, name: 'Booster de Noël Chanceux' },
      message: "✨ Booster de Noël Chanceux pour ce 9ème jour !" 
    },
    claimed: false,
    status: 'available' as const,
  };
  const isDoor9Claimed = door9.status === 'claimed';

  // Door #10 data
  const door10 = doors.find(d => d.day === 10) || {
    day: 10,
    reward: { 
      pack: { type: 'noel_common' as const, cardCount: 5, luck: 1.3, name: 'Booster de Noël Super Chanceux' },
      message: "🔥 Booster Super Chanceux pour ce 10ème jour !" 
    },
    claimed: false,
    status: 'available' as const,
  };
  const isDoor10Claimed = door10.status === 'claimed';

  // Door #11 data
  const door11 = doors.find(d => d.day === 11) || {
    day: 11,
    reward: { 
      pack: { type: 'noel_common' as const, cardCount: 5, luck: 1.3, name: 'Booster de Noël Chanceux' },
      message: "✨ Booster de Noël Chanceux pour ce 11ème jour !" 
    },
    claimed: false,
    status: 'available' as const,
  };
  const isDoor11Claimed = door11.status === 'claimed';

  // Door #12 data
  const door12 = doors.find(d => d.day === 12) || {
    day: 12,
    reward: { 
      pack: { type: 'noel_common' as const, cardCount: 5, luck: 1.4, name: 'Booster de Noël Ultra Chanceux' },
      message: "🌟 Booster Ultra Chanceux pour ce 12ème jour !" 
    },
    claimed: false,
    status: 'available' as const,
  };
  const isDoor12Claimed = door12.status === 'claimed';

  // Active day focus:
  // If todayDay is explicitly set > 1, use it.
  // Otherwise, automatically progress based on claimed doors:
  const activeDay = (todayDay && todayDay > 1)
    ? todayDay
    : (isDoor12Claimed ? 13 : isDoor11Claimed ? 12 : isDoor10Claimed ? 11 : isDoor9Claimed ? 10 : isDoor8Claimed ? 9 : isDoor7Claimed ? 8 : isDoor6Claimed ? 7 : isDoor5Claimed ? 6 : isDoor4Claimed ? 5 : isDoor3Claimed ? 4 : isDoor2Claimed ? 3 : isDoor1Claimed ? 2 : 1);
  const focus = DAY_FOCUS[activeDay] || (activeDay === 12 ? { x: 31, y: 68 } : activeDay === 11 ? { x: 21.5, y: 68 } : activeDay === 10 ? { x: 39, y: 68 } : activeDay === 9 ? { x: 30, y: 70 } : activeDay === 8 ? { x: 21, y: 68 } : activeDay === 7 ? { x: 12, y: 70 } : activeDay === 6 ? { x: 67, y: 83 } : activeDay === 5 ? { x: 55, y: 84 } : activeDay === 4 ? { x: 43, y: 84 } : activeDay === 3 ? { x: 31, y: 84 } : activeDay === 2 ? { x: 21, y: 83 } : { x: 8.5, y: 83 });

  // Background scene progression:
  const currentBgImage = isDoor12Claimed
    ? christmasTreeDay13Img
    : isDoor11Claimed
      ? christmasTreeDay12Img
      : isDoor10Claimed
        ? christmasTreeDay11Img
        : isDoor9Claimed
          ? christmasTreeDay10Img
          : isDoor8Claimed
            ? christmasTreeDay9Img
            : isDoor7Claimed
              ? christmasTreeDay8Img
              : isDoor6Claimed
                ? christmasTreeDay7Img
                : isDoor5Claimed
                  ? christmasTreeDay6Img
                  : isDoor4Claimed
                    ? christmasTreeDay5Img
                    : isDoor3Claimed
                      ? christmasTreeDay4Img
                      : isDoor2Claimed 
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
      toast.info(t('christmas.giftAlreadyClaimed', { day: 1, reward: rewardName(door1.reward) }));
    } else {
      setOpeningDoor(door1);
    }
  };

  // Click on Gift #2
  const handleOpenGift2 = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    play('navClick');
    if (!isDoor1Claimed) {
      toast.info(t('christmas.openFirstGift'));
      return;
    }
    if (isDoor2Claimed) {
      toast.info(t('christmas.giftAlreadyClaimed', { day: 2, reward: rewardName(door2.reward) }));
    } else {
      setOpeningDoor(door2);
    }
  };

  // Click on Gift #3
  const handleOpenGift3 = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    play('navClick');
    if (!isDoor1Claimed || !isDoor2Claimed) {
      toast.info(t('christmas.openPreviousGifts'));
      return;
    }
    if (isDoor3Claimed) {
      toast.info(t('christmas.giftAlreadyClaimed', { day: 3, reward: rewardName(door3.reward) }));
    } else {
      setOpeningDoor(door3);
    }
  };

    // Click on Gift #4
  const handleOpenGift4 = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    play('navClick');
    if (!isDoor1Claimed || !isDoor2Claimed || !isDoor3Claimed) {
      toast.info(t('christmas.openPreviousGifts'));
      return;
    }
    if (isDoor4Claimed) {
      toast.info(t('christmas.giftAlreadyClaimed', { day: 4, reward: rewardName(door4.reward) }));
    } else {
      setOpeningDoor(door4);
    }
  };

  // Click on Gift #5
  const handleOpenGift5 = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    play('navClick');
    if (!isDoor1Claimed || !isDoor2Claimed || !isDoor3Claimed || !isDoor4Claimed) {
      toast.info(t('christmas.openPreviousGifts'));
      return;
    }
    if (isDoor5Claimed) {
      toast.info(t('christmas.giftAlreadyClaimed', { day: 5, reward: rewardName(door5.reward) }));
    } else {
      setOpeningDoor(door5);
    }
  };

  // Click on Gift #6
  const handleOpenGift6 = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    play('navClick');
    if (!isDoor1Claimed || !isDoor2Claimed || !isDoor3Claimed || !isDoor4Claimed || !isDoor5Claimed) {
      toast.info(t('christmas.openPreviousGifts'));
      return;
    }
    if (isDoor6Claimed) {
      toast.info(t('christmas.giftAlreadyClaimed', { day: 6, reward: rewardName(door6.reward) }));
    } else {
      setOpeningDoor(door6);
    }
  };

  // Click on Gift #7
  const handleOpenGift7 = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    play('navClick');
    if (!isDoor1Claimed || !isDoor2Claimed || !isDoor3Claimed || !isDoor4Claimed || !isDoor5Claimed || !isDoor6Claimed) {
      toast.info(t('christmas.openPreviousGifts'));
      return;
    }
    if (isDoor7Claimed) {
      toast.info(t('christmas.giftAlreadyClaimed', { day: 7, reward: rewardName(door7.reward) }));
    } else {
      setOpeningDoor(door7);
    }
  };

  // Click on Gift #8
  const handleOpenGift8 = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    play('navClick');
    if (!isDoor1Claimed || !isDoor2Claimed || !isDoor3Claimed || !isDoor4Claimed || !isDoor5Claimed || !isDoor6Claimed || !isDoor7Claimed) {
      toast.info(t('christmas.openPreviousGifts'));
      return;
    }
    if (isDoor8Claimed) {
      toast.info(t('christmas.giftAlreadyClaimed', { day: 8, reward: rewardName(door8.reward) }));
    } else {
      setOpeningDoor(door8);
    }
  };

  // Click on Gift #9
  const handleOpenGift9 = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    play('navClick');
    if (!isDoor1Claimed || !isDoor2Claimed || !isDoor3Claimed || !isDoor4Claimed || !isDoor5Claimed || !isDoor6Claimed || !isDoor7Claimed || !isDoor8Claimed) {
      toast.info(t('christmas.openPreviousGifts'));
      return;
    }
    if (isDoor9Claimed) {
      toast.info(t('christmas.giftAlreadyClaimed', { day: 9, reward: rewardName(door9.reward) }));
    } else {
      setOpeningDoor(door9);
    }
  };

  // Click on Gift #10
  const handleOpenGift10 = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    play('navClick');
    if (!isDoor1Claimed || !isDoor2Claimed || !isDoor3Claimed || !isDoor4Claimed || !isDoor5Claimed || !isDoor6Claimed || !isDoor7Claimed || !isDoor8Claimed || !isDoor9Claimed) {
      toast.info(t('christmas.openPreviousGifts'));
      return;
    }
    if (isDoor10Claimed) {
      toast.info(t('christmas.giftAlreadyClaimed', { day: 10, reward: rewardName(door10.reward) }));
    } else {
      setOpeningDoor(door10);
    }
  };

  // Click on Gift #11
  const handleOpenGift11 = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    play('navClick');
    if (!isDoor1Claimed || !isDoor2Claimed || !isDoor3Claimed || !isDoor4Claimed || !isDoor5Claimed || !isDoor6Claimed || !isDoor7Claimed || !isDoor8Claimed || !isDoor9Claimed || !isDoor10Claimed) {
      toast.info(t('christmas.openPreviousGifts'));
      return;
    }
    if (isDoor11Claimed) {
      toast.info(t('christmas.giftAlreadyClaimed', { day: 11, reward: rewardName(door11.reward) }));
    } else {
      setOpeningDoor(door11);
    }
  };

  // Click on Gift #12
  const handleOpenGift12 = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    play('navClick');
    if (!isDoor1Claimed || !isDoor2Claimed || !isDoor3Claimed || !isDoor4Claimed || !isDoor5Claimed || !isDoor6Claimed || !isDoor7Claimed || !isDoor8Claimed || !isDoor9Claimed || !isDoor10Claimed || !isDoor11Claimed) {
      toast.info(t('christmas.openPreviousGifts'));
      return;
    }
    if (isDoor12Claimed) {
      toast.info(t('christmas.giftAlreadyClaimed', { day: 12, reward: rewardName(door12.reward) }));
    } else {
      setOpeningDoor(door12);
    }
  };

  // Click anywhere else on the scene / other gifts
  const handleOtherGiftsClick = () => {
    play('navClick');
    toast.info(t('christmas.waitMore'));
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
        let pName = t('packNames.noel');
        let pImage = packNoelImg;

        if (door?.reward.pack) {
          cardCount = door.reward.pack.cardCount || 5;
          luck = door.reward.pack.luck || 1;
          pName = localizePackName(door.reward.pack.name || t('packNames.noel'), t);
          pType = 'noel';
          pImage = packNoelImg;
        } else if (door?.reward.booster) {
          cardCount = 5 * (door.reward.booster.count || 1);
          luck = door.reward.booster.type === 'lucky' ? 1.5 : 1;
          pName = localizePackName(door.reward.booster.name || t('packNames.noel'), t);
          pType = 'noel';
          pImage = packNoelImg;
        }

        // Generate the 5 cards with proper rarity weights
        // Tirage officiel depuis le booster spécial Noël créé dans l'admin !
        const generatedCards = await drawChristmasPackCards({
          count: cardCount,
          luck,
          userId: user?.id,
        });

        if (generatedCards.length > 0) {
          if (user) {
            queryClient.invalidateQueries({ queryKey: ['user-cards'] });
            queryClient.invalidateQueries({ queryKey: ['user-card-stats'] });
          }
          setPackRevealCards(generatedCards);
          setPackRevealType(pType);
          setPackRevealName(pName);
          setPackRevealImage(CHRISTMAS_BOOSTER_IMAGE_URL || pImage);
          setIsPackRevealing(true);
          play('packTear');
        } else {
          toast.success(t('christmas.giftClaimedSuccess', { day }));
        }
      } else {
        toast.success(t('christmas.giftClaimedSuccess', { day }));
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('christmas.claimError'));
    }
  };

  const rewardName = (reward: AdventDoor['reward']) => {
    if (reward.pack) return localizePackName(reward.pack.name, t);
    if (reward.booster) return localizePackName(reward.booster.name, t);
    if (reward.potion) return localizePotionName(reward.potion.name, t);
    if (reward.shields) return t(reward.shields > 1 ? 'christmas.shieldsCountPlural' : 'christmas.shieldsCount', { count: reward.shields });
    if (reward.badge) return t('christmas.badgeExclusive');
    return t('christmas.rewardFallback');
  };

  const isDevOrMod = import.meta.env.DEV || isAdmin || isModerator;

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#0a1628] text-white overflow-hidden pb-16 select-none relative">
      {/* Floating Header */}
      <header className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-4 pt-3 pb-3 bg-gradient-to-b from-black/85 via-black/40 to-transparent backdrop-blur-[2px] pointer-events-auto">
        <button
          onClick={() => {
            play('navClick');
            navigate('/');
          }}
          className="flex items-center gap-1 text-xs font-bold text-red-200 hover:text-white transition-colors bg-red-950/60 border border-red-500/30 px-3 py-1.5 rounded-xl backdrop-blur-md active:scale-95 shadow-md"
        >
          <ChevronLeft className="w-4 h-4" />
          {t('common.back')}
        </button>

        <div className="flex flex-col items-center pointer-events-none">
          <h1 className="text-sm font-black uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
            {t('christmas.adventTitle')}
          </h1>
          <p className="text-[10px] text-red-200 font-bold tracking-wide drop-shadow-md">{t('christmas.editionTitle')}</p>
        </div>

        {/* Claimed badge */}
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/80 border border-slate-700/60 text-[11px] font-bold shadow-md">
          <span className="text-yellow-300 font-black">{t('christmas.dayLabel', { day: activeDay })}</span>
          {isDoor1Claimed && <span className="text-emerald-400 font-black" title={t('christmas.dayClaimed', { day: 1 })}>J1✓</span>}
          {isDoor2Claimed && <span className="text-emerald-400 font-black" title={t('christmas.dayClaimed', { day: 2 })}>J2✓</span>}
          {isDoor3Claimed && <span className="text-emerald-400 font-black" title={t('christmas.dayClaimed', { day: 3 })}>J3✓</span>}
          {isDoor4Claimed && <span className="text-emerald-400 font-black" title={t('christmas.dayClaimed', { day: 4 })}>J4✓</span>}
          {isDoor5Claimed && <span className="text-emerald-400 font-black" title={t('christmas.dayClaimed', { day: 5 })}>J5✓</span>}
          {isDoor6Claimed && <span className="text-emerald-400 font-black" title={t('christmas.dayClaimed', { day: 6 })}>J6✓</span>}
          {isDoor7Claimed && <span className="text-emerald-400 font-black" title={t('christmas.dayClaimed', { day: 7 })}>J7✓</span>}
          {isDoor8Claimed && <span className="text-emerald-400 font-black" title={t('christmas.dayClaimed', { day: 8 })}>J8✓</span>}
          {isDoor9Claimed && <span className="text-emerald-400 font-black" title={t('christmas.dayClaimed', { day: 9 })}>J9✓</span>}
          {isDoor10Claimed && <span className="text-emerald-400 font-black" title={t('christmas.dayClaimed', { day: 10 })}>J10✓</span>}
          {isDoor11Claimed && <span className="text-emerald-400 font-black" title={t('christmas.dayClaimed', { day: 11 })}>J11✓</span>}
          {isDoor12Claimed && <span className="text-emerald-400 font-black" title={t('christmas.dayClaimed', { day: 12 })}>J12✓</span>}
        </div>
      </header>

      {/* Full-Screen Interactive Viewport: fills 100% of space between header & bottom nav */}
      <div 
        ref={containerRef}
        onClick={handleOtherGiftsClick}
        className="relative flex-1 w-full h-full overflow-hidden bg-[#070e1b] cursor-pointer"
      >
        {/* Ambient Falling Snowflakes */}
        <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
          {[...Array(16)].map((_, i) => (
            <span
              key={i}
              className="absolute text-white/15 select-none pointer-events-none"
              style={{
                left: `${(i * 6.5 + 2) % 98}%`,
                top: `${(i * 8.5 + 3) % 85}%`,
                fontSize: `${11 + (i % 4) * 4}px`,
              }}
            >
              ❄
            </span>
          ))}
        </div>

        {/* Zoom & Pan Camera Stage (1024x576 native, hardware-accelerated transform) */}
        <div
          className="absolute top-0 left-0 transition-transform duration-700 ease-out origin-top-left will-change-transform"
          style={{
            width: '1024px',
            height: '576px',
            transform: `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`,
          }}
        >
          {/* Christmas Tree & Gifts Background Image (Switches to Day 2 scene after Claiming J1) */}
          <img
            src={currentBgImage}
            alt={t('christmas.treeAlt')}
            className="w-full h-full object-fill select-none pointer-events-none transition-opacity duration-500"
            draggable={false}
          />

          {/* Invisible Hitbox on Gift #1 (Bottom Left, visible only when not yet claimed) */}
          {!isDoor1Claimed && (
            <button
              type="button"
              onClick={handleOpenGift1}
              style={{
                left: '1%',
                top: '72%',
                width: '14.8%',
                height: '22%',
              }}
              className="absolute z-20 select-none cursor-pointer bg-transparent border-0 outline-none ring-0 focus:outline-none focus:ring-0 active:opacity-60 transition-opacity"
              title={t('christmas.giftNumber', { day: 1 })}
              aria-label={t('christmas.giftAria', { day: 1 })}
            />
          )}

          {/* Invisible Hitbox on Gift #2 (Blue Box with #2 in front row, active when not yet claimed) */}
          {!isDoor2Claimed && (
            <button
              type="button"
              onClick={handleOpenGift2}
              style={{
                left: '15.2%',
                top: '72.5%',
                width: '12.2%',
                height: '21.5%',
              }}
              className="absolute z-20 select-none cursor-pointer bg-transparent border-0 outline-none ring-0 focus:outline-none focus:ring-0 active:opacity-60 transition-opacity"
              title={t('christmas.giftNumber', { day: 2 })}
              aria-label={t('christmas.giftAria', { day: 2 })}
            />
          )}

          {/* Invisible Hitbox on Gift #3 (Orange Box with #3 in front row) */}
          <button
            type="button"
            onClick={handleOpenGift3}
            style={{
              left: '25.5%',
              top: '73%',
              width: '11.8%',
              height: '21%',
            }}
            className="absolute z-20 select-none cursor-pointer bg-transparent border-0 outline-none ring-0 focus:outline-none focus:ring-0 active:opacity-60 transition-opacity"
            title={isDoor3Claimed ? t('christmas.giftClaimedTitle', { day: 3 }) : t('christmas.giftNumber', { day: 3 })}
            aria-label={t('christmas.giftAria', { day: 3 })}
          />

          {/* Invisible Hitbox on Gift #4 (Green Box with #4 in front row) */}
          <button
            type="button"
            onClick={handleOpenGift4}
            style={{
              left: '36.5%',
              top: '73%',
              width: '12%',
              height: '21%',
            }}
            className="absolute z-20 select-none cursor-pointer bg-transparent border-0 outline-none ring-0 focus:outline-none focus:ring-0 active:opacity-60 transition-opacity"
            title={isDoor4Claimed ? t('christmas.giftClaimedTitle', { day: 4 }) : t('christmas.giftNumber', { day: 4 })}
            aria-label={t('christmas.giftAria', { day: 4 })}
          />

          {/* Invisible Hitbox on Gift #5 (Purple Box with #5 in front row) */}
          <button
            type="button"
            onClick={handleOpenGift5}
            style={{
              left: '48.5%',
              top: '73%',
              width: '12%',
              height: '21%',
            }}
            className="absolute z-20 select-none cursor-pointer bg-transparent border-0 outline-none ring-0 focus:outline-none focus:ring-0 active:opacity-60 transition-opacity"
            title={isDoor5Claimed ? t('christmas.giftClaimedTitle', { day: 5 }) : t('christmas.giftNumber', { day: 5 })}
            aria-label={t('christmas.giftAria', { day: 5 })}
          />

          {/* Invisible Hitbox on Gift #6 (Cyan Box with #6 in front row) */}
          <button
            type="button"
            onClick={handleOpenGift6}
            style={{
              left: '60.5%',
              top: '73%',
              width: '12%',
              height: '21%',
            }}
            className="absolute z-20 select-none cursor-pointer bg-transparent border-0 outline-none ring-0 focus:outline-none focus:ring-0 active:opacity-60 transition-opacity"
            title={isDoor6Claimed ? t('christmas.giftClaimedTitle', { day: 6 }) : t('christmas.giftNumber', { day: 6 })}
            aria-label={t('christmas.giftAria', { day: 6 })}
          />

          {/* Invisible Hitbox on Gift #7 (Blue Box with #7 on middle row left) */}
          <button
            type="button"
            onClick={handleOpenGift7}
            style={{
              left: '6.8%',
              top: '63%',
              width: '10.5%',
              height: '16%',
            }}
            className="absolute z-20 select-none cursor-pointer bg-transparent border-0 outline-none ring-0 focus:outline-none focus:ring-0 active:opacity-60 transition-opacity"
            title={isDoor7Claimed ? t('christmas.giftClaimedTitle', { day: 7 }) : t('christmas.giftNumber', { day: 7 })}
            aria-label={t('christmas.giftAria', { day: 7 })}
          />

          {/* Invisible Hitbox on Gift #8 (Purple Box with #8 on middle row left) */}
          <button
            type="button"
            onClick={handleOpenGift8}
            style={{
              left: '15%',
              top: '61.5%',
              width: '10.5%',
              height: '16.5%',
            }}
            className="absolute z-20 select-none cursor-pointer bg-transparent border-0 outline-none ring-0 focus:outline-none focus:ring-0 active:opacity-60 transition-opacity"
            title={isDoor8Claimed ? t('christmas.giftClaimedTitle', { day: 8 }) : t('christmas.giftNumber', { day: 8 })}
            aria-label={t('christmas.giftAria', { day: 8 })}
          />

          {/* Invisible Hitbox on Gift #9 (Green Box with #9) */}
          <button
            type="button"
            onClick={handleOpenGift9}
            style={{
              left: '24%',
              top: '61.5%',
              width: '10.5%',
              height: '16.5%',
            }}
            className="absolute z-20 select-none cursor-pointer bg-transparent border-0 outline-none ring-0 focus:outline-none focus:ring-0 active:opacity-60 transition-opacity"
            title={isDoor9Claimed ? t('christmas.giftClaimedTitle', { day: 9 }) : t('christmas.giftNumber', { day: 9 })}
            aria-label={t('christmas.giftAria', { day: 9 })}
          />

          {/* Invisible Hitbox on Gift #10 (Orange/Red Box with #10) */}
          <button
            type="button"
            onClick={handleOpenGift10}
            style={{
              left: '34%',
              top: '60.5%',
              width: '10.5%',
              height: '17%',
            }}
            className="absolute z-20 select-none cursor-pointer bg-transparent border-0 outline-none ring-0 focus:outline-none focus:ring-0 active:opacity-60 transition-opacity"
            title={isDoor10Claimed ? t('christmas.giftClaimedTitle', { day: 10 }) : t('christmas.giftNumber', { day: 10 })}
            aria-label={t('christmas.giftAria', { day: 10 })}
          />

          {/* Invisible Hitbox on Gift #11 (Green Box with #11) */}
          <button
            type="button"
            onClick={handleOpenGift11}
            style={{
              left: '15%',
              top: '58%',
              width: '12.5%',
              height: '18.5%',
            }}
            className="absolute z-20 select-none cursor-pointer bg-transparent border-0 outline-none ring-0 focus:outline-none focus:ring-0 active:opacity-60 transition-opacity"
            title={isDoor11Claimed ? t('christmas.giftClaimedTitle', { day: 11 }) : t('christmas.giftNumber', { day: 11 })}
            aria-label={t('christmas.giftAria', { day: 11 })}
          />

          {/* Invisible Hitbox on Gift #12 (Blue Box with #12) */}
          <button
            type="button"
            onClick={handleOpenGift12}
            style={{
              left: '25%',
              top: '57%',
              width: '11.5%',
              height: '19%',
            }}
            className="absolute z-20 select-none cursor-pointer bg-transparent border-0 outline-none ring-0 focus:outline-none focus:ring-0 active:opacity-60 transition-opacity"
            title={isDoor12Claimed ? t('christmas.giftClaimedTitle', { day: 12 }) : t('christmas.giftNumber', { day: 12 })}
            aria-label={t('christmas.giftAria', { day: 12 })}
          />
        </div>

        {/* Floating Zoom Toggle Pill (Top-Right under header) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            play('navClick');
            setIsZoomed(z => !z);
          }}
          className="absolute top-16 right-3 z-30 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/70 hover:bg-black/90 border border-white/25 backdrop-blur-md text-white text-[11px] font-bold shadow-xl active:scale-95 transition-all"
        >
          {isZoomed ? (
            <>
              <ZoomOut className="w-3.5 h-3.5 text-yellow-300" />
              <span>{t('christmas.fullView')}</span>
            </>
          ) : (
            <>
              <ZoomIn className="w-3.5 h-3.5 text-yellow-300" />
              <span>{t('christmas.zoomDay', { day: activeDay })}</span>
            </>
          )}
        </button>

        {/* Dev / Test Controls (Floating Bottom-Left) */}
        {isDevOrMod && (
          <div 
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-3 left-3 z-30 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/75 border border-amber-500/30 text-[11px] text-amber-300 backdrop-blur-md shadow-lg"
          >
            <button
              onClick={() => {
                resetAdventTestClaims(user?.id);
                setAdventDayOverride(null);
                toast.info(t('christmas.testResetDone'));
              }}
              className="hover:text-amber-100 flex items-center gap-1 underline transition-colors"
            >
              <RotateCcw className="w-3 h-3" /> {t('christmas.resetTests')}
            </button>
            <span>•</span>
            <button
              onClick={() => {
                const nextDay = activeDay === 1 ? 2 : activeDay === 2 ? 3 : activeDay === 3 ? 25 : 1;
                setAdventDayOverride(nextDay);
                toast.info(t('christmas.focusDay', { day: nextDay }));
              }}
              className="hover:text-amber-100 underline transition-colors"
            >
              {t('christmas.focusDayShort', { day: activeDay })}
            </button>
          </div>
        )}

        {/* Subtle Top & Bottom Vignettes */}
        <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/60 to-transparent pointer-events-none z-20" />
      </div>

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
