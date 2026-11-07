import { useState, useCallback, useMemo, memo } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Gift, Lock, Check, Sparkles, Play, Calendar, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useSfx } from '@/hooks/useSfx';
import { useAdMob } from '@/hooks/useAdMob';
import { useInventory } from '@/hooks/useInventory';
import { AdventGiftBox3D } from './AdventGiftBox3D';
import { ADVENT_REWARDS, AdventReward } from './adventData';

const STORAGE_KEY = 'flipz_advent_claimed_days';

/* ═══════════════════════════════════════════════════════════════
   LAYOUT DE LA PYRAMIDE — 25 CADEAUX EN 4 RANGÉES
   ═══════════════════════════════════════════════════════════════ */
const ROW1 = [20, 10, 16, 24];
const ROW2 = [4, 11, 3, 18, 12, 13];
const ROW3_L = [17, 6, 23];
const ROW3_R = [8, 15, 9];
const ROW4 = [22, 7, 2, 5, 14, 19, 21, 25];

/* ═══════════════════════════════════════════════════════════════
   FLOCONS DE NEIGE — Positions et physique aléatoires
   ═══════════════════════════════════════════════════════════════ */
const SNOW = Array.from({ length: 40 }, (_, i) => ({
  id: i, left: `${Math.random() * 100}%`,
  sz: 1.5 + Math.random() * 4.5,
  op: 0.25 + Math.random() * 0.75,
  del: `${Math.random() * 14}s`,
  dur: `${5 + Math.random() * 9}s`,
  drift: -25 + Math.random() * 50,
  char: i % 8 === 0 ? '❄' : i % 12 === 0 ? '❆' : '',
}));

/* ═══════════════════════════════════════════════════════════════
   PARTICULES AMBIANTES — Poussières dorées flottantes
   ═══════════════════════════════════════════════════════════════ */
const SPARKLE_MOTES = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  left: `${10 + Math.random() * 80}%`,
  top: `${15 + Math.random() * 65}%`,
  del: `${i * 0.7}s`,
  dur: `${3.5 + Math.random() * 4}s`,
  sz: 1.5 + Math.random() * 2.5,
}));

/* ═══════════════════════════════════════════════════════════════
   GUIRLANDE LUMINEUSE — Ampoules colorées
   ═══════════════════════════════════════════════════════════════ */
const BULB_COLORS = [
  { bg: 'bg-red-500',     sh: '0 0 6px #ef4444, 0 0 14px #ef4444' },
  { bg: 'bg-emerald-400', sh: '0 0 6px #34d399, 0 0 14px #34d399' },
  { bg: 'bg-amber-300',   sh: '0 0 6px #fcd34d, 0 0 14px #fcd34d' },
  { bg: 'bg-sky-400',     sh: '0 0 6px #38bdf8, 0 0 14px #38bdf8' },
  { bg: 'bg-pink-400',    sh: '0 0 6px #f472b6, 0 0 14px #f472b6' },
];
const CEILING_BULBS = Array.from({ length: 20 }, (_, i) => ({
  id: i, ...BULB_COLORS[i % BULB_COLORS.length], del: `${i * 0.18}s`,
}));

/* ═══════════════════════════════════════════════════════════════
   BOUTON 3D BRAWL STARS — PROFESSIONNEL
   ═══════════════════════════════════════════════════════════════ */
interface GameBtn3DProps { onClick?: () => void; label: string; sub?: string; variant?: 'gold' | 'green'; }
const GameBtn3D = memo(({ onClick, label, sub, variant = 'gold' }: GameBtn3DProps) => {
  const isGreen = variant === 'green';
  return (
    <button type="button" onClick={onClick}
      className="relative group cursor-pointer select-none outline-none transition-all duration-150 w-full max-w-[340px] sm:max-w-[420px] hover:scale-[1.04] active:scale-[0.97] active:translate-y-[6px]">
      {/* Biseau noir 3D */}
      <div className="absolute inset-0 translate-y-[6px] rounded-2xl bg-black border-[3.5px] border-black shadow-[0_14px_32px_rgba(0,0,0,0.9)]" />
      {/* Face dorée ou verte */}
      <div className={cn(
        "relative px-5 py-3 sm:px-8 sm:py-3.5 rounded-2xl border-[3.5px] border-black flex flex-col items-center justify-center",
        isGreen
          ? "bg-gradient-to-b from-emerald-300 via-emerald-500 to-emerald-700 shadow-[inset_0_3px_0_rgba(255,255,255,0.65),inset_0_-4px_0_rgba(5,46,22,0.7)]"
          : "bg-gradient-to-b from-[#fff776] via-[#ffdb00] to-[#e8a308] shadow-[inset_0_3px_0_rgba(255,255,255,0.85),inset_0_-4px_0_rgba(146,64,14,0.7)]",
      )}>
        {/* Reflet spéculaire top */}
        <div className="absolute top-[3px] left-4 right-4 h-[3px] rounded-full bg-white/65 pointer-events-none" />
        {/* Texte */}
        <div className="flex items-center gap-2">
          <span className="text-lg sm:text-xl drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]">❄</span>
          <span className="font-display text-lg sm:text-2xl md:text-[26px] font-black uppercase tracking-tight text-black drop-shadow-[0_1px_0_rgba(255,255,255,0.8)]">
            {label}
          </span>
          <span className="text-lg sm:text-xl drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]">❄</span>
        </div>
        {sub && <span className="text-[9px] sm:text-[11px] font-black uppercase text-black/65 tracking-wide -mt-0.5">{sub}</span>}
      </div>
    </button>
  );
});
GameBtn3D.displayName = 'GameBtn3D';

