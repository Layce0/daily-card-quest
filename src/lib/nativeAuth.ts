import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Preferences } from '@capacitor/preferences';
import { supabase } from '@/integrations/supabase/client';
import { syncSessionToNativeStorage, waitForAuthBootstrapReady } from './capacitorSession';
import { AUTH_WEB_ORIGIN, NATIVE_AUTH_TTL, authChallenge, parseNativeReturn } from './nativeAuthProtocol';

const pendingKey = 'flipz_native_oauth_pending';
let exchanging = false;

export async function startNativeSignIn(provider: 'google' | 'apple'): Promise<void> {
  const verifier = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, '0')).join('');
  const challenge = await authChallenge(verifier);
  await Preferences.set({ key: pendingKey, value: JSON.stringify({ verifier, challenge, createdAt: Date.now() }) });
  const url = new URL('/auth/native', AUTH_WEB_ORIGIN);
  url.searchParams.set('provider', provider);
  url.searchParams.set('challenge', challenge);
  try { await Browser.open({ url: url.toString() }); }
  catch { await Preferences.remove({ key: pendingKey }); throw new Error('Impossible d’ouvrir la connexion. Réessayez.'); }
}

export async function installNativeAuthListener(onSuccess: () => void, onError: (message: string) => void) {
  if (!Capacitor.isNativePlatform()) return () => {};
  const receive = async (raw: string) => {
    const callback = parseNativeReturn(raw);
    if (!callback || exchanging) return;
    exchanging = true;
    try {
      const { value } = await Preferences.get({ key: pendingKey });
      if (!value) throw new Error('Cette demande de connexion a expiré. Réessayez.');
      const pending = JSON.parse(value);
      if (typeof pending.createdAt !== 'number' || Date.now() - pending.createdAt > NATIVE_AUTH_TTL ||
        pending.createdAt > Date.now() || typeof pending.verifier !== 'string' ||
        pending.challenge !== callback.challenge || await authChallenge(pending.verifier) !== callback.challenge) {
        throw new Error('Cette demande de connexion a expiré. Réessayez.');
      }
      await waitForAuthBootstrapReady();
      const { data, error } = await supabase.functions.invoke('native-auth-handoff', {
        body: { action: 'exchange', code: callback.code, verifier: pending.verifier },
      });
      if (error || !data?.access_token || !data?.refresh_token) throw new Error('Connexion expirée. Réessayez.');
      const result = await supabase.auth.setSession(data);
      if (result.error || !result.data.session) throw new Error('Connexion impossible. Réessayez.');
      await syncSessionToNativeStorage(result.data.session);
      await Preferences.remove({ key: pendingKey });
      await Browser.close().catch(() => {});
      onSuccess();
    } catch (error) {
      await Browser.close().catch(() => {});
      onError(error instanceof Error ? error.message : 'Connexion impossible. Réessayez.');
    } finally { exchanging = false; }
  };
  const listener = await App.addListener('appUrlOpen', ({ url }) => { void receive(url); });
  const launch = await App.getLaunchUrl();
  if (launch?.url) void receive(launch.url);
  return () => { void listener.remove(); };
}