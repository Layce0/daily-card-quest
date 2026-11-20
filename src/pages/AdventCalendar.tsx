import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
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
import type { PackAnimationType } from '@/components/PackOpeningAnimation';
import type { GameCard } from '@/types/card';
import { toast } from 'sonner';
import { ChevronLeft, ZoomIn, ZoomOut, RotateCcw, Sparkles, Gift, Check, Lock, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { drawChristmasPackCards, CHRISTMAS_BOOSTER_IMAGE_URL } from '@/lib/christmasBooster';
import { localizePackName, localizePotionName } from '@/lib/catalogI18n';
import packNoelImg from '@/assets/pack-noel.png';

// Tree images (progressively updated as gifts are opened)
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
import christmasTreeDay14Img from '/christmas-tree-gifts-day14.jpg';
import christmasTreeDay15Img from '/christmas-tree-gifts-day15.jpg';
import christmasTreeDay16Img from '/christmas-tree-gifts-day16.jpg';
import christmasTreeDay17Img from '/christmas-tree-gifts-day17.jpg';
import christmasTreeDay18Img from '/christmas-tree-gifts-day18.jpg';
import christmasTreeDay19Img from '/christmas-tree-gifts-day19.jpg';
import christmasTreeDay20Img from '/christmas-tree-gifts-day20.jpg';
import christmasTreeDay21Img from '/christmas-tree-gifts-day21.jpg';
import christmasTreeDay22Img from '/christmas-tree-gifts-day22.jpg';
import christmasTreeDay23Img from '/christmas-tree-gifts-day23.jpg';
import christmasTreeDay24Img from '/christmas-tree-gifts-day24.jpg';
import christmasTreeDay25Img from '/christmas-tree-gifts-day25.jpg';
import christmasTreeCompletedImg from '/christmas-tree-completed.jpg';
import { MerryChristmasDialog } from '@/components/christmas/MerryChristmasDialog';

const TREE_BACKGROUNDS: Record<number, string> = {
  1: christmasTreeImg,
  2: christmasTreeDay2Img,
  3: christmasTreeDay3Img,
  4: christmasTreeDay4Img,
  5: christmasTreeDay5Img,
  6: christmasTreeDay6Img,
  7: christmasTreeDay7Img,
  8: christmasTreeDay8Img,
  9: christmasTreeDay9Img,
  10: christmasTreeDay10Img,
  11: christmasTreeDay11Img,
  12: christmasTreeDay12Img,
  13: christmasTreeDay13Img,
  14: christmasTreeDay14Img,
  15: christmasTreeDay15Img,
  16: christmasTreeDay16Img,
  17: christmasTreeDay17Img,
  18: christmasTreeDay18Img,
  19: christmasTreeDay19Img,
  20: christmasTreeDay20Img,
  21: christmasTreeDay21Img,
  22: christmasTreeDay22Img,
  23: christmasTreeDay23Img,
  24: christmasTreeDay24Img,
  25: christmasTreeDay25Img,
};

// Focal coordinates (x%, y%) for each gift in the 1024x576 scene
const DAY_FOCUS_BASE: Record<number, { x: number; y: number }> = {
  // Front row (bottom floor)
  1:  { x: 9.25, y: 83.5 },
  2:  { x: 22,   y: 83 },
  3:  { x: 32.5, y: 84 },
  4:  { x: 43.5, y: 84 },
  5:  { x: 55.75, y: 84.5 },
  6:  { x: 67,   y: 85 },
  14: { x: 75.75, y: 85 },
  15: { x: 84.25, y: 84.5 },
  16: { x: 93,   y: 84 },

  // Middle row
  7:  { x: 12.25, y: 70.5 },
  8:  { x: 20.5, y: 68 },
  9:  { x: 29.5, y: 70 },
  10: { x: 39,   y: 68 },
  25: { x: 50.75, y: 68 },
  23: { x: 62.25, y: 67.75 },
  19: { x: 71.25, y: 69.75 },
  22: { x: 77.75, y: 69.75 },
  17: { x: 84.5, y: 71.5 },
  18: { x: 90.75, y: 69.75 },

  // Top / back row
  11: { x: 26.5, y: 55.75 },
  12: { x: 37,   y: 55 },
  13: { x: 50,   y: 60 },
  24: { x: 61.5, y: 55.25 },
  20: { x: 70.5, y: 55.25 },
  21: { x: 80,   y: 58.25 },
};

/** Returns the exact focus and hitbox position depending on current scene progression */
function getGiftPosition(day: number, sceneDay: number): { x: number; y: number } {
  // Day 25: Sole remaining grand gift in day 25 image (sceneDay >= 24)
  if (sceneDay >= 24) {
    if (day === 25) return { x: 50.3, y: 70.2 };
  }
  // Day 24+: Layout in day 24 image (sceneDay >= 23)
  if (sceneDay >= 23) {
    if (day === 24) return { x: 61.2, y: 57.3 };
    if (day === 25) return { x: 50.3, y: 70.2 };
  }
  // Day 23+: Layout in day 23 image (sceneDay >= 22)
  if (sceneDay >= 22) {
    if (day === 23) return { x: 69.3, y: 66.6 };
    if (day === 24) return { x: 61.1, y: 57.1 };
    if (day === 25) return { x: 50.3, y: 70.4 };
  }
  // Day 22+: Layout for remaining boxes in day 22 image
  if (sceneDay >= 21) {
    if (day === 22) return { x: 37.1, y: 65.8 };
    if (day === 23) return { x: 70.6, y: 65.3 };
    if (day === 24) return { x: 58.6, y: 64.7 };
    if (day === 25) return { x: 51.6, y: 73.0 };
  }
  // Day 21 layout
  if (sceneDay >= 20) {
    if (day === 21) return { x: 79.0, y: 64.8 };
    if (day === 22) return { x: 70.0, y: 72.8 };
    if (day === 23) return { x: 37.1, y: 73.0 };
    if (day === 24) return { x: 62.2, y: 60.0 };
    if (day === 25) return { x: 51.0, y: 72.7 };
  }
  // Day 20: In day 20 image, blue box labeled 20
  if (day === 20 && sceneDay >= 19) {
    return { x: 70.5, y: 58.8 };
  }
  // Day 19: In day 19 image, blue box labeled 19 in second row
  if (day === 19 && sceneDay >= 18) {
    return { x: 71.8, y: 70.5 };
  }
  // Day 18: In day 18 image, yellow box labeled 18 at right
  if (day === 18 && sceneDay >= 17) {
    return { x: 89.5, y: 70 };
  }
  // Day 14: In day 14 image, green box labeled 14 in front right
  if (day === 14 && sceneDay >= 14) {
    return { x: 76.5, y: 84.5 };
  }
  // Day 15: Red box labeled 15 in front right
  if (day === 15 && sceneDay >= 14) {
    return { x: 85, y: 84.5 };
  }
  // Day 13: In day 13 image, purple box labeled 13 is in the front right row
  if (day === 13 && sceneDay >= 13) {
    return { x: 72.5, y: 84.5 };
  }
  // Day 12: In day 12 image, blue box labeled 12 on tree/stand
  if (day === 12 && sceneDay >= 11) {
    return { x: 36.5, y: 55.5 };
  }
  // Day 11: In day 11 image (and day 10), green box labeled 11 on the left stand
  if (day === 11 && sceneDay >= 10) {
    return { x: 26.5, y: 56.5 };
  }
  // Day 10: In day 10 image, red box labeled 10 in front center-left
  if (day === 10 && sceneDay >= 9) {
    return { x: 38.5, y: 69 };
  }
  // Day 9: In day 9 image, green box labeled 9 in front left
  if (day === 9 && sceneDay >= 8) {
    return { x: 29.5, y: 70 };
  }
  return DAY_FOCUS_BASE[day] || { x: 50, y: 70 };
}

export default function AdventCalendarPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const { user, isAdmin, isModerator } = useAuth();
  const { play } = useSfx();
  const { doors, claims = [], todayDay, isPreview } = useAdventCalendar();
  const { mutateAsync: claimDoor, isPending: isClaiming } = useClaimAdventDoor();

  const isDevOrMod = import.meta.env.DEV || isAdmin || isModerator;

  const [openingDoor, setOpeningDoor] = useState<AdventDoor | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);
  const [showMerryChristmasModal, setShowMerryChristmasModal] = useState(false);
  const [toolsHidden, setToolsHidden] = useState(() => {
    try {
      return localStorage.getItem('flipz_advent_tools_hidden') === 'true';
    } catch {
      return false;
    }
  });

  const toggleTools = (hide: boolean) => {
    setToolsHidden(hide);
    try {
      localStorage.setItem('flipz_advent_tools_hidden', String(hide));
    } catch {}
  };
  const lastClaimedDayRef = useRef<number | null>(null);

  // Pack reveal state (opens full booster flow)
  const [packRevealCards, setPackRevealCards] = useState<GameCard[]>([]);
  const [isPackRevealing, setIsPackRevealing] = useState(false);
  const [packRevealType, setPackRevealType] = useState<PackAnimationType>('standard');
  const [packRevealName, setPackRevealName] = useState<string>('Booster Standard');
  const [packRevealImage, setPackRevealImage] = useState<string | null>(null);

  // Redirect if event is explicitly turned off
  useEffect(() => {
    if (!isPreview && !isChristmasEventActive()) {
      toast.info(t('christmas.notActive'));
      navigate('/', { replace: true });
    }
  }, [navigate, t, isPreview]);

  // Container viewport dimensions for camera transform
  const containerRef = useRef<HTMLDivElement>(null);
  const calendarStripRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 390,
    height: typeof window !== 'undefined' ? window.innerHeight - 120 : 700,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setContainerSize({ width: rect.width, height: rect.height });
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

  // Production always focuses today's UTC gift, regardless of missed earlier days.
  const hasOverride = isPreview && Boolean(localStorage.getItem('flipz_advent_day_override'));
  const firstUnclaimedDoor = doors.find(d => !d.claimed);
  const activeDay = (!isPreview || hasOverride) && todayDay
    ? todayDay
    : (firstUnclaimedDoor ? firstUnclaimedDoor.day : 25);
  const activeDoor = doors.find(door => door.day === activeDay);
  const canOpenActiveDoor = !!activeDoor && (isPreview || (!activeDoor.claimed && activeDoor.status === 'available'));

  useEffect(() => {
    const strip = calendarStripRef.current;
    const active = strip?.querySelector<HTMLElement>('[aria-current="date"]');
    if (strip && active) {
      strip.scrollLeft = active.offsetLeft - strip.clientWidth / 2 + active.offsetWidth / 2;
    }
  }, [activeDay]);

  // Background scene progression: image updates based on test override or highest claimed day (up to day 25)
  const isDay25Claimed = claims.includes(25);
  const maxClaimedDay = claims.length > 0 ? Math.max(...claims) : 0;
  const sceneDay = hasOverride && todayDay
    ? Math.min(25, todayDay)
    : Math.min(25, maxClaimedDay + 1);

  // If day 25 is claimed, display the completed tree with NO gifts!
  const currentBgImage = isDay25Claimed
    ? christmasTreeCompletedImg
    : (TREE_BACKGROUNDS[sceneDay] || christmasTreeImg);

  const treeFocus = { x: 50, y: 43 };
  const focus = isDay25Claimed
    ? treeFocus
    : getGiftPosition(activeDay, sceneDay);

  // Camera transform calculations
  const { scale, tx, ty } = useMemo(() => {
    const W = containerSize.width;
    const H = containerSize.height;

    if (!isZoomed) {
      // Full view: contain entire 1024x576 scene
      const fullScale = Math.min(W / 1024, H / 576);
      const renderedW = 1024 * fullScale;
      const renderedH = 576 * fullScale;
      return {
        scale: fullScale,
        tx: (W - renderedW) / 2,
        ty: (H - renderedH) / 2,
      };
    }

    // Zoomed view: focus on active gift or tree
    const coverScale = Math.max(W / 1024, H / 576);
    const zoomScale = coverScale * (isDay25Claimed ? 1.15 : 1.35);
    const renderedW = 1024 * zoomScale;
    const renderedH = 576 * zoomScale;

    const targetX = (focus.x / 100) * renderedW;
    const targetY = (focus.y / 100) * renderedH;
    const desiredX = W * 0.5;
    const desiredY = isDay25Claimed ? H * 0.48 : H * 0.74;

    let targetTx = desiredX - targetX;
    let targetTy = desiredY - targetY;
    targetTx = Math.min(0, Math.max(W - renderedW, targetTx));
    targetTy = Math.min(0, Math.max(H - renderedH, targetTy));

    return { scale: zoomScale, tx: targetTx, ty: targetTy };
  }, [containerSize, isZoomed, focus, isDay25Claimed]);

  // Handle gift click (universal for days 1 to 25)
  const handleOpenGift = (day: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    play('navClick');

    const door = doors.find(d => d.day === day);
    if (!door) return;

    if (!isPreview && !user) {
      toast.error(t('shop.mustBeConnected'));
      return;
    }
    if (!isPreview && !door.claimed && door.status !== 'available') {
      toast.info(t('christmas.waitMore'));
      return;
    }

    if (door.claimed) {
      if (isPreview) {
        // In dev mode, allow re-opening already claimed doors to review animations & cards
        setOpeningDoor(door);
      } else {
        toast.info(t('christmas.giftAlreadyClaimed', { day, reward: rewardName(door.reward) }));
      }
    } else {
      setOpeningDoor(door);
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

  // Claim reward -> immediately opens the Booster Pack reveal flow!
  const handleClaim = async (day: number) => {
    try {
      lastClaimedDayRef.current = day;
      const receipt = await claimDoor(day);
      const isDay25 = day === 25;
      const cards = receipt.simulated
        ? await drawChristmasPackCards({
          count: receipt.reward.pack?.cardCount ?? 5,
          luck: receipt.reward.pack?.luck ?? 1,
        })
        : receipt.cards;

      play('collectSuccess');
      setOpeningDoor(null);
      if (isPreview && receipt.simulated && todayDay === day && day < 25) {
        setAdventDayOverride(day + 1);
      }

      if (cards.length > 0) {
        if (user && !receipt.simulated) {
          queryClient.invalidateQueries({ queryKey: ['user-cards', user.id] });
          queryClient.invalidateQueries({ queryKey: ['user-card-stats', user.id] });
        }
        setPackRevealCards(cards);
        setPackRevealType('noel');
        setPackRevealName(localizePackName(receipt.reward.pack?.name || t('packNames.noel'), t));
        setPackRevealImage(CHRISTMAS_BOOSTER_IMAGE_URL || packNoelImg);
        setIsPackRevealing(true);
        play('packTear');
      } else if (receipt.alreadyClaimed) {
        toast.info(t('christmas.giftAlreadyClaimed', { day, reward: rewardName(receipt.reward) }));
        if (isDay25) {
          setShowMerryChristmasModal(true);
        }
      } else {
        toast.success(t('christmas.giftClaimedSuccess', { day }));
        if (isDay25) {
          setShowMerryChristmasModal(true);
        }
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('christmas.claimError'));
    }
  };

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#0a1628] text-white overflow-hidden pb-16 select-none relative">
      {/* Floating Header */}
      <header className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-4 pt-3 pb-2 bg-gradient-to-b from-black/85 via-black/50 to-transparent backdrop-blur-[2px] pointer-events-auto">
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

        {/* Claimed badge count */}
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/80 border border-slate-700/60 text-[11px] font-bold shadow-md">
          <span className="text-yellow-300 font-black">{claims.length}/25</span>
          <span className="text-emerald-400 font-black">🎁</span>
        </div>
      </header>

      {/* Déroulé d'en haut : Bandeau horizontal déroulant des 25 jours */}
      <div 
        ref={calendarStripRef}
        role="group"
        aria-label={t('christmas.calendarDays')}
        className="absolute top-14 left-0 right-0 z-30 flex items-center gap-1.5 px-3 py-1.5 overflow-x-auto no-scrollbar pointer-events-auto bg-gradient-to-b from-black/70 via-black/35 to-transparent backdrop-blur-[2px]"
      >
        {doors.map((door) => {
          const isClaimed = !!door.claimed;
          const isActive = activeDay === door.day;
          const isDay25 = door.day === 25;

          return (
            <button
              key={door.day}
              type="button"
              aria-current={isActive ? 'date' : undefined}
              aria-label={t(isClaimed ? 'christmas.dayClaimed' : 'christmas.giftNumber', { day: door.day })}
              onClick={(e) => {
                e.stopPropagation();
                play('navClick');
                if (isPreview) {
                  setAdventDayOverride(door.day);
                }
                handleOpenGift(door.day);
              }}
              className={cn(
                "flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black shrink-0 transition-all active:scale-95 shadow-md border cursor-pointer",
                isActive
                  ? "bg-gradient-to-r from-yellow-400 to-amber-500 text-amber-950 border-yellow-200 shadow-[0_0_12px_rgba(250,204,21,0.6)] scale-105"
                  : isClaimed
                    ? "bg-emerald-950/75 border-emerald-500/50 text-emerald-300 hover:bg-emerald-900/90"
                    : isDay25
                      ? "bg-amber-950/75 border-amber-400/50 text-amber-300 hover:bg-amber-900/90"
                      : "bg-slate-900/80 border-slate-700/60 text-slate-300 hover:bg-slate-800"
              )}
            >
              <span>J{door.day}</span>
              {isClaimed ? (
                <Check className="w-3 h-3 text-emerald-300" aria-hidden="true" />
              ) : isDay25 ? (
                <Sparkles className="w-3 h-3 text-yellow-300" aria-hidden="true" />
              ) : (
                <Gift className="w-3 h-3 opacity-60" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {/* Full-Screen Interactive Viewport (Design de base) */}
      <div 
        ref={containerRef}
        onClick={() => {
          play('navClick');
          toast.info(t('christmas.waitMore'));
        }}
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

        {/* Zoom & Pan Camera Stage (1024x576 native scene) */}
        <div
          className="absolute top-0 left-0 transition-transform duration-700 ease-out origin-top-left will-change-transform motion-reduce:transition-none"
          style={{
            width: '1024px',
            height: '576px',
            transform: `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`,
          }}
        >
          {/* Christmas Tree & Gifts Background Image */}
          <img
            src={currentBgImage}
            alt={t('christmas.treeAlt')}
            className="w-full h-full object-fill select-none pointer-events-none transition-opacity duration-500"
            draggable={false}
          />

          {/* Interactive Tree Hitbox when completed (day 25 claimed) */}
          {isDay25Claimed && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                play('legendaryReveal');
                setShowMerryChristmasModal(true);
              }}
              style={{
                left: '26%',
                top: '5%',
                width: '48%',
                height: '80%',
              }}
              className="absolute select-none cursor-pointer bg-transparent border-0 outline-none ring-0 focus:outline-none focus:ring-0 active:scale-95 transition-transform z-30"
              title={t('christmas.admireTree')}
              aria-label={t('christmas.merryChristmas')}
            />
          )}

          {/* Interactive Hitbox for gifts across the scene (hidden when all gifts are opened) */}
          {!isDay25Claimed && Array.from({ length: 25 }, (_, i) => i + 1).map((day) => {
            const coord = getGiftPosition(day, sceneDay);
            const door = doors.find(d => d.day === day);
            const isClaimed = !!door?.claimed;
            const isActive = activeDay === day;

            return (
              <button
                key={day}
                type="button"
                onClick={(e) => handleOpenGift(day, e)}
                style={{
                  left: `${Math.max(0, coord.x - (day === 25 ? 7 : (isActive ? 6.5 : 5.5)))}%`,
                  top: `${Math.max(0, coord.y - (day === 25 ? 10 : (isActive ? 9.5 : 8)))}%`,
                  width: day === 25 ? '14%' : (isActive ? '13%' : '11%'),
                  height: day === 25 ? '20%' : (isActive ? '19%' : '16%'),
                }}
                className={cn(
                  "absolute select-none cursor-pointer bg-transparent border-0 outline-none ring-0 focus:outline-none focus:ring-0 active:opacity-60 transition-all",
                  isActive ? "z-[25]" : isClaimed && !isPreview ? "z-10 pointer-events-none" : "z-20"
                )}
                title={isClaimed ? t('christmas.giftClaimedTitle', { day }) : t('christmas.giftNumber', { day })}
                aria-label={t('christmas.giftAria', { day })}
              />
            );
          })}
        </div>

        {/* Floating Zoom Toggle Pill (Top-Right below top strip) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            play('navClick');
            setIsZoomed(z => !z);
          }}
          className="absolute top-28 right-3 z-30 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/70 hover:bg-black/90 border border-white/25 backdrop-blur-md text-white text-[11px] font-bold shadow-xl active:scale-95 transition-all"
        >
          {isZoomed ? (
            <>
              <ZoomOut className="w-3.5 h-3.5 text-yellow-300" />
              <span>{t('christmas.fullView')}</span>
            </>
          ) : (
            <>
              <ZoomIn className="w-3.5 h-3.5 text-yellow-300" />
              <span>{isDay25Claimed ? t('christmas.treeFocus') : t('christmas.zoomDay', { day: activeDay })}</span>
            </>
          )}
        </button>

        {/* Dev / Test Controls (Floating Bottom-Left, with Hide/Show Toggle) */}
        {isDevOrMod && toolsHidden && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleTools(false);
            }}
            className="absolute bottom-3 left-3 z-30 p-2 rounded-xl bg-black/75 hover:bg-black/90 border border-amber-500/30 text-amber-300 backdrop-blur-md shadow-lg active:scale-95 transition-all"
            title="Afficher les outils de test"
            aria-label="Afficher les outils de test"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        )}
        {isDevOrMod && !toolsHidden && (
          <div 
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-3 left-3 z-30 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/75 border border-amber-500/30 text-[11px] text-amber-300 backdrop-blur-md shadow-lg"
          >
            <button
              onClick={() => toggleTools(true)}
              className="hover:text-amber-100 flex items-center gap-1 transition-colors pr-1.5 border-r border-amber-500/30 text-amber-400/80 hover:text-amber-200"
              title="Masquer les outils de test"
              aria-label="Masquer les outils de test"
            >
              <EyeOff className="w-3 h-3" />
            </button>
            <button
              onClick={async () => {
                await resetAdventTestClaims(user?.id);
                setAdventDayOverride(null);
                queryClient.setQueryData(['advent-claims', user?.id, 'preview'], []);
                await queryClient.invalidateQueries({ queryKey: ['advent-claims', user?.id] });
                setOpeningDoor(null);
                toast.info(t('christmas.testResetDone'));
              }}
              className="hover:text-amber-100 flex items-center gap-1 underline transition-colors"
            >
              <RotateCcw className="w-3 h-3" /> {t('christmas.resetTests')}
            </button>
            <span>•</span>
            <button
              onClick={() => {
                const nextDay = activeDay < 25 ? activeDay + 1 : 1;
                setAdventDayOverride(nextDay);
                toast.info(t('christmas.focusDay', { day: nextDay }));
              }}
              className="hover:text-amber-100 underline transition-colors"
            >
              {t('christmas.focusDayShort', { day: activeDay })}
            </button>
            <span>•</span>
            <button
              onClick={async () => {
                if (!claims.includes(25)) {
                  await claimDoor(25);
                }
                setShowMerryChristmasModal(true);
              }}
              className="hover:text-amber-100 underline transition-colors"
            >
              J25 Noël 🎉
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
          if (lastClaimedDayRef.current === 25 || isDay25Claimed) {
            setShowMerryChristmasModal(true);
          }
        }}
        packType={packRevealType}
        packName={packRevealName}
        packImageUrl={packRevealImage}
      />

      {/* Grand "Joyeux Noël" Celebration Dialog */}
      <MerryChristmasDialog
        isOpen={showMerryChristmasModal}
        onClose={() => setShowMerryChristmasModal(false)}
      />

      {/* Bottom Navigation */}
      <Navigation />
    </div>
  );
}
