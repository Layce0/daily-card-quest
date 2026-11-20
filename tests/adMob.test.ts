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
