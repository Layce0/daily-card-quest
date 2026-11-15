import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Gift, Sparkles } from 'lucide-react';
import type { AdventDoor } from '@/hooks/useAdventCalendar';
import { localizeChristmasMessage, localizePackName, localizePotionName } from '@/lib/catalogI18n';
import { useSfx } from '@/hooks/useSfx';
import { cn } from '@/lib/utils';

// Reward image assets
import packStandardImg from '@/assets/pack-standard-5.png';
import packLuckyImg from '@/assets/pack-lucky-5.png';
import packUltraImg from '@/assets/pack-ultra-5.png';
import boostLuckImg from '@/assets/boost-luck.png';
import inventoryBagImg from '@/assets/inventory-bag.png';
import cardBackImg from '@/assets/card-back.png';
import packNoelImg from '@/assets/pack-noel.png';
import { CHRISTMAS_BOOSTER_IMAGE_URL } from '@/lib/christmasBooster';

interface AdventOpeningDialogProps {
  door: AdventDoor | null;
  onClose: () => void;
  onClaim: (day: number) => Promise<void>;
  isClaiming: boolean;
}

// Stage images:
// Stage 0: 1ère image (Cadeau intact avec ruban rouge)
// Stage 1: 2ème image (Premières fissures)
// Stage 2: 4ème image uploadée (Grosses fissures, boîte qui craque)
// Stage 3: 3ème image uploadée (Boîte ouverte avec rabats en carton)
// Stage images Day 1 (Yellow box #1)
const STAGE_IMAGES_DAY1 = [
  '/christmas/gift-opening/gift-stage-0.png',
  '/christmas/gift-opening/gift-stage-1.png',
  '/christmas/gift-opening/gift-stage-2.png',
  '/christmas/gift-opening/gift-stage-3.png',
] as const;

// Stage images Day 2 (Blue box #2 with cyan ribbons & stars)
// Stage images Day 3 (Yellow box #3 with red ribbon)
const STAGE_IMAGES_DAY3 = [
  '/christmas/gift-opening/gift3-stage-0.png',
  '/christmas/gift-opening/gift3-stage-1.png',
  '/christmas/gift-opening/gift3-stage-2.png',
  '/christmas/gift-opening/gift3-stage-3.png',
] as const;

// Stage images Day 4 (Green box #4 with green ribbon)
const STAGE_IMAGES_DAY4 = [
  '/christmas/gift-opening/gift4-stage-0.png',
  '/christmas/gift-opening/gift4-stage-1.png',
  '/christmas/gift-opening/gift4-stage-2.png',
  '/christmas/gift-opening/gift4-stage-3.png',
] as const;

// Stage images Day 5 (Purple box #5 with purple ribbons)
const STAGE_IMAGES_DAY5 = [
  '/christmas/gift-opening/gift5-stage-0.png',
  '/christmas/gift-opening/gift5-stage-1.png',
  '/christmas/gift-opening/gift5-stage-2.png',
  '/christmas/gift-opening/gift5-stage-3.png',
] as const;

// Stage images Day 6 (Cyan/blue box #6 with pink stars)
const STAGE_IMAGES_DAY6 = [
  '/christmas/gift-opening/gift6-stage-0.png',
  '/christmas/gift-opening/gift6-stage-1.png',
  '/christmas/gift-opening/gift6-stage-2.png',
  '/christmas/gift-opening/gift6-stage-3.png',
] as const;

// Stage images Day 7 (Blue box #7 with pink stars)
const STAGE_IMAGES_DAY7 = [
  '/christmas/gift-opening/gift7-stage-0.png',
  '/christmas/gift-opening/gift7-stage-1.png',
  '/christmas/gift-opening/gift7-stage-2.png',
  '/christmas/gift-opening/gift7-stage-3.png',
] as const;

// Stage images Day 8 (Purple box #8 with diamonds)
const STAGE_IMAGES_DAY8 = [
  '/christmas/gift-opening/gift8-stage-0.png',
  '/christmas/gift-opening/gift8-stage-1.png',
  '/christmas/gift-opening/gift8-stage-2.png',
  '/christmas/gift-opening/gift8-stage-3.png',
] as const;

