import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

type Session = {
  access_token: string;
  refresh_token: string;
  user: { id: string; is_anonymous?: boolean };
};
type AuthResponse = { data: { session: Session | null; user?: Session['user'] }; error?: null };
type RolesResponse = { data: Array<{ role: string }> };
type AuthView = {
  user: Session['user'] | null;
  session: Session | null;
  isAdmin: boolean;
  isModerator: boolean;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<unknown>;
  signUp: (email: string, password: string) => Promise<unknown>;
};

const sourcePath = new URL('../src/contexts/AuthContext.tsx', import.meta.url);
const compiled = ts.transpileModule(readFileSync(sourcePath, 'utf8'), {
  fileName: sourcePath.pathname,
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.ReactJSX,
  },
}).outputText;

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

const sessionFor = (id: string, token = id): Session => ({
  access_token: `access-${token}`,
  refresh_token: `refresh-${token}`,
  user: { id },
});
const response = (session: Session | null): AuthResponse => ({ data: { session }, error: null });
// Drain promise continuations without sleeping; provider timers are controlled separately.
const flush = () => new Promise<void>(resolve => setImmediate(resolve));

function harness(saved: Session | null = null) {
  const hydration = deferred<void>();
  const nativeRead = deferred<Session | null>();
  const restore = deferred<AuthResponse>();
  const clientRead = deferred<AuthResponse>();
  const passwordResult = deferred<AuthResponse>();
  const signupResult = deferred<AuthResponse>();
  const roles: Array<{ userId: string } & ReturnType<typeof deferred<RolesResponse>>> = [];
  const writes: Array<Session | null> = [];
  const restoreCalls: Array<{ access_token: string; refresh_token: string }> = [];
  const timers = new Map<number, () => void>();
  const states: unknown[] = [];
  let cursor = 0;
  let stateWrites = 0;
  let timerId = 0;
  let effect: (() => () => void) | undefined;
  let listener!: (event: string, session: Session | null) => unknown;
  let subscriptions = 0;
  let unsubscribes = 0;
  let nativeReads = 0;
  let clientReads = 0;
  let ready = 0;
  let nativeSession = saved;
  let localSession = saved;

  const react = {
    createContext: () => ({ Provider: 'AuthProvider' }),
    useState: (initial: unknown) => {
      const index = cursor++;
      if (!(index in states)) states[index] = initial;
      return [states[index], (value: unknown) => { stateWrites++; states[index] = value; }];
    },
    useEffect: (callback: () => () => void) => { effect ??= callback; },
  };
  const auth = {
    onAuthStateChange: (callback: typeof listener) => {
      subscriptions++;
      listener = callback;
      // Exercise even a synchronous INITIAL_SESSION, before registration returns.
      assert.equal(callback('INITIAL_SESSION', null), undefined);
      return { data: { subscription: { unsubscribe: () => { unsubscribes++; } } } };
    },
    setSession: (tokens: (typeof restoreCalls)[number]) => {
      restoreCalls.push(tokens);
      return restore.promise;
    },
    getSession: () => { clientReads++; return clientRead.promise; },
    signInWithPassword: () => passwordResult.promise,
    signUp: () => signupResult.promise,
  };
  const native = {
    hydrateSessionFromNativeStorage: async () => {
      // Model a Preferences snapshot that finishes hydrating after a logout/login.
      await hydration.promise;
      localSession = saved;
    },
    getSessionFromNativeStorage: () => { nativeReads++; return nativeRead.promise; },
    syncSessionToNativeStorage: (session: Session | null) => {
      writes.push(session);
      nativeSession = session;
      localSession = session;
      return Promise.resolve();
    },
    markAuthBootstrapReady: () => { ready++; },
  };
  const exported: { AuthProvider?: (props: { children: null }) => { props: { value: AuthView } } } = {};
  runInNewContext(compiled, {
    exports: exported,
    require: (id: string) => {
      if (id === 'react') return react;
      if (id === 'react/jsx-runtime') return { jsx: (_type: unknown, props: unknown) => ({ props }) };
      if (id === '@/lib/capacitorSession') return native;
      if (id === '@/integrations/supabase/client') return {
        supabase: {
          auth,
          from: (table: string) => {
            assert.equal(table, 'user_roles');
            return { select: (column: string) => {
              assert.equal(column, 'role');
              return { eq: (key: string, userId: string) => {
                assert.equal(key, 'user_id');
                const request = { userId, ...deferred<RolesResponse>() };
                roles.push(request);
                return request.promise;
              } };
            } };
          },
        },
      };
      throw new Error(`Unexpected import: ${id}`);
    },
    setTimeout: (callback: () => void) => { timers.set(++timerId, callback); return timerId; },
    clearTimeout: (id: number) => { timers.delete(id); },
    window: { location: { origin: 'https://auth.test' } },
  });
  const view = () => {
    cursor = 0;
    return exported.AuthProvider!({ children: null }).props.value;
  };
  view();
  const cleanup = effect!();
  return {
    hydration, nativeRead, restore, clientRead, passwordResult, signupResult,
    roles, writes, restoreCalls, view, cleanup,
    emit: (event: string, session: Session | null) => {
      // Supabase saves sessions before notifying subscribers.
      if (event !== 'INITIAL_SESSION') localSession = session;
      assert.equal(listener(event, session), undefined, 'auth callback must remain synchronous');
    },
    runTimers: () => {
      const callbacks = [...timers.values()];
      timers.clear();
      callbacks.forEach(callback => callback());
    },
    get ready() { return ready; },
    get nativeSession() { return nativeSession; },
    get localSession() { return localSession; },
    get subscriptions() { return subscriptions; },
    get unsubscribes() { return unsubscribes; },
    get nativeReads() { return nativeReads; },
    get clientReads() { return clientReads; },
    get stateWrites() { return stateWrites; },
    get timerCount() { return timers.size; },
  };
}

