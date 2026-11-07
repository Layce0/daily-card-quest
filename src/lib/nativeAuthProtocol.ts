export const NATIVE_AUTH_CALLBACK = 'com.wintak.flipz://oauth-callback';
export const AUTH_WEB_ORIGIN = 'https://daily-card-quest.lovable.app';
export const NATIVE_AUTH_TTL = 5 * 60 * 1000;

export const isChallenge = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);

export async function authChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function parseNativeReturn(raw: string): { code: string; challenge: string } | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'com.wintak.flipz:' || url.hostname !== 'oauth-callback' ||
      url.pathname !== '' || url.username || url.password || url.hash) return null;
    const code = url.searchParams.get('code');
    const challenge = url.searchParams.get('challenge');
    if (!code || !/^[a-f0-9]{64}$/.test(code) || !isChallenge(challenge)) return null;
    return { code, challenge };
  } catch { return null; }
}