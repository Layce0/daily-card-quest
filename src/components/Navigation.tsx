import { memo, useMemo, useState, useEffect } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Home, BookOpen, Package, Gamepad2, Shield, LogIn, ShoppingBag, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useNewCardIndicator } from '@/hooks/useNewCardIndicator';
import { useSfx } from '@/hooks/useSfx';
import { useActiveDailyBooster } from '@/hooks/useActiveDailyBooster';

export const Navigation = memo(() => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user, isAdmin, isModerator } = useAuth();
  const { t } = useTranslation();
  const { hasNewCards } = useNewCardIndicator();
  const { play } = useSfx();
  const { data: activeDailyBooster } = useActiveDailyBooster();
  const isHalloweenActive = !!activeDailyBooster?.is_daily_replacement;
  const packsTab = searchParams.get('tab');
  const isPacksMinigameTab = location.pathname === '/packs' && (packsTab === 'jeu' || packsTab === 'marche');

  const [hideAdmin, setHideAdmin] = useState(() => localStorage.getItem('flipz_hide_admin') === 'true');

  useEffect(() => {
    const handler = () => setHideAdmin(localStorage.getItem('flipz_hide_admin') === 'true');
    window.addEventListener('flipz:admin-visibility-changed', handler);
    return () => window.removeEventListener('flipz:admin-visibility-changed', handler);
  }, []);

  const navItems = useMemo(() => [
    { path: '/', icon: Home, labelKey: 'nav.home', show: true, badge: false, accent: false, tour: 'nav-home' },
    { path: '/collection', icon: BookOpen, labelKey: 'nav.collection', show: true, badge: hasNewCards, accent: false, tour: 'nav-collection' },
    { path: '/minigame', icon: Gamepad2, labelKey: 'nav.minigame', show: true, badge: false, accent: true, tour: 'nav-minigame' },
    { path: '/packs', icon: Package, labelKey: 'nav.packs', show: true, badge: false, accent: false, tour: 'nav-packs' },
    { path: '/shop', icon: ShoppingBag, labelKey: 'nav.shop', show: true, badge: false, accent: false, tour: 'nav-shop' },
    { path: '/admin', icon: Shield, labelKey: 'nav.admin', show: (isAdmin || isModerator) && !hideAdmin, badge: false, accent: false, tour: '' },
    { path: '/profile', icon: User, labelKey: 'nav.profile', show: !!user, badge: false, accent: false, tour: 'nav-profile' },
    { path: '/auth', icon: LogIn, labelKey: 'nav.login', show: !user, badge: false, accent: false, tour: 'nav-login' },
  ], [user, isAdmin, isModerator, hideAdmin, hasNewCards]);

  const visibleItems = useMemo(() => navItems.filter(item => item.show), [navItems]);

  return (
    <nav 
      className={cn(
        "fixed bottom-0 left-0 right-0 z-50 backdrop-blur-xl border-t safe-area-bottom transition-all duration-300",
        isHalloweenActive
          ? "bg-[#0b0114]/95 border-orange-500/40 shadow-[0_-5px_30px_rgba(255,107,0,0.22)]"
          : "bg-card/95 border-border shadow-[0_-5px_20px_rgba(0,0,0,0.4)]"
      )}
    >
      <div className="flex items-center justify-around gap-0.5 sm:gap-1 py-1.5 sm:py-2 px-1.5 sm:px-3 max-w-lg mx-auto">
        {visibleItems.map(({ path, icon: Icon, labelKey, badge, accent, tour }) => {
          const isActive = path === '/minigame'
            ? (location.pathname === '/minigame' || isPacksMinigameTab)
            : path === '/packs'
              ? (location.pathname === '/packs' && !isPacksMinigameTab)
              : location.pathname === path;
          return (
            <Link
              key={path}
              to={path}
              onClick={() => {
                if (!isActive) play('navClick');
              }}
              data-tour={tour || undefined}
              className={cn(
                "relative flex-1 min-w-0 flex flex-col items-center gap-1 py-2 px-1 sm:px-2.5 rounded-xl transition-all duration-300",
                isActive 
                  ? (isHalloweenActive
                      ? "text-orange-400 bg-orange-500/15 shadow-[0_0_15px_rgba(255,107,0,0.25)]"
                      : accent
                        ? "text-amber-300 bg-amber-500/15 shadow-[0_0_15px_rgba(245,158,11,0.25)]"
                        : "text-primary bg-primary/10")
                  : accent
                    ? "text-amber-300/90 hover:text-amber-200 hover:bg-amber-500/10"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <Icon 
                className={cn(
                  "w-5 h-5 shrink-0 transition-transform duration-200", 
                  isActive
                    ? (isHalloweenActive 
                        ? "drop-shadow-[0_0_12px_rgba(255,119,0,0.95)] scale-110" 
                        : "drop-shadow-[0_0_8px_rgba(255,200,0,0.6)] scale-105")
                    : accent
                      ? "drop-shadow-[0_0_6px_rgba(245,158,11,0.35)]"
                      : ""
                )} 
              />
              <span className="text-[10px] sm:text-xs font-medium truncate max-w-full">{t(labelKey)}</span>
              {badge && (
                <span className="absolute top-1 right-1 sm:right-2 w-4 h-4 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-black text-[10px] font-black flex items-center justify-center shadow-[0_0_8px_rgba(255,119,0,0.8)]">
                  !
                </span>
              )}
              {accent && !isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-2 sm:right-3 w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)]"
                />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
});

Navigation.displayName = 'Navigation';
