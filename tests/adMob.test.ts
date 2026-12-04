import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

test('failed native ad initialization releases loading and never grants a reward', async () => {
  const updates: unknown[] = [];
  let initializations = 0;
  let stateIndex = 0;
  const exports: Record<string, any> = {};
  const dependencies: Record<string, unknown> = {
    react: {
      useState: (initial: unknown) => { const index = stateIndex++; return [initial, (value: unknown) => { if (index === 0) updates.push(value); }]; },
      useCallback: (fn: unknown) => fn, useEffect() {}, useRef: (current: unknown) => ({ current }),
    },
    '@capacitor/core': { Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' } },
    '@capacitor-community/admob': {
      AdMob: { requestConsentInfo: async () => ({}), initialize: async () => { initializations++; throw new Error('SDK unavailable'); } },
      AdmobConsentStatus: { REQUIRED: 'required' }, MaxAdContentRating: { General: 'G' }, RewardAdPluginEvents: {},
    },
    '@/contexts/AuthContext': { useAuth: () => ({ isAdmin: false }) },
  };
  const source = readFileSync(new URL('../src/hooks/useAdMob.ts', import.meta.url), 'utf8').replaceAll('import.meta.env.DEV', 'false');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(compiled, { exports, require: (id: string) => { assert.ok(id in dependencies, id); return dependencies[id]; }, console: { warn() {}, error() {} } });
  const hook = exports.useAdMob();
  assert.equal(await hook.showRewardedAd(), false);
  assert.deepEqual(updates, [true, false]);
  assert.equal(await hook.showRewardedAd(), false);
  assert.equal(initializations, 2);
});

function loadAdMobHook({ platform = 'ios', impl }: { platform?: 'ios' | 'android'; impl: Record<string, any> }) {
  const listeners = new Map<string, Array<(payload?: any) => void>>();
  const refs: Array<{ current: unknown }> = [];
  const exports: Record<string, any> = {};
  const AdMob = {
    requestConsentInfo: async () => ({ isConsentFormAvailable: false, status: 'notRequired' }),
    showConsentForm: async () => ({}),
    requestTrackingAuthorization: async () => ({}),
    initialize: async () => ({}),
    addListener: async (event: string, cb: (payload?: any) => void) => {
      const list = listeners.get(event) ?? [];
      list.push(cb);
      listeners.set(event, list);
      return {
        remove: async () => {
          const current = listeners.get(event) ?? [];
          listeners.set(event, current.filter(fn => fn !== cb));
        },
      };
    },
    ...impl,
  };
  const dependencies: Record<string, unknown> = {
    react: {
      useState: (initial: unknown) => [initial, () => {}],
      useCallback: (fn: unknown) => fn,
      useEffect: () => {},
      useRef: (current: unknown) => {
        const r = { current };
        refs.push(r);
        return r;
      },
    },
    '@capacitor/core': { Capacitor: { isNativePlatform: () => true, getPlatform: () => platform } },
    '@capacitor-community/admob': {
      AdMob,
      AdmobConsentStatus: { REQUIRED: 'required' },
      MaxAdContentRating: { General: 'G' },
      RewardAdPluginEvents: {
        Showed: 'onRewardedVideoAdShowed',
        Rewarded: 'onRewardedVideoAdReward',
        Dismissed: 'onRewardedVideoAdDismissed',
        FailedToLoad: 'onRewardedVideoAdFailedToLoad',
        FailedToShow: 'onRewardedVideoAdFailedToShow',
      },
    },
  };
  const source = readFileSync(new URL('../src/hooks/useAdMob.ts', import.meta.url), 'utf8').replaceAll('import.meta.env.DEV', 'false');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(compiled, {
    exports,
    require: (id: string) => {
      assert.ok(id in dependencies, id);
      return dependencies[id];
    },
    setTimeout,
    clearTimeout,
    console: { log() {}, warn() {}, error() {} },
  });
  const emit = (event: string, payload?: any) => {
    for (const cb of [...(listeners.get(event) ?? [])]) cb(payload);
  };
  return { hook: exports.useAdMob(), emit };
}

test('iOS rewarded ad waits for Dismissed after Rewarded before granting reward', async () => {
  let prepares = 0;
  let shows = 0;
  const h = loadAdMobHook({
    platform: 'ios',
    impl: {
      prepareRewardVideoAd: async () => { prepares++; return { adUnitId: 'ios' }; },
      showRewardVideoAd: () => new Promise((resolve) => {
        shows++;
        h.emit('onRewardedVideoAdShowed');
        setTimeout(() => {
          h.emit('onRewardedVideoAdReward', { type: 'coins', amount: 1 });
          resolve({ type: 'coins', amount: 1 });
        }, 15);
      }),
    },
  });

  let settled = false;
  const promise = h.hook.showRewardedAd().then((res: boolean) => { settled = true; return res; });
  await new Promise(r => setTimeout(r, 40));
  assert.equal(settled, false, 'must wait for Dismissed while ad is still on screen');
  h.emit('onRewardedVideoAdDismissed');
  assert.equal(await promise, true);
  assert.equal(prepares >= 1, true);
  assert.equal(shows, 1);
});

test('iOS rewarded ad grants reward when Dismissed arrives slightly before Rewarded', async () => {
  const h = loadAdMobHook({
    platform: 'ios',
    impl: {
      prepareRewardVideoAd: async () => ({ adUnitId: 'ios' }),
      showRewardVideoAd: async () => {
        h.emit('onRewardedVideoAdShowed');
        h.emit('onRewardedVideoAdDismissed');
        await new Promise(r => setTimeout(r, 30));
        h.emit('onRewardedVideoAdReward', { type: 'coins', amount: 1 });
        return { type: 'coins', amount: 1 };
      },
    },
  });

  assert.equal(await h.hook.showRewardedAd(), true);
});

test('iOS expired ad retries prepareRewardVideoAd once when show fails before Showed', async () => {
  let prepares = 0;
  let shows = 0;
  const h = loadAdMobHook({
    platform: 'ios',
    impl: {
      prepareRewardVideoAd: async () => { prepares++; return { adUnitId: 'ios' }; },
      showRewardVideoAd: async () => {
        shows++;
        if (shows === 1) {
          throw new Error('Reward Video is Not Ready Yet');
        }
        h.emit('onRewardedVideoAdShowed');
        h.emit('onRewardedVideoAdReward', { type: 'coins', amount: 1 });
        h.emit('onRewardedVideoAdDismissed');
        return { type: 'coins', amount: 1 };
      },
    },
  });

  assert.equal(await h.hook.showRewardedAd(), true);
  assert.equal(shows, 2);
  assert.equal(prepares >= 2, true);
});
