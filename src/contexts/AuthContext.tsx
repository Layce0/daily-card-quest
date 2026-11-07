import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import {
  hydrateSessionFromNativeStorage,
  getSessionFromNativeStorage,
  markAuthBootstrapReady,
  syncSessionToNativeStorage,
} from '@/lib/capacitorSession';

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
  isAdmin: boolean;
  isModerator: boolean;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ data?: any; error: Error | null }>;
  signUp: (email: string, password: string) => Promise<SignUpResult>;
  resendConfirmationEmail: (email: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isModerator, setIsModerator] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Check admin status from database
  const checkRoles = async (userId: string) => {
    try {
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId);

      setIsAdmin(roleData?.some(r => r.role === 'admin') ?? false);
      setIsModerator(roleData?.some(r => r.role === 'moderator' || r.role === 'admin') ?? false);
    } catch {
      setIsAdmin(false);
      setIsModerator(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    let authSubscription: { unsubscribe: () => void } | null = null;

    const initializeAuth = async () => {
      try {
        await hydrateSessionFromNativeStorage();
        // The client is imported before Preferences hydration; explicitly restore
        // its in-memory session before INITIAL_SESSION can erase the native copy.
        const savedNativeSession = await getSessionFromNativeStorage();
        if (savedNativeSession?.access_token && savedNativeSession.refresh_token) {
          await supabase.auth.setSession({
            access_token: savedNativeSession.access_token,
            refresh_token: savedNativeSession.refresh_token,
          });
        }

        // Set up auth state listener FIRST
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          (_event, nextSession) => {
            if (!isMounted) return;

            setSession(nextSession);
            setUser(nextSession?.user ?? null);
            void syncSessionToNativeStorage(nextSession);

            // Check admin status from database
            if (nextSession?.user) {
              setTimeout(() => {
                void checkRoles(nextSession.user.id).finally(() => {
                  if (!isMounted) return;
                  markAuthBootstrapReady();
                  setIsLoading(false);
                });
              }, 0);
            } else {
              setIsAdmin(false);
              setIsModerator(false);
              markAuthBootstrapReady();
              setIsLoading(false);
            }
          }
        );

        authSubscription = subscription;

        // THEN check for existing session
        const { data: { session: initialSession } } = await supabase.auth.getSession();
        if (!isMounted) return;

        setSession(initialSession);
        setUser(initialSession?.user ?? null);
        void syncSessionToNativeStorage(initialSession);

        if (initialSession?.user) {
          await checkRoles(initialSession.user.id);
        } else {
          setIsAdmin(false);
          setIsModerator(false);
        }
      } catch {
        // fall through
      } finally {
        markAuthBootstrapReady();
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void initializeAuth();

    return () => {
      isMounted = false;
      authSubscription?.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (data?.session) {
      setSession(data.session);
      setUser(data.session.user);
      void syncSessionToNativeStorage(data.session);
      await checkRoles(data.session.user.id);
    }
    return { data, error };
  };

  const signUp = async (email: string, password: string): Promise<SignUpResult> => {
    const cleanEmail = email.trim().toLowerCase();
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
      setSession(data.session);
      setUser(data.session.user);
      void syncSessionToNativeStorage(data.session);
      await checkRoles(data.session.user.id);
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
      setSession(signInData.session);
      setUser(signInData.session.user);
      void syncSessionToNativeStorage(signInData.session);
      await checkRoles(signInData.session.user.id);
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

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      isAdmin,
      isModerator,
      isLoading,
      signIn,
      signUp,
      resendConfirmationEmail,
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