const STAGE_IMAGES_DAY2 = [
  '/christmas/gift-opening/gift2-stage-0.png',
  '/christmas/gift-opening/gift2-stage-1.png',
  '/christmas/gift-opening/gift2-stage-2.png',
  '/christmas/gift-opening/gift2-stage-3.png',
] as const;

// Stage images Day 9 (Bright green box #9 with yellow sparkles)
const STAGE_IMAGES_DAY9 = [
  '/christmas/gift-opening/gift9-stage-0.png',
  '/christmas/gift-opening/gift9-stage-1.png',
  '/christmas/gift-opening/gift9-stage-2.png',
  '/christmas/gift-opening/gift9-stage-3.png',
] as const;

// Stage images Day 10 (Orange/red box #10 with red ribbon)
const STAGE_IMAGES_DAY10 = [
  '/christmas/gift-opening/gift10-stage-0.png',
  '/christmas/gift-opening/gift10-stage-1.png',
  '/christmas/gift-opening/gift10-stage-2.png',
  '/christmas/gift-opening/gift10-stage-3.png',
] as const;

// Stage images Day 11 (Bright green box #11 with yellow sparkles)
const STAGE_IMAGES_DAY11 = [
  '/christmas/gift-opening/gift11-stage-0.png',
  '/christmas/gift-opening/gift11-stage-1.png',
  '/christmas/gift-opening/gift11-stage-2.png',
  '/christmas/gift-opening/gift11-stage-3.png',
] as const;

// Stage images Day 12 (Cyan/blue box #12 with pink stars)
const STAGE_IMAGES_DAY12 = [
  '/christmas/gift-opening/gift12-stage-0.png',
  '/christmas/gift-opening/gift12-stage-1.png',
  '/christmas/gift-opening/gift12-stage-2.png',
  '/christmas/gift-opening/gift12-stage-3.png',
] as const;

// Stage images Day 13 (Purple/pink box #13 with sparkles)
const STAGE_IMAGES_DAY13 = [
  '/christmas/gift-opening/gift13-stage-0.png',
  '/christmas/gift-opening/gift13-stage-1.png',
  '/christmas/gift-opening/gift13-stage-2.png',
  '/christmas/gift-opening/gift13-stage-3.png',
] as const;

// Stage images Day 14 (Green box #14 with red ribbon & yellow sparkles)
const STAGE_IMAGES_DAY14 = [
  '/christmas/gift-opening/gift14-stage-0.png',
  '/christmas/gift-opening/gift14-stage-1.png',
  '/christmas/gift-opening/gift14-stage-2.png',
  '/christmas/gift-opening/gift14-stage-3.png',
] as const;

// Stage images Day 15 (Orange/red box #15 with yellow sparkles)
const STAGE_IMAGES_DAY15 = [
  '/christmas/gift-opening/gift15-stage-0.png',
  '/christmas/gift-opening/gift15-stage-1.png',
  '/christmas/gift-opening/gift15-stage-2.png',
  '/christmas/gift-opening/gift15-stage-3.png',
] as const;

// Stage images Day 16 (Purple/pink box #16 with star sparkles)
const STAGE_IMAGES_DAY16 = [
  '/christmas/gift-opening/gift16-stage-0.png',
  '/christmas/gift-opening/gift16-stage-1.png',
  '/christmas/gift-opening/gift16-stage-2.png',
  '/christmas/gift-opening/gift16-stage-3.png',
] as const;

// Stage images Day 17 (Purple/fuchsia box #17 with star sparkles)
const STAGE_IMAGES_DAY17 = [
  '/christmas/gift-opening/gift17-stage-0.png',
  '/christmas/gift-opening/gift17-stage-1.png',
  '/christmas/gift-opening/gift17-stage-2.png',
  '/christmas/gift-opening/gift17-stage-3.png',
] as const;

// Stage images Day 18 (Yellow/gold box #18 with red ribbon)
const STAGE_IMAGES_DAY18 = [
  '/christmas/gift-opening/gift18-stage-0.png',
  '/christmas/gift-opening/gift18-stage-1.png',
  '/christmas/gift-opening/gift18-stage-2.png',
  '/christmas/gift-opening/gift18-stage-3.png',
] as const;

// Stage images Day 19 (Blue box #19 with pink sparkles & blue ribbons)
const STAGE_IMAGES_DAY19 = [
  '/christmas/gift-opening/gift19-stage-0.png',
  '/christmas/gift-opening/gift19-stage-1.png',
  '/christmas/gift-opening/gift19-stage-2.png',
  '/christmas/gift-opening/gift19-stage-3.png',
] as const;

// Stage images Day 20 (Blue box #20 with pink sparkles & blue ribbons)
const STAGE_IMAGES_DAY20 = [
  '/christmas/gift-opening/gift20-stage-0.png',
  '/christmas/gift-opening/gift20-stage-1.png',
  '/christmas/gift-opening/gift20-stage-2.png',
  '/christmas/gift-opening/gift20-stage-3.png',
] as const;

// Stage images Day 21 (Orange/gold box #21 with red ribbon)
const STAGE_IMAGES_DAY21 = [
  '/christmas/gift-opening/gift21-stage-0.png',
  '/christmas/gift-opening/gift21-stage-1.png',
  '/christmas/gift-opening/gift21-stage-2.png',
  '/christmas/gift-opening/gift21-stage-3.png',
] as const;

// Stage images Day 22 (Blue box #22 with pink sparkles & blue ribbons)
const STAGE_IMAGES_DAY22 = [
  '/christmas/gift-opening/gift22-stage-0.png',
  '/christmas/gift-opening/gift22-stage-1.png',
  '/christmas/gift-opening/gift22-stage-2.png',
  '/christmas/gift-opening/gift22-stage-3.png',
] as const;

// Stage images Day 23 (Blue box #23 with pink sparkles & blue ribbons)
const STAGE_IMAGES_DAY23 = [
  '/christmas/gift-opening/gift23-stage-0.png',
  '/christmas/gift-opening/gift23-stage-1.png',
  '/christmas/gift-opening/gift23-stage-2.png',
  '/christmas/gift-opening/gift23-stage-3.png',
] as const;

// Stage images Day 24 (Purple box #24 with purple ribbons & diamonds)
const STAGE_IMAGES_DAY24 = [
  '/christmas/gift-opening/gift24-stage-0.png',
  '/christmas/gift-opening/gift24-stage-1.png',
  '/christmas/gift-opening/gift24-stage-2.png',
  '/christmas/gift-opening/gift24-stage-3.png',
] as const;

// Stage images Day 25 (Grand Yellow/Gold box #25 with red ribbon)
const STAGE_IMAGES_DAY25 = [
  '/christmas/gift-opening/gift25-stage-0.png',
  '/christmas/gift-opening/gift25-stage-1.png',
  '/christmas/gift-opening/gift25-stage-2.png',
  '/christmas/gift-opening/gift25-stage-3.png',
] as const;

function getRewardImage(reward: AdventDoor['reward']): string {
  // All Advent boosters are Christmas Boosters with the Christmas pack artwork!
  if (reward.pack || reward.booster) {
    return CHRISTMAS_BOOSTER_IMAGE_URL || packNoelImg;
  }
  if (reward.potion) {
    return boostLuckImg;
  }
  if (reward.shields) {
    return inventoryBagImg;
  }
  if (reward.badge) {
    return cardBackImg;
  }
  return packNoelImg;
}

