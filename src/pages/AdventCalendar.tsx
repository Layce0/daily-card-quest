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
  type AdventDoor,
} from '@/hooks/useAdventCalendar';
import { useAuth } from '@/contexts/AuthContext';
import { useSfx } from '@/hooks/useSfx';
import { useAllCards } from '@/hooks/useCards';
import { saveCardsToUserCollection } from '@/hooks/useCollectBoosterDailyCard';
import type { PackAnimationType } from '@/components/PackOpeningAnimation';
import type { GameCard } from '@/types/card';
import { toast } from 'sonner';
import { ChevronLeft, RotateCcw, Snowflake, ZoomIn, ZoomOut, Gift, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import packNoelImg from '@/assets/pack-noel.png';

// The tree scene with the 25 numbered gifts baked in (1024x576)
const TREE_SCENE_IMG = '/christmas-tree-gifts.jpg';
const SCENE_W = 1024;
const SCENE_H = 576;

// Focal coordinates (x%, y%) of each numbered gift in the scene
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
  const [isZoomed, setIsZoomed] = useState(true);
  const [toolsHidden, setToolsHidden] = useState(() => localStorage.getItem('flipz_advent_tools_hidden') === 'true');
  const toggleTools = (hidden: boolean) => {
    setToolsHidden(hidden);
    localStorage.setItem('flipz_advent_tools_hidden', hidden ? 'true' : 'false');
  };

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

  const activeDoor = doors.find(d => d.status === 'available') || null;
  const claimedCount = doors.filter(d => d.claimed).length;
  const activeDay = activeDoor?.day ?? todayDay ?? 1;
  const focus = DAY_FOCUS[activeDay] || { x: 50, y: 68 };

  // Camera stage transform:
  // - Full view: fit the entire 1024x576 scene (contain) so all 25 gifts are visible
  // - Zoom view: cover the screen + zoom focused on the active day's gift
  const { scale, tx, ty } = useMemo(() => {
    const W = containerSize.width;
    const H = containerSize.height;

    if (!isZoomed) {
      const fullScale = Math.min(W / SCENE_W, H / SCENE_H);
      const renderedW = SCENE_W * fullScale;
      const renderedH = SCENE_H * fullScale;
      return { scale: fullScale, tx: (W - renderedW) / 2, ty: (H - renderedH) / 2 };
    }

    const coverScale = Math.max(W / SCENE_W, H / SCENE_H);
    const zoomScale = coverScale * 1.12;
    const renderedW = SCENE_W * zoomScale;
    const renderedH = SCENE_H * zoomScale;

    const targetX = (focus.x / 100) * renderedW;
    const targetY = (focus.y / 100) * renderedH;

    const desiredX = W * 0.5;
    const desiredY = H * 0.58;

    let tx = desiredX - targetX;
    let ty = desiredY - targetY;

    // Clamp so stage edges never reveal empty background when zoomed
    tx = Math.min(0, Math.max(W - renderedW, tx));
    ty = Math.min(0, Math.max(H - renderedH, ty));

    return { scale: zoomScale, tx, ty };
  }, [containerSize, isZoomed, focus]);

  // Click on any gift in the scene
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
    <div className="christmas-calendar h-[100dvh] w-full flex flex-col text-foreground overflow-hidden pb-16 select-none relative">
      {/* Floating Header */}
      <header className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between gap-3 px-4 py-3 bg-gradient-to-b from-black/85 via-black/40 to-transparent">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Retour"
          title="Retour"
          onClick={() => { play('navClick'); navigate('/'); }}
          className="christmas-tool"
        >
          <ChevronLeft />
        </Button>
        <div className="christmas-title-pill">
          <Snowflake className="w-4 h-4 christmas-title-flake" aria-hidden="true" />
          <span className="christmas-title-text font-display">FLIPZ Noël</span>
          <span className="christmas-day-chip font-display tabular-nums">Jour {activeDay}</span>
        </div>
        <div className="christmas-progress" aria-label={`${claimedCount} cadeaux ouverts sur 25`}>
          <div className="christmas-progress-top">
            <Gift className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="font-display tabular-nums"><strong>{claimedCount}</strong>/25</span>
          </div>
          <div className="christmas-progress-track">
            <div className="christmas-progress-fill" style={{ width: `${(claimedCount / 25) * 100}%` }} />
          </div>
        </div>
      </header>

      {/* Full-Screen Interactive Viewport: the tree scene fills the page */}
      <div ref={containerRef} className="relative flex-1 w-full overflow-hidden">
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
            width: `${SCENE_W}px`,
            height: `${SCENE_H}px`,
            transform: `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`,
          }}
        >
          <img
            src={TREE_SCENE_IMG}
            alt="Sapin de Noël FLIPZ avec les 25 cadeaux"
            className="w-full h-full object-fill select-none pointer-events-none"
            draggable={false}
          />

          {/* Invisible hitboxes on each numbered gift */}
          {doors.map(door => {
            const pos = DAY_FOCUS[door.day];
            if (!pos) return null;
            const isGrand = door.day === 25;
            const w = isGrand ? 15 : 11;
            const h = isGrand ? 20 : 15;
            const isActive = door.status === 'available';
            return (
              <button
                key={door.day}
                type="button"
                onClick={() => handleGiftClick(door)}
                style={{
                  left: `${pos.x - w / 2}%`,
                  top: `${pos.y - h / 2}%`,
                  width: `${w}%`,
                  height: `${h}%`,
                }}
                className="absolute z-20 select-none cursor-pointer bg-transparent border-0 outline-none ring-0 focus:outline-none focus:ring-0 active:opacity-60 transition-opacity"
                title={
                  door.status === 'claimed' ? `Cadeau n°${door.day} : Déjà ouvert ✓` :
                  door.status === 'available' ? `Cadeau du jour n°${door.day} : Prêt à ouvrir !` :
                  `Cadeau n°${door.day} (Disponible le ${door.day} décembre)`
                }
                aria-label={
                  door.status === 'available' ? `Ouvrir le cadeau du jour ${door.day}` :
                  door.status === 'claimed' ? `Cadeau ${door.day} déjà ouvert` :
                  door.status === 'future' ? `Cadeau ${door.day}, disponible le ${door.day} décembre` :
                  `Cadeau ${door.day} manqué, encore récupérable`
                }
              >
                {/* Soft light point on the active day's gift */}
                {isActive && <span className="christmas-gift-light" aria-hidden="true" />}
                {/* Claimed checkmark */}
                {door.status === 'claimed' && (
                  <span className="absolute left-1/2 -translate-x-1/2 -top-2 w-6 h-6 rounded-full bg-emerald-400 text-black text-[11px] font-black flex items-center justify-center shadow-lg ring-2 ring-emerald-200/70 pointer-events-none">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Zoom toggle */}
        <Button
          variant="ghost"
          size="icon"
          aria-label={isZoomed ? 'Voir toute la scène' : 'Zoomer sur le cadeau du jour'}
          title={isZoomed ? 'Voir toute la scène' : 'Zoomer sur le cadeau du jour'}
          onClick={() => { play('navClick'); setIsZoomed(z => !z); }}
          className="christmas-tool absolute bottom-3 right-3 z-30"
        >
          {isZoomed ? <ZoomOut /> : <ZoomIn />}
        </Button>
      </div>

      {/* Current day hint */}
      <section className="relative z-10 mx-auto w-full max-w-xl px-5 py-2 text-center">
        {activeDoor ? (
          <p className="font-display text-sm font-bold christmas-heading">
            Jour {activeDoor.day} : {getRewardLabel(activeDoor.reward)} — touche le cadeau brillant pour l'ouvrir.
          </p>
        ) : (
          <p className="text-xs christmas-subtitle">
            {claimedCount === 25 ? '🎅 Les 25 cadeaux sont ouverts. Joyeux Noël !' : 'Reviens demain pour le prochain cadeau.'}
          </p>
        )}
      </section>

      {isDevOrMod && toolsHidden && (
        <button
          type="button"
          className="christmas-tools-reveal"
          aria-label="Afficher les outils de test"
          title="Afficher les outils de test"
          onClick={() => toggleTools(false)}
        >
          <Eye className="w-3 h-3" />
        </button>
      )}
      {isDevOrMod && !toolsHidden && (
        <div className="relative z-10 flex justify-center gap-2 pb-2">
          <Button
            variant="ghost"
            size="icon"
            className="christmas-tool"
            title="Masquer les outils de test"
            aria-label="Masquer les outils de test"
            onClick={() => toggleTools(true)}
          >
            <EyeOff />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="christmas-tool"
            title="Réinitialiser les tests"
            aria-label="Réinitialiser les tests"
            onClick={() => { resetAdventTestClaims(user?.id); setAdventDayOverride(null); toast.info('Récompenses de test réinitialisées !'); }}
          >
            <RotateCcw />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="christmas-tool"
            onClick={() => { const next = (todayDay || 1) >= 25 ? 1 : (todayDay || 1) + 1; setAdventDayOverride(next); toast.info(`Focus : Jour ${next}`); }}
          >
            Focus J{todayDay || 1}
          </Button>
        </div>
      )}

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
