import { lazy, Suspense, useEffect, useState } from "react";
const OnboardingTutorial = lazy(() => import("@/components/OnboardingTutorial").then(m => ({ default: m.OnboardingTutorial })));
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from "react-router-dom";
import { installNativeAuthListener } from '@/lib/nativeAuth';
import { toast } from 'sonner';
import { Seo } from "@/components/Seo";
import { AuthProvider } from "@/contexts/AuthContext";
import { AdminRoute } from "@/components/AdminRoute";
import { ParticlesBackground } from "@/components/ParticlesBackground";
import { HalloweenThemeOverlay } from "@/components/halloween/HalloweenThemeOverlay";
import { ChristmasThemeOverlay } from "@/components/christmas/ChristmasThemeOverlay";
import { isChristmasEventActive } from "@/hooks/useAdventCalendar";
import { ActiveBoostsOverlay } from "@/components/ActiveBoostsOverlay";
import { GlobalGifsOverlay, isCanvasPreview } from "@/components/GlobalGifsOverlay";
import { GiftRevealPopup } from "@/components/GiftRevealPopup";
import { ForceUpdateDialog } from "@/components/ForceUpdateDialog";
import { TradeInviteNotification } from "@/components/shop/TradeInviteNotification";
import { useForceUpdate } from "@/hooks/useForceUpdate";
import { SplashScreen } from "@/components/SplashScreen";
import { useAuth } from "@/contexts/AuthContext";
import { useGlobalClickSfx } from "@/hooks/useSfx";
import { useAdMob } from "@/hooks/useAdMob";
import { useActiveDailyBooster } from "@/hooks/useActiveDailyBooster";
import { useHasCollectedToday } from "@/hooks/useCards";
import { getInitialLandingTarget, markInitialLandingHandled, resetInitialLanding } from "@/lib/initialLanding";
import { Loader2 } from "lucide-react";

