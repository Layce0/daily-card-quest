import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { lovable } from '@/integrations/lovable';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { useTranslation } from 'react-i18next';
import { NATIVE_AUTH_CALLBACK, isChallenge } from '@/lib/nativeAuthProtocol';

export default function NativeAuth() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const challenge = params.get('challenge');
  const provider = params.get('provider');
  const complete = params.get('complete') === '1';
  const valid = isChallenge(challenge) && (provider === 'google' || provider === 'apple');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [returnUrl, setReturnUrl] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (!valid || !complete || started.current) return;
    started.current = true;
    void (async () => {
      setBusy(true);
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error('Connexion non terminée. Réessayez.');
        const { data, error: handoffError } = await supabase.functions.invoke('native-auth-handoff', {
          body: { action: 'create', challenge, refresh_token: session.refresh_token },
        });
        if (handoffError || !data?.code) throw new Error('Impossible de revenir dans FLIPZ. Réessayez.');
        const url = new URL(NATIVE_AUTH_CALLBACK);
        url.searchParams.set('code', data.code);
        url.searchParams.set('challenge', challenge);
        setReturnUrl(url.toString());
      } catch (e) { setError(e instanceof Error ? e.message : 'Connexion impossible.'); }
      finally { setBusy(false); }
    })();
  }, [valid, complete, challenge]);

  const signIn = async () => {
    if (!valid || busy) return;
    setBusy(true);
    setError('');
    try {
      const callback = new URL('/auth/native', window.location.origin);
      callback.searchParams.set('provider', provider);
      callback.searchParams.set('challenge', challenge);
      callback.searchParams.set('complete', '1');
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: callback.toString() });
      if (result.error) throw new Error('Connexion impossible. Réessayez.');
      if (!result.redirected) setError('Ouvrez cette connexion depuis l’application FLIPZ.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Connexion impossible.'); }
    finally { setBusy(false); }
  };

  return <div className="min-h-[70dvh] flex flex-col items-center justify-center gap-6 px-6 text-center">
    <img src="/flipz-logo-new.png" alt="FLIPZ" className="w-44 h-auto" />
    <h1 className="text-2xl font-bold">{t('nativeAuth.title')}</h1>
    {!valid ? <p role="alert">{t('nativeAuth.invalidRequest')}</p> : <>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {returnUrl ? <Button onClick={() => { window.location.href = returnUrl; }}>{t('nativeAuth.returnToFlipz')}</Button> :
        <Button variant="google" disabled={busy} onClick={signIn}>{busy ? 'Connexion…' : `Continuer avec ${provider === 'google' ? 'Google' : 'Apple'}`}</Button>}
    </>}
  </div>;
}