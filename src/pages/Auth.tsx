import { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Mail, Lock, LogIn, UserPlus, Eye, EyeOff, Check, X, Gamepad2 } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { lovable } from '@/integrations/lovable/index';
import { supabase } from '@/integrations/supabase/client';
import { Capacitor } from '@capacitor/core';
import { startNativeSignIn } from '@/lib/nativeAuth';
import { syncSessionToNativeStorage } from '@/lib/capacitorSession';
import { LazyLottie as Lottie } from '@/lib/lazyLottie';

import { ForgotPasswordDialog } from '@/components/ForgotPasswordDialog';
import { ConfirmEmailDialog } from '@/components/ConfirmEmailDialog';
import { useActiveDailyBooster } from '@/hooks/useActiveDailyBooster';

const passwordRules = [
  { key: 'minLength', test: (p: string) => p.length >= 8, label: '8 caractères minimum' },
  { key: 'uppercase', test: (p: string) => /[A-Z]/.test(p), label: '1 majuscule' },
  { key: 'lowercase', test: (p: string) => /[a-z]/.test(p), label: '1 minuscule' },
  { key: 'number', test: (p: string) => /[0-9]/.test(p), label: '1 chiffre' },
  { key: 'special', test: (p: string) => /[^A-Za-z0-9]/.test(p), label: '1 caractère spécial' },
];

const MAX_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 120;