type Harness = ReturnType<typeof harness>;
async function reachNativeRead(h: Harness) {
  h.hydration.resolve();
  await flush();
  assert.equal(h.nativeReads, 1);
}
async function reachRestore(h: Harness, saved: Session) {
  await reachNativeRead(h);
  h.nativeRead.resolve(saved);
  await flush();
  assert.equal(h.restoreCalls.length, 1);
}
async function reachClientRead(h: Harness) {
  await reachNativeRead(h);
  h.nativeRead.resolve(null);
  await flush();
  assert.equal(h.clientReads, 1);
}
async function restoreSession(h: Harness, saved: Session) {
  await reachRestore(h, saved);
  h.emit('SIGNED_IN', saved);
  h.restore.resolve(response(saved));
  await flush();
}
function assertSignedOut(h: Harness) {
  assert.equal(h.view().user, null);
  assert.equal(h.view().session, null);
  assert.equal(h.view().isAdmin, false);
  assert.equal(h.view().isModerator, false);
}

test('INITIAL_SESSION null preserves Preferences; restored guest waits for its roles', async () => {
  const saved = { ...sessionFor('guest'), user: { id: 'guest', is_anonymous: true } };
  const refreshed = { ...saved, access_token: 'refreshed-access', refresh_token: 'refreshed-refresh' };
  const h = harness(saved);
  assert.equal(h.subscriptions, 1);
  h.emit('INITIAL_SESSION', null);
  assert.deepEqual(h.writes, []);
  assert.equal(h.nativeSession, saved);
  assert.equal(h.ready, 0);
  assert.equal(h.view().isLoading, true);

  await reachNativeRead(h);
  h.emit('INITIAL_SESSION', null);
  assert.equal(h.nativeSession, saved);
  assert.equal(h.ready, 0);
  h.nativeRead.resolve(h.nativeSession);
  await flush();
  assert.equal(h.restoreCalls[0].access_token, saved.access_token);
  assert.equal(h.restoreCalls[0].refresh_token, saved.refresh_token);
  h.emit('TOKEN_REFRESHED', refreshed);
  assert.equal(h.ready, 0);
  h.restore.resolve(response(refreshed));
  await flush();
  assert.equal(h.view().user?.id, 'guest');
  assert.equal(h.view().user?.is_anonymous, true);
  assert.equal(h.nativeSession, refreshed);
  assert.equal(h.view().isLoading, true);
  assert.equal(h.ready, 0);
  assert.equal(h.roles.length, 0, 'roles query must be deferred outside the auth lock');
  h.runTimers();
  assert.equal(h.roles[0].userId, 'guest');
  h.roles[0].resolve({ data: [] });
  await flush();
  assert.equal(h.ready, 1);
  assert.equal(h.view().isLoading, false);
  assert.ok(h.writes.every(session => session === refreshed));
  h.emit('INITIAL_SESSION', null);
  assert.equal(h.view().session, refreshed, 'a delayed initial snapshot is not a logout');
  h.cleanup();
});

test('empty Preferences/client complete bootstrap only after the authoritative read', async () => {
  const h = harness();
  await reachClientRead(h);
  h.emit('INITIAL_SESSION', null);
  assert.deepEqual(h.writes, []);
  assert.equal(h.ready, 0);
  assert.equal(h.view().isLoading, true);
  h.clientRead.resolve(response(null));
  await flush();
  assertSignedOut(h);
  assert.equal(h.ready, 1);
  assert.equal(h.view().isLoading, false);
  assert.deepEqual(h.writes, [null]);
  h.cleanup();
});