/* ═══════════════════════════════════════════════════════════════
   COMPOSANT PRINCIPAL — CALENDRIER DE L'AVENT FULL 3D
   ═══════════════════════════════════════════════════════════════ */
interface AdventCalendarDialogProps { open: boolean; onOpenChange: (o: boolean) => void; }

export const AdventCalendarDialog = memo(({ open, onOpenChange }: AdventCalendarDialogProps) => {
  const { play } = useSfx();
  const { showRewardedAd } = useAdMob();
  const { addPack, addPotion } = useInventory();

  const [claimedDays, setClaimedDays] = useState<Set<number>>(() => {
    try { const r = localStorage.getItem(STORAGE_KEY); if (r) return new Set(JSON.parse(r)); } catch {} return new Set<number>();
  });
  const [demoMode, setDemoMode] = useState(() => new Date().getMonth() !== 11);
  const [selectedDay, setSelectedDay] = useState(() => {
    const n = new Date(); return n.getMonth() === 11 ? Math.min(25, Math.max(1, n.getDate())) : 1;
  });
  const [showCatalog, setShowCatalog] = useState(false);
  const [unboxReward, setUnboxReward] = useState<AdventReward | null>(null);
  const [isUnboxed, setIsUnboxed] = useState(false);

  const now = new Date();
  const curDay = now.getMonth() === 11 ? Math.min(25, Math.max(1, now.getDate())) : 1;
  const claimed = claimedDays.size;
  const active = useMemo(() => ADVENT_REWARDS.find(r => r.day === selectedDay) || ADVENT_REWARDS[0], [selectedDay]);
  const activeClaimed = claimedDays.has(active.day);

  const st = useCallback((day: number) => {
    if (claimedDays.has(day)) return 'claimed' as const;
    if (demoMode || day === curDay) return 'available' as const;
    if (day < curDay) return 'catchup' as const;
    return 'locked' as const;
  }, [claimedDays, demoMode, curDay]);

  const onSelect = useCallback((day: number) => { setSelectedDay(day); play('navClick'); }, [play]);

  const startUnbox = useCallback((r: AdventReward) => { play('navClick'); setUnboxReward(r); setIsUnboxed(claimedDays.has(r.day)); }, [claimedDays, play]);

  const confirmOpen = useCallback(async (r: AdventReward) => {
    if (!demoMode && r.day > curDay) { toast.info(`Déverrouillé le ${r.day} Décembre !`); play('error'); return; }
    if (!demoMode && r.day < curDay) { const ok = await showRewardedAd(); if (!ok) { toast.error("Pub indisponible."); return; } }
    play('packTear');
    setTimeout(() => {
      setClaimedDays(prev => { const n = new Set(prev).add(r.day); try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...n])); } catch {} return n; });
      if (r.packConfig) addPack({ packType: r.packConfig.packType, cardCount: r.packConfig.cardCount, boosterId: r.packConfig.boosterId, boosterName: r.packConfig.boosterName, source: 'winstreak' });
      if (r.potionConfig) addPotion({ type: r.potionConfig.type, name: r.potionConfig.name, description: r.potionConfig.description, config: r.potionConfig.config }, r.potionConfig.quantity || 1);
      setIsUnboxed(true); play('legendaryReveal'); toast.success(`🎁 Jour ${r.day} déballé !`);
    }, 500);
  }, [demoMode, curDay, play, showRewardedAd, addPack, addPotion]);

  const resetDays = () => { localStorage.removeItem(STORAGE_KEY); setClaimedDays(new Set()); toast.info("Réinitialisé !"); };

  /* Fonction utilitaire pour rendre une rangée de cadeaux */
  const renderRow = (days: number[], sz: 'sm' | 'md' = 'sm') => days.map(day => {
    const r = ADVENT_REWARDS.find(x => x.day === day)!;
    return (
      <AdventGiftBox3D key={day} day={day} color={r.color} status={st(day)}
        isSelected={selectedDay === day} rewardIcon={r.icon} rewardTitle={r.title}
        size={sz} onClick={() => onSelect(day)} />
    );
  });

  return (
    <>
      {/* ═══════════════════════════════════════════════════════════
          LA SCÈNE 3D COMPLÈTE — 100% CSS, ZÉRO IMAGE DE FOND
          ═══════════════════════════════════════════════════════════ */}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-5xl w-[97vw] p-0 overflow-hidden bg-transparent border-0 text-foreground select-none shadow-none rounded-none focus:outline-none [&>button]:hidden">
          <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] max-h-[88vh] overflow-hidden rounded-3xl border-[3px] border-amber-500/50 shadow-[0_0_90px_rgba(245,158,11,0.35)]">

            {/* ════════════════════ ROOM : MURS, SOL, PLAFOND ════════════════════ */}
            {/* Mur arrière en bois chaud avec veines */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#261506] via-[#3a200f] to-[#1a0e06]" />
            <div className="absolute inset-0 opacity-[0.04]" style={{
              backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 72px, rgba(255,200,120,0.08) 72px, rgba(255,200,120,0.08) 74px)',
            }} />
            {/* Lambris inférieur (wainscoting) — panneau boisé plus foncé */}
            <div className="absolute bottom-0 left-0 right-0 h-[38%] bg-gradient-to-b from-[#2d1a0c] via-[#221308] to-[#0f0a04]"
              style={{ transformOrigin: 'bottom', transform: 'perspective(800px) rotateX(1.5deg)' }} />
            <div className="absolute bottom-[37%] left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-amber-900/40 to-transparent" />
            {/* Plafond avec poutres */}
            <div className="absolute top-0 left-0 right-0 h-9 sm:h-12 bg-gradient-to-b from-[#120a04] to-[#1e1108] shadow-[0_3px_15px_rgba(0,0,0,0.6)]" />
            <div className="absolute top-8 sm:top-11 left-0 right-0 h-[3px] bg-gradient-to-r from-transparent via-amber-800/30 to-transparent" />

            {/* ════════════════════ NEIGE AU SOL ════════════════════ */}
            <div className="absolute bottom-[25%] sm:bottom-[27%] left-0 right-0 h-10 pointer-events-none z-[5]">
              <svg viewBox="0 0 1400 45" preserveAspectRatio="none" className="w-full h-full drop-shadow-[0_-3px_6px_rgba(0,0,0,0.35)]">
                <path d="M0 22 Q35 10 70 24 Q105 36 140 18 Q175 6 210 22 Q245 34 280 16 Q315 6 350 20 Q385 32 420 14 Q455 4 490 18 Q525 30 560 14 Q595 4 630 18 Q665 30 700 14 Q735 4 770 20 Q805 32 840 16 Q875 6 910 22 Q945 34 980 18 Q1015 6 1050 20 Q1085 32 1120 16 Q1155 6 1190 22 Q1225 34 1260 18 Q1295 6 1330 20 Q1365 32 1400 18 L1400 45 L0 45 Z" fill="#d4d4d8" />
                <path d="M0 25 Q35 13 70 27 Q105 39 140 21 Q175 9 210 25 Q245 37 280 19 Q315 9 350 23 Q385 35 420 17 Q455 7 490 21 Q525 33 560 17 Q595 7 630 21 Q665 33 700 17 Q735 7 770 23 Q805 35 840 19 Q875 9 910 25 Q945 37 980 21 Q1015 9 1050 23 Q1085 35 1120 19 Q1155 9 1190 25 Q1225 37 1260 21 Q1295 9 1330 23 Q1365 35 1400 21 L1400 45 L0 45 Z" fill="#eeeeee" />
                <path d="M0 28 Q35 16 70 30 Q105 42 140 24 Q175 12 210 28 Q245 40 280 22 Q315 12 350 26 Q385 38 420 20 Q455 10 490 24 Q525 36 560 20 Q595 10 630 24 Q665 36 700 20 Q735 10 770 26 Q805 38 840 22 Q875 12 910 28 Q945 40 980 24 Q1015 12 1050 26 Q1085 38 1120 22 Q1155 12 1190 28 Q1225 40 1260 24 Q1295 12 1330 26 Q1365 38 1400 24 L1400 45 L0 45 Z" fill="#ffffff" />
              </svg>
            </div>

            {/* ════════════════════ CHEMINÉE (GAUCHE) ════════════════════ */}
            <div className="absolute left-0 top-[12%] w-[16%] sm:w-[13%] h-[62%] pointer-events-none z-[2]">
              {/* Manteau / Tablette */}
              <div className="absolute bottom-[72%] left-1 right-1 h-3 bg-gradient-to-b from-[#5c3a1e] to-[#3d2511] rounded-t-sm shadow-md" />
              {/* Cadre en pierre */}
              <div className="absolute bottom-0 left-2 sm:left-3 w-[82%] h-[70%] rounded-t-lg overflow-hidden"
                style={{ background: 'linear-gradient(135deg, #5a5a5a 0%, #3a3a3a 50%, #2a2a2a 100%)', boxShadow: 'inset 0 2px 8px rgba(255,255,255,0.06), inset 0 -2px 6px rgba(0,0,0,0.5)' }}>
                {/* Briques */}
                <div className="absolute inset-0 opacity-[0.08]" style={{
                  backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 10px, rgba(255,255,255,0.1) 10px, rgba(255,255,255,0.1) 11px), repeating-linear-gradient(90deg, transparent, transparent 18px, rgba(255,255,255,0.08) 18px, rgba(255,255,255,0.08) 19px)',
                }} />
              </div>
              {/* Intérieur noir */}
              <div className="absolute bottom-0 left-4 sm:left-5 w-[62%] h-[55%] bg-black rounded-t-md" />
              {/* Feu animé — 3 couches de flammes */}
              <div className="absolute bottom-[1%] left-[14%] w-[54%] h-[40%] animate-fire-flicker origin-bottom">
                <div className="absolute bottom-0 left-[5%] w-[90%] h-full bg-gradient-to-t from-[#ea580c] via-[#f59e0b] to-transparent rounded-t-[45%] opacity-90" />
                <div className="absolute bottom-0 left-[18%] w-[64%] h-[78%] bg-gradient-to-t from-[#fbbf24] via-[#fde047] to-transparent rounded-t-[50%] opacity-85 animate-pulse" />
                <div className="absolute bottom-0 left-[30%] w-[40%] h-[50%] bg-gradient-to-t from-white via-[#fef9c3] to-transparent rounded-t-[50%] opacity-75" />
              </div>
              {/* Bûches */}
              <div className="absolute bottom-[2%] left-[15%] w-[50%] flex gap-0.5">
                <div className="w-full h-2 bg-gradient-to-b from-amber-800 to-amber-950 rounded-full shadow-inner" />
                <div className="w-[70%] h-2 bg-gradient-to-b from-amber-900 to-amber-950 rounded-full shadow-inner -ml-1" />
              </div>
              {/* Halo de chaleur diffusé */}
              <div className="absolute bottom-0 -left-[10%] w-[300%] h-[130%] pointer-events-none"
                style={{ background: 'radial-gradient(ellipse at 25% 75%, rgba(255,130,40,0.22) 0%, rgba(255,100,20,0.08) 40%, transparent 65%)' }} />
            </div>

            {/* Chaussettes de Noël */}
            <div className="absolute left-[2%] top-[18%] sm:top-[15%] flex gap-1 sm:gap-1.5 pointer-events-none z-[3]">
              {['bg-red-700', 'bg-emerald-700', 'bg-red-800'].map((c, i) => (
                <div key={i} className={cn("w-2.5 sm:w-3.5 h-5 sm:h-7 rounded-b-lg border border-black/30 shadow-sm", c)}>
                  <div className="w-full h-[30%] bg-white/80 rounded-t-sm" />
                </div>
              ))}
            </div>

            {/* ════════════════════ FENÊTRE ENNEIGÉE (DROITE) ════════════════════ */}
            <div className="absolute right-[3%] sm:right-[4%] top-[10%] sm:top-[8%] w-[16%] sm:w-[12%] aspect-[3/4] z-[2]">
              <div className="absolute inset-0 bg-gradient-to-b from-[#5c3a1e] to-[#3d2511] rounded-lg p-[3px] sm:p-[4px] shadow-[0_4px_14px_rgba(0,0,0,0.6),inset_0_1px_2px_rgba(255,200,120,0.1)]">
                <div className="w-full h-full rounded-md overflow-hidden relative bg-gradient-to-b from-[#0c1e3a] via-[#162d52] to-[#0a1628]">
                  {/* Étoiles dans le ciel */}
                  <div className="absolute top-1 right-1.5 w-1 h-1 rounded-full bg-white/60" />
                  <div className="absolute top-3 right-3 w-0.5 h-0.5 rounded-full bg-white/40" />
                  <div className="absolute top-2 left-2 w-0.5 h-0.5 rounded-full bg-white/50" />
                  {/* Lune */}
                  <div className="absolute top-1.5 right-2 w-3 h-3 rounded-full bg-amber-100/70 shadow-[0_0_10px_rgba(255,255,200,0.5)]" />
                  {/* Neige visible par la fenêtre */}
                  <div className="absolute bottom-0 left-0 right-0 h-[30%] bg-gradient-to-t from-white/70 to-white/10 rounded-b-md" />
                  {/* Croisillons */}
                  <div className="absolute top-0 bottom-0 left-1/2 w-[1.5px] bg-[#5c3a1e]/70 -translate-x-1/2" />
                  <div className="absolute left-0 right-0 top-[42%] h-[1.5px] bg-[#5c3a1e]/70" />
                  {/* Givre sur les coins */}
                  <div className="absolute top-0 left-0 w-[40%] h-[30%] bg-gradient-to-br from-white/30 to-transparent rounded-tl-md" />
                  <div className="absolute top-0 right-0 w-[35%] h-[25%] bg-gradient-to-bl from-white/25 to-transparent rounded-tr-md" />
                </div>
              </div>
              {/* Neige sur le rebord */}
              <div className="absolute -bottom-1.5 -left-1 -right-1 h-3 bg-white rounded-full shadow-[0_2px_5px_rgba(0,0,0,0.3)]" />
            </div>

            {/* Rideaux rouges */}
            <div className="absolute right-0 top-0 bottom-0 w-[6%] sm:w-[5%] z-[1]"
              style={{ background: 'linear-gradient(to left, rgba(127,29,29,0.85), rgba(153,27,27,0.5) 50%, transparent)' }} />
            <div className="absolute left-[13%] sm:left-[11%] top-0 h-[55%] w-[4%] sm:w-[3%] z-[1]"
              style={{ background: 'linear-gradient(to right, transparent, rgba(153,27,27,0.35) 60%, rgba(127,29,29,0.3))' }} />

            {/* Couronne de Noël */}
            <div className="absolute left-[3%] sm:left-[4%] top-[10%] w-7 h-7 sm:w-9 sm:h-9 pointer-events-none z-[3]">
              <div className="w-full h-full rounded-full border-[3px] sm:border-[4px] border-green-800 shadow-[inset_0_0_3px_rgba(0,0,0,0.4),0_2px_5px_rgba(0,0,0,0.4)]" />
              <div className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-2.5 h-2 rounded-full bg-red-600 border border-red-800" />
            </div>

            {/* ════════════════════ GUIRLANDE LUMINEUSE DU PLAFOND ════════════════════ */}
            <div className="absolute top-7 sm:top-10 left-[3%] right-[3%] pointer-events-none z-[4]">
              {/* Fil de guirlande (SVG courbe) */}
              <svg className="absolute top-0 left-0 w-full h-5" viewBox="0 0 1000 22" preserveAspectRatio="none">
                <path d="M0 3 Q28 16 56 4 Q84 16 112 4 Q140 16 168 4 Q196 16 224 4 Q252 16 280 4 Q308 16 336 4 Q364 16 392 4 Q420 16 448 4 Q476 16 504 4 Q532 16 560 4 Q588 16 616 4 Q644 16 672 4 Q700 16 728 4 Q756 16 784 4 Q812 16 840 4 Q868 16 896 4 Q924 16 952 4 Q980 16 1000 3"
                  fill="none" stroke="#166534" strokeWidth="1.2" opacity="0.6" />
              </svg>
              <div className="flex justify-between items-end pt-1">
                {CEILING_BULBS.map(b => (
                  <div key={b.id} className={cn("w-[5px] h-[7px] sm:w-[7px] sm:h-[9px] rounded-full animate-bulb-twinkle", b.bg)}
                    style={{ boxShadow: b.sh, animationDelay: b.del }} />
                ))}
              </div>
            </div>

            {/* ════════════════════ SAPIN DE NOËL 3D (SVG FESTONNÉ) ════════════════════ */}
            <div className="absolute left-1/2 -translate-x-1/2 top-[2%] sm:top-[0%] w-[48%] sm:w-[40%] pointer-events-none z-[6] flex flex-col items-center">

              {/* ÉTOILE 5 BRANCHES DORÉE AVEC HALO */}
              <div className="relative w-10 h-10 sm:w-14 sm:h-14 mb-[-4px] sm:mb-[-6px] z-20">
                <div className="absolute inset-0 -m-4 rounded-full bg-amber-400/25 blur-2xl animate-pulse" />
                <div className="absolute inset-0 -m-1 rounded-full bg-amber-300/15 blur-md" />
                <div className="w-full h-full flex items-center justify-center"
                  style={{
                    clipPath: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
                    background: 'linear-gradient(135deg, #fef9c3 0%, #fbbf24 30%, #f59e0b 60%, #d97706 100%)',
                    filter: 'drop-shadow(0 0 10px rgba(251,191,36,0.8))',
                  }}>
                  <span className="text-black font-display font-black text-xs sm:text-base drop-shadow-sm" style={{ marginTop: '-1px' }}>F</span>
                </div>
              </div>

              {/* COUCHES DU SAPIN — Bords festonnés (scalloped) pour un style cartoon 3D */}
              {[
                { w: '34%', h: 28, mt: 0,   g: 'from-[#4ade80] via-[#22c55e] to-[#166534]' },
                { w: '50%', h: 34, mt: -10,  g: 'from-[#34d399] via-[#16a34a] to-[#14532d]' },
                { w: '66%', h: 38, mt: -12,  g: 'from-[#22c55e] via-[#15803d] to-[#052e16]' },
                { w: '82%', h: 42, mt: -14,  g: 'from-[#16a34a] via-[#166534] to-[#052e16]' },
                { w: '96%', h: 46, mt: -16,  g: 'from-[#15803d] via-[#14532d] to-[#022c22]' },
              ].map((ly, i) => (
                <div key={i} className={cn("relative bg-gradient-to-b", ly.g)}
                  style={{
                    width: ly.w, height: ly.h, marginTop: ly.mt,
                    clipPath: 'polygon(50% 0%, 6% 100%, 14% 84%, 22% 100%, 30% 86%, 38% 100%, 46% 88%, 54% 100%, 62% 86%, 70% 100%, 78% 84%, 86% 100%, 94% 100%)',
                    filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.45))',
                  }}>
                  {/* Reflet lumineux côté gauche */}
                  <div className="absolute inset-0" style={{
                    clipPath: 'polygon(50% 0%, 6% 100%, 14% 84%, 22% 100%, 30% 86%, 38% 100%, 46% 88%, 54% 100%, 62% 86%, 70% 100%, 78% 84%, 86% 100%, 94% 100%)',
                    background: `linear-gradient(155deg, rgba(255,255,255,${0.22 - i * 0.03}) 0%, transparent 35%)`,
                  }} />
                  {/* Neige sur les bords */}
                  <div className="absolute bottom-0 left-[4%] right-[4%] h-[5px] bg-gradient-to-b from-white/50 to-white/15 rounded-t-sm" />
                </div>
              ))}

              {/* ORNEMENTS (boules colorées) positionnés dans la zone du sapin */}
              <div className="absolute top-[18%] left-[8%] right-[8%] bottom-[6%]">
                {[
                  { x: 46, y: 22, r: 4.5, c: '#ef4444' }, { x: 54, y: 35, r: 4, c: '#eab308' },
                  { x: 35, y: 38, r: 5, c: '#ef4444' },   { x: 65, y: 40, r: 4.5, c: '#3b82f6' },
                  { x: 28, y: 52, r: 5, c: '#ef4444' },   { x: 50, y: 50, r: 4, c: '#eab308' },
                  { x: 72, y: 50, r: 5, c: '#ef4444' },   { x: 40, y: 62, r: 4.5, c: '#3b82f6' },
                  { x: 60, y: 58, r: 4, c: '#eab308' },   { x: 80, y: 58, r: 5, c: '#ef4444' },
                  { x: 20, y: 65, r: 5.5, c: '#ef4444' }, { x: 48, y: 72, r: 4.5, c: '#3b82f6' },
                  { x: 68, y: 70, r: 5, c: '#eab308' },   { x: 85, y: 68, r: 4, c: '#ef4444' },
                  { x: 15, y: 78, r: 5, c: '#ef4444' },   { x: 35, y: 80, r: 4.5, c: '#eab308' },
                  { x: 55, y: 82, r: 5, c: '#3b82f6' },   { x: 75, y: 80, r: 5, c: '#ef4444' },
                  { x: 90, y: 78, r: 4.5, c: '#eab308' },
                ].map((o, j) => (
                  <div key={j} className="absolute rounded-full" style={{
                    left: `${o.x}%`, top: `${o.y}%`, width: o.r * 2, height: o.r * 2,
                    transform: 'translate(-50%,-50%)',
                    background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.55), ${o.c} 50%, ${o.c}cc)`,
                    boxShadow: `0 0 ${o.r + 1}px ${o.c}66, inset 0 -1px 2px rgba(0,0,0,0.35)`,
                  }} />
                ))}
              </div>

              {/* GUIRLANDE LUMINEUSE SUR LE SAPIN — points lumineux scintillants */}
              <div className="absolute top-[22%] left-[6%] right-[6%] bottom-[4%]">
                {Array.from({ length: 18 }, (_, i) => {
                  const bc = BULB_COLORS[i % BULB_COLORS.length];
                  return (
                    <div key={i} className={cn("absolute w-[5px] h-[5px] rounded-full animate-bulb-twinkle", bc.bg)}
                      style={{
                        left: `${10 + (i % 6) * 15 + Math.sin(i * 1.4) * 8}%`,
                        top: `${8 + Math.floor(i / 6) * 30 + Math.cos(i * 0.9) * 10}%`,
                        boxShadow: bc.sh, animationDelay: `${i * 0.25}s`,
                      }} />
                  );
                })}
              </div>

              {/* TRONC DU SAPIN */}
              <div className="w-[9%] rounded-b-md shadow-[inset_-3px_0_6px_rgba(0,0,0,0.4),0_4px_8px_rgba(0,0,0,0.5)]"
                style={{ height: 16, marginTop: -5, background: 'linear-gradient(135deg, #92400e, #78350f, #451a03)' }} />
            </div>

            {/* ════════════════════ CÔNE DE LUMIÈRE DEPUIS L'ÉTOILE ════════════════════ */}
            <div className="absolute left-1/2 -translate-x-1/2 top-[6%] w-[55%] h-[65%] pointer-events-none z-[5] opacity-[0.12]"
              style={{ background: 'conic-gradient(from 0deg at 50% 0%, transparent 25%, rgba(255,200,50,0.2) 42%, transparent 50%, transparent 75%, rgba(255,200,50,0.15) 92%, transparent)' }} />

            {/* ════════════════════ PYRAMIDE DES 25 CADEAUX 3D ════════════════════ */}
            <div className="absolute inset-0 z-[8] flex flex-col items-center justify-end pb-[16%] sm:pb-[14%] pointer-events-none"
              style={{ perspective: '900px' }}>
              <div style={{ transformStyle: 'preserve-3d', transform: 'rotateX(-2deg)' }}
                className="flex flex-col items-center">

                {/* Rangée 1 — haute */}
                <div className="flex items-end justify-center gap-px sm:gap-1 pointer-events-auto">
                  {renderRow(ROW1)}
                </div>
                {/* Rangée 2 */}
                <div className="flex items-end justify-center gap-px sm:gap-0.5 -mt-0.5 pointer-events-auto">
                  {renderRow(ROW2)}
                </div>
                {/* Rangée 3 — avec SPOTLIGHT central */}
                <div className="flex items-center justify-center gap-0 -mt-0.5 pointer-events-auto">
                  {renderRow(ROW3_L)}
                  <div className="mx-px sm:mx-1">
                    <AdventGiftBox3D day={active.day} color={active.color || 'red'} status={st(active.day)}
                      isSelected isMainSpotlight rewardIcon={active.icon} rewardTitle={active.title}
                      size="lg" onClick={() => startUnbox(active)} />
                  </div>
                  {renderRow(ROW3_R)}
                </div>
                {/* Rangée 4 — base */}
                <div className="flex items-end justify-center gap-px sm:gap-0.5 -mt-0.5 pointer-events-auto">
                  {renderRow(ROW4)}
                </div>
              </div>
            </div>

            {/* ════════════════════ PARTICULES DE NEIGE TOMBANTE ════════════════════ */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none z-[9]">
              {SNOW.map(s => s.char ? (
                <span key={s.id} className="absolute text-white animate-snowfall"
                  style={{
                    left: s.left, fontSize: s.sz * 2.5, opacity: s.op * 0.7,
                    animationDelay: s.del, animationDuration: s.dur,
                    ['--drift' as any]: `${s.drift}px`,
                  }}>{s.char}</span>
              ) : (
                <div key={s.id} className="absolute rounded-full bg-white animate-snowfall"
                  style={{
                    left: s.left, width: s.sz, height: s.sz, opacity: s.op,
                    animationDelay: s.del, animationDuration: s.dur,
                    ['--drift' as any]: `${s.drift}px`,
                  }} />
              ))}
            </div>

            {/* ════════════════════ PARTICULES AMBIANTES DORÉES ════════════════════ */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none z-[9]">
              {SPARKLE_MOTES.map(m => (
                <div key={m.id} className="absolute rounded-full bg-amber-300/50 animate-float-gentle"
                  style={{ left: m.left, top: m.top, width: m.sz, height: m.sz, animationDelay: m.del, animationDuration: m.dur }} />
              ))}
            </div>

            {/* ════════════════════ VIGNETTE CINÉMATIQUE ════════════════════ */}
            <div className="absolute inset-0 pointer-events-none z-[10]"
              style={{ boxShadow: 'inset 0 0 100px rgba(0,0,0,0.75), inset 0 -50px 70px rgba(0,0,0,0.5), inset 50px 0 60px rgba(0,0,0,0.2), inset -50px 0 60px rgba(0,0,0,0.2)' }} />

            {/* ════════════════════ HUD SUPÉRIEUR ════════════════════ */}
            <div className="absolute top-0 left-0 right-0 z-[12] px-2 sm:px-4 py-1.5 sm:py-2 flex items-center justify-between pointer-events-auto">
              {/* Fermer */}
              <button type="button" onClick={() => onOpenChange(false)}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-b from-red-500 to-red-700 border-[2.5px] border-black text-white font-black flex items-center justify-center shadow-[0_3px_0_#000] hover:scale-105 active:translate-y-0.5 transition-transform cursor-pointer">
                <X className="w-4 h-4 stroke-[3]" />
              </button>

              {/* Badge titre + barre de progression */}
              <div className="flex flex-col items-center gap-0.5">
                <div className="px-3 py-0.5 rounded-full bg-black/80 border-2 border-amber-400/60 backdrop-blur-md flex items-center gap-1.5 shadow-lg">
                  <span className="text-sm">🎄</span>
                  <span className="font-display font-black text-[9px] sm:text-xs uppercase tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-200">
                    CALENDRIER DE L'AVENT
                  </span>
                  <span className="px-1.5 py-px rounded-full bg-amber-400 text-black text-[8px] sm:text-[10px] font-black">{claimed}/25</span>
                </div>
                {/* Mini barre de progression */}
                <div className="w-28 sm:w-36 h-1.5 rounded-full bg-black/60 overflow-hidden border border-white/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 transition-all duration-500"
                    style={{ width: `${Math.min(100, (claimed / 25) * 100)}%` }} />
                </div>
              </div>

              {/* Catalogue */}
              <button type="button" onClick={() => setShowCatalog(true)}
                className="px-2 sm:px-2.5 py-1 rounded-xl bg-gradient-to-b from-blue-500 to-blue-700 border-2 border-black text-white font-black text-[9px] sm:text-xs shadow-[0_3px_0_#000] hover:scale-105 active:translate-y-0.5 transition-transform cursor-pointer flex items-center gap-1">
                <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                <span className="hidden sm:inline">25 Jours</span>
              </button>
            </div>

            {/* ════════════════════ BOUTON 3D EN BAS ════════════════════ */}
            <div className="absolute bottom-1.5 sm:bottom-3 left-0 right-0 z-[12] flex justify-center px-4 pointer-events-auto">
              <GameBtn3D onClick={() => startUnbox(active)}
                variant={activeClaimed ? 'green' : 'gold'}
                label={activeClaimed ? "DÉJÀ OUVERT !" : "OUVRIR LE CADEAU !"}
                sub={activeClaimed ? `Jour ${active.day} ✓` : `Jour ${active.day} — ${active.title}`} />
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ═══════════════════════════════════════════════════════════
          MODAL D'UNBOXING 3D — SÉQUENCE CINÉMATIQUE
          ═══════════════════════════════════════════════════════════ */}
      {unboxReward && (
        <Dialog open={!!unboxReward} onOpenChange={() => setUnboxReward(null)}>
          <DialogContent className="max-w-md p-6 bg-gradient-to-b from-[#1f0606] via-[#140404] to-[#080202] border-[3px] border-amber-400 text-center text-foreground select-none shadow-[0_0_90px_rgba(245,158,11,0.8)] rounded-3xl animate-unwrap-burst focus:outline-none">
            <div className="absolute inset-0 overflow-hidden pointer-events-none rounded-3xl opacity-25">
              <div className="absolute -inset-32 bg-[radial-gradient(circle,_rgba(251,191,36,0.6)_0%,_transparent_70%)] animate-sunburst-spin" />
            </div>
            <div className="relative z-10 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-400/20 border border-amber-400/60 text-amber-300 text-xs font-black uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" /> JOUR {unboxReward.day} <Sparkles className="w-3.5 h-3.5" />
              </div>
              {!isUnboxed ? (
                <div className="space-y-4 py-2">
                  <div onClick={() => confirmOpen(unboxReward)}
                    className="w-28 h-28 mx-auto flex items-center justify-center text-7xl drop-shadow-[0_0_35px_rgba(251,191,36,0.9)] animate-gift-shake cursor-pointer hover:scale-110 transition-transform">🎁</div>
                  <div><h3 className="font-display text-xl sm:text-2xl font-black text-white drop-shadow-md">{unboxReward.title}</h3>
                    <p className="mt-1 text-sm font-extrabold text-amber-300">Touche le cadeau !</p></div>
                  <GameBtn3D onClick={() => confirmOpen(unboxReward)} label="DÉBALLER !" sub={unboxReward.subtitle} />
                </div>
              ) : (
                <div className="space-y-4 py-2">
                  <div className="w-28 h-28 mx-auto flex items-center justify-center text-7xl drop-shadow-[0_0_35px_rgba(251,191,36,0.9)] animate-bounce">{unboxReward.icon}</div>
                  <div><h3 className="font-display text-xl sm:text-2xl font-black text-white drop-shadow-md">{unboxReward.title}</h3>
                    <p className="mt-1 text-sm font-extrabold text-amber-300">{unboxReward.subtitle}</p></div>
                  <div className="p-3 rounded-2xl bg-black/70 border border-amber-500/40 text-xs text-amber-100/90 leading-relaxed shadow-inner">
                    {unboxReward.packConfig ? "🎉 Booster ajouté à l'Inventaire !" : unboxReward.potionConfig ? "🧪 Potion ajoutée !" : "✨ Récompense active !"}
                  </div>
                  <Button type="button" onClick={() => setUnboxReward(null)}
                    className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:from-amber-500 hover:to-amber-400 text-black font-black text-sm uppercase tracking-wider shadow-xl cursor-pointer">
                    GÉNIAL ! 🎁
                  </Button>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* ═══════════════════════════════════════════════════════════
          CATALOGUE DES 25 JOURS
          ═══════════════════════════════════════════════════════════ */}
      {showCatalog && (
        <Dialog open={showCatalog} onOpenChange={setShowCatalog}>
          <DialogContent className="max-w-2xl p-5 bg-gradient-to-b from-[#180808] to-[#0a0202] border-2 border-amber-500/60 text-foreground select-none shadow-2xl rounded-3xl max-h-[85vh] overflow-y-auto focus:outline-none">
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
              <div><h3 className="font-display text-lg font-black text-amber-300 flex items-center gap-2"><Calendar className="w-5 h-5 text-amber-400" /> 25 Jours de Noël</h3>
                <p className="text-xs text-muted-foreground">Un cadeau par jour !</p></div>
              <button type="button" onClick={() => setShowCatalog(false)} className="w-8 h-8 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center cursor-pointer hover:bg-black/90"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
              {ADVENT_REWARDS.map(r => {
                const s = st(r.day); const ic = s === 'claimed'; const it = demoMode ? !ic : r.day === curDay; const ip = !demoMode && r.day < curDay;
                return (
                  <button key={r.day} type="button"
                    onClick={() => { setSelectedDay(r.day); setShowCatalog(false); startUnbox(r); }}
                    className={cn("relative p-2 rounded-2xl border text-center flex flex-col items-center gap-0.5 transition-all cursor-pointer group",
                      ic ? "bg-emerald-950/40 border-emerald-600/50 hover:border-emerald-400"
                        : it ? "bg-gradient-to-b from-amber-950/80 to-amber-900/60 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.4)] scale-105"
                        : ip ? "bg-red-950/40 border-red-700/50 hover:border-red-500"
                        : "bg-black/40 border-white/10 opacity-60")}>
                    <div className="flex items-center justify-between w-full px-0.5">
                      <span className="font-display font-black text-[10px] text-amber-200">#{r.day}</span>
                      {ic ? <Check className="w-3 h-3 text-emerald-400 stroke-[3]" /> : it ? <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" /> : ip ? <Play className="w-2.5 h-2.5 text-amber-300 fill-current" /> : <Lock className="w-2.5 h-2.5 text-muted-foreground" />}
                    </div>
                    <span className="text-xl sm:text-2xl drop-shadow-sm group-hover:scale-110 transition-transform">{r.icon}</span>
                    <span className="text-[9px] font-bold text-amber-100/90 truncate w-full">{r.title}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-xs">
              <button type="button" onClick={() => setDemoMode(p => !p)} className="text-[10px] font-bold text-amber-300 underline cursor-pointer">{demoMode ? 'Mode Test' : 'Mode Réel'}</button>
              {claimed > 0 && <button type="button" onClick={resetDays} className="text-[10px] text-red-400 hover:text-red-300 underline cursor-pointer">Reset</button>}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
});

AdventCalendarDialog.displayName = 'AdventCalendarDialog';