const Auth = () => {
  const { data: activeDailyBooster } = useActiveDailyBooster();
  const flipzLogo = activeDailyBooster?.is_daily_replacement ? '/flipz-logo-halloween.png' : '/flipz-logo-new.png';
  const [catData, setCatData] = useState<any>(null);

  useEffect(() => {
    import('@/assets/lottie-cat.json').then(m => setCatData(m.default));
  }, []);
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showConfirmEmail, setShowConfirmEmail] = useState(false);
  const [unconfirmedEmail, setUnconfirmedEmail] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState<number | null>(null);
  const [lockoutRemaining, setLockoutRemaining] = useState(0);
  const { signIn, signUp, user, isGuest, guestCode, startGuestSession } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation();

  // Honor ?next=<same-origin relative path> so OAuth consent (and other
  // deep links) come back here after login/signup. Reject anything that
  // isn't a same-origin relative path.
  const nextParam = searchParams.get('next');
  const refParam = searchParams.get('ref');

  useEffect(() => {
    if (refParam) {
      localStorage.setItem('flipz_pending_referral_code', refParam.toUpperCase());
    }
  }, [refParam]);
  const safeNext = nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/';

  const authSchema = z.object({
    email: z.string().email(t('auth.invalidEmail')),
    password: z.string().min(6, t('auth.passwordTooShort')),
  });

  const passwordChecks = useMemo(() =>
    passwordRules.map(r => ({ ...r, pass: r.test(password) })),
    [password]
  );
  const allPasswordValid = passwordChecks.every(c => c.pass);

  useEffect(() => {
    if (user && !isGuest) {
      navigate(safeNext, { replace: true });
    }
  }, [user, isGuest, navigate, safeNext]);

  // Lockout countdown timer
  useEffect(() => {
    if (!lockoutUntil) return;
    const interval = setInterval(() => {
      const remaining = Math.ceil((lockoutUntil - Date.now()) / 1000);
      if (remaining <= 0) {
        setLockoutUntil(null);
        setFailedAttempts(0);
        setLockoutRemaining(0);
        clearInterval(interval);
      } else {
        setLockoutRemaining(remaining);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [lockoutUntil]);

  const isLockedOut = lockoutUntil !== null && Date.now() < lockoutUntil;

  const socialLogin = async (provider: 'google' | 'apple') => {
    if (isLoading) return;
    setIsLoading(true);
    try {
      if (Capacitor.isNativePlatform()) { await startNativeSignIn(provider); return; }
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
      if (result.error) throw result.error;
      // Navigation follows the authenticated user, not the OAuth initiation.
    } catch { toast.error(t('auth.loginError')); }
    finally { setIsLoading(false); }
  };

  const guestLogin = async () => {
    if (isLoading) return;
    setIsLoading(true);
    try {
      if (user && isGuest) {
        navigate(safeNext, { replace: true });
        return;
      }
      const session = await startGuestSession();
      if (!session) throw new Error('Impossible de démarrer la partie invitée.');
      navigate(safeNext, { replace: true });
    } catch { toast.error(t('auth.guestError')); }
    finally { setIsLoading(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isLockedOut) {
      toast.error(t('auth.tooManyAttempts', { seconds: lockoutRemaining }));
      return;
    }

    setIsLoading(true);

    const cleanEmail = email.trim().toLowerCase();

    const validation = authSchema.safeParse({ email: cleanEmail, password });
    if (!validation.success) {
      toast.error(validation.error.issues[0].message);
      setIsLoading(false);
      return;
    }

    if (!isLogin && !allPasswordValid) {
      toast.error(t('auth.passwordCriteriaError'));
      setIsLoading(false);
      return;
    }

    if (!isLogin && password !== confirmPassword) {
      toast.error('Les mots de passe ne correspondent pas.');
      setIsLoading(false);
      return;
    }

    try {
      if (isLogin) {
        const { error } = await signIn(cleanEmail, password);
        if (error) {
          const isEmailNotConfirmed = 
            error.message.toLowerCase().includes('email not confirmed') ||
            error.message.toLowerCase().includes('not confirmed');

          if (isEmailNotConfirmed) {
            setUnconfirmedEmail(cleanEmail);
            setShowConfirmEmail(true);
            toast.error("Votre adresse email n'a pas encore été confirmée.");
          } else {
            const newAttempts = failedAttempts + 1;
            setFailedAttempts(newAttempts);
            
            if (newAttempts >= MAX_ATTEMPTS) {
              setLockoutUntil(Date.now() + LOCKOUT_SECONDS * 1000);
              setLockoutRemaining(LOCKOUT_SECONDS);
              toast.error(t('auth.accountBlocked', { attempts: MAX_ATTEMPTS, seconds: LOCKOUT_SECONDS }));
            } else {
              const remaining = MAX_ATTEMPTS - newAttempts;
              if (error.message.includes('Invalid login credentials')) {
                toast.error(`${t('auth.invalidCredentials')} (${remaining} essai${remaining > 1 ? 's' : ''} restant${remaining > 1 ? 's' : ''})`);
              } else {
                toast.error(`${error.message} (${remaining} essai${remaining > 1 ? 's' : ''} restant${remaining > 1 ? 's' : ''})`);
              }
            }
          }
        } else {
          setFailedAttempts(0);
          toast.success(t('auth.loginSuccess'));
          navigate(safeNext, { replace: true });
        }
      } else {
        const result = await signUp(cleanEmail, password);
        if (result.error) {
          if (result.error.message.includes('already registered')) {
            toast.error(t('auth.emailAlreadyUsed'));
            setIsLogin(true);
          } else if (result.error.message.toLowerCase().includes('weak')) {
            toast.error(t('auth.passwordTooSimple'));
          } else {
            toast.error(result.error.message);
          }
        } else if (result.emailAlreadyExists) {
          toast.error(t('auth.emailAlreadyRegistered'));
          setIsLogin(true);
        } else if (result.session) {
          toast.success(t('auth.welcomeSignupSuccess'));
          navigate(safeNext, { replace: true });
        } else if (result.needsEmailConfirmation) {
          setUnconfirmedEmail(cleanEmail);
          setShowConfirmEmail(true);
          toast.info(t('auth.accountCreatedConfirmEmail'));
        }
      }
    } catch (error) {
      toast.error(t('common.error'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Header with logo */}
        <div className="flex flex-col items-center mb-6">
          <div className="relative w-full">
            <div className="absolute -inset-4 bg-gradient-radial from-primary/30 via-primary/10 to-transparent blur-xl rounded-full" />
            <img src={flipzLogo} alt="FLIPZ" className="w-full rounded-2xl relative z-10" fetchPriority="high" />
          </div>
          {catData && (
            <div className="w-20 h-20 sm:w-24 sm:h-24 mt-2">
              <Suspense fallback={null}>
                <Lottie animationData={catData} loop />
              </Suspense>
            </div>
          )}
        </div>
        <div className="text-center mb-6">
          <p className="text-muted-foreground text-sm">
            {isLogin ? t('auth.loginSubtitle') : t('auth.signupSubtitle')}
          </p>
          {user && isGuest && (
            <div className="mt-3 p-2.5 rounded-xl bg-primary/10 border border-primary/25 text-xs text-foreground">
              Tu joues déjà en invité{guestCode ? ` (#${guestCode})` : ''}. Connecte un compte existant ci-dessous ou{' '}
              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="font-bold text-primary underline underline-offset-2"
              >
                lie ton e-mail dans Profil
              </button>{' '}
              pour garder tes cartes.
            </div>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">{t('auth.email')}</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="votre@email.com"
                className="bg-card border-border pl-10"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">{t('auth.password')}</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="bg-card border-border pl-10 pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Forgot password link - login only */}
            {isLogin && (
              <div className="text-right -mt-1">
                <button
                  type="button"
                  onClick={() => setShowForgotPassword(true)}
                  className="text-xs text-muted-foreground hover:text-primary transition-colors"
                >
                  {t('auth.forgotPassword')} ?
                </button>
              </div>
            )}

            {/* Confirm password - signup only */}
            {!isLogin && (
              <div className="space-y-2 mt-2">
                <Label htmlFor="confirmPassword">{t('auth.confirmPassword')}</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="bg-card border-border pl-10"
                    required
                  />
                </div>
                {confirmPassword.length > 0 && password !== confirmPassword && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <X className="w-3.5 h-3.5" /> {t('auth.passwordsDontMatch')}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Password strength indicator - signup only */}
          {!isLogin && password.length > 0 && (
            <div className="space-y-1.5 p-3 rounded-lg bg-card/60 border border-border">
              {passwordChecks.map(c => (
                <div key={c.key} className="flex items-center gap-2 text-xs">
                  {c.pass ? (
                    <Check className="w-3.5 h-3.5 text-green-500 shrink-0" />
                  ) : (
                    <X className="w-3.5 h-3.5 text-destructive shrink-0" />
                  )}
                  <span className={c.pass ? 'text-green-500' : 'text-muted-foreground'}>
                    {c.label}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Lockout warning */}
          {isLockedOut && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-center">
              <p className="text-sm text-destructive font-medium">
                🔒 Compte bloqué — réessayez dans {lockoutRemaining}s
              </p>
            </div>
          )}

          {/* Remaining attempts warning */}
          {!isLockedOut && isLogin && failedAttempts > 0 && failedAttempts < MAX_ATTEMPTS && (
            <p className="text-xs text-destructive text-center">
              ⚠️ {MAX_ATTEMPTS - failedAttempts} essai{MAX_ATTEMPTS - failedAttempts > 1 ? 's' : ''} restant{MAX_ATTEMPTS - failedAttempts > 1 ? 's' : ''}
            </p>
          )}

          <Button
            type="submit"
            variant="gold"
            className="w-full"
            disabled={isLoading || isLockedOut || (!isLogin && (!allPasswordValid || password !== confirmPassword) && password.length > 0)}
          >
            {isLoading ? (
              <span className="animate-pulse">{t('common.loading')}</span>
            ) : isLogin ? (
              <>
                <LogIn className="w-4 h-4" />
                {t('auth.loginButton')}
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                {t('auth.signupButton')}
              </>
            )}
          </Button>
        </form>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="flex flex-col items-center gap-2">
            <Button type="button" variant="google" size="icon" className="h-14 w-14 rounded-full [&_svg]:size-[18px] motion-reduce:transition-none" aria-label="Continuer avec Google" title="Continuer avec Google" disabled={isLoading} onClick={() => socialLogin('google')}>
              <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
            </Button>
            <span className="text-xs font-medium text-foreground">Google</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Button type="button" variant="secondary" size="icon" className="h-14 w-14 rounded-full border border-border bg-card text-foreground hover:bg-muted [&_svg]:size-6 motion-reduce:transition-none" aria-label="Continuer avec Apple" title="Continuer avec Apple" disabled={isLoading} onClick={() => socialLogin('apple')}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M17.05 12.54c.03 3.23 2.83 4.3 2.86 4.31-.02.08-.45 1.54-1.48 3.05-.9 1.3-1.83 2.6-3.3 2.63-1.45.03-1.92-.85-3.58-.85-1.65 0-2.17.82-3.55.88-1.42.05-2.5-1.42-3.4-2.72-1.85-2.67-3.26-7.55-1.36-10.85A5.27 5.27 0 0 1 7.7 6.29c1.4-.03 2.73.94 3.58.94.84 0 2.42-1.16 4.08-.99.7.03 2.67.28 3.94 2.14-.1.06-2.35 1.37-2.25 4.16ZM14.34 4.48c.75-.9 1.25-2.15 1.11-3.4-1.08.05-2.39.72-3.17 1.62-.7.8-1.32 2.09-1.15 3.31 1.21.09 2.45-.61 3.21-1.53Z"/></svg>
            </Button>
            <span className="text-xs font-medium text-foreground">Apple</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Button type="button" variant="outline" size="icon" className="h-14 w-14 rounded-full bg-primary/10 [&_svg]:size-6 motion-reduce:transition-none" aria-label="Jouer en invité" title="Jouer en invité" disabled={isLoading} onClick={guestLogin}>
              <Gamepad2 aria-hidden="true" />
            </Button>
            <span className="text-xs font-medium text-foreground">{t('auth.guest')}</span>
          </div>
        </div>

        {/* Toggle */}
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => setIsLogin(!isLogin)}
            className="text-sm text-primary/80 hover:text-primary font-bold underline underline-offset-4 transition-colors"
          >
            {isLogin ? t('auth.noAccount') : t('auth.hasAccount')}
          </button>
        </div>
      </div>

      <ForgotPasswordDialog open={showForgotPassword} onOpenChange={setShowForgotPassword} />
      <ConfirmEmailDialog
        open={showConfirmEmail}
        onOpenChange={setShowConfirmEmail}
        email={unconfirmedEmail}
        onReadyToLogin={() => {
          setIsLogin(true);
          setEmail(unconfirmedEmail);
        }}
      />
    </div>
  );
};

export default Auth;
