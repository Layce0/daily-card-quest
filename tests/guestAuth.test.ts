import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { webcrypto } from 'node:crypto';
import ts from 'typescript';

const compiled = ts.transpileModule(readFileSync(new URL('../src/lib/guestAuth.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const credentials = { guestCode: '123456', guestSecret: 'a'.repeat(64) };
const session = { access_token: 'test-access', refresh_token: 'test-refresh', user: { id: 'guest-test' } };
const success = { data: { success: true, session }, error: null };
const collision = { data: { success: false, code: 'CODE_TAKEN' }, error: null };

function harness(replies: unknown[], native = false) {
  const storage = new Map([['flipz_guest_credentials_v1', JSON.stringify(credentials)]]);
  const calls: Array<typeof credentials> = [];
  const nativeWrites: string[] = [];
  const sessions: unknown[] = [];
  let anonymousCalls = 0;
  const exported: { ensureGuestSession?: () => Promise<unknown> } = {};
  runInNewContext(compiled, {
    exports: exported,
    Response,
    navigator: { onLine: true },
    crypto: { getRandomValues: (bytes: Uint32Array) => { bytes.fill(23456); return bytes; } },
    localStorage: { getItem: (key: string) => storage.get(key), setItem: (key: string, value: string) => storage.set(key, value) },
    sessionStorage: { getItem: () => null, removeItem: () => {} },
    require: (id: string) => {
      if (id === '@capacitor/core') return { Capacitor: { isNativePlatform: () => native } };
      if (id === '@capacitor/preferences') return { Preferences: { set: async ({ value }: { value: string }) => nativeWrites.push(value) } };
      if (id === '@/lib/capacitorSession') return { syncSessionToNativeStorage: async (value: unknown) => sessions.push(value) };
      if (id === '@/integrations/supabase/client') return { supabase: {
        functions: { invoke: async (_name: string, { body }: { body: typeof credentials }) => {
          calls.push({ ...body });
          const reply = replies.shift();
          if (reply instanceof Error) throw reply;
          return reply;
        } },
        auth: {
          setSession: async () => ({ data: { session }, error: null }),
          signInAnonymously: async () => { anonymousCalls++; return success; },
        },
      } };
      throw new Error(`Unexpected import: ${id}`);
    },
  });
  return { run: exported.ensureGuestSession!, calls, sessions, nativeWrites, storage, get anonymousCalls() { return anonymousCalls; } };
}

test('occupied guest numbers retry until a free number is connected without changing the secret', async () => {
  const h = harness([collision, collision, success], true);
  assert.equal(await h.run(), session);
  assert.equal(h.calls.length, 3);
  assert.equal(new Set(h.calls.map(c => c.guestCode)).size, 3);
  assert.ok(h.calls.every(c => c.guestSecret === credentials.guestSecret));
  assert.equal(JSON.parse(h.storage.get('flipz_guest_credentials_v1')!).guestCode, h.calls[2].guestCode);
  assert.equal(JSON.parse(h.nativeWrites.at(-1)!).guestCode, h.calls[2].guestCode);
  assert.equal(h.sessions[0], session);
  assert.equal(h.anonymousCalls, 0);
});

test('legacy HTTP 409 CODE_TAKEN is retried without throwing', async () => {
  const h = harness([{ data: null, error: { context: new Response(JSON.stringify({ code: 'CODE_TAKEN' }), { status: 409 }) } }, success]);
  assert.equal(await h.run(), session);
  assert.equal(h.calls.length, 2);
});

test('concurrent guest login requests share one connection and can run again afterwards', async () => {
  const h = harness([success, success]);
  const a = h.run();
  const b = h.run();
  assert.equal(a, b);
  assert.equal(await a, session);
  assert.equal(h.calls.length, 1);
  assert.equal(await h.run(), session);
  assert.equal(h.calls.length, 2);
  assert.equal(h.calls[1].guestCode, credentials.guestCode);
});

test('repeated collisions stop after five attempts without falling back to anonymous signup', async () => {
  const h = harness(Array(5).fill(collision));
  assert.equal(await h.run(), null);
  assert.equal(h.calls.length, 5);
  assert.equal(h.anonymousCalls, 0);
  assert.equal(h.sessions.length, 0);
});

for (const failure of [new Error('offline'), { data: null, error: { context: new Response('{}', { status: 429 }) } }]) {
  test(`transport/rate failures preserve the saved identity (${failure instanceof Error ? 'offline' : '429'})`, async () => {
    const h = harness([failure]);
    assert.equal(await h.run(), null);
    assert.equal(h.calls.length, 1);
    assert.equal(h.storage.get('flipz_guest_credentials_v1'), JSON.stringify(credentials));
    assert.equal(h.anonymousCalls, 0);
  });
}

const serverCompiled = ts.transpileModule(readFileSync(new URL('../supabase/functions/guest-auth/index.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function serverHarness(matchesSecret: boolean) {
  let handler!: (req: Request) => Promise<Response>;
  let creations = 0;
  runInNewContext(serverCompiled, {
    exports: {}, Response, TextEncoder, crypto: webcrypto, console,
    Deno: {
      env: { get: () => 'unit-test-only' },
      serve: (callback: typeof handler) => { handler = callback; },
    },
    require: (id: string) => {
      if (id.includes('/cors')) return { corsHeaders: { 'Access-Control-Allow-Origin': '*' } };
      return { createClient: () => ({ auth: {
        signInWithPassword: async () => matchesSecret ? success : { data: { session: null }, error: { message: 'Invalid credentials' } },
        admin: { createUser: async () => { creations++; return { data: {}, error: { message: 'Already registered', status: 422 } }; } },
      } }) };
    },
  });
  return {
    run: () => handler(new Request('https://unit-test.invalid/guest-auth', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(credentials),
    })),
    get creations() { return creations; },
  };
}

test('server returns a recoverable collision without exposing the occupied account session', async () => {
  const h = serverHarness(false);
  const result = await h.run();
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('Access-Control-Allow-Origin'), '*');
  const body = await result.json();
  assert.equal(body.success, false);
  assert.equal(body.code, 'CODE_TAKEN');
  assert.equal(body.session, undefined);
  assert.equal(h.creations, 1);
});

test('server reconnects a matching guest without trying to create another account', async () => {
  const h = serverHarness(true);
  const result = await h.run();
  const body = await result.json();
  assert.equal(result.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.created, false);
  assert.equal(body.session.access_token, session.access_token);
  assert.equal(h.creations, 0);
});