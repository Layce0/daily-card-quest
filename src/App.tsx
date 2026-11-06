import { lazy, Suspense, useEffect } from "react";
const OnboardingTutorial = lazy(() => import("@/components/OnboardingTutorial").then(m => ({ default: m.OnboardingTutorial })));
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { AuthProvider } from "@/contexts/AuthContext";
import { AdminRoute } from "@/components/AdminRoute";
import { ParticlesBackground } from "@/components/ParticlesBackground";
import { HalloweenThemeOverlay } from "@/components/halloween/HalloweenThemeOverlay";
import { ChristmasThemeOverlay } from "@/components/christmas/ChristmasThemeOverlay";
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

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 min — avoid refetching on every mount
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
  const { data: activeDailyBooster } = useActiveDailyBooster();
  if (activeDailyBooster?.is_daily_replacement) {
    return <IndexHalloween />;
  }
  return <Index />;
};

const AppContent = () => {
  useGlobalClickSfx();
  useAdMob(); // Préchargement global immédiat des pubs AdMob dès le lancement
  const { updateRequired, storeUrl } = useForceUpdate();
  const { isLoading: isAuthLoading } = useAuth();
  const { pathname } = useLocation();
  const { data: activeDailyBooster } = useActiveDailyBooster();
  
  const isChristmasThemeActive = !!activeDailyBooster?.is_daily_replacement && (
    activeDailyBooster?.name?.toLowerCase().includes('noël') ||
    activeDailyBooster?.name?.toLowerCase().includes('noel') ||
    activeDailyBooster?.name?.toLowerCase().includes('christmas') ||
    (activeDailyBooster?.rarity_colors as any)?.__event_theme === 'christmas'
  );

  const isHalloweenActive = !!activeDailyBooster?.is_daily_replacement && !isChristmasThemeActive;

  useEffect(() => {
    if (isChristmasThemeActive) {
      document.documentElement.classList.add('christmas-theme');
      document.documentElement.classList.remove('halloween-theme');
    } else if (isHalloweenActive) {
      document.documentElement.classList.add('halloween-theme');
      document.documentElement.classList.remove('christmas-theme');
    } else {
      document.documentElement.classList.remove('halloween-theme', 'christmas-theme');
    }
    return () => {
      document.documentElement.classList.remove('halloween-theme', 'christmas-theme');
    };
  }, [isHalloweenActive, isChristmasThemeActive]);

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
      {isChristmasThemeActive && <ChristmasThemeOverlay />}
      <ActiveBoostsOverlay />
      <TradeInviteNotification />
      {!isCanvasPreview && !pathname.startsWith("/admin") && <Suspense fallback={null}><OnboardingTutorial /></Suspense>}
      <GlobalGifsOverlay />
      {!isCanvasPreview && <GiftRevealPopup />}
      <main className="relative z-[5]">
        <Suspense fallback={<div className="flex items-center justify-center min-h-screen text-muted-foreground">Chargement...</div>}>
          <Routes>
            <Route path="/" element={<HomeRoute />} />
            <Route path="/collection" element={<Collection />} />
            <Route path="/packs" element={<Packs />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/admin" element={<AdminRoute><Admin /></AdminRoute>} />
            <Route path="/admin/canvas" element={<AdminRoute><CanvasStudio /></AdminRoute>} />

            <Route path="/auth" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
            <Route path="/streak-restored" element={<StreakRestored />} />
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
