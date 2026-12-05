import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CollectionProgressHeroProps {
  activeBoosterKey: string;
  activeBoosterName?: string | null;
  collectedCount: number;
  totalCount: number;
  uniqueCardsLabel: string;
  progressExact: number;
  previousPercent: number;
  newVisibleCount: number;
  isReady: boolean;
}

export const formatFrenchPercent = (value: number): string => {
  if (value <= 0) return '0';
  if (value >= 100) return '100';
  return value.toFixed(1).replace('.', ',');
};

type AnimPhase = 'idle' | 'rising' | 'landed';

export const CollectionProgressHero = memo(({
  activeBoosterKey,
  activeBoosterName,
  collectedCount,
  totalCount,
  uniqueCardsLabel,
  progressExact,
  previousPercent,
  newVisibleCount,
  isReady,
}: CollectionProgressHeroProps) => {
  const shouldAnimateOnArrival =
    isReady && newVisibleCount > 0 && progressExact > previousPercent;

  const [animPhase, setAnimPhase] = useState<AnimPhase>('idle');
  const [arrivalDelta, setArrivalDelta] = useState<{
    pct: number;
    count: number;
    prevCollected: number;
  } | null>(null);

  const animatedKeyRef = useRef<string | null>(null);
  const currentPctRef = useRef<number>(shouldAnimateOnArrival ? previousPercent : progressExact);
  const numberRef = useRef<HTMLSpanElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);

  const applyVisualProgress = (pct: number) => {
    const clamped = Math.min(100, Math.max(0, pct));
    currentPctRef.current = clamped;
    if (numberRef.current) {
      numberRef.current.textContent = formatFrenchPercent(clamped);
    }
    if (barRef.current) {
      // GPU-composited slide from left (-100% = 0%, 0% = 100%) without layout thrash
      barRef.current.style.transform = `translate3d(${(clamped - 100).toFixed(3)}%, 0, 0)`;
    }
  };

  // Paint the initial DOM nodes synchronously before first paint so React re-renders never clobber rAF updates
  useLayoutEffect(() => {
    applyVisualProgress(currentPctRef.current);
  }, []);

  useEffect(() => {
    if (!isReady || totalCount === 0) return;

    const categoryKey = `${activeBoosterKey}:${newVisibleCount}`;
    if (shouldAnimateOnArrival && animatedKeyRef.current !== categoryKey) {
      animatedKeyRef.current = categoryKey;

      const deltaPct = progressExact - previousPercent;
      const prevCollected = Math.max(0, collectedCount - newVisibleCount);
      setArrivalDelta({ pct: deltaPct, count: newVisibleCount, prevCollected });
      setAnimPhase('rising');
      applyVisualProgress(previousPercent);

      let rafId = 0;
      let landedTimer: ReturnType<typeof setTimeout> | undefined;

      const startTimer = setTimeout(() => {
        const start = performance.now();
        const duration = 1350;

        const tick = (now: number) => {
          const tNorm = Math.min(1, (now - start) / duration);
          // Smooth glide that stays readable as decimals climb and settles gently at target
          const eased = 1 - Math.pow(1 - tNorm, 2.4);
          const current = previousPercent + deltaPct * eased;
          applyVisualProgress(current);

          if (tNorm < 1) {
            rafId = requestAnimationFrame(tick);
          } else {
            applyVisualProgress(progressExact);
            setAnimPhase('landed');
            landedTimer = setTimeout(() => {
              setAnimPhase('idle');
            }, 650);
          }
        };

        rafId = requestAnimationFrame(tick);
      }, 260);

      const hideDeltaTimer = setTimeout(() => {
        setArrivalDelta(null);
      }, 4500);

      return () => {
        clearTimeout(startTimer);
        clearTimeout(hideDeltaTimer);
        if (landedTimer) clearTimeout(landedTimer);
        if (rafId) cancelAnimationFrame(rafId);
      };
    }

    if (!shouldAnimateOnArrival) {
      applyVisualProgress(progressExact);
    }
  }, [
    isReady,
    totalCount,
    collectedCount,
    activeBoosterKey,
    newVisibleCount,
    progressExact,
    previousPercent,
    shouldAnimateOnArrival,
  ]);

  const isEmphasized = animPhase !== 'idle';

  return (
    <div
      className={cn(
        'winter-collection-progress mt-4 mb-5 relative transition-[box-shadow,border-color] duration-500',
        arrivalDelta && 'ring-1 ring-amber-400/75 shadow-[0_0_30px_rgba(251,191,36,0.3)]'
      )}
    >
      {/* First child div preserves `.winter-collection-progress > div:first-child` CSS selector */}
      <div className="flex items-end justify-between mb-2.5 gap-3 relative z-10">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground/75 font-semibold">
            Progression{activeBoosterName ? ` · ${activeBoosterName}` : ''}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5 flex-wrap">
            <span>{uniqueCardsLabel}</span>
            {arrivalDelta && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-400/20 border border-amber-300/45 text-amber-100 font-bold tabular-nums text-[11px]">
                {arrivalDelta.prevCollected} → {collectedCount}/{totalCount}
              </span>
            )}
          </p>
        </div>

        {/* Hero Percentage — scaled up & spotlighted during arrival so the climbing number stands out */}
        <div className="text-right leading-none flex flex-col items-end relative shrink-0 pr-0.5">
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute -inset-x-5 -inset-y-3 rounded-full transition-opacity duration-500',
              isEmphasized ? 'opacity-100' : 'opacity-0'
            )}
            style={{
              background:
                'radial-gradient(circle at 65% 45%, rgba(251, 191, 36, 0.42), rgba(245, 158, 11, 0.12) 55%, transparent 74%)',
            }}
          />

          <div
            className={cn(
              'relative flex items-baseline origin-right will-change-transform transition-transform duration-500 ease-out',
              animPhase === 'rising' && 'scale-[1.22]',
              animPhase === 'landed' && 'scale-[1.30]'
            )}
          >
            <span
              ref={numberRef}
              className="font-display font-black text-4xl sm:text-5xl bg-clip-text text-transparent tabular-nums tracking-tight"
              style={{
                backgroundImage: isEmphasized
                  ? 'linear-gradient(135deg, #ffffff 0%, #fef08a 42%, #f59e0b 100%)'
                  : 'linear-gradient(135deg, hsl(45 95% 65%), hsl(35 90% 50%))',
              }}
            />
            <span
              className={cn(
                'font-display font-extrabold text-2xl ml-0.5 transition-colors duration-300',
                isEmphasized ? 'text-amber-100' : 'text-primary/85'
              )}
            >
              %
            </span>
          </div>

          {arrivalDelta && arrivalDelta.pct > 0 && (
            <span
              className={cn(
                'relative mt-2 inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-extrabold tabular-nums transition-transform duration-300',
                'bg-gradient-to-r from-emerald-500/30 to-amber-500/25 border border-emerald-400/75 text-white shadow-[0_0_16px_rgba(16,185,129,0.4)]',
                animPhase === 'landed' ? 'scale-110' : 'scale-100'
              )}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              +{formatFrenchPercent(arrivalDelta.pct)}% · +{arrivalDelta.count} carte
              {arrivalDelta.count > 1 ? 's' : ''}
            </span>
          )}
        </div>
      </div>

      {/* GPU-composited progress bar */}
      <div className="h-3.5 rounded-full bg-muted/45 overflow-hidden border border-primary/20 relative">
        <div
          ref={barRef}
          className="w-full h-full rounded-full relative will-change-transform"
          style={{
            background:
              'linear-gradient(90deg, hsl(42 90% 50%) 0%, hsl(45 95% 60%) 82%, #fef08a 100%)',
          }}
        >
          <span
            aria-hidden="true"
            className={cn(
              'absolute right-0 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-amber-100 shadow-[0_0_14px_rgba(255,245,200,0.95)] transition-opacity duration-300',
              isEmphasized ? 'opacity-100' : 'opacity-65'
            )}
          />
        </div>
      </div>
    </div>
  );
});

CollectionProgressHero.displayName = 'CollectionProgressHero';