export const AdventOpeningDialog = ({ door, onClose, onClaim, isClaiming }: AdventOpeningDialogProps) => {
  const { t } = useTranslation();
  const { play } = useSfx();
  // step: 0 = intact, 1 = cracked, 2 = breaking, 3 = opened
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [isWobbling, setIsWobbling] = useState(false);

  // Preload all stage images on mount to ensure zero lag on click
  useEffect(() => {
    [
      ...STAGE_IMAGES_DAY1,
      ...STAGE_IMAGES_DAY2,
      ...STAGE_IMAGES_DAY3,
      ...STAGE_IMAGES_DAY4,
      ...STAGE_IMAGES_DAY5,
      ...STAGE_IMAGES_DAY6,
      ...STAGE_IMAGES_DAY7,
      ...STAGE_IMAGES_DAY8,
      ...STAGE_IMAGES_DAY9,
      ...STAGE_IMAGES_DAY10,
      ...STAGE_IMAGES_DAY11,
      ...STAGE_IMAGES_DAY12,
      ...STAGE_IMAGES_DAY13,
      ...STAGE_IMAGES_DAY14,
      ...STAGE_IMAGES_DAY15,
      ...STAGE_IMAGES_DAY16,
      ...STAGE_IMAGES_DAY17,
      ...STAGE_IMAGES_DAY18,
      ...STAGE_IMAGES_DAY19,
      ...STAGE_IMAGES_DAY20,
      ...STAGE_IMAGES_DAY21,
      ...STAGE_IMAGES_DAY22,
      ...STAGE_IMAGES_DAY23,
      ...STAGE_IMAGES_DAY24,
      ...STAGE_IMAGES_DAY25,
    ].forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // Reset to step 0 whenever a new door is opened
  useEffect(() => {
    if (door) {
      setStep(0);
      setIsWobbling(false);
    }
  }, [door?.day]);

  if (!door) return null;

  const isGrand = door.day === 25;
  const rewardLabel = door.reward.pack
    ? localizePackName(door.reward.pack.name, t)
    : door.reward.booster
      ? localizePackName(door.reward.booster.name, t)
      : door.reward.potion
        ? localizePotionName(door.reward.potion.name, t)
        : door.reward.shields
          ? t(door.reward.shields > 1 ? 'christmas.shieldsCountPlural' : 'christmas.shieldsCount', { count: door.reward.shields })
          : door.reward.badge
            ? t('christmas.badgeExclusive')
            : t('christmas.rewardFallback');
  const rewardImg = getRewardImage(door.reward);
  const stageImages =
    door.day === 25
      ? STAGE_IMAGES_DAY25
      : door.day === 24
      ? STAGE_IMAGES_DAY24
      : door.day === 23
      ? STAGE_IMAGES_DAY23
      : door.day === 22
      ? STAGE_IMAGES_DAY22
      : door.day === 21
      ? STAGE_IMAGES_DAY21
      : door.day === 20
      ? STAGE_IMAGES_DAY20
      : door.day === 19
      ? STAGE_IMAGES_DAY19
      : door.day === 18
      ? STAGE_IMAGES_DAY18
      : door.day === 17
      ? STAGE_IMAGES_DAY17
      : door.day === 16
        ? STAGE_IMAGES_DAY16
        : door.day === 15
      ? STAGE_IMAGES_DAY15
      : door.day === 14
      ? STAGE_IMAGES_DAY14
      : door.day === 13
        ? STAGE_IMAGES_DAY13
        : door.day === 12
        ? STAGE_IMAGES_DAY12
      : door.day === 11
        ? STAGE_IMAGES_DAY11
        : door.day === 10
          ? STAGE_IMAGES_DAY10
          : door.day === 9
            ? STAGE_IMAGES_DAY9
            : door.day === 8
              ? STAGE_IMAGES_DAY8
              : door.day === 7
                ? STAGE_IMAGES_DAY7
                : door.day === 6
                  ? STAGE_IMAGES_DAY6
                  : door.day === 5
                    ? STAGE_IMAGES_DAY5
                    : door.day === 4
                      ? STAGE_IMAGES_DAY4
                      : door.day === 3
                        ? STAGE_IMAGES_DAY3
                        : door.day === 2
                          ? STAGE_IMAGES_DAY2
                          : STAGE_IMAGES_DAY1;
  const isDay2 = door.day === 2;
  const isDay3 = door.day === 3;
  const isDay4 = door.day === 4;
  const isDay5 = door.day === 5;
  const isDay6 = door.day === 6;
  const isDay7 = door.day === 7;
  const isDay8 = door.day === 8;
  const isDay9 = door.day === 9;
  const isDay10 = door.day === 10;
  const isDay11 = door.day === 11;
  const isDay12 = door.day === 12;
  const isDay13 = door.day === 13;
  const isDay14 = door.day === 14;
  const isDay15 = door.day === 15;
  const isDay16 = door.day === 16;
  const isDay17 = door.day === 17;
  const isDay18 = door.day === 18;
  const isDay19 = door.day === 19;
  const isDay20 = door.day === 20;
  const isDay21 = door.day === 21;
  const isDay22 = door.day === 22;
  const isDay23 = door.day === 23;
  const isDay24 = door.day === 24;
  const isDay25 = door.day === 25;

  const headerGradient = isDay25
    ? "bg-gradient-to-r from-yellow-500 via-amber-400 to-yellow-500 border-yellow-200/80 shadow-[0_4px_25px_rgba(234,179,8,0.7)]"
    : isDay24
    ? "bg-gradient-to-r from-purple-700 via-fuchsia-600 to-purple-700 border-fuchsia-300/60 shadow-[0_4px_20px_rgba(168,85,247,0.5)]"
    : isDay23
    ? "bg-gradient-to-r from-blue-600 via-sky-500 to-blue-600 border-sky-300/60 shadow-[0_4px_20px_rgba(14,165,233,0.5)]"
    : isDay22
    ? "bg-gradient-to-r from-blue-600 via-sky-500 to-blue-600 border-sky-300/60 shadow-[0_4px_20px_rgba(14,165,233,0.5)]"
    : isDay21
    ? "bg-gradient-to-r from-amber-600 via-orange-500 to-amber-600 border-amber-300/60 shadow-[0_4px_20px_rgba(245,158,11,0.5)]"
    : isDay20
    ? "bg-gradient-to-r from-blue-600 via-sky-500 to-blue-600 border-sky-300/60 shadow-[0_4px_20px_rgba(14,165,233,0.5)]"
    : isDay19
    ? "bg-gradient-to-r from-blue-600 via-sky-500 to-blue-600 border-sky-300/60 shadow-[0_4px_20px_rgba(14,165,233,0.5)]"
    : isDay18
    ? "bg-gradient-to-r from-yellow-500 via-amber-400 to-yellow-500 border-yellow-300/70 shadow-[0_4px_20px_rgba(234,179,8,0.5)]"
    : isDay17
    ? "bg-gradient-to-r from-purple-700 via-fuchsia-600 to-purple-700 border-fuchsia-300/60 shadow-[0_4px_20px_rgba(168,85,247,0.5)]"
    : isDay16
      ? "bg-gradient-to-r from-fuchsia-700 via-pink-600 to-fuchsia-700 border-fuchsia-300/60 shadow-[0_4px_20px_rgba(217,70,239,0.5)]"
      : isDay15
    ? "bg-gradient-to-r from-orange-600 via-red-500 to-orange-600 border-orange-300/60 shadow-[0_4px_20px_rgba(249,115,22,0.5)]"
    : isDay14
    ? "bg-gradient-to-r from-green-600 via-lime-500 to-green-600 border-lime-300/60 shadow-[0_4px_20px_rgba(132,204,22,0.5)]"
    : isDay13
      ? "bg-gradient-to-r from-fuchsia-700 via-pink-600 to-fuchsia-700 border-fuchsia-300/60 shadow-[0_4px_20px_rgba(217,70,239,0.5)]"
      : isDay12
    ? "bg-gradient-to-r from-blue-700 via-cyan-600 to-blue-700 border-cyan-300/60 shadow-[0_4px_20px_rgba(14,165,233,0.5)]"
    : isDay11
      ? "bg-gradient-to-r from-green-600 via-lime-500 to-green-600 border-lime-300/60 shadow-[0_4px_20px_rgba(132,204,22,0.5)]"
      : isDay10
        ? "bg-gradient-to-r from-orange-600 via-red-500 to-orange-600 border-orange-300/60 shadow-[0_4px_20px_rgba(249,115,22,0.5)]"
        : isDay9
          ? "bg-gradient-to-r from-green-600 via-lime-500 to-green-600 border-lime-300/60 shadow-[0_4px_20px_rgba(132,204,22,0.5)]"
          : isDay8
    ? "bg-gradient-to-r from-purple-700 via-fuchsia-600 to-purple-700 border-fuchsia-300/60 shadow-[0_4px_20px_rgba(168,85,247,0.5)]"
    : isDay7
      ? "bg-gradient-to-r from-blue-700 via-cyan-600 to-blue-700 border-cyan-300/60 shadow-[0_4px_20px_rgba(14,165,233,0.5)]"
      : isDay6
        ? "bg-gradient-to-r from-cyan-700 via-sky-600 to-blue-700 border-cyan-300/60 shadow-[0_4px_20px_rgba(14,165,233,0.5)]"
        : isDay5
          ? "bg-gradient-to-r from-purple-700 via-fuchsia-600 to-purple-700 border-fuchsia-300/60 shadow-[0_4px_20px_rgba(168,85,247,0.5)]"
          : isDay4
            ? "bg-gradient-to-r from-emerald-700 via-green-600 to-emerald-700 border-emerald-300/60 shadow-[0_4px_20px_rgba(16,185,129,0.5)]"
            : isDay3
              ? "bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-600 border-amber-300/70 shadow-[0_4px_20px_rgba(245,158,11,0.5)]"
              : isDay2
                ? "bg-gradient-to-r from-blue-700 via-cyan-600 to-blue-700 border-cyan-300/60 shadow-[0_4px_20px_rgba(14,165,233,0.5)]"
                : "bg-gradient-to-r from-red-600 via-rose-600 to-red-600 border-amber-300/50 shadow-[0_4px_20px_rgba(220,38,38,0.5)]";

  const textColor = isDay25
    ? "text-yellow-200"
    : isDay24
    ? "text-fuchsia-300"
    : isDay23
    ? "text-sky-300"
    : isDay22
    ? "text-sky-300"
    : isDay21
    ? "text-amber-300"
    : isDay20
    ? "text-sky-300"
    : isDay19
    ? "text-sky-300"
    : isDay18
    ? "text-yellow-300"
    : isDay17
    ? "text-fuchsia-300"
    : isDay16
      ? "text-pink-300"
      : isDay15
    ? "text-orange-300"
    : isDay14
    ? "text-lime-300"
    : isDay13
      ? "text-fuchsia-300"
      : isDay12
    ? "text-cyan-300"
    : isDay11
      ? "text-lime-300"
      : isDay10
        ? "text-orange-300"
        : isDay9
          ? "text-lime-300"
          : isDay8
    ? "text-fuchsia-300"
    : isDay7
      ? "text-cyan-300"
      : isDay6
        ? "text-cyan-300"
        : isDay5
          ? "text-fuchsia-300"
          : isDay4
            ? "text-emerald-300"
            : isDay3
              ? "text-amber-300"
              : isDay2
                ? "text-cyan-300"
                : "text-yellow-300";
  const dotActiveColor = isDay25
    ? "bg-yellow-300 shadow-[0_0_12px_rgba(253,224,71,0.9)]"
    : isDay24
    ? "bg-fuchsia-400 shadow-[0_0_8px_rgba(217,70,239,0.8)]"
    : isDay23
    ? "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]"
    : isDay22
    ? "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]"
    : isDay21
    ? "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]"
    : isDay20
    ? "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]"
    : isDay19
    ? "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]"
    : isDay18
    ? "bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.8)]"
    : isDay17
    ? "bg-fuchsia-400 shadow-[0_0_8px_rgba(217,70,239,0.8)]"
    : isDay16
      ? "bg-pink-400 shadow-[0_0_8px_rgba(236,72,153,0.8)]"
      : isDay15
    ? "bg-orange-400 shadow-[0_0_8px_rgba(251,146,60,0.8)]"
    : isDay14
    ? "bg-lime-400 shadow-[0_0_8px_rgba(163,230,53,0.8)]"
    : isDay13
      ? "bg-fuchsia-400 shadow-[0_0_8px_rgba(217,70,239,0.8)]"
      : isDay12
    ? "bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]"
    : isDay11
      ? "bg-lime-400 shadow-[0_0_8px_rgba(163,230,53,0.8)]"
      : isDay10
        ? "bg-orange-400 shadow-[0_0_8px_rgba(251,146,60,0.8)]"
        : isDay9
          ? "bg-lime-400 shadow-[0_0_8px_rgba(163,230,53,0.8)]"
          : isDay8
    ? "bg-fuchsia-400 shadow-[0_0_8px_rgba(217,70,239,0.8)]"
    : isDay7
      ? "bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]"
      : isDay6
        ? "bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]"
        : isDay5
          ? "bg-fuchsia-400 shadow-[0_0_8px_rgba(217,70,239,0.8)]"
          : isDay4
            ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]"
            : isDay3
              ? "bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.8)]"
              : isDay2
                ? "bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]"
                : "bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.8)]";

  // Handle clicking the gift box to advance stages
  const handleGiftClick = () => {
    if (step >= 3) return; // already open

    setIsWobbling(true);
    setTimeout(() => setIsWobbling(false), 240);

    if (step === 0) {
      play('packTap');
      setStep(1);
    } else if (step === 1) {
      play('packTear');
      setStep(2);
    } else if (step === 2) {
      play('collectSuccess');
      setStep(3);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-200 select-none">
      {/* Background ambient snowflakes */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[...Array(12)].map((_, i) => (
          <span
            key={i}
            className="absolute text-white/15 select-none pointer-events-none"
            style={{
              left: `${(i * 8.5 + 4) % 96}%`,
              top: `${(i * 9.5 + 5) % 85}%`,
              fontSize: `${12 + (i % 3) * 5}px`,
            }}
          >
            ❄
          </span>
        ))}
      </div>

      {/* Pinned Day Header Badge: Always fully visible at top center, never obstructed */}
      <div className={cn(
        "absolute top-5 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-5 py-2 rounded-full text-white font-black text-xs sm:text-sm uppercase tracking-widest border backdrop-blur-md transition-all",
        headerGradient
      )}>
        <span className="text-base">🎄</span>
        <span className="drop-shadow-sm">{t('christmas.dayOfAdvent', { day: door.day })}</span>
        {isGrand && <span className="text-yellow-300 font-bold ml-1">{t('christmas.grandDay')}</span>}
      </div>

      {/* Close Button */}
      <button 
        onClick={onClose} 
        className="absolute top-4 right-4 z-50 text-white/60 hover:text-white p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors shadow-lg active:scale-95"
        aria-label={t('common.close')}
      >
        <X className="w-5 h-5" />
      </button>

      {/* Tap Instruction / Progress Indicator (Steps 0, 1, 2) */}
      {step < 3 && (
        <div className="relative z-10 mb-3 flex flex-col items-center gap-1.5 animate-in fade-in duration-300">
          <p className={cn(
            "text-xs font-black uppercase tracking-wider drop-shadow",
            textColor
          )}>
            {step === 0 && t('christmas.touchToOpen')}
            {step === 1 && t('christmas.keepTapping')}
            {step === 2 && t('christmas.oneMoreHit')}
          </p>
          <div className="flex gap-2">
            <span className={cn(
              "w-2 h-2 rounded-full transition-all duration-300", 
              step >= 0 
                ? (cn("scale-125", dotActiveColor))
                : "bg-white/30"
            )} />
            <span className={cn(
              "w-2 h-2 rounded-full transition-all duration-300", 
              step >= 1 
                ? (cn("scale-125", dotActiveColor))
                : "bg-white/30"
            )} />
            <span className={cn(
              "w-2 h-2 rounded-full transition-all duration-300", 
              step >= 2 
                ? (cn("scale-125", dotActiveColor))
                : "bg-white/30"
            )} />
          </div>
        </div>
      )}

      {/* Main Interactive Gift Stage */}
      <div 
        onClick={handleGiftClick}
        className={cn(
          "relative z-10 flex flex-col items-center justify-center transition-transform duration-150 select-none",
          step < 3 ? "cursor-pointer active:scale-95" : "cursor-default",
          isWobbling && (
            step === 1 
              ? "scale-105 rotate-2" 
              : step === 2 
                ? "scale-108 -rotate-2" 
                : "scale-110 rotate-2"
          )
        )}
      >
        {/* Step 3: Emerging Reward Object floating UP out of the box */}
        {step === 3 && (
          <div className="absolute -top-16 sm:-top-20 left-1/2 -translate-x-1/2 flex flex-col items-center animate-in zoom-in-90 slide-in-from-bottom-8 duration-500 ease-out z-30 pointer-events-none">
            {/* Subtle gentle float keyframes */}
            <style>{`
              @keyframes subtleRewardFloat {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(-5px); }
              }
            `}</style>

            {/* Won Reward Item Image (Clean natural shadow, subtle float) */}
            <img
              src={rewardImg}
              alt={rewardLabel}
              className="w-28 sm:w-36 h-auto object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)]"
              style={{ animation: 'subtleRewardFloat 3s ease-in-out infinite' }}
              draggable={false}
            />
          </div>
        )}

        {/* Gift Box Image for Current Step */}
        <div className="relative w-[270px] sm:w-[330px] aspect-[1024/682]">
          <img
            src={stageImages[step]}
            alt={t('christmas.giftStep', { step })}
            className="w-full h-full object-contain select-none pointer-events-none drop-shadow-[0_20px_45px_rgba(0,0,0,0.85)]"
            draggable={false}
          />
        </div>
      </div>

      {/* Step 3: Reward Reveal Info & Beautiful Gaming Claim Button */}
      {step === 3 && (
        <div className="relative z-10 w-full max-w-xs mt-4 flex flex-col items-center gap-3 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div>
            <p className="text-[11px] font-black uppercase tracking-widest text-amber-300">{t('christmas.rewardUnlocked')}</p>
            <h2 className="text-xl sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-yellow-400 to-amber-300 drop-shadow-md">
              {rewardLabel}
            </h2>
          </div>

          {door.reward.message && (
            <p className="text-xs text-red-200/90 italic">{localizeChristmasMessage(door.reward.message, t)}</p>
          )}

          {/* Reward Badges */}
          <div className="flex flex-wrap justify-center gap-1.5">
            {door.reward.booster && (
              <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/40 shadow-sm">
                📦 {localizePackName(door.reward.booster.name, t)}
              </span>
            )}
            {door.reward.pack && (
              <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-green-500/20 text-green-300 border border-green-500/40 shadow-sm">
                🎄 {t('christmas.christmasCards', { count: door.reward.pack.cardCount, luck: door.reward.pack.luck })}
              </span>
            )}
            {door.reward.potion && (
              <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm">
                ⚗️ {localizePotionName(door.reward.potion.name, t)}
              </span>
            )}
            {door.reward.shields && door.reward.shields > 0 && (
              <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm">
                🛡️ {door.reward.shields > 1 ? t('christmas.shieldsCountPlural', { count: door.reward.shields }) : t('christmas.shieldsCount', { count: door.reward.shields })}
              </span>
            )}
          </div>

          {/* Premium Holiday 3D Claim Button */}
          <button
            type="button"
            onClick={() => onClaim(door.day)}
            disabled={isClaiming}
            className={cn(
              "group relative w-full h-14 rounded-2xl select-none font-black text-sm uppercase tracking-wider",
              "bg-gradient-to-b from-[#ffe053] via-[#ffb800] to-[#e68a00]",
              "border-t-2 border-white/70 border-x border-amber-300/40 border-b-[5px] border-b-[#8f4e00]",
              "text-[#3a1d00] shadow-[0_10px_25px_rgba(245,158,11,0.45)]",
              "hover:brightness-105 active:translate-y-1 active:border-b-2 active:shadow-md",
              "transition-all duration-150 flex items-center justify-center gap-2.5 overflow-hidden",
              "disabled:opacity-60 disabled:cursor-not-allowed mt-1"
            )}
          >
            {/* Glassy top shine reflection */}
            <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/40 to-transparent pointer-events-none rounded-t-xl" />

            {/* Shimmer light sweep */}
            <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

            {isClaiming ? (
              <span className="relative z-10 flex items-center gap-2 text-[#3a1d00]">
                <Sparkles className="w-5 h-5 animate-spin fill-current" />
                <span>{t('christmas.opening')}</span>
              </span>
            ) : (
              <span className="relative z-10 flex items-center gap-2.5 text-[#3a1d00] drop-shadow-[0_1px_1px_rgba(255,255,255,0.6)]">
                <Gift className="w-5 h-5 fill-[#3a1d00] stroke-none" />
                <span>{(door.reward.booster || door.reward.pack) ? t('christmas.openMyBooster') : t('christmas.claimMyGift')}</span>
                <Sparkles className="w-4 h-4 text-[#8f4e00] fill-current" />
              </span>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
