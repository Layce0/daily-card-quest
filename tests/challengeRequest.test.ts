import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function loadHook(responses: Array<{ data?: unknown; error?: unknown }>) {
  const requests: Record<string, unknown>[] = [];
  const invalidations: unknown[] = [];
  const exports: Record<string, any> = {};
  const queryClient = { setQueryData() {}, invalidateQueries(key: unknown) { invalidations.push(key); } };
  const dependencies: Record<string, unknown> = {
    react: { useCallback: (fn: unknown) => fn, useEffect() {}, useMemo: (fn: () => unknown) => fn(), useRef: (current: unknown) => ({ current }), useState: (value: unknown) => [value, () => {}] },
    '@tanstack/react-query': { useQueryClient: () => queryClient, useQuery: () => ({ data: undefined, refetch() {} }) },
    '@/contexts/AuthContext': { useAuth: () => ({ user: { id: 'player' } }) },
    '@/integrations/supabase/client': { supabase: { functions: { invoke: async (_name: string, { body }: { body: Record<string, unknown> }) => { requests.push(body); assert.ok(responses.length, 'unexpected request'); return responses.shift(); } } } },
    '@/lib/minigameShopCatalog': { getCycleMarketItems: () => [], MARKET_CYCLE_DURATION_MS: 300000 },
    '../../supabase/functions/_shared/challenge/prices': { marketItemPrice: () => 0 },
  };
  const source = readFileSync(new URL('../src/hooks/useMinigame.ts', import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(compiled, {
    exports, require: (id: string) => { assert.ok(id in dependencies, id); return dependencies[id]; },
    Response, Error, crypto, localStorage: { setItem() {}, removeItem() {} }, window: { dispatchEvent() {} }, CustomEvent: class {},
  });
  return { hook: exports.useMinigame(), requests, invalidations };
}

const success = () => ({ data: { coins: 5, inventory: [], purchasedSlots: [], run: null, lastDailyCardAt: null } });
const failure = (status: number, message: string) => ({ error: { context: new Response(JSON.stringify({ error: message }), { status }) } });

test('transient server errors retry the same receipt regardless of wording', async () => {
  const { hook, requests } = loadHook([failure(500, 'Impossible de terminer cette action. Réessayez.'), success()]);
  await hook.action({ action: 'open', inventoryId: 'pack' });
  assert.equal(requests.length, 2);
  assert.equal(requests[0].requestId, requests[1].requestId);
});

test('a manual retry retains the request ID after both responses were lost', async () => {
  const { hook, requests } = loadHook([failure(500, 'Server error'), failure(503, 'Unavailable'), success(), success()]);
  const body = { action: 'buy', itemId: 'joker', cycleId: 1, expectedPrice: 10 };
  await assert.rejects(hook.action(body));
  await hook.action(body);
  assert.equal(new Set(requests.slice(0, 3).map(r => r.requestId)).size, 1);
  await hook.action(body);
  assert.notEqual(requests[2].requestId, requests[3].requestId);
});

test('network failures retry but authentication and business errors do not', async () => {
  const network = loadHook([{ error: { message: 'Failed to fetch' } }, success()]);
  await network.hook.action({ action: 'cashout', runId: 'run', streak: 20 });
  assert.equal(network.requests.length, 2);
  for (const status of [400, 401, 403, 409]) {
    const { hook, requests } = loadHook([failure(status, 'Action refusée')]);
    await assert.rejects(hook.action({ action: 'open', inventoryId: 'pack' }), /Action refusée/);
    assert.equal(requests.length, 1);
  }
});

test('price conflicts refresh the state and discard the rejected request ID', async () => {
  const { hook, requests, invalidations } = loadHook([failure(409, 'Le prix a changé. Actualisez.'), success()]);
  const body = { action: 'buy', itemId: 'joker', expectedPrice: 10 };
  await assert.rejects(hook.action(body), /Le prix a changé/);
  assert.ok(invalidations.length);
  await hook.action(body);
  assert.notEqual(requests[0].requestId, requests[1].requestId);
});
