import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { authChallenge, isChallenge, parseNativeReturn, NATIVE_AUTH_CALLBACK } from '../src/lib/nativeAuthProtocol.ts';

describe('native authentication proof and return', () => {
  test('SHA-256 uses URL-safe proof without exposing the verifier', async () => {
    assert.equal(await authChallenge('a'.repeat(64)), '_-BU_nrgy23GXDr5th1SCfQ5hR20PQulmXM33xVGaOs');
  });
  test('valid app callback carries a code and device challenge only', () => {
    assert.deepEqual(parseNativeReturn(`${NATIVE_AUTH_CALLBACK}?code=${'a'.repeat(64)}&challenge=${'b'.repeat(43)}`),
      { code: 'a'.repeat(64), challenge: 'b'.repeat(43) });
  });
  test('wrong origin, callback path or missing proof is rejected', () => {
    const query = `?code=${'a'.repeat(64)}&challenge=${'b'.repeat(43)}`;
    assert.equal(parseNativeReturn(`https://oauth-callback${query}`), null);
    assert.equal(parseNativeReturn(`com.wintak.flipz://other${query}`), null);
    assert.equal(parseNativeReturn(`com.wintak.flipz://oauth-callback/evil${query}`), null);
    assert.equal(parseNativeReturn(`${NATIVE_AUTH_CALLBACK}?code=${'a'.repeat(64)}`), null);
    assert.equal(parseNativeReturn(`${NATIVE_AUTH_CALLBACK}${query}#access_token=secret`), null);
  });
  test('malformed proof is rejected', () => {
    assert.equal(isChallenge('b'.repeat(42)), false);
    assert.equal(isChallenge('b'.repeat(43)), true);
    assert.equal(isChallenge('!'.repeat(43)), false);
  });
});