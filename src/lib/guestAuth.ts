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

let pendingGuestSession: Promise<Session | null> | null = null;

const createGuestSession = async (): Promise<Session | null> => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  let creds = await getOrCreateGuestCredentials(false);
  const occupiedCodes = new Set<string>();

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const { data, error } = await supabase.functions.invoke('guest-auth', {
        body: { guestCode: creds.guestCode, guestSecret: creds.guestSecret },
      });

      // Also support older deployed functions that report the result as HTTP 409.
      let code = data?.code;
      if (error && !code) {
        try {
          code = (await (error as { context?: Response }).context?.clone().json())?.code;
        } catch { /* transport errors are not number collisions */ }
      }
      if (code === 'CODE_TAKEN') {
        if (attempt === 4) return null;
        occupiedCodes.add(creds.guestCode);
        let nextCode = generateGuestCode();
        // Even if RNG repeats, do not retry any previously occupied number.
        while (occupiedCodes.has(nextCode)) {
          nextCode = String(100000 + ((Number(nextCode) - 100000 + 1) % 900000));
        }
        creds = {
          ...creds,
          guestCode: nextCode,
        };
        await saveGuestCredentials(creds);
        continue;
      }
      if (error || data?.success === false) return null;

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
      // Keep the saved credentials on outages; never silently create another identity.
      return null;
    }
  }

  return null;
};

export const ensureGuestSession = (): Promise<Session | null> => {
  // Bootstrap, a pack claim and the login button must share the same attempt.
  if (!pendingGuestSession) {
    pendingGuestSession = createGuestSession().finally(() => { pendingGuestSession = null; });
  }
  return pendingGuestSession;
};
