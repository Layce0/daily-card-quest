import { useState, useCallback, useMemo, memo } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Gift, Lock, Check, Sparkles, Play, Calendar,
  X, ChevronRight, LayoutGrid
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useSfx } from '@/hooks/useSfx';
import { useAdMob } from '@/hooks/useAdMob';
import { useInventory } from '@/hooks/useInventory';
import { AdventGiftBox3D } from './AdventGiftBox3D';
import { ADVENT_REWARDS, AdventReward } from './adventData';

const STORAGE_KEY = 'flipz_advent_claimed_days';

/* ═══════════════════════════════════════════════════════════════
   CONSTANTES DE MISE EN PAGE — PYRAMIDE DES 25 CADEAUX
   ═══════════════════════════════════════════════════════════════ */
const PYRAMID_ROWS: number[][] = [
  [20, 10, 16, 24],                   // Rangée haute (4)
  [4, 11, 3, 18, 12, 13],            // Rangée 2 (6)
  [17, 6, 23, /* SPOTLIGHT */, 8, 15, 9], // Rangée 3 (6 + 1 spot)
  [22, 7, 2, 5, 14, 19, 21, 25],     // Rangée base (8)
];
const SPOTLIGHT_PLACEHOLDER = -1; // marqueur pour le cadeau mis en lumière
// Rangée 3 avec placeholder
const ROW3_LEFT = [17, 6, 23];
const ROW3_RIGHT = [8, 15, 9];

/* ═══════════════════════════════════════════════════════════════
   PARTICULES DE NEIGE (positions et animations)
   ═══════════════════════════════════════════════════════════════ */
const SNOWFLAKES = Array.from({ length: 35 }, (_, i) => ({
  id: i,
  left: `${Math.random() * 100}%`,
  size: 2 + Math.random() * 4,
  opacity: 0.3 + Math.random() * 0.7,
  delay: `${Math.random() * 12}s`,
  duration: `${6 + Math.random() * 8}s`,
  drift: -20 + Math.random() * 40,
}));

/* ═══════════════════════════════════════════════════════════════
   GUIRLANDE LUMINEUSE (positions des ampoules)
   ═══════════════════════════════════════════════════════════════ */
const LIGHT_COLORS = ['bg-red-500', 'bg-emerald-400', 'bg-amber-300', 'bg-blue-400', 'bg-rose-400'];
const LIGHT_SHADOWS = [
  'shadow-[0_0_8px_#ef4444,0_0_16px_#ef4444]',
  'shadow-[0_0_8px_#34d399,0_0_16px_#34d399]',
  'shadow-[0_0_8px_#fcd34d,0_0_16px_#fcd34d]',
  'shadow-[0_0_8px_#60a5fa,0_0_16px_#60a5fa]',
  'shadow-[0_0_8px_#fb7185,0_0_16px_#fb7185]',
];
const GARLAND_BULBS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  colorClass: LIGHT_COLORS[i % LIGHT_COLORS.length],
  shadowClass: LIGHT_SHADOWS[i % LIGHT_SHADOWS.length],
  delay: `${i * 0.22}s`,
}));

/* ═══════════════════════════════════════════════════════════════
   ORNEMENTS DU SAPIN DE NOËL
   ═══════════════════════════════════════════════════════════════ */
const TREE_ORNAMENTS = [
  // Couche 1 (haut)
  { x: 48, y: 42, r: 4, color: '#ef4444' },
  { x: 35, y: 72, r: 4.5, color: '#ef4444' },
  { x: 62, y: 68, r: 4, color: '#3b82f6' },
  // Couche 2
  { x: 28, y: 48, r: 5, color: '#ef4444' },
  { x: 55, y: 38, r: 4.5, color: '#eab308' },
  { x: 72, y: 52, r: 5, color: '#ef4444' },
  { x: 40, y: 62, r: 4, color: '#3b82f6' },
  // Couche 3
  { x: 20, y: 50, r: 5.5, color: '#ef4444' },
  { x: 45, y: 45, r: 5, color: '#eab308' },
  { x: 68, y: 42, r: 5, color: '#ef4444' },
  { x: 80, y: 58, r: 4.5, color: '#3b82f6' },
  { x: 32, y: 72, r: 5, color: '#ef4444' },
  { x: 58, y: 70, r: 4, color: '#eab308' },
  // Couche 4 (base)
  { x: 15, y: 45, r: 5, color: '#ef4444' },
  { x: 38, y: 55, r: 5.5, color: '#3b82f6' },
  { x: 60, y: 50, r: 5, color: '#ef4444' },
  { x: 78, y: 60, r: 5, color: '#eab308' },
  { x: 88, y: 48, r: 4.5, color: '#ef4444' },
];

/* ═══════════════════════════════════════════════════════════════
   BOUTON 3D CARTOON STYLE BRAWL STARS
   ═══════════════════════════════════════════════════════════════ */