for (const phase of ['hydration', 'native read'] as const) {
  test(`SIGNED_OUT during ${phase} cancels restoration and preserves the real logout`, async () => {
    const saved = sessionFor('old');
    const h = harness(saved);
    if (phase === 'native read') await reachNativeRead(h);
    h.emit('SIGNED_OUT', null);
    assertSignedOut(h);
    assert.deepEqual(h.writes, [null]);
    assert.equal(h.ready, 0);
    assert.equal(h.view().isLoading, true);
    if (phase === 'hydration') h.hydration.resolve();
    else h.nativeRead.resolve(saved);
    await flush();
    assert.equal(h.restoreCalls.length, 0);
    assert.equal(h.clientReads, 0);
    assert.equal(h.nativeSession, null);
    assert.equal(h.localSession, null, 'late hydration must not restore the old local snapshot');
    assert.equal(h.ready, 1);
    assert.equal(h.view().isLoading, false);
    h.cleanup();
  });
}

for (const phase of ['hydration', 'native read', 'client read'] as const) {
  test(`login during ${phase} wins over old snapshots and bootstrap waits for current roles`, async () => {
    const old = sessionFor('old');
    const current = sessionFor('current');
    const h = harness(old);
    if (phase === 'native read') await reachNativeRead(h);
    if (phase === 'client read') await reachClientRead(h);
    h.emit('SIGNED_OUT', null);
    h.emit('SIGNED_IN', current);
    h.runTimers();
    assert.equal(h.roles[0].userId, 'current');
    if (phase === 'hydration') {
      // Even already-resolved current roles cannot finish bootstrap during hydration.
      h.roles[0].resolve({ data: [{ role: 'admin' }] });
      await flush();
      assert.equal(h.ready, 0);
      assert.equal(h.view().isLoading, true);
      h.hydration.resolve();
    } else if (phase === 'native read') h.nativeRead.resolve(old);
    else h.clientRead.resolve(response(old));
    await flush();
    assert.equal(h.view().session, current);
    assert.equal(h.nativeSession, current);
    assert.equal(h.localSession, current);
    assert.equal(h.restoreCalls.length, 0);
    if (phase !== 'hydration') {
      assert.equal(h.ready, 0);
      assert.equal(h.view().isLoading, true);
      h.roles[0].resolve({ data: [{ role: 'admin' }] });
      await flush();
    }
    assert.equal(h.ready, 1);
    assert.equal(h.view().isLoading, false);
    assert.equal(h.view().isAdmin, true);
    assert.equal(h.view().isModerator, true);
    h.cleanup();
  });
}

for (const login of [false, true]) {
  test(`logout${login ? '/login' : ''} during setSession outranks its late restoration event`, async () => {
    const old = sessionFor('old');
    const restored = sessionFor('old', 'refreshed-old');
    const current = sessionFor('current');
    const h = harness(old);
    await reachRestore(h, old);
    h.emit('SIGNED_OUT', null);
    assertSignedOut(h);
    assert.equal(h.nativeSession, null);
    assert.equal(h.ready, 0);
    if (login) h.emit('SIGNED_IN', current);
    h.emit('TOKEN_REFRESHED', restored);
    assertSignedOut(h);
    h.restore.resolve(response(restored));
    await flush();
    assert.equal(h.view().session, login ? current : null);
    assert.equal(h.nativeSession, login ? current : null);
    assert.equal(h.localSession, login ? current : null);
    assert.ok(h.writes.every(session => session !== old && session !== restored));
    if (login) {
      assert.equal(h.ready, 0);
      h.runTimers();
      assert.equal(h.roles.length, 1);
      assert.equal(h.roles[0].userId, 'current');
      h.roles[0].resolve({ data: [{ role: 'moderator' }] });
      await flush();
      assert.equal(h.view().isModerator, true);
      assert.equal(h.view().isAdmin, false);
    } else assertSignedOut(h);
    assert.equal(h.ready, 1);
    assert.equal(h.view().isLoading, false);
    h.cleanup();
  });
}

test('roles from the previous account cannot release bootstrap while current roles are pending', async () => {
  const saved = sessionFor('old');
  const current = sessionFor('current');
  const h = harness(saved);
  await restoreSession(h, saved);
  h.runTimers();
  h.emit('SIGNED_IN', current);
  h.runTimers();
  h.roles[0].resolve({ data: [{ role: 'admin' }] });
  await flush();
  assert.equal(h.view().session, current);
  assert.equal(h.view().isAdmin, false);
  assert.equal(h.view().isModerator, false);
  assert.equal(h.view().isLoading, true);
  assert.equal(h.ready, 0);
  h.roles[1].resolve({ data: [{ role: 'moderator' }] });
  await flush();
  assert.equal(h.view().isAdmin, false);
  assert.equal(h.view().isModerator, true);
  assert.equal(h.view().isLoading, false);
  assert.equal(h.ready, 1);
  h.cleanup();
});

