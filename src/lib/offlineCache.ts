import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

const CACHE_PREFIX = 'flipz_cache_v1:';
const NATIVE_MIRROR_KEYS = ['cards', 'boosters', 'booster-cards', 'global-gifs'] as const;

interface CacheEnvelope<T> {
  data: T;
  updatedAt: number;
}

const memoryCache = new Map<string, CacheEnvelope<unknown>>();

export const readOfflineCache = <T,>(key: string, maxAgeMs = 7 * 24 * 60 * 60 * 1000): CacheEnvelope<T> | undefined => {
  const mem = memoryCache.get(key) as CacheEnvelope<T> | undefined;
  if (mem && Date.now() - mem.updatedAt <= maxAgeMs) {
    return mem;
  }

  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as CacheEnvelope<T>;
    if (!parsed || typeof parsed.updatedAt !== 'number' || !('data' in parsed)) return undefined;
    if (Date.now() - parsed.updatedAt > maxAgeMs) {
      localStorage.removeItem(`${CACHE_PREFIX}${key}`);
      return undefined;
    }
    memoryCache.set(key, parsed);
    return parsed;
  } catch {
    return undefined;
  }
};

export const writeOfflineCache = <T,>(key: string, data: T): void => {
  const envelope: CacheEnvelope<T> = { data, updatedAt: Date.now() };
  memoryCache.set(key, envelope);

  const serialized = JSON.stringify(envelope);
  try {
    localStorage.setItem(`${CACHE_PREFIX}${key}`, serialized);
  } catch {
    // Free stale cache entries if storage quota is tight
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && k.startsWith(CACHE_PREFIX) && k !== `${CACHE_PREFIX}${key}`) {
          localStorage.removeItem(k);
        }
      }
      localStorage.setItem(`${CACHE_PREFIX}${key}`, serialized);
    } catch {
      /* ignore quota failure */
    }
  }

  if (Capacitor.isNativePlatform() && (NATIVE_MIRROR_KEYS.includes(key as any) || key.startsWith('user-cards:'))) {
    void Preferences.set({ key: `${CACHE_PREFIX}${key}`, value: serialized }).catch(() => {});
  }
};

export const hydrateOfflineCache = async (userId?: string): Promise<void> => {
  if (!Capacitor.isNativePlatform()) return;
  const keys: string[] = [...NATIVE_MIRROR_KEYS];
  if (userId) keys.push(`user-cards:${userId}`);

  await Promise.all(
    keys.map(async (key) => {
      try {
        if (localStorage.getItem(`${CACHE_PREFIX}${key}`)) return;
        const { value } = await Preferences.get({ key: `${CACHE_PREFIX}${key}` });
        if (!value) return;
        const parsed = JSON.parse(value) as CacheEnvelope<unknown>;
        if (parsed && typeof parsed.updatedAt === 'number') {
          memoryCache.set(key, parsed);
          try {
            localStorage.setItem(`${CACHE_PREFIX}${key}`, value);
          } catch {}
        }
      } catch {}
    })
  );
};
