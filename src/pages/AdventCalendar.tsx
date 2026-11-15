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
import { ChevronLeft, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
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
};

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

export default function AdventCalendarPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const { user, isAdmin, isModerator } = useAuth();
  const { play } = useSfx();
  const { doors, claims = [], todayDay } = useAdventCalendar();
  const { mutateAsync: claimDoor, isPending: isClaiming } = useClaimAdventDoor();

  const isDevOrMod = import.meta.env.DEV || isAdmin || isModerator;

  const [openingDoor, setOpeningDoor] = useState<AdventDoor | null>(null);
  const [isZoomed, setIsZoomed] = useState(true);

  // Pack reveal state (opens full booster flow)
  const [packRevealCards, setPackRevealCards] = useState<GameCard[]>([]);
  const [isPackRevealing, setIsPackRevealing] = useState(false);
  const [packRevealType, setPackRevealType] = useState<PackAnimationType>('standard');
  const [packRevealName, setPackRevealName] = useState<string>('Booster Standard');
  const [packRevealImage, setPackRevealImage] = useState<string | null>(null);

  // Redirect if event is explicitly turned off
  useEffect(() => {
    if (!isChristmasEventActive()) {
      toast.info(t('christmas.notActive'));
      navigate('/', { replace: true });
    }
  }, [navigate, t]);

  // Container viewport dimensions for camera transform
  const containerRef = useRef<HTMLDivElement>(null);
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

  // Compute active day:
  // If user selected an override in test tools, focus that day.
  // Otherwise, automatically focus the first unclaimed door (Day 1 -> Day 2 -> ... -> Day 25).
  const firstUnclaimedDoor = doors.find(d => !d.claimed);
  const activeDay = (todayDay && todayDay >= 1 && todayDay <= 25)
    ? todayDay
    : (firstUnclaimedDoor ? firstUnclaimedDoor.day : 25);
  const focus = DAY_FOCUS[activeDay] || { x: 50, y: 70 };

  // Background scene progression: image updates based on highest claimed day (up to day 13)
  const maxClaimedDay = claims.length > 0 ? Math.max(...claims) : 0;
  const currentBgImage = TREE_BACKGROUNDS[Math.min(13, maxClaimedDay + 1)] || christmasTreeImg;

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

    // Zoomed view: focus on active gift
    const coverScale = Math.max(W / 1024, H / 576);
    const zoomScale = coverScale * 1.35;
    const renderedW = 1024 * zoomScale;
    const renderedH = 576 * zoomScale;

    const targetX = (focus.x / 100) * renderedW;
    const targetY = (focus.y / 100) * renderedH;
    const desiredX = W * 0.5;
    const desiredY = H * 0.74;

    let targetTx = desiredX - targetX;
    let targetTy = desiredY - targetY;
    targetTx = Math.min(0, Math.max(W - renderedW, targetTx));
    targetTy = Math.min(0, Math.max(H - renderedH, targetTy));

    return { scale: zoomScale, tx: targetTx, ty: targetTy };
  }, [containerSize, isZoomed, focus]);

  // Handle gift click (universal for days 1 to 25)
  const handleOpenGift = (day: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    play('navClick');

    const door = doors.find(d => d.day === day);
    if (!door) return;

    // In dev / test mode, allow opening ANY door freely without restriction
    if (!isDevOrMod) {
      const previousUnclaimed = doors.filter(d => d.day < day && !d.claimed);
      if (previousUnclaimed.length > 0) {
        toast.info(t('christmas.openPreviousGifts'));
        return;
      }
    }

    if (door.claimed) {
      if (isDevOrMod) {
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
      await claimDoor(day);
      play('collectSuccess');
      setOpeningDoor(null);

      // If user had a test day override, smoothly advance focus to the next day
      if (todayDay && todayDay === day && day < 25) {
        setAdventDayOverride(day + 1);
      }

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

        {/* Claimed badge chips */}
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/80 border border-slate-700/60 text-[11px] font-bold shadow-md max-w-[50vw] overflow-x-auto no-scrollbar">
          <span className="text-yellow-300 font-black shrink-0">{t('christmas.dayLabel', { day: activeDay })}</span>
          {claims.slice().sort((a, b) => a - b).map(d => (
            <span key={d} className="text-emerald-400 font-black shrink-0" title={t('christmas.dayClaimed', { day: d })}>
              J{d}✓
            </span>
          ))}
        </div>
      </header>

      {/* Full-Screen Interactive Viewport */}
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
          className="absolute top-0 left-0 transition-transform duration-700 ease-out origin-top-left will-change-transform"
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

          {/* Interactive Hitbox for ALL 25 Gifts across the scene */}
          {Array.from({ length: 25 }, (_, i) => i + 1).map((day) => {
            const coord = DAY_FOCUS[day];
            if (!coord) return null;
            const door = doors.find(d => d.day === day);
            const isClaimed = !!door?.claimed;
            const isActive = activeDay === day;

            return (
              <button
                key={day}
                type="button"
                onClick={(e) => handleOpenGift(day, e)}
                style={{
                  left: `${Math.max(0, coord.x - (isActive ? 7.5 : 6))}%`,
                  top: `${Math.max(0, coord.y - (isActive ? 11 : 9))}%`,
                  width: isActive ? '15%' : '12%',
                  height: isActive ? '22%' : '18%',
                }}
                className={cn(
                  "absolute select-none cursor-pointer bg-transparent border-0 outline-none ring-0 focus:outline-none focus:ring-0 active:opacity-60 transition-all",
                  isActive ? "z-25" : "z-20"
                )}
                title={isClaimed ? t('christmas.giftClaimedTitle', { day }) : t('christmas.giftNumber', { day })}
                aria-label={t('christmas.giftAria', { day })}
              />
            );
          })}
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
                const nextDay = activeDay < 25 ? activeDay + 1 : 1;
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