interface GameButton3DProps {
  onClick?: () => void;
  label: string;
  sublabel?: string;
  variant?: 'gold' | 'green' | 'red';
}

const GameButton3D = memo(({ onClick, label, sublabel, variant = 'gold' }: GameButton3DProps) => {
  const gradients = {
    gold: 'from-[#fff776] via-[#ffdb00] to-[#f59e0b]',
    green: 'from-emerald-300 via-emerald-500 to-emerald-700',
    red: 'from-rose-400 via-red-500 to-red-700',
  };
  const innerShadows = {
    gold: 'shadow-[inset_0_3px_0_rgba(255,255,255,0.85),inset_0_-4px_0_rgba(180,83,9,0.7)]',
    green: 'shadow-[inset_0_3px_0_rgba(255,255,255,0.7),inset_0_-4px_0_rgba(6,78,59,0.7)]',
    red: 'shadow-[inset_0_3px_0_rgba(255,255,255,0.7),inset_0_-4px_0_rgba(127,29,29,0.7)]',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className="relative group cursor-pointer select-none outline-none transition-all duration-150 w-full max-w-[340px] sm:max-w-[420px] hover:scale-[1.03] active:scale-[0.97] active:translate-y-1"
    >
      {/* Socle noir 3D */}
      <div className="absolute inset-0 translate-y-[7px] rounded-2xl bg-[#1a1a1a] border-[3px] border-black shadow-[0_12px_30px_rgba(0,0,0,0.9)]" />

      {/* Face principale */}
      <div
        className={cn(
          "relative px-6 py-3 sm:px-10 sm:py-4 rounded-2xl border-[3px] border-black flex flex-col items-center justify-center",
          `bg-gradient-to-b ${gradients[variant]}`,
          innerShadows[variant],
        )}
      >
        {/* Reflet spéculaire supérieur */}
        <div className="absolute top-[3px] left-4 right-4 h-[3px] rounded-full bg-white/70 pointer-events-none" />

        {/* Texte principal */}
        <span className="font-display text-xl sm:text-2xl md:text-3xl font-black uppercase tracking-tight text-black drop-shadow-[0_1px_0_rgba(255,255,255,0.8)]">
          {label}
        </span>
        {sublabel && (
          <span className="text-[10px] sm:text-xs font-black uppercase text-black/70 tracking-wider -mt-0.5">
            {sublabel}
          </span>
        )}
      </div>
    </button>
  );
});
GameButton3D.displayName = 'GameButton3D';

/* ═══════════════════════════════════════════════════════════════
   COMPOSANT PRINCIPAL : ADVENT CALENDAR DIALOG
   ═══════════════════════════════════════════════════════════════ */
