import { lazy, Suspense, useEffect, useState } from "react";
const OnboardingTutorial = lazy(() => import("@/components/OnboardingTutorial").then(m => ({ default: m.OnboardingTutorial })));
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation, useNavigate, Navigate } from "react-router-dom";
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

const Index = lazy(() => import("./pages/Index"));
const IndexHalloween = lazy(() => import("./pages/IndexHalloween"));
const Collection = lazy(() => import("./pages/Collection"));
const Packs = lazy(() => import("./pages/Packs"));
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
    title: "FLIPZ â€” Cartes MystÃ¨res Ã  collectionner",
    description: "DÃ©couvrez une nouvelle carte mystÃ¨re toutes les 12 heures et bÃ¢tissez votre collection lÃ©gendaire sur FLIPZ.",
  },
  "/collection": {
    title: "Ma Collection â€” FLIPZ",
    description: "Parcourez vos cartes par raretÃ© et complÃ©tez votre collection FLIPZ.",
  },
  "/packs": {
    title: "Boosters & Packs â€” FLIPZ",
    description: "Ouvrez des boosters gratuits et premium pour rÃ©vÃ©ler de nouvelles cartes mystÃ¨res.",
  },
  "/shop": {
    title: "Boutique FLIPZ â€” Packs & Ã©changes",
    description: "Achetez des packs, Ã©changez vos doublons et utilisez vos codes promo dans la boutique FLIPZ.",
  },
  "/profile": {
    title: "Profil joueur â€” FLIPZ",
    description: "Vos statistiques, votre winstreak et vos paramÃ¨tres de compte FLIPZ.",
  },
  "/auth": {
    title: "Connexion â€” FLIPZ",
    description: "Connectez-vous ou crÃ©ez un compte FLIPZ pour commencer votre collection.",
  },
  "/reset-password": {
    title: "RÃ©initialiser le mot de passe â€” FLIPZ",
    description: "DÃ©finissez un nouveau mot de passe pour votre compte FLIPZ.",
  },
};

const RouteSeo = () => {
  const { pathname } = useLocation();
  const meta = ROUTE_SEO[pathname] ?? ROUTE_SEO["/"];
  return <Seo title={meta.title} description={meta.description} path={pathname} />;
};

const HomeRoute = () => {
  const { data: activeDailyBooster } = useActiveDailyBooster();
  if (activeDailyBooster?.is_daily_replacement) {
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
  useAdMob(); // PrÃ©chargement global immÃ©diat des pubs AdMob dÃ¨s le lancement
  const { updateRequired, storeUrl } = useForceUpdate();
  const { isLoading: isAuthLoading } = useAuth();
  const { pathname, search } = useLocation();
  const isChallengeView = pathname === '/packs' && new URLSearchParams(search).get('tab') === 'jeu';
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
      {!isChallengeView && <GlobalGifsOverlay />}
      {!isCanvasPreview && <GiftRevealPopup />}
      <main className="relative z-[5]">
        <Suspense fallback={<div className="flex items-center justify-center min-h-screen text-muted-foreground">Chargement...</div>}>
          <Routes>
            <Route path="/" element={<HomeRoute />} />
            <Route path="/collection" element={<Collection />} />
            <Route path="/packs" element={<Packs />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/minigame" element={<Navigate to="/packs?tab=jeu" replace />} />
            <Route path="/admin" element={<AdminRoute><Admin /></AdminRoute>} />
            <Route path="/admin/canvas" element={<AdminRoute><CanvasStudio /></AdminRoute>} />

            <Route path="/auth" element={<Auth />} />
            <Route path="/auth/native" element={<NativeAuth />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
            <Route path="/streak-restored" element={<StreakRestored />} />`r`n            <Route path="/noel" element={<AdventCalendar />} />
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
