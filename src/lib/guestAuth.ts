import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { syncSessionToNativeStorage } from '@/lib/capacitorSession';

const GUEST_STORAGE_KEY = 'flipz_guest_credentials_v1';
const EXPLICIT_SIGNOUT_KEY = 'flipz_explicit_signout';

export interface GuestCredentials {
  guestCode: string;
  guestSecret: string;
}

const randomHex = (byteCount: number): string => {
  const bytes = new Uint8Array(byteCount);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
};

const generateGuestCode = (): string => {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
};

export const isGuestUser = (user: User | null | undefined): boolean => {
  if (!user) return false;
  if (user.is_anonymous) return true;
  const email = user.email?.toLowerCase() ?? '';
  if (!email || email.endsWith('@guest.flipz.local')) return true;
  return false;
};

export const getDisplayGuestCode = (user: User | null | undefined): string | null => {
  const fromMeta = user?.user_metadata?.guest_code;
  if (typeof fromMeta === 'string' && fromMeta.trim()) return fromMeta.trim();
  const stored = readGuestCredentialsSync();
  return stored?.guestCode ?? null;
};

export const readGuestCredentialsSync = (): GuestCredentials | null => {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GuestCredentials>;
    if (
      typeof parsed?.guestCode === 'string' &&
      parsed.guestCode.length >= 4 &&
      typeof parsed?.guestSecret === 'string' &&
      parsed.guestSecret.length >= 32
    ) {
      return { guestCode: parsed.guestCode, guestSecret: parsed.guestSecret };
    }
  } catch {
    /* ignore */
  }
  return null;
};

const saveGuestCredentials = async (creds: GuestCredentials): Promise<void> => {
  const serialized = JSON.stringify(creds);
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, serialized);
  } catch {
    /* ignore */
  }
  if (Capacitor.isNativePlatform()) {
    await Preferences.set({ key: GUEST_STORAGE_KEY, value: serialized }).catch(() => {});
  }
};

export const getOrCreateGuestCredentials = async (forceNewCode = false): Promise<GuestCredentials> => {
  if (!forceNewCode) {
    const local = readGuestCredentialsSync();
    if (local) return local;

    if (Capacitor.isNativePlatform()) {
      try {
        const { value } = await Preferences.get({ key: GUEST_STORAGE_KEY });
        if (value) {
          const parsed = JSON.parse(value) as GuestCredentials;
          if (parsed?.guestCode && parsed?.guestSecret?.length >= 32) {
            try { localStorage.setItem(GUEST_STORAGE_KEY, value); } catch {}
            return parsed;
          }
        }
      } catch {
        /* ignore */
      }
    }
  }

  const existing = readGuestCredentialsSync();
  const next: GuestCredentials = {
    guestCode: generateGuestCode(),
    guestSecret: existing?.guestSecret || randomHex(32),
  };
  await saveGuestCredentials(next);
  return next;
};

export const hasExplicitSignOut = (): boolean => {
  try {
    return sessionStorage.getItem(EXPLICIT_SIGNOUT_KEY) === '1';
  } catch {
    return false;
  }
};

export const markExplicitSignOut = (signedOut: boolean): void => {
  try {
    if (signedOut) sessionStorage.setItem(EXPLICIT_SIGNOUT_KEY, '1');
    else sessionStorage.removeItem(EXPLICIT_SIGNOUT_KEY);
  } catch {
    /* ignore */
  }
};

export const ensureGuestSession = async (): Promise<Session | null> => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  let creds = await getOrCreateGuestCredentials(false);

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { data, error } = await supabase.functions.invoke('guest-auth', {
        body: { guestCode: creds.guestCode, guestSecret: creds.guestSecret },
      });

      if (error) {
        const status = (error as any)?.context?.status ?? (error as any)?.status;
        if (status === 409 && attempt === 0) {
          creds = await getOrCreateGuestCredentials(true);
          continue;
        }
        throw error;
      }

      if (data?.session?.access_token && data?.session?.refresh_token) {
        const { data: setRes, error: setErr } = await supabase.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        });
        if (!setErr && setRes.session) {
          await syncSessionToNativeStorage(setRes.session);
          markExplicitSignOut(false);
          return setRes.session;
        }
      }
      break;
    } catch {
      // Fallback to native Supabase anonymous auth if guest-auth Edge Function isn't deployed yet
      if (attempt === 1 || creds) {
        try {
          const { data: anonData, error: anonError } = await supabase.auth.signInAnonymously({
            options: {
              data: { is_guest: true, guest_code: creds.guestCode },
            },
          });
          if (!anonError && anonData.session) {
            await syncSessionToNativeStorage(anonData.session);
            markExplicitSignOut(false);
            return anonData.session;
          }
        } catch {
          /* ignore offline or disabled anonymous auth */
        }
        break;
      }
    }
  }

  return null;
};