interface AdventCalendarDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const AdventCalendarDialog = memo(({ open, onOpenChange }: AdventCalendarDialogProps) => {
  const { play } = useSfx();
  const { showRewardedAd } = useAdMob();
  const { addPack, addPotion } = useInventory();

  const [claimedDays, setClaimedDays] = useState<Set<number>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return new Set(JSON.parse(raw));
    } catch {}
    return new Set<number>();
  });

  const [demoMode, setDemoMode] = useState<boolean>(() => new Date().getMonth() !== 11);
  const [selectedDay, setSelectedDay] = useState<number>(() => {
    const now = new Date();
    return now.getMonth() === 11 ? Math.min(25, Math.max(1, now.getDate())) : 1;
  });
  const [showCatalog, setShowCatalog] = useState(false);
  const [unboxingReward, setUnboxingReward] = useState<AdventReward | null>(null);
  const [isUnboxed, setIsUnboxed] = useState(false);

  const now = new Date();
  const currentDayOfMonth = now.getMonth() === 11 ? Math.min(25, Math.max(1, now.getDate())) : 1;
  const claimedCount = claimedDays.size;

  const activeReward = useMemo(() => ADVENT_REWARDS.find(r => r.day === selectedDay) || ADVENT_REWARDS[0], [selectedDay]);
  const isCurrentClaimed = claimedDays.has(activeReward.day);

  // Détermine le statut d'un jour donné
  const getStatus = useCallback((day: number) => {
    if (claimedDays.has(day)) return 'claimed' as const;
    if (demoMode || day === currentDayOfMonth) return 'available' as const;
    if (day < currentDayOfMonth) return 'catchup' as const;
    return 'locked' as const;
  }, [claimedDays, demoMode, currentDayOfMonth]);

  // Ouvre l'unboxing pour un cadeau
  const handleStartUnboxing = useCallback((reward: AdventReward) => {
    play('navClick');
    setUnboxingReward(reward);
    setIsUnboxed(claimedDays.has(reward.day));
  }, [claimedDays, play]);

  // Confirme l'ouverture et crédite la récompense
  const handleConfirmOpen = useCallback(async (reward: AdventReward) => {
    if (!demoMode && reward.day > currentDayOfMonth) {
      toast.info(`Ce cadeau sera déverrouillé le ${reward.day} Décembre !`);
      play('error');
      return;
    }
    if (!demoMode && reward.day < currentDayOfMonth) {
      const success = await showRewardedAd();
      if (!success) { toast.error("Vidéo publicitaire indisponible."); return; }
    }

    play('packTear');
    setTimeout(() => {
      setClaimedDays(prev => {
        const next = new Set(prev).add(reward.day);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(next))); } catch {}
        return next;
      });
      if (reward.packConfig) {
        addPack({ packType: reward.packConfig.packType, cardCount: reward.packConfig.cardCount, boosterId: reward.packConfig.boosterId, boosterName: reward.packConfig.boosterName, source: 'winstreak' });
      }
      if (reward.potionConfig) {
        addPotion({ type: reward.potionConfig.type, name: reward.potionConfig.name, description: reward.potionConfig.description, config: reward.potionConfig.config }, reward.potionConfig.quantity || 1);
      }
      setIsUnboxed(true);
      play('legendaryReveal');
      toast.success(`🎁 Cadeau du ${reward.day} Décembre déballé !`);
    }, 500);
  }, [demoMode, currentDayOfMonth, play, showRewardedAd, addPack, addPotion]);

  const handleResetDays = () => { localStorage.removeItem(STORAGE_KEY); setClaimedDays(new Set()); toast.info("Calendrier réinitialisé !"); };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-5xl w-[97vw] p-0 overflow-hidden bg-transparent border-0 text-foreground select-none shadow-none rounded-none focus:outline-none [&>button]:hidden">

          {/* ═══════════════════════════════════════════════
              LA SCÈNE 3D COMPLÈTE — CONSTRUITE EN PURE CSS
              ═══════════════════════════════════════════════ */}
          <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] max-h-[88vh] overflow-hidden rounded-3xl border-[3px] border-amber-500/60 shadow-[0_0_80px_rgba(245,158,11,0.4)]">

            {/* ──────── LAYER 1 : PIÈCE / CHALET (MUR ARRIÈRE, PLAFOND, SOL) ──────── */}
            {/* Mur arrière en bois chaud */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#2a1808] via-[#3d2511] to-[#1a0e06]" />
            {/* Planches verticales (texture bois subtile) */}
            <div className="absolute inset-0 opacity-[0.06]" style={{
              backgroundImage: 'repeating-linear-gradient(90deg, transparent 0px, transparent 80px, rgba(255,255,255,0.15) 80px, rgba(255,255,255,0.15) 82px)',
            }} />
            {/* Lambris sous le plafond */}
            <div className="absolute top-0 left-0 right-0 h-10 sm:h-14 bg-gradient-to-b from-[#1a0e06] to-[#2a1808] shadow-[0_4px_20px_rgba(0,0,0,0.6)]" />
            {/* Sol en bois avec perspective */}
            <div className="absolute bottom-0 left-0 right-0 h-[30%] bg-gradient-to-b from-[#3d2511] via-[#2d1a0c] to-[#1a0e06]"
              style={{ transformOrigin: 'bottom', transform: 'perspective(600px) rotateX(2deg)' }}
            />
            {/* Tapis de neige ondulé au sol */}
            <div className="absolute bottom-[28%] left-0 right-0 h-8 pointer-events-none z-[5]">
              <svg viewBox="0 0 1200 35" preserveAspectRatio="none" className="w-full h-full drop-shadow-[0_-2px_4px_rgba(0,0,0,0.4)]">
                <path d="M0 18 Q60 8 120 20 Q180 30 240 14 Q300 4 360 18 Q420 28 480 12 Q540 4 600 16 Q660 26 720 12 Q780 2 840 16 Q900 28 960 14 Q1020 4 1080 18 Q1140 28 1200 15 L1200 35 L0 35 Z" fill="#d4d4d8" />
                <path d="M0 20 Q60 10 120 22 Q180 32 240 16 Q300 6 360 20 Q420 30 480 14 Q540 6 600 18 Q660 28 720 14 Q780 4 840 18 Q900 30 960 16 Q1020 6 1080 20 Q1140 30 1200 17 L1200 35 L0 35 Z" fill="#f4f4f5" />
                <path d="M0 22 Q60 12 120 24 Q180 34 240 18 Q300 8 360 22 Q420 32 480 16 Q540 8 600 20 Q660 30 720 16 Q780 6 840 20 Q900 32 960 18 Q1020 8 1080 22 Q1140 32 1200 19 L1200 35 L0 35 Z" fill="#ffffff" />
              </svg>
            </div>

            {/* ──────── LAYER 2 : CHEMINÉE (GAUCHE) ──────── */}
            <div className="absolute left-0 top-[15%] w-[18%] sm:w-[15%] h-[60%] pointer-events-none z-[2]">
              {/* Cadre en pierre de la cheminée */}
              <div className="absolute bottom-0 left-2 sm:left-4 w-[80%] h-[75%] bg-gradient-to-b from-[#4b4b4b] via-[#3a3a3a] to-[#2a2a2a] rounded-t-xl shadow-[inset_0_2px_6px_rgba(255,255,255,0.1)]" />
              {/* Intérieur noir de la cheminée */}
              <div className="absolute bottom-0 left-4 sm:left-6 w-[65%] h-[60%] bg-black rounded-t-lg" />
              {/* Flammes animées (dégradé CSS) */}
              <div className="absolute bottom-[2%] left-[15%] w-[55%] h-[45%] animate-fire-flicker">
                <div className="absolute bottom-0 left-[10%] w-[80%] h-full bg-gradient-to-t from-orange-600 via-amber-400 to-transparent rounded-t-[50%] opacity-95" />
                <div className="absolute bottom-0 left-[25%] w-[50%] h-[75%] bg-gradient-to-t from-yellow-400 via-orange-300 to-transparent rounded-t-[50%] opacity-90 animate-pulse" />
                <div className="absolute bottom-0 left-[35%] w-[30%] h-[55%] bg-gradient-to-t from-white via-yellow-200 to-transparent rounded-t-[50%] opacity-80" />
              </div>
              {/* Lueur chaude diffusée par le feu */}
              <div className="absolute bottom-0 left-0 w-[250%] h-[120%] bg-[radial-gradient(ellipse_at_20%_80%,rgba(255,140,40,0.25)_0%,transparent_65%)] pointer-events-none" />
            </div>

            {/* ──────── LAYER 2b : CHAUSSETTES DE NOËL SUR LA CHEMINÉE ──────── */}
            <div className="absolute left-[3%] top-[22%] flex gap-1.5 pointer-events-none z-[3]">
              {['bg-red-600', 'bg-green-600', 'bg-red-700'].map((col, i) => (
                <div key={i} className={cn("w-3 sm:w-4 h-6 sm:h-8 rounded-b-lg border border-black/30", col)}
                  style={{ boxShadow: 'inset 0 -2px 3px rgba(0,0,0,0.3), 0 2px 4px rgba(0,0,0,0.4)' }}>
                  <div className="w-full h-2 bg-white/80 rounded-t-sm" />
                </div>
              ))}
            </div>

            {/* ──────── LAYER 3 : FENÊTRE ENNEIGÉE (DROITE) ──────── */}
            <div className="absolute right-[3%] sm:right-[5%] top-[12%] w-[18%] sm:w-[14%] aspect-[3/4] z-[2]">
              {/* Cadre en bois */}
              <div className="absolute inset-0 bg-gradient-to-b from-[#5c3a1e] to-[#3d2511] rounded-xl p-[4px] sm:p-[5px] shadow-[0_4px_12px_rgba(0,0,0,0.6)]">
                {/* Vitre avec vue enneigée */}
                <div className="w-full h-full bg-gradient-to-b from-[#1e3a5c] via-[#1a2a4a] to-[#0f172a] rounded-lg overflow-hidden relative">
                  {/* Lune / Ciel nocturne */}
                  <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-amber-100/80 shadow-[0_0_12px_rgba(255,255,200,0.6)]" />
                  {/* Neige au sol visible par la fenêtre */}
                  <div className="absolute bottom-0 left-0 right-0 h-[35%] bg-gradient-to-t from-white/80 to-white/20 rounded-b-lg" />
                  {/* Croisillon de fenêtre */}
                  <div className="absolute top-0 bottom-0 left-1/2 w-[2px] bg-[#5c3a1e]/80 -translate-x-1/2" />
                  <div className="absolute left-0 right-0 top-1/2 h-[2px] bg-[#5c3a1e]/80 -translate-y-1/2" />
                </div>
              </div>
              {/* Neige sur le rebord de la fenêtre */}
              <div className="absolute -bottom-1 left-0 right-0 h-2.5 bg-white rounded-full shadow-[0_2px_4px_rgba(0,0,0,0.3)]" />
            </div>

            {/* ──────── LAYER 3b : RIDEAUX ROUGES ──────── */}
            <div className="absolute right-0 top-0 bottom-0 w-[8%] sm:w-[6%] bg-gradient-to-l from-[#7f1d1d]/90 via-[#991b1b]/70 to-transparent pointer-events-none z-[1]" />
            <div className="absolute left-[15%] sm:left-[13%] top-0 h-[65%] w-[5%] sm:w-[4%] bg-gradient-to-r from-transparent via-[#991b1b]/50 to-[#7f1d1d]/40 pointer-events-none z-[1]" />

            {/* ──────── LAYER 4 : GUIRLANDE LUMINEUSE (PLAFOND) ──────── */}
            <div className="absolute top-9 sm:top-12 left-[5%] right-[5%] flex justify-between items-end pointer-events-none z-[4]">
              {/* Fil de la guirlande (courbe SVG) */}
              <svg className="absolute top-0 left-0 w-full h-6" viewBox="0 0 900 25" preserveAspectRatio="none">
                <path d="M0 2 Q50 18 100 4 Q150 18 200 4 Q250 18 300 4 Q350 18 400 4 Q450 18 500 4 Q550 18 600 4 Q650 18 700 4 Q750 18 800 4 Q850 18 900 2"
                  fill="none" stroke="#15803d" strokeWidth="1.5" opacity="0.7" />
              </svg>
              {GARLAND_BULBS.map(b => (
                <div
                  key={b.id}
                  className={cn("w-2 h-2.5 sm:w-2.5 sm:h-3 rounded-full animate-bulb-twinkle", b.colorClass, b.shadowClass)}
                  style={{ animationDelay: b.delay }}
                />
              ))}
            </div>

            {/* ──────── LAYER 4b : COURONNE DE NOËL (au-dessus de la cheminée) ──────── */}
            <div className="absolute left-[4%] sm:left-[5%] top-[14%] w-8 h-8 sm:w-10 sm:h-10 pointer-events-none z-[3]">
              <div className="w-full h-full rounded-full border-[4px] border-green-700 shadow-[inset_0_0_4px_rgba(0,0,0,0.5),0_2px_6px_rgba(0,0,0,0.4)]" />
              {/* Nœud rouge */}
              <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-3 h-2.5 rounded-full bg-red-600 border border-red-800 shadow-sm" />
            </div>

            {/* ──────── LAYER 5 : SAPIN DE NOËL EN CSS 3D ──────── */}
            <div className="absolute left-1/2 -translate-x-1/2 top-[4%] sm:top-[2%] w-[50%] sm:w-[42%] flex flex-col items-center pointer-events-none z-[6]">
              
              {/* ÉTOILE DU SOMMET — Étoile Flipz "F" dorée */}
              <div className="relative w-9 h-9 sm:w-12 sm:h-12 mb-[-6px] sm:mb-[-8px] z-20">
                {/* Halo lumineux derrière l'étoile */}
                <div className="absolute inset-0 -m-3 rounded-full bg-amber-400/30 blur-xl animate-pulse" />
                <div className="relative w-full h-full rounded-xl bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-600 border-2 border-amber-300 flex items-center justify-center text-black font-display font-black text-base sm:text-xl shadow-[0_0_20px_rgba(251,191,36,0.8),inset_0_2px_3px_rgba(255,255,255,0.6)]">
                  F
                </div>
              </div>

              {/* COUCHES DU SAPIN (4 triangles superposés, du plus petit au plus large) */}
              {[
                { w: '38%', h: 36, mt: 0, color: 'from-emerald-400 via-green-600 to-green-800' },
                { w: '54%', h: 40, mt: -12, color: 'from-emerald-500 via-green-700 to-green-900' },
                { w: '70%', h: 44, mt: -14, color: 'from-green-500 via-green-700 to-green-900' },
                { w: '86%', h: 48, mt: -16, color: 'from-green-600 via-green-800 to-green-950' },
              ].map((layer, i) => (
                <div
                  key={i}
                  className={cn("relative bg-gradient-to-b", layer.color)}
                  style={{
                    width: layer.w,
                    height: layer.h,
                    marginTop: layer.mt,
                    clipPath: 'polygon(50% 0%, 5% 100%, 95% 100%)',
                    filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.5))',
                  }}
                >
                  {/* Reflet lumineux sur chaque couche */}
                  <div className="absolute inset-0" style={{
                    clipPath: 'polygon(50% 0%, 5% 100%, 95% 100%)',
                    background: 'linear-gradient(160deg, rgba(255,255,255,0.2) 0%, transparent 40%)',
                  }} />
                  {/* Bord inférieur neigeux */}
                  <div className="absolute bottom-0 left-[3%] right-[3%] h-[6px] bg-gradient-to-b from-white/60 to-white/20 rounded-t-sm" />
                </div>
              ))}

              {/* ORNEMENTS ROUGES (boules de Noël) */}
              <div className="absolute top-[22%] left-[5%] right-[5%] bottom-[5%]">
                {TREE_ORNAMENTS.map((o, i) => (
                  <div
                    key={i}
                    className="absolute rounded-full"
                    style={{
                      left: `${o.x}%`,
                      top: `${o.y}%`,
                      width: o.r * 2,
                      height: o.r * 2,
                      background: `radial-gradient(circle at 35% 35%, rgba(255,255,255,0.5), ${o.color} 55%, ${o.color}aa)`,
                      boxShadow: `0 0 ${o.r}px ${o.color}88, inset 0 -1px 2px rgba(0,0,0,0.3)`,
                      transform: 'translate(-50%, -50%)',
                    }}
                  />
                ))}
              </div>

              {/* GUIRLANDE LUMINEUSE SUR LE SAPIN */}
              <div className="absolute top-[30%] left-[10%] right-[10%] bottom-[10%]">
                {Array.from({ length: 14 }, (_, i) => {
                  const col = LIGHT_COLORS[i % LIGHT_COLORS.length];
                  return (
                    <div
                      key={i}
                      className={cn("absolute w-1.5 h-1.5 rounded-full animate-bulb-twinkle", col)}
                      style={{
                        left: `${12 + (i % 7) * 12 + Math.sin(i * 1.2) * 8}%`,
                        top: `${10 + Math.floor(i / 7) * 45 + Math.cos(i * 0.8) * 12}%`,
                        animationDelay: `${i * 0.3}s`,
                        boxShadow: `0 0 4px currentColor, 0 0 8px currentColor`,
                      }}
                    />
                  );
                })}
              </div>

              {/* TRONC DU SAPIN */}
              <div
                className="w-[10%] bg-gradient-to-b from-amber-700 via-amber-800 to-amber-950 rounded-b-lg shadow-[inset_-3px_0_5px_rgba(0,0,0,0.4),0_4px_8px_rgba(0,0,0,0.5)]"
                style={{ height: 18, marginTop: -4 }}
              />
            </div>

            {/* ──────── LAYER 6 : PYRAMIDE DES 25 CADEAUX 3D ──────── */}
            <div className="absolute inset-0 z-[8] flex flex-col items-center justify-end pb-[18%] sm:pb-[16%] pointer-events-none">
              
              {/* RANGÉE 1 (haute, 4 petits cadeaux) */}
              <div className="flex items-end justify-center gap-0.5 sm:gap-1.5 mb-0 pointer-events-auto">
                {PYRAMID_ROWS[0].map(day => {
                  const r = ADVENT_REWARDS.find(x => x.day === day)!;
                  return (
                    <AdventGiftBox3D key={day} day={day} color={r.color} status={getStatus(day)}
                      isSelected={selectedDay === day} rewardIcon={r.icon} rewardTitle={r.title}
                      size="sm" onClick={() => { setSelectedDay(day); play('navClick'); }} />
                  );
                })}
              </div>

              {/* RANGÉE 2 (6 cadeaux) */}
              <div className="flex items-end justify-center gap-0.5 sm:gap-1 -mt-1 pointer-events-auto">
                {PYRAMID_ROWS[1].map(day => {
                  const r = ADVENT_REWARDS.find(x => x.day === day)!;
                  return (
                    <AdventGiftBox3D key={day} day={day} color={r.color} status={getStatus(day)}
                      isSelected={selectedDay === day} rewardIcon={r.icon} rewardTitle={r.title}
                      size="sm" onClick={() => { setSelectedDay(day); play('navClick'); }} />
                  );
                })}
              </div>

              {/* RANGÉE 3 — LE CADEAU CENTRAL EN GRAND (SPOTLIGHT) */}
              <div className="flex items-center justify-center gap-0 sm:gap-1 -mt-1 pointer-events-auto">
                {/* Cadeaux à gauche */}
                {ROW3_LEFT.map(day => {
                  const r = ADVENT_REWARDS.find(x => x.day === day)!;
                  return (
                    <AdventGiftBox3D key={day} day={day} color={r.color} status={getStatus(day)}
                      isSelected={selectedDay === day} rewardIcon={r.icon} rewardTitle={r.title}
                      size="sm" onClick={() => { setSelectedDay(day); play('navClick'); }} />
                  );
                })}

                {/* ★ LE CADEAU DU JOUR MIS EN LUMIÈRE ★ */}
                <div className="mx-0.5 sm:mx-2">
                  <AdventGiftBox3D
                    day={activeReward.day}
                    color={activeReward.color || 'red'}
                    status={getStatus(activeReward.day)}
                    isSelected
                    isMainSpotlight
                    rewardIcon={activeReward.icon}
                    rewardTitle={activeReward.title}
                    size="lg"
                    onClick={() => handleStartUnboxing(activeReward)}
                  />
                </div>

                {/* Cadeaux à droite */}
                {ROW3_RIGHT.map(day => {
                  const r = ADVENT_REWARDS.find(x => x.day === day)!;
                  return (
                    <AdventGiftBox3D key={day} day={day} color={r.color} status={getStatus(day)}
                      isSelected={selectedDay === day} rewardIcon={r.icon} rewardTitle={r.title}
                      size="sm" onClick={() => { setSelectedDay(day); play('navClick'); }} />
                  );
                })}
              </div>

              {/* RANGÉE 4 — BASE (8 cadeaux) */}
              <div className="flex items-end justify-center gap-0.5 sm:gap-1 -mt-1 pointer-events-auto">
                {PYRAMID_ROWS[3].map(day => {
                  const r = ADVENT_REWARDS.find(x => x.day === day)!;
                  return (
                    <AdventGiftBox3D key={day} day={day} color={r.color} status={getStatus(day)}
                      isSelected={selectedDay === day} rewardIcon={r.icon} rewardTitle={r.title}
                      size="sm" onClick={() => { setSelectedDay(day); play('navClick'); }} />
                  );
                })}
              </div>
            </div>

            {/* ──────── LAYER 7 : NEIGE QUI TOMBE (PARTICULES CSS) ──────── */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none z-[9]">
              {SNOWFLAKES.map(s => (
                <div
                  key={s.id}
                  className="absolute rounded-full bg-white animate-snowfall"
                  style={{
                    left: s.left,
                    width: s.size,
                    height: s.size,
                    opacity: s.opacity,
                    animationDelay: s.delay,
                    animationDuration: s.duration,
                    ['--drift' as any]: `${s.drift}px`,
                  }}
                />
              ))}
            </div>

            {/* ──────── LAYER 8 : VIGNETTE CINÉMATIQUE ──────── */}
            <div className="absolute inset-0 pointer-events-none z-[10]"
              style={{ boxShadow: 'inset 0 0 80px rgba(0,0,0,0.7), inset 0 -40px 60px rgba(0,0,0,0.5)' }} />

            {/* ──────── LAYER 9 : HUD SUPÉRIEUR ──────── */}
            <div className="absolute top-0 left-0 right-0 z-[12] px-2.5 sm:px-5 py-2 flex items-center justify-between pointer-events-auto">
              {/* Bouton fermer (Brawl Stars style) */}
              <button type="button" onClick={() => onOpenChange(false)}
                className="w-9 h-9 rounded-full bg-gradient-to-b from-red-500 to-red-700 border-[2.5px] border-black text-white font-black flex items-center justify-center shadow-[0_3px_0_#000] hover:scale-105 active:translate-y-0.5 active:shadow-none transition-transform cursor-pointer">
                <X className="w-4 h-4 stroke-[3]" />
              </button>

              {/* Badge central avec titre + progression */}
              <div className="px-3 py-1 rounded-full bg-black/80 border-2 border-amber-400/70 backdrop-blur-md flex items-center gap-2 shadow-lg">
                <span className="text-amber-400 text-sm">🎄</span>
                <span className="font-display font-black text-[10px] sm:text-xs uppercase tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-200">
                  CALENDRIER DE L'AVENT
                </span>
                <span className="px-1.5 py-px rounded-full bg-amber-400 text-black text-[9px] sm:text-[10px] font-black">{claimedCount}/25</span>
              </div>

              {/* Accès au catalogue 25 jours */}
              <button type="button" onClick={() => setShowCatalog(true)}
                className="px-2 sm:px-3 py-1 rounded-xl bg-gradient-to-b from-blue-500 to-blue-700 border-2 border-black text-white font-black text-[10px] sm:text-xs shadow-[0_3px_0_#000] hover:scale-105 active:translate-y-0.5 transition-transform cursor-pointer flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">25 Jours</span>
              </button>
            </div>

            {/* ──────── LAYER 10 : BOUTON 3D EN BAS ──────── */}
            <div className="absolute bottom-2 sm:bottom-4 left-0 right-0 z-[12] flex justify-center px-4 pointer-events-auto">
              <GameButton3D
                onClick={() => handleStartUnboxing(activeReward)}
                variant={isCurrentClaimed ? 'green' : 'gold'}
                label={isCurrentClaimed ? "DÉJÀ OUVERT !" : "OUVRIR LE CADEAU !"}
                sublabel={isCurrentClaimed ? `Jour ${activeReward.day} ✓` : `❄ Jour ${activeReward.day} — ${activeReward.title} ❄`}
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ═══════════════════════════════════════════════════════════════
          MODAL D'UNBOXING 3D
          ═══════════════════════════════════════════════════════════════ */}
      {unboxingReward && (
        <Dialog open={!!unboxingReward} onOpenChange={() => setUnboxingReward(null)}>
          <DialogContent className="max-w-md p-6 bg-gradient-to-b from-[#1f0606] via-[#140404] to-[#080202] border-[3px] border-amber-400 text-center text-foreground select-none shadow-[0_0_80px_rgba(245,158,11,0.8)] rounded-3xl animate-unwrap-burst focus:outline-none">
            {/* Rayons dorés */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none rounded-3xl opacity-30">
              <div className="absolute -inset-32 bg-[radial-gradient(circle,_rgba(251,191,36,0.6)_0%,_transparent_70%)] animate-sunburst-spin" />
            </div>

            <div className="relative z-10 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-400/20 border border-amber-400/60 text-amber-300 text-xs font-black uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" /> CADEAU DU {unboxingReward.day} DÉCEMBRE <Sparkles className="w-3.5 h-3.5" />
              </div>

              {!isUnboxed ? (
                <div className="space-y-4 py-2">
                  <div onClick={() => handleConfirmOpen(unboxingReward)}
                    className="w-28 h-28 mx-auto flex items-center justify-center text-7xl drop-shadow-[0_0_35px_rgba(251,191,36,0.9)] animate-gift-shake cursor-pointer hover:scale-110 transition-transform">
                    🎁
                  </div>
                  <div>
                    <h3 className="font-display text-2xl font-black text-white drop-shadow-md">{unboxingReward.title}</h3>
                    <p className="mt-1 text-sm font-extrabold text-amber-300">Touche le cadeau pour le déballer !</p>
                  </div>
                  <GameButton3D onClick={() => handleConfirmOpen(unboxingReward)} label="DÉBALLER !" sublabel={unboxingReward.subtitle} />
                </div>
              ) : (
                <div className="space-y-4 py-2">
                  <div className="w-28 h-28 mx-auto flex items-center justify-center text-7xl drop-shadow-[0_0_35px_rgba(251,191,36,0.9)] animate-bounce">
                    {unboxingReward.icon}
                  </div>
                  <div>
                    <h3 className="font-display text-2xl font-black text-white drop-shadow-md">{unboxingReward.title}</h3>
                    <p className="mt-1 text-sm font-extrabold text-amber-300">{unboxingReward.subtitle}</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-black/70 border border-amber-500/40 text-xs text-amber-100/90 leading-relaxed shadow-inner">
                    {unboxingReward.packConfig
                      ? "🎉 Booster ajouté à votre Inventaire !"
                      : unboxingReward.potionConfig
                      ? "🧪 Potion ajoutée à votre réserve !"
                      : "✨ Récompense active sur votre compte !"}
                  </div>
                  <Button type="button" onClick={() => setUnboxingReward(null)}
                    className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:from-amber-500 hover:to-amber-400 text-black font-black text-sm uppercase tracking-wider shadow-xl cursor-pointer">
                    GÉNIAL, MERCI ! 🎁
                  </Button>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          CATALOGUE DES 25 JOURS (Grille)
          ═══════════════════════════════════════════════════════════════ */}
      {showCatalog && (
        <Dialog open={showCatalog} onOpenChange={setShowCatalog}>
          <DialogContent className="max-w-2xl p-5 bg-gradient-to-b from-[#180808] to-[#0a0202] border-2 border-amber-500/60 text-foreground select-none shadow-2xl rounded-3xl max-h-[85vh] overflow-y-auto focus:outline-none">
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
              <div>
                <h3 className="font-display text-lg font-black text-amber-300 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-amber-400" /> Les 25 Jours de Noël
                </h3>
                <p className="text-xs text-muted-foreground">Un nouveau cadeau chaque jour !</p>
              </div>
              <button type="button" onClick={() => setShowCatalog(false)}
                className="w-8 h-8 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center cursor-pointer hover:bg-black/90">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
              {ADVENT_REWARDS.map(r => {
                const st = getStatus(r.day);
                const isClaimed = st === 'claimed';
                const isToday = demoMode ? !isClaimed : r.day === currentDayOfMonth;
                const isPast = demoMode ? false : r.day < currentDayOfMonth;

                return (
                  <button key={r.day} type="button"
                    onClick={() => { setSelectedDay(r.day); setShowCatalog(false); handleStartUnboxing(r); }}
                    className={cn(
                      "relative p-2.5 rounded-2xl border text-center flex flex-col items-center gap-1 transition-all cursor-pointer group",
                      isClaimed ? "bg-emerald-950/40 border-emerald-600/50 hover:border-emerald-400"
                        : isToday ? "bg-gradient-to-b from-amber-950/80 to-amber-900/60 border-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.4)] scale-105"
                        : isPast ? "bg-red-950/40 border-red-700/50 hover:border-red-500"
                        : "bg-black/40 border-white/10 opacity-60"
                    )}>
                    <div className="flex items-center justify-between w-full px-1">
                      <span className="font-display font-black text-xs text-amber-200">#{r.day}</span>
                      {isClaimed ? <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                        : isToday ? <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                        : isPast ? <Play className="w-3 h-3 text-amber-300 fill-current" />
                        : <Lock className="w-3 h-3 text-muted-foreground" />}
                    </div>
                    <span className="text-2xl drop-shadow-sm group-hover:scale-110 transition-transform">{r.icon}</span>
                    <span className="text-[10px] font-bold text-amber-100/90 truncate w-full">{r.title}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
              <button type="button" onClick={() => setDemoMode(p => !p)} className="text-[11px] font-bold text-amber-300 underline cursor-pointer">
                {demoMode ? 'Mode Test (Tous débloqués)' : 'Mode Date Réelle'}
              </button>
              {claimedCount > 0 && (
                <button type="button" onClick={handleResetDays} className="text-[11px] text-red-400 hover:text-red-300 underline cursor-pointer">
                  Réinitialiser
                </button>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
});

AdventCalendarDialog.displayName = 'AdventCalendarDialog';