const Index = lazy(() => import("./pages/Index"));
const IndexHalloween = lazy(() => import("./pages/IndexHalloween"));
const Collection = lazy(() => import("./pages/Collection"));
const Packs = lazy(() => import("./pages/Packs"));
const Minigame = lazy(() => import("./pages/Minigame"));
const Shop = lazy(() => import("./pages/Shop"));
const Admin = lazy(() => import("./pages/Admin"));
const Auth = lazy(() => import("./pages/Auth"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Profile = lazy(() => import("./pages/Profile"));
const NotFound = lazy(() => import("./pages/NotFound"));
const OAuthConsent = lazy(() => import("./pages/OAuthConsent"));
const StreakRestored = lazy(() => import("./pages/StreakRestored"));
const CanvasStudio = lazy(() => import("./pages/CanvasStudio"));
const NativeAuth = lazy(() => import('./pages/NativeAuth'));
const AdventCalendar = lazy(() => import('./pages/AdventCalendar'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 min â€” avoid refetching on every mount
      gcTime: 10 * 60 * 1000,   // 10 min garbage collection
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const ROUTE_SEO: Record<string, { title: string; description: string }> = {
  "/": {
    title: "FLIPZ — Cartes Mystères à collectionner",
    description: "Découvrez une nouvelle carte mystère toutes les 12 heures et bâtissez votre collection légendaire sur FLIPZ.",
  },
  "/collection": {
    title: "Ma Collection — FLIPZ",
    description: "Parcourez vos cartes par rareté et complétez votre collection FLIPZ.",
  },
  "/packs": {
    title: "Boosters & Packs — FLIPZ",
    description: "Ouvrez des boosters gratuits et premium pour révéler de nouvelles cartes mystères.",
  },
  "/minigame": {
    title: "Mini-jeu : Le Défi & Le Marché — FLIPZ",
    description: "Jouez gratuitement au Défi Plus ou Moins, accumulez des pièces et débloquez des boosters, potions et jokers au Marché Éphémère.",
  },
  "/shop": {
    title: "Boutique FLIPZ — Packs & échanges",
    description: "Achetez des packs, échangez vos doublons et utilisez vos codes promo dans la boutique FLIPZ.",
  },
  "/profile": {
    title: "Profil joueur — FLIPZ",
    description: "Vos statistiques, votre winstreak et vos paramètres de compte FLIPZ.",
  },
  "/auth": {
    title: "Connexion — FLIPZ",
    description: "Connectez-vous ou créez un compte FLIPZ pour commencer votre collection.",
  },
  "/reset-password": {
    title: "Réinitialiser le mot de passe — FLIPZ",
    description: "Définissez un nouveau mot de passe pour votre compte FLIPZ.",
  },
};

const RouteSeo = () => {
  const { pathname } = useLocation();
  const meta = ROUTE_SEO[pathname] ?? ROUTE_SEO["/"];
  return <Seo title={meta.title} description={meta.description} path={pathname} />;
};

const HomeRoute = () => {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const { data: hasCollected, storedCards = 0, isError } = useHasCollectedToday(user?.id);
  const isChristmas = isChristmasEventActive();
  const { data: activeDailyBooster } = useActiveDailyBooster();
  const landingTarget = getInitialLandingTarget({
    userId: user?.id,
    authLoading,
    storedCards,
    hasCollected,
    isError,
  });

  useEffect(() => {
    if (!authLoading && !user) {
      resetInitialLanding();
      return;
    }
    if (!user?.id || landingTarget === null) return;
    markInitialLandingHandled(user.id);
    if (landingTarget === '/minigame') {
      navigate('/minigame', { replace: true });
    }
  }, [authLoading, user, landingTarget, navigate]);

  if (user && landingTarget === null) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (user && landingTarget === '/minigame') {
    return null;
  }

  if (isChristmas || activeDailyBooster?.is_daily_replacement) {
    return <IndexHalloween />;
  }
  return <Index />;
};

const AppContent = () => {
  const navigate = useNavigate();
  useEffect(() => {
    let disposed = false;
    let cleanup: (() => void) | undefined;
    void installNativeAuthListener(() => navigate('/', { replace: true }), message => toast.error(message))
      .then(remove => { if (disposed) remove(); else cleanup = remove; })
      .catch(() => toast.error('Le retour de connexion est indisponible.'));
    return () => { disposed = true; cleanup?.(); };
  }, [navigate]);
  useGlobalClickSfx();
  useAdMob(); // Préchargement global immédiat des pubs AdMob dès le lancement
  const { updateRequired, storeUrl } = useForceUpdate();
  const { user, isLoading: isAuthLoading } = useAuth();

  useEffect(() => {
    if (!isAuthLoading && !user) {
      resetInitialLanding();
    }
  }, [user, isAuthLoading]);
  const { pathname } = useLocation();
  const { data: activeDailyBooster } = useActiveDailyBooster();
  
  const [isChristmasActive, setIsChristmasActive] = useState(() => isChristmasEventActive());
  const isHalloweenActive = !isChristmasActive && !!activeDailyBooster?.is_daily_replacement;

  useEffect(() => {
    const handleUpdate = () => {
      setIsChristmasActive(isChristmasEventActive());
    };
    window.addEventListener('flipz_christmas_changed', handleUpdate);
    window.addEventListener('flipz_events_changed', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('flipz_christmas_changed', handleUpdate);
      window.removeEventListener('flipz_events_changed', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  useEffect(() => {
    if (isChristmasActive) {
      document.documentElement.classList.add('christmas-theme');
      document.documentElement.classList.remove('halloween-theme');
    } else if (isHalloweenActive) {
      document.documentElement.classList.add('halloween-theme');
      document.documentElement.classList.remove('christmas-theme');
    } else {
      document.documentElement.classList.remove('halloween-theme');
      document.documentElement.classList.remove('christmas-theme');
    }
    return () => {
      document.documentElement.classList.remove('halloween-theme');
      document.documentElement.classList.remove('christmas-theme');
    };
  }, [isChristmasActive, isHalloweenActive]);

  return (
    <div className="relative min-h-screen pt-[env(safe-area-inset-top,24px)]">
      <SplashScreen isAuthReady={!isAuthLoading} />
      <RouteSeo />
      {/* Black Top Banner for Safe Area */}
      <div 
        className="fixed top-0 left-0 right-0 bg-[#0a0a0a] z-[100]" 
        style={{ height: 'env(safe-area-inset-top, 24px)' }} 
      />
      <ForceUpdateDialog open={updateRequired && !isCanvasPreview} storeUrl={storeUrl} />
      <ParticlesBackground />
      {isHalloweenActive && <HalloweenThemeOverlay />}
      {isChristmasActive && <ChristmasThemeOverlay />}
      <ActiveBoostsOverlay />
      <TradeInviteNotification />
      {!isCanvasPreview && !pathname.startsWith("/admin") && pathname !== '/auth/native' && <Suspense fallback={null}><OnboardingTutorial /></Suspense>}
      {pathname !== '/packs' && <GlobalGifsOverlay />}
      {!isCanvasPreview && <GiftRevealPopup />}
      <main className="relative z-[5]">
        <Suspense fallback={<div className="flex items-center justify-center min-h-screen text-muted-foreground">Chargement...</div>}>
          <Routes>
            <Route path="/" element={<HomeRoute />} />
            <Route path="/collection" element={<Collection />} />
            <Route path="/packs" element={<Packs />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/minigame" element={<Minigame />} />
            <Route path="/admin" element={<AdminRoute><Admin /></AdminRoute>} />
            <Route path="/admin/canvas" element={<AdminRoute><CanvasStudio /></AdminRoute>} />

            <Route path="/auth" element={<Auth />} />
            <Route path="/auth/native" element={<NativeAuth />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
            <Route path="/streak-restored" element={<StreakRestored />} />
            <Route path="/noel" element={<AdventCalendar />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AppContent />
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
