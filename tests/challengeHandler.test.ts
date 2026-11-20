import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { z } from 'zod';
import * as catalog from '../supabase/functions/_shared/challenge/catalog.ts';
import * as rules from '../supabase/functions/_shared/challenge/rules.ts';
import * as probabilities from '../supabase/functions/_shared/challenge/probabilities.ts';
import * as boosts from '../supabase/functions/_shared/challenge/boosts.ts';
import * as jokers from '../supabase/functions/_shared/challenge/jokers.ts';
import * as prices from '../supabase/functions/_shared/challenge/prices.ts';

type Row = Record<string, any>;
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const userId = uuid(100);
const requestId = uuid(101);
const runId = uuid(102);
const initialCoins = 10_000_000_000;
const startCycle = catalog.getCycleId(Date.UTC(2026, 10, 13));
const compiled = ts.transpileModule(
  readFileSync(new URL('../supabase/functions/challenge/index.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText;

function market(itemId: string, halloween = false) {
  for (let cycleId = startCycle; cycleId < startCycle + 5000; cycleId++) {
    const item = catalog.getCycleMarketItems(cycleId, halloween).find(item => item.id === itemId);
    if (item) return { item, cycleId };
  }
  throw new Error(`No market cycle found for ${itemId}`);
}

function card(n: number, rarity: string, booster_id: string | null = null, release_date = '2000-01-01') {
  return { id: uuid(n), rarity, booster_id, release_date };
}

// Execute the actual deployed handler and shared helpers. Only the Deno host,
// authentication, database transport and clock are replaced; no network is used.
function harness(cycleId = startCycle) {
  const clock = { now: cycleId * catalog.MARKET_CYCLE_DURATION_MS + 1000 };
  const tables: Record<string, Row[]> = {
    events: [],
    boosters: [
      { id: 'event', name: 'Noël', is_active: true, rarity_colors: {} },
      { id: 'inactive', name: 'Halloween passé', is_active: false, rarity_colors: {} },
      { id: 'ordinary', name: 'Collection spéciale', is_active: true, rarity_colors: {} },
      { id: 'other-event', name: 'Halloween', is_active: true, rarity_colors: {} },
    ],
    app_config: [],
    cards: [
      card(1, 'common'), card(2, 'common'),
      card(3, 'rare'), card(4, 'rare'), card(5, 'rare'),
      card(6, 'epic'), card(7, 'epic'), card(8, 'legendary'), card(9, 'legendary'),
      card(10, 'rare', null, '2099-01-01'),
      card(11, 'rare', 'event'), card(12, 'legendary', 'event'),
      card(13, 'epic', 'event', '2099-01-01'),
      card(14, 'rare', 'inactive'), card(15, 'rare', 'ordinary'), card(16, 'rare', 'other-event'),
    ],
    challenge_market_prices: [],
    challenge_wallets: [{ user_id: userId, coins: initialCoins }],
    challenge_purchases: [],
    challenge_inventory: [],
    challenge_runs: [],
    challenge_requests: [],
    profiles: [{ id: userId, last_daily_card_at: null }],
    pack_probability_tables: [],
  };
  const reads: string[] = [];
  const commits: Row[] = [];
  const errors: unknown[] = [];
  const db = {
    from(table: string) {
      assert.ok(Object.hasOwn(tables, table), `Unexpected table: ${table}`);
      let columns = '*';
      let single = false;
      let ordering: { column: string; ascending: boolean } | undefined;
      const filters: ((row: Row) => boolean)[] = [];
      const query = {
        select(value: string) { columns = value; return query; },
        eq(key: string, value: unknown) { filters.push(row => row[key] === value); return query; },
        lte(key: string, value: any) { filters.push(row => row[key] != null && row[key] <= value); return query; },
        gt(key: string, value: any) { filters.push(row => row[key] != null && row[key] > value); return query; },
        order(column: string, options: { ascending: boolean }) { ordering = { column, ...options }; return query; },
        maybeSingle() { single = true; return query; },
        then(resolve: (value: { data: any; error: null }) => unknown, reject?: (error: unknown) => unknown) {
          return Promise.resolve().then(() => {
            reads.push(`${table}:${columns}`);
            let rows = tables[table].filter(row => filters.every(filter => filter(row)));
            if (ordering) {
              const { column, ascending } = ordering;
              rows = rows.sort((a, b) => (a[column] === b[column] ? 0 : a[column] > b[column] ? 1 : -1) * (ascending ? 1 : -1));
            }
            if (single) assert.ok(rows.length <= 1, `Multiple rows in ${table}`);
            if (columns !== '*') rows = rows.map(row => Object.fromEntries(columns.split(',').map(key => [key, row[key]])));
            return { data: structuredClone(single ? rows[0] ?? null : rows), error: null };
          }).then(resolve, reject);
        },
      };
      return query;
    },
    async rpc(name: string, input: Row) {
      assert.equal(name, 'challenge_commit_v2');
      const args = JSON.parse(JSON.stringify(input));
      commits.push(args);
      assert.equal(args._user_id, userId);
      const wallet = tables.challenge_wallets[0];
      wallet.coins += args._delivery.coins - (args._action === 'buy' ? args._input.price : 0);
      const inventory = args._delivery.inventory.map((entry: Row, index: number) => ({
        ...entry, id: uuid(200 + index), user_id: userId, created_at: new Date(clock.now).toISOString(),
      }));
      tables.challenge_inventory.push(...inventory);
      if (args._action === 'buy') tables.challenge_purchases.push({ user_id: userId, item_id: args._input.itemId, cycle_id: args._input.cycleId });
      const run = tables.challenge_runs.find(row => row.id === args._input.runId);
      if (run) {
        if (args._action === 'cashout') run.status = 'cashed';
        else if (args._input.win) {
          run.streak++;
          run.current_card_id = run.next_card_id;
          run.status = run.streak === rules.CHALLENGE_MAX_STREAK ? 'won' : 'active';
        } else run.status = 'lost';
      }
      const receipt = structuredClone({ ...args._public, coins: wallet.coins, run: run ?? null, inventory, cards: args._delivery.cards });
      tables.challenge_requests.push({ user_id: userId, request_id: args._request_id, response: receipt });
      return { data: receipt, error: null };
    },
  };
  const modules: Record<string, unknown> = {
    'npm:zod@4': { z },
    'npm:@supabase/supabase-js@2': {
      createClient(url: string, key: string, options?: Row) {
        assert.equal(url, 'https://challenge.invalid');
        if (key === 'anon') {
          assert.equal(options?.global.headers.Authorization, 'Bearer test-token');
          return { auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) } };
        }
        assert.equal(key, 'service');
        return db;
      },
    },
    '../_shared/challenge/catalog.ts': catalog,
    '../_shared/challenge/rules.ts': rules,
    '../_shared/challenge/probabilities.ts': probabilities,
    '../_shared/challenge/boosts.ts': boosts,
    '../_shared/challenge/jokers.ts': jokers,
    '../_shared/challenge/prices.ts': prices,
  };
  let handler: ((request: Request) => Promise<Response>) | undefined;
  const env: Record<string, string> = { SUPABASE_URL: 'https://challenge.invalid', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'service' };
  new Function('require', 'exports', 'Deno', 'Date', 'console', compiled)(
    (name: string) => { assert.ok(Object.hasOwn(modules, name), `Unexpected import: ${name}`); return modules[name]; },
    {},
    { env: { get: (key: string) => env[key] }, serve: (fn: typeof handler) => { handler = fn; } },
    class extends Date { static now() { return clock.now; } },
    { error: (...args: unknown[]) => errors.push(args) },
  );
  assert.ok(handler, 'Deno.serve must register the handler');
  return {
    tables, clock, reads, commits,
    async request(body: Row) {
      const response = await handler!(new Request('https://challenge.invalid', {
        method: 'POST', headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      }));
      assert.deepEqual(errors, [], 'The handler must not hide a mock or runtime failure');
      return { status: response.status, body: await response.json() };
    },
  };
}

function buy(item: catalog.ShopCatalogItem, cycleId: number, selectedCardIds: string[] = []) {
  return { action: 'buy', requestId, itemId: item.id, cycleId, expectedPrice: item.price, selectedCardIds };
}

for (const [itemId, selected] of [
  ['joker_rare', [5]], ['joker_epic', [7]], ['joker_legendary', [9]],
  ['joker_rare_x2', [5, 4]], ['joker_epic_x2', [7, 7]], ['relic_full_pantheon', [7, 9]],
] as const) {
  test(`handler resolves ${itemId} by selection index, including the end of each pool`, async () => {
    const { item, cycleId } = market(itemId);
    const h = harness(cycleId);
    const selectedCardIds = selected.map(uuid);
    const result = await h.request(buy(item, cycleId, selectedCardIds));
    assert.equal(result.status, 200);
    assert.equal(h.commits.length, 1);
    assert.deepEqual(h.commits[0]._delivery.cards.map((card: Row) => card.id), selectedCardIds);
    assert.deepEqual(result.body.cards.map((card: Row) => card.id), selectedCardIds);
    assert.equal(h.commits[0]._input.price, item.price);
    assert.equal(h.commits[0]._delivery.coins, 0);
  });
}

test('handler rejects missing, extra, wrong-rarity, unpublished and out-of-pool joker choices before commit', async () => {
  const { item, cycleId } = market('joker_rare_x2');
  const h = harness(cycleId);
  for (const selected of [[], [5], [5, 4, 3], [5, 7], [5, 10], [5, 11], [5, 999]]) {
    const result = await h.request(buy(item, cycleId, selected.map(uuid)));
    assert.equal(result.status, 400, `Selection ${selected}`);
  }
  assert.equal(h.commits.length, 0);
});

test('handler charges an authoritative zero override instead of the catalog price', async () => {
  const { item, cycleId } = market('joker_rare');
  const h = harness(cycleId);
  h.tables.challenge_market_prices = [{ item_id: item.id, price: 0 }];
  const result = await h.request({ ...buy(item, cycleId, [uuid(5)]), expectedPrice: 0 });
  assert.equal(result.status, 200);
  assert.equal(h.commits[0]._input.price, 0);
  assert.equal(result.body.coins, initialCoins);
  assert.deepEqual(result.body.marketPrices, { [item.id]: 0 });
});

test('handler rejects missing or changed quotes with 409, then accepts the refreshed price', async () => {
  const { item, cycleId } = market('potion_luck_10');
  const h = harness(cycleId);
  h.tables.challenge_market_prices = [{ item_id: item.id, price: 123 }];
  for (const expectedPrice of [undefined, item.price]) {
    const result = await h.request({ ...buy(item, cycleId), expectedPrice });
    assert.equal(result.status, 409);
    assert.match(result.body.error, /^Le prix a changé/);
    assert.equal(h.commits.length, 0);
    assert.equal(h.tables.challenge_wallets[0].coins, initialCoins);
  }
  const result = await h.request({ ...buy(item, cycleId), expectedPrice: 123 });
  assert.equal(result.status, 200);
  assert.equal(h.commits[0]._input.price, 123);
  assert.equal(result.body.coins, initialCoins - 123);
  assert.equal(result.body.inventory.length, 1, 'Only a purchase delivers the potion');
});

test('handler validates integer quotes through MAX_MARKET_PRICE without coercion', async () => {
  const { item, cycleId } = market('potion_luck_10');
  const h = harness(cycleId);
  for (const expectedPrice of [-1, 0.5, prices.MAX_MARKET_PRICE + 1, '0', null]) {
    const result = await h.request({ ...buy(item, cycleId), expectedPrice });
    assert.equal(result.status, 400);
  }
  assert.equal(h.commits.length, 0);
  h.tables.challenge_market_prices = [{ item_id: item.id, price: prices.MAX_MARKET_PRICE }];
  const result = await h.request({ ...buy(item, cycleId), expectedPrice: prices.MAX_MARKET_PRICE });
  assert.equal(result.status, 200);
  assert.equal(h.commits[0]._input.price, prices.MAX_MARKET_PRICE);
});

test('receipt replay precedes cycle and quote checks, preserves delivery, and hydrates state once', async () => {
  const { item, cycleId } = market('potion_luck_10');
  const h = harness(cycleId);
  const original = buy(item, cycleId);
  const first = await h.request(original);
  assert.equal(first.status, 200);
  assert.equal(h.reads.filter(read => read === 'challenge_wallets:*').length, 1);
  const receipt = structuredClone(h.tables.challenge_requests[0].response);
  h.clock.now += catalog.MARKET_CYCLE_DURATION_MS;
  h.tables.challenge_market_prices = [{ item_id: item.id, price: item.price + 1 }];
  h.tables.challenge_inventory.push({ id: uuid(299), user_id: userId, kind: 'pack', created_at: '2026-01-01' });
  for (const expectedPrice of [item.price, undefined]) {
    h.reads.length = 0;
    const replay = await h.request({ ...original, expectedPrice });
    assert.equal(replay.status, 200);
    assert.equal(replay.body.cycleId, cycleId + 1);
    assert.deepEqual(replay.body.marketPrices, { [item.id]: item.price + 1 });
    assert.deepEqual(replay.body.deliveredIds, first.body.deliveredIds);
    assert.equal(replay.body.inventory.length, 2, 'Snapshot includes later inventory without changing deliveredIds');
    assert.equal(replay.body.coins, first.body.coins);
    for (const read of ['challenge_wallets:*', 'challenge_purchases:item_id', 'challenge_inventory:*', 'challenge_runs:*', 'profiles:last_daily_card_at']) {
      assert.equal(h.reads.filter(value => value === read).length, 1, read);
    }
    assert.equal(h.commits.length, 1);
    assert.deepEqual(h.tables.challenge_requests[0].response, receipt);
  }
  const stale = await h.request({ ...original, requestId: uuid(103) });
  assert.equal(stale.status, 409, 'A new request cannot buy from an expired cycle');
  assert.equal(h.commits.length, 1);
});

for (const mode of ['none', 'replacement', 'fallback'] as const) {
  test(`state exposes published authoritative joker IDs (${mode}) and valid price overrides`, async () => {
    const h = harness();
    if (mode === 'replacement') h.tables.app_config.push({ key: 'event_daily_booster', value: JSON.stringify({ isDailyReplacement: true, boosterId: 'event' }) });
    if (mode === 'fallback') h.tables.events.push({ name: 'Halloween', is_active: true, is_draft: false, start_at: '2000-01-01', end_at: '2099-01-01' });
    h.tables.challenge_market_prices = [
      { item_id: 'joker_rare', price: 0 }, { item_id: 'joker_epic', price: 500 },
      { item_id: 'negative', price: -1 }, { item_id: 'fraction', price: 0.5 },
      { item_id: 'overflow', price: prices.MAX_MARKET_PRICE + 1 },
    ];
    const result = await h.request({ action: 'state' });
    assert.equal(result.status, 200);
    assert.equal(result.body.halloween, mode !== 'none');
    assert.deepEqual(result.body.jokerCardIds, {
      common: [1, 2].map(uuid), rare: [3, 4, 5].map(uuid), epic: [6, 7].map(uuid), legendary: [8, 9].map(uuid),
      event: (mode === 'replacement' ? [11, 12] : mode === 'fallback' ? [16] : []).map(uuid),
    });
    assert.deepEqual(result.body.marketPrices, { joker_rare: 0, joker_epic: 500 });
    assert.equal(h.commits.length, 0);
  });
}

test('event joker purchases use the same eligible pool exposed by state', async () => {
  const { item, cycleId } = market('joker_event_duo', true);
  const h = harness(cycleId);
  h.tables.app_config.push({ key: 'event_daily_booster', value: JSON.stringify({ isDailyReplacement: true, boosterId: 'event' }) });
  const state = await h.request({ action: 'state' });
  const ids = state.body.jokerCardIds.event;
  const invalid = await h.request(buy(item, cycleId, [ids[1], uuid(13)]));
  assert.equal(invalid.status, 400, 'Future event cards cannot be bought');
  assert.equal(h.commits.length, 0);
  const result = await h.request(buy(item, cycleId, [ids[1], ids[0]]));
  assert.equal(result.status, 200);
  assert.deepEqual(result.body.cards.map((card: Row) => card.id), [ids[1], ids[0]]);
});

for (const action of ['guess', 'cashout'] as const) {
  test(`${action === 'guess' ? '20th victory' : 'cashout at 20'} delivers 500000 coins and no cards or inventory`, async () => {
    const h = harness();
    const streak = action === 'guess' ? 19 : 20;
    h.tables.challenge_runs.push({ id: runId, user_id: userId, streak, status: 'active', current_card_id: uuid(1), next_card_id: uuid(5) });
    const body = { action, requestId, runId, streak, guess: 'higher' };
    const result = await h.request(body);
    assert.equal(result.status, 200);
    assert.equal(result.body.coins, initialCoins + 500000);
    assert.equal(result.body.run.streak, 20);
    assert.equal(result.body.run.status, action === 'guess' ? 'won' : 'cashed');
    if (action === 'guess') {
      assert.equal(result.body.win, true);
      assert.equal(result.body.revealedCard.id, uuid(5));
    }
    assert.deepEqual(h.commits[0]._delivery, { coins: 500000, cards: [], inventory: [] });
    assert.deepEqual(result.body.cards, []);
    assert.deepEqual(result.body.inventory, []);
    assert.deepEqual(result.body.deliveredIds, []);
    assert.ok(!h.reads.includes('pack_probability_tables:*'));
    const replay = await h.request(body);
    assert.equal(replay.status, 200);
    assert.equal(replay.body.coins, result.body.coins);
    assert.deepEqual(replay.body.run, result.body.run);
    assert.equal(h.commits.length, 1);
  });
}
