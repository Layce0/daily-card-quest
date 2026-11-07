import { describe, expect, test } from 'bun:test';
import { authChallenge, isChallenge, parseNativeReturn, NATIVE_AUTH_CALLBACK } from './nativeAuthProtocol';

describe('native authentication proof and return', () => {
  test('SHA-256 uses URL-safe proof without exposing the verifier', async () => {
    expect(await authChallenge('a'.repeat(64))).toBe('_-BU_nrgy23GXDr5th1SCfQ5hR20PQulmXNz33VBaOs');
  });
  test('valid app callback carries a code and device challenge only', () => {
    expect(parseNativeReturn(`${NATIVE_AUTH_CALLBACK}?code=${'a'.repeat(64)}&challenge=${'b'.repeat(43)}`))
      .toEqual({ code: 'a'.repeat(64), challenge: 'b'.repeat(43) });
  });
  test('wrong origin, callback path or missing proof is rejected', () => {
    const query = `?code=${'a'.repeat(64)}&challenge=${'b'.repeat(43)}`;
    expect(parseNativeReturn(`https://oauth-callback${query}`)).toBeNull();
    expect(parseNativeReturn(`com.wintak.flipz://other${query}`)).toBeNull();
    expect(parseNativeReturn(`com.wintak.flipz://oauth-callback/evil${query}`)).toBeNull();
    expect(parseNativeReturn(`${NATIVE_AUTH_CALLBACK}?code=${'a'.repeat(64)}`)).toBeNull();
    expect(parseNativeReturn(`${NATIVE_AUTH_CALLBACK}${query}#access_token=secret`)).toBeNull();
  });
  test('malformed proof is rejected', () => {
    expect(isChallenge('b'.repeat(42))).toBe(false);
    expect(isChallenge('b'.repeat(43))).toBe(true);
    expect(isChallenge('!'.repeat(43))).toBe(false);
  });
});