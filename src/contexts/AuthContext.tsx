import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import {
  hydrateSessionFromNativeStorage,
  getSessionFromNativeStorage,
  markAuthBootstrapReady,
  syncSessionToNativeStorage,
} from '@/lib/capacitorSession';
import {
  ensureGuestSession,
  getDisplayGuestCode,
  hasExplicitSignOut,
  isGuestUser,
  markExplicitSignOut,
} from '@/lib/guestAuth';

export interface SignUpResult {
  error: Error | null;
  session?: Session | null;
  user?: User | null;
  needsEmailConfirmation?: boolean;
  emailAlreadyExists?: boolean;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isGuest: boolean;
  guestCode: string | null;
  isAdmin: boolean;
  isModerator: boolean;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ data?: any; error: Error | null }>;
  signUp: (email: string, password: string) => Promise<SignUpResult>;
  resendConfirmationEmail: (email: string) => Promise<{ error: Error | null }>;
  linkGuestWithEmail: (email: string, password: string) => Promise<{ error: Error | null; needsConfirmation?: boolean }>;
  startGuestSession: () => Promise<Session | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isModerator, setIsModerator] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    let isRestoring = true;
    let bootstrapReady = false;
    let sessionVersion = 0;
    let rolesVersion = -1;
    let currentSession: Session | null = null;
    let rolesTimer: ReturnType<typeof setTimeout> | undefined;
    // setSession cannot be cancelled. Reconcile its notifications with live auth
    // events before publishing a restored identity, even if logout/login wins.
    let restoreEvents: Array<{ event: string; session: Session | null }> | null = null;

    const finishBootstrap = () => {
      if (!isMounted || isRestoring || bootstrapReady || rolesVersion !== sessionVersion) return;
      bootstrapReady = true;
      markAuthBootstrapReady();
      setIsLoading(false);
    };

    const checkRoles = async (userId: string, version: number) => {
      if (!isMounted || version !== sessionVersion) return;
      try {
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', userId);
        if (!isMounted || version !== sessionVersion) return;
        setIsAdmin(roleData?.some(r => r.role === 'admin') ?? false);
        setIsModerator(roleData?.some(r => r.role === 'moderator' || r.role === 'admin') ?? false);
      } catch {
        if (!isMounted || version !== sessionVersion) return;
        setIsAdmin(false);
        setIsModerator(false);
      } finally {
        if (isMounted && version === sessionVersion) {
          rolesVersion = version;
          finishBootstrap();
        }
      }
    };

    // Centralize session/role updates. Password sign-in/up use notifications so
    // their returned promises cannot reapply an identity after a newer event.
    const applySession = (nextSession: Session | null) => {
      const version = ++sessionVersion;
      const hasChangedUser = currentSession?.user.id !== nextSession?.user.id;
      currentSession = nextSession;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (!nextSession || hasChangedUser) {
        setIsAdmin(false);
        setIsModerator(false);
      }
      void syncSessionToNativeStorage(nextSession);
      clearTimeout(rolesTimer);
      if (nextSession?.user) {
        // Stay outside Supabase's auth callback lock when querying roles.
        rolesTimer = setTimeout(() => void checkRoles(nextSession.user.id, version), 0);
      } else {
        rolesVersion = version;
        finishBootstrap();
      }
    };

    // Subscribe synchronously so cleanup always owns the real subscription.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        if (!isMounted) return;
        // INITIAL_SESSION is a snapshot, not a logout. getSession below handles
        // an empty client only after Preferences restoration has completed.
        if (event === 'INITIAL_SESSION' && (!nextSession || sessionVersion !== 0 || restoreEvents)) return;
        if (restoreEvents) {
          restoreEvents.push({ event, session: nextSession });
          // Never delay a real logout or leave its privileges visible.
          if (event === 'SIGNED_OUT') applySession(null);
          return;
        }
        applySession(nextSession);
      }
    );

    const initializeAuth = async () => {
      try {
        await hydrateSessionFromNativeStorage();
        if (!isMounted) return;
        if (sessionVersion !== 0) {
          // Hydration may have written an old local snapshot after a live event.
          await syncSessionToNativeStorage(currentSession);
          return;
        }

        const savedNativeSession = await getSessionFromNativeStorage();
        if (!isMounted || sessionVersion !== 0) return;
        if (savedNativeSession?.access_token && savedNativeSession.refresh_token) {
          restoreEvents = [];
          let restoredSession: Session | null = null;
          try {
            const { data } = await supabase.auth.setSession({
              access_token: savedNativeSession.access_token,
              refresh_token: savedNativeSession.refresh_token,
            });
            restoredSession = data.session;
          } finally {
            const events = restoreEvents;
            restoreEvents = null;
            if (isMounted) {
              // A concurrent login/logout outranks this attempt's own SIGNED_IN
              // or TOKEN_REFRESHED, regardless of notification arrival order.
              const liveEvents = events.filter(({ event, session: eventSession }) =>
                (event !== 'SIGNED_IN' && event !== 'TOKEN_REFRESHED') || !restoredSession ||
                eventSession?.access_token !== restoredSession.access_token
              );
              if (liveEvents.length) {
                applySession(liveEvents[liveEvents.length - 1].session);
              } else if (restoredSession) {
                applySession(restoredSession);
              }
            }
          }
        }
        if (!isMounted || sessionVersion !== 0) return;

        const { data: { session: initialSession } } = await supabase.auth.getSession();
        if (!isMounted || sessionVersion !== 0) return;
        if (initialSession) {
          applySession(initialSession);
          return;
        }

        // Sans session existante : créer / restaurer un compte invité par numéro local automatiquement
        if (!hasExplicitSignOut() && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
          const guestSession = await Promise.race([
            ensureGuestSession(),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000)),
          ]);
          if (!isMounted || sessionVersion !== 0) return;
          if (guestSession) {
            applySession(guestSession);
            return;
          }
        }

        applySession(null);
      } catch {
        if (isMounted && sessionVersion === 0) applySession(null);
      } finally {
        isRestoring = false;
        finishBootstrap();
      }
    };

    void initializeAuth();

    return () => {
      isMounted = false;
      clearTimeout(rolesTimer);
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    markExplicitSignOut(false);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    return { data, error };
  };

  const signUp = async (email: string, password: string): Promise<SignUpResult> => {
    const cleanEmail = email.trim().toLowerCase();
    markExplicitSignOut(false);
    const redirectUrl = `${window.location.origin}/`;
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: redirectUrl,
      },
    });

    if (error) {
      return { error, session: null, user: null, needsEmailConfirmation: false, emailAlreadyExists: false };
    }

    // Supabase returns user with identities: [] if email was already registered
    const emailAlreadyExists = !!(data?.user && data.user.identities && data.user.identities.length === 0);
    if (emailAlreadyExists) {
      return {
        error: null,
        session: null,
        user: data.user,
        needsEmailConfirmation: false,
        emailAlreadyExists: true,
      };
    }

    // Si une session est directement retournée par Supabase (ex: confirmation d'email désactivée)
    if (data?.session) {
      return {
        error: null,
        session: data.session,
        user: data.session.user,
        needsEmailConfirmation: false,
        emailAlreadyExists: false,
      };
    }

    // Tenter immédiatement une connexion par mot de passe au cas où Supabase auto-valide
    const { data: signInData } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (signInData?.session) {
      return {
        error: null,
        session: signInData.session,
        user: signInData.session.user,
        needsEmailConfirmation: false,
        emailAlreadyExists: false,
      };
    }

    // Sinon, le compte est créé mais attend la confirmation d'email
    return {
      error: null,
      session: null,
      user: data?.user ?? null,
      needsEmailConfirmation: true,
      emailAlreadyExists: false,
    };
  };

  const resendConfirmationEmail = async (email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const redirectUrl = `${window.location.origin}/`;
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: cleanEmail,
      options: {
        emailRedirectTo: redirectUrl,
      },
    });
    return { error };
  };

  const linkGuestWithEmail = async (email: string, password: string): Promise<{ error: Error | null; needsConfirmation?: boolean }> => {
    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await supabase.auth.updateUser({
      email: cleanEmail,
      password,
      data: {
        ...(user?.user_metadata || {}),
        pending_link_email: cleanEmail,
      },
    });
    if (error) return { error };
    if (data?.user) {
      setUser(data.user);
    }
    const emailUpdatedImmediately = data?.user?.email?.toLowerCase() === cleanEmail;
    if (emailUpdatedImmediately && user?.id) {
      await supabase.from('profiles').update({ email: cleanEmail }).eq('id', user.id);
    }
    return { error: null, needsConfirmation: !emailUpdatedImmediately };
  };

  const startGuestSession = async () => {
    markExplicitSignOut(false);
    return ensureGuestSession();
  };

  const signOut = async () => {
    markExplicitSignOut(true);
    await supabase.auth.signOut();
  };

  const isGuest = isGuestUser(user);
  const guestCode = getDisplayGuestCode(user);

  return (
    <AuthContext.Provider value={{
      user,
      session,
      isGuest,
      guestCode,
      isAdmin,
      isModerator,
      isLoading,
      signIn,
      signUp,
      resendConfirmationEmail,
      linkGuestWithEmail,
      startGuestSession,
      signOut,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