test('refreshing the same identity keeps its resolved roles while rechecking them', async () => {
  const saved = sessionFor('admin');
  const h = harness(saved);
  await restoreSession(h, saved);
  h.runTimers();
  h.roles[0].resolve({ data: [{ role: 'admin' }] });
  await flush();
  h.emit('TOKEN_REFRESHED', sessionFor('admin', 'refreshed'));
  assert.equal(h.view().isAdmin, true);
  assert.equal(h.view().isModerator, true);
  h.runTimers();
  h.roles[1].resolve({ data: [] });
  await flush();
  assert.equal(h.view().isAdmin, false);
  assert.equal(h.view().isModerator, false);
  assert.equal(h.ready, 1);
  h.cleanup();
});

test('late admin roles cannot re-enable flags after logout or complete bootstrap again', async () => {
  const saved = sessionFor('admin');
  const h = harness(saved);
  await restoreSession(h, saved);
  h.runTimers();
  h.emit('SIGNED_OUT', null);
  assertSignedOut(h);
  assert.equal(h.ready, 1);
  h.roles[0].resolve({ data: [{ role: 'admin' }] });
  await flush();
  assertSignedOut(h);
  assert.equal(h.ready, 1);
  h.cleanup();
});

for (const outcome of ['resolve', 'reject'] as const) {
  test(`obsolete roles ${outcome} cannot override a newer login of the same account`, async () => {
    const saved = sessionFor('account');
    const h = harness(saved);
    await restoreSession(h, saved);
    h.runTimers();
    h.emit('SIGNED_OUT', null);
    h.emit('SIGNED_IN', sessionFor('account', 'new-login'));
    h.runTimers();
    h.roles[1].resolve({ data: [{ role: 'admin' }] });
    await flush();
    if (outcome === 'resolve') h.roles[0].resolve({ data: [] });
    else h.roles[0].reject(new Error('obsolete roles failure'));
    await flush();
    assert.equal(h.view().isAdmin, true);
    assert.equal(h.view().isModerator, true);
    assert.equal(h.ready, 1);
    h.cleanup();
  });
}

for (const phase of ['hydration', 'native read', 'restore', 'client read', 'roles timer', 'roles request'] as const) {
  test(`cleanup during ${phase} unsubscribes synchronously and blocks late work`, async () => {
    const saved = sessionFor('old');
    const h = harness(saved);
    if (phase === 'native read') await reachNativeRead(h);
    if (phase === 'restore') await reachRestore(h, saved);
    if (phase === 'client read') await reachClientRead(h);
    if (phase.startsWith('roles')) await restoreSession(h, saved);
    if (phase === 'roles request') h.runTimers();
    assert.equal(h.subscriptions, 1);
    h.cleanup();
    assert.equal(h.unsubscribes, 1);
    assert.equal(h.timerCount, 0);
    const stateWrites = h.stateWrites;
    const writeCount = h.writes.length;
    h.emit('SIGNED_IN', saved);
    h.hydration.resolve();
    h.nativeRead.resolve(saved);
    h.restore.resolve(response(saved));
    h.clientRead.resolve(response(saved));
    h.roles.forEach(request => request.resolve({ data: [{ role: 'admin' }] }));
    h.runTimers();
    await flush();
    assert.equal(h.stateWrites, stateWrites);
    assert.equal(h.writes.length, writeCount);
    assert.equal(h.ready, 0, 'an unmounted provider must not release the global bootstrap');
    assert.equal(h.view().isLoading, true);
    assert.equal(h.unsubscribes, 1);
  });
}

for (const method of ['signIn', 'signUp'] as const) {
  test(`${method} returned session cannot republish a user after SIGNED_OUT`, async () => {
    const h = harness();
    await reachClientRead(h);
    h.clientRead.resolve(response(null));
    await flush();
    const saved = sessionFor('old');
    const pending = h.view()[method]('player@example.test', 'test-password');
    h.emit('SIGNED_IN', saved);
    h.runTimers();
    h.emit('SIGNED_OUT', null);
    if (method === 'signIn') h.passwordResult.resolve(response(saved));
    else h.signupResult.resolve(response(saved));
    await pending;
    h.roles[0].resolve({ data: [{ role: 'admin' }] });
    await flush();
    assertSignedOut(h);
    assert.equal(h.nativeSession, null);
    assert.equal(h.ready, 1);
    h.cleanup();
  });
}
