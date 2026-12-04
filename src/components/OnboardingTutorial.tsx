import { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Gift, Loader2, ArrowRight, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useClaimMilestone } from '@/hooks/useCards';
import { PackRevealFlow } from '@/components/shop/PackRevealFlow';
import { GameCard } from '@/types/card';
import { toast } from 'sonner';

const ONBOARDING_KEY = 'flipz_onboarding_done';

type InteractionType = 'click-target' | 'open-first-booster' | 'open-welcome-pack';

interface SpotlightStep {
  selector: string;
  title: string;
  desc: string;
  position: 'top' | 'bottom';
  interaction: InteractionType;
  navigateTo?: string;
  onPage?: string;
}

const TOUR_STEPS: SpotlightStep[] = [
  {
    selector: '[data-tour="card"]',
    title: 'Ouvre ton booster !',
    desc: 'Touche ta carte ou ton booster pour démarrer ta collection.',
    position: 'top',
    interaction: 'open-first-booster',
    onPage: '/',
  },
  {
    selector: '[data-tour="nav-packs"]',
    title: 'Pack cadeau offert',
    desc: 'Touche Packs en bas pour récupérer ton cadeau de bienvenue.',
    position: 'top',
    interaction: 'click-target',
    navigateTo: '/packs',
  },
  {
    selector: '[data-tour="pack-booster"]',
    title: 'Ton pack de bienvenue 🎁',
    desc: '5 cartes gratuites pour bien commencer.',
    position: 'top',
    interaction: 'open-welcome-pack',
    onPage: '/packs',
  },
  {
    selector: '[data-tour="nav-collection"]',
    title: 'Vois ta progression',
    desc: 'Touche Collection pour voir tes cartes et ton % monter !',
    position: 'top',
    interaction: 'click-target',
    navigateTo: '/collection',
  },
];

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export const OnboardingTutorial = () => {
  const [phase, setPhase] = useState<'idle' | 'tour' | 'done'>('idle');
  const [tourStep, setTourStep] = useState(0);
  const [targetRect, setTargetRect] = useState<Rect | null>(null);
  const [waitingForInteraction, setWaitingForInteraction] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [isReplay, setIsReplay] = useState(false);
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const rafRef = useRef<number>();
  const { user } = useAuth();

  const claimMilestone = useClaimMilestone();
  const [revealedCards, setRevealedCards] = useState<GameCard[]>([]);
  const [isRevealing, setIsRevealing] = useState(false);
  const [claimingPack, setClaimingPack] = useState(false);

  // Start directly into step 1/4 without a language wall modal
  useEffect(() => {
    if (!user) return;
    const done = localStorage.getItem(ONBOARDING_KEY);
    if (!done) {
      const timer = setTimeout(() => {
        if (location.pathname !== '/') navigate('/');
        setPhase('tour');
      }, 650);
      return () => clearTimeout(timer);
    }
  }, [user]);

  // Allow replay via custom event (fired from Profile "Revoir le tutoriel")
  useEffect(() => {
    const handler = () => {
      localStorage.removeItem(ONBOARDING_KEY);
      setTourStep(0);
      setWaitingForInteraction(false);
      setMinimized(false);
      setIsReplay(true);
      if (location.pathname !== '/') navigate('/');
      setPhase('tour');
    };
    window.addEventListener('flipz:replay-tutorial', handler);
    return () => window.removeEventListener('flipz:replay-tutorial', handler);
  }, [location.pathname, navigate]);

  const finishOnboarding = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    localStorage.setItem(ONBOARDING_KEY, 'true');
    setPhase('done');
    toast.success("C'est parti ! Astuce : essaie le code 'debut' en Boutique 🎁");
  }, []);

  const advanceStep = useCallback(() => {
    if (tourStep < TOUR_STEPS.length - 1) {
      setTourStep(tourStep + 1);
    } else {
      finishOnboarding();
    }
  }, [tourStep, finishOnboarding]);

  // Auto-advance click-target steps as soon as user lands on destination page
  useEffect(() => {
    if (phase !== 'tour' || !waitingForInteraction) return;
    const step = TOUR_STEPS[tourStep];
    if (step.interaction === 'click-target' && step.navigateTo && location.pathname === step.navigateTo) {
      setMinimized(true);
      const isFinalStep = tourStep === TOUR_STEPS.length - 1;
      const timer = setTimeout(() => {
        setMinimized(false);
        setWaitingForInteraction(false);
        if (isFinalStep) {
          finishOnboarding();
        } else {
          advanceStep();
        }
      }, isFinalStep ? 250 : 400);
      return () => clearTimeout(timer);
    }
  }, [location.pathname, phase, tourStep, waitingForInteraction, advanceStep, finishOnboarding]);

  // Watch step 1 (either flip card on Home OR open booster on Christmas/Halloween Home)
  useEffect(() => {
    if (phase !== 'tour' || !waitingForInteraction) return;
    const step = TOUR_STEPS[tourStep];
    if (step.interaction !== 'open-first-booster') return;

    let cancelled = false;
    let sawRevealOverlay = false;

    const checkProgress = () => {
      if (cancelled) return;
      const cardInner = document.querySelector('[data-tour="card"] .flip-card-inner');
      const hasRevealModal = Boolean(document.querySelector('[class*="z-[110]"], [class*="z-[115]"]'));

      if (hasRevealModal) {
        sawRevealOverlay = true;
        setMinimized(true);
      } else if (sawRevealOverlay) {
        // Pack opening flow just closed -> continue seamlessly
        setWaitingForInteraction(false);
        setMinimized(false);
        advanceStep();
        return;
      } else if (cardInner?.classList.contains('flipped')) {
        setWaitingForInteraction(false);
        setMinimized(true);
        setTimeout(() => {
          if (!cancelled) {
            setMinimized(false);
            advanceStep();
          }
        }, 1200);
        return;
      }
      setTimeout(checkProgress, 200);
    };

    const timer = setTimeout(checkProgress, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [phase, tourStep, waitingForInteraction, advanceStep]);

  const measureTarget = useCallback(() => {
    if (phase !== 'tour') return;
    const step = TOUR_STEPS[tourStep];
    const el = document.querySelector(step.selector);
    if (el) {
      const rect = el.getBoundingClientRect();
      const padding = 8;
      setTargetRect({
        top: rect.top - padding,
        left: rect.left - padding,
        width: rect.width + padding * 2,
        height: rect.height + padding * 2,
      });
    } else {
      setTargetRect(null);
    }
    rafRef.current = requestAnimationFrame(measureTarget);
  }, [phase, tourStep]);

  useEffect(() => {
    if (phase === 'tour') {
      rafRef.current = requestAnimationFrame(measureTarget);
      return () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
      };
    }
  }, [phase, tourStep, measureTarget]);

  // Ensure current step page & interaction state
  useEffect(() => {
    if (phase !== 'tour') return;
    const step = TOUR_STEPS[tourStep];
    if (isReplay && step.interaction === 'open-welcome-pack') {
      advanceStep();
      return;
    }
    if (step.onPage && location.pathname !== step.onPage) {
      navigate(step.onPage);
    }
    setWaitingForInteraction(true);
  }, [phase, tourStep, isReplay, location.pathname, navigate, advanceStep]);

  const handleSkip = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    localStorage.setItem(ONBOARDING_KEY, 'true');
    setPhase('done');
  };

  const handleOpenWelcomePack = async () => {
    if (claimingPack) return;
    setClaimingPack(true);
    try {
      const res = await claimMilestone.mutateAsync(undefined);
      if (res?.cards && res.cards.length > 0) {
        setRevealedCards(res.cards);
        setMinimized(true);
        setIsRevealing(true);
        toast.success(t('onboarding.packReceived'));
      } else {
        advanceStep();
      }
    } catch {
      toast.error(t('onboarding.packError'));
      advanceStep();
    } finally {
      setClaimingPack(false);
    }
  };

  // Pack reveal takes over during welcome pack step
  if (isRevealing) {
    return (
      <PackRevealFlow
        cards={revealedCards}
        isOpen={isRevealing}
        onClose={() => {
          setIsRevealing(false);
          setMinimized(false);
          setRevealedCards([]);
          advanceStep();
        }}
        packType="standard"
      />
    );
  }

  if (phase === 'tour' && (targetRect || minimized)) {
    if (minimized || !targetRect) {
      return null;
    }

    const step = TOUR_STEPS[tourStep];
    const allowClickThrough = step.interaction !== 'open-welcome-pack';

    const tooltipStyle: React.CSSProperties = {
      left: '50%',
      transform: 'translateX(-50%)',
    };
    if (step.position === 'bottom') {
      tooltipStyle.top = Math.min(window.innerHeight - 210, targetRect.top + targetRect.height + 14);
    } else {
      tooltipStyle.bottom = Math.min(window.innerHeight - 190, window.innerHeight - targetRect.top + 14);
    }

    return (
      <div className={cn('fixed inset-0 z-[100]', allowClickThrough && 'pointer-events-none')}>
        {/* Subtle spotlight ring */}
        <div
          className="absolute rounded-2xl border-2 border-primary shadow-[0_0_24px_hsl(45_90%_55%_/_0.45)] pointer-events-none transition-all duration-300 ease-out animate-pulse"
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
          }}
        />

        {/* Compact action card */}
        <div
          className="absolute w-[88vw] max-w-xs animate-in fade-in slide-in-from-bottom-2 duration-200 pointer-events-auto"
          style={tooltipStyle}
        >
          <div className="bg-card/95 border border-primary/40 rounded-2xl p-4 shadow-2xl">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-primary/15 text-primary">
                Étape {tourStep + 1} / {TOUR_STEPS.length}
              </span>
              <button
                type="button"
                onClick={handleSkip}
                className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
              >
                <span>{t('onboarding.skip')}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Segmented progress bar */}
            <div className="flex gap-1 mb-3">
              {TOUR_STEPS.map((_, i) => (
                <div
                  key={i}
                  className={cn(
                    'h-1.5 flex-1 rounded-full transition-colors duration-300',
                    i <= tourStep ? 'bg-primary' : 'bg-muted'
                  )}
                />
              ))}
            </div>

            <h3 className="text-base font-display font-bold text-foreground mb-1">
              {step.title}
            </h3>
            <p className="text-muted-foreground text-xs leading-relaxed mb-3">
              {step.desc}
            </p>

            {step.interaction === 'open-welcome-pack' ? (
              <Button
                variant="gold"
                size="lg"
                className="w-full gap-2 font-bold"
                disabled={claimingPack}
                onClick={handleOpenWelcomePack}
              >
                {claimingPack ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> {t('common.loading')}</>
                ) : (
                  <><Gift className="w-4 h-4" /> {t('onboarding.openWelcomePack')}</>
                )}
              </Button>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-primary font-semibold animate-pulse">
                  👆 Touche l'élément entouré
                </span>
                {step.interaction === 'open-first-booster' && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={advanceStep}
                    className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground gap-1 shrink-0"
                  >
                    Suivant <ArrowRight className="w-3 h-3" />
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
};
