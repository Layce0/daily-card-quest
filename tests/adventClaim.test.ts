import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import * as shared from '../supabase/functions/_shared/advent.ts';

const source = readFileSync(new URL('../supabase/functions/claim-advent/index.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const USER = '00000000-0000-4000-8000-000000000001';
const CARD = '00000000-0000-4000-8000-000000000002';
const LINKED = '00000000-0000-4000-8000-000000000003';
const clone = (value: any) => JSON.parse(JSON.stringify(value));

function harness(options: any = {}) {
  const date = options.date ?? '2026-12-01T12:00:00.000Z';
  const calls: any[] = [];
  const claims = new Map<number, any>();
  const delivered: any[] = [];
  if (options.existing) claims.set(Number(date.slice(8, 10)), options.existing);
  const tables: Record<string, any> = {
    boosters: options.noBooster ? [] : [{ id: shared.CHRISTMAS_BOOSTER_ID, rarity_colors: { Noël: '#123456', __icon_Noël: 'custom-icon' }, card_back_url: 'https://example.test/noel-back.png' }],
    booster_cards: options.noLinks ? [] : [{ booster_id: shared.CHRISTMAS_BOOSTER_ID, card_id: LINKED, rarity: 'epic', custom_rarity: 'Noël', drop_rate: 1 }],
    cards: options.emptyPool ? [] : [
      { id: CARD, booster_id: shared.CHRISTMAS_BOOSTER_ID, title: 'Christmas card', description: 'Real catalog', rarity: 'common', release_date: '2026-12-01', image_url: 'https://example.test/card.png', drop_rate: 1 },
      { id: LINKED, booster_id: null, title: 'Linked card', rarity: 'rare', release_date: '2026-12-01', image_url: 'https://example.test/linked.png' },
      { id: 'future', booster_id: shared.CHRISTMAS_BOOSTER_ID, release_date: '2027-01-01' },
      { id: 'unrelated', booster_id: null, release_date: '2026-01-01' },
    ],
  };
  const db = {
    from(table: string) {
      const filters: any[] = [];
      calls.push(['from', table]);
      let single = false;
      const query: any = {
        select(value: string) { calls.push(['select', table, value]); return query; },
        eq(field: string, value: unknown) { filters.push(['eq', field, value]); calls.push(['eq', table, field, value]); return query; },
        lte(field: string, value: unknown) { filters.push(['lte', field, value]); calls.push(['lte', table, field, value]); return query; },
        or(value: string) { filters.push(['or', value]); calls.push(['or', table, value]); return query; },
        maybeSingle() { single = true; return query; },
        then(resolve: any, reject: any) {
          if (options.readError === table) return Promise.resolve({ data: null, error: new Error(`read ${table}`) }).then(resolve, reject);
          let rows = table === 'advent_claims'
            ? (options.staleRead ? [] : [...claims.entries()].map(([day, value]) => ({ user_id: USER, day, ...value })))
            : tables[table];
          assert.ok(rows, `Unexpected table ${table}`);
          for (const [op, field, value] of filters) {
            if (op === 'eq') rows = rows.filter((row: any) => row[field] === value);
            if (op === 'lte') rows = rows.filter((row: any) => row[field] <= value);
            if (op === 'or') rows = rows.filter((row: any) => row.booster_id === shared.CHRISTMAS_BOOSTER_ID || field.includes(row.id));
          }
          return Promise.resolve({ data: single ? rows[0] ?? null : rows, error: null }).then(resolve, reject);
        },
      };
      return query;
    },
    async rpc(name: string, input: any) {
      calls.push(['rpc', name, clone(input)]);
      if (options.rpcError) return { data: null, error: new Error('RPC failed') };
      if (options.nullReceipt) return { data: null, error: null };
      // Model the commit receipt contract only; actual SQL atomicity is not tested here.
      if (claims.has(input._day)) return { data: claims.get(input._day).receipt, error: null };
      const cards = clone(input._cards).map((card: any, index: number) => ({ ...card, user_card_id: `persisted-${index}`, obtained_at: date }));
      delivered.push(...cards);
      const receipt = { success: true, day: input._day, reward: clone(input._reward), cards };
      claims.set(input._day, { receipt, reward: receipt.reward });
      return { data: receipt, error: null };
    },
  };
  let handler: (req: Request) => Promise<Response>;
  class Clock extends Date { constructor(value?: any) { super(value ?? date); } }
  runInNewContext(compiled, {
    exports: {}, Date: Clock, Response, Uint32Array,
    console: { error() {} },
    crypto: { getRandomValues(array: Uint32Array) { array[0] = options.random ?? 0; return array; } },
    Deno: { env: { get: (key: string) => ({ SUPABASE_URL: 'https://example.test', SUPABASE_SERVICE_ROLE_KEY: 'service', SUPABASE_ANON_KEY: 'anon' })[key] }, serve: (fn: any) => { handler = fn; } },
    require(name: string) {
      if (name === '../_shared/advent.ts') return shared;
      assert.equal(name, 'npm:@supabase/supabase-js@2');
      return { createClient: (_url: string, key: string) => key === 'service' ? db : {
        auth: { getUser: async () => ({ data: { user: options.noUser ? null : { id: USER } }, error: options.authError ? new Error('auth') : null }) },
      } };
    },
  });
  return {
    calls, delivered,
    async request(body: any = { day: Number(date.slice(8, 10)) }, headers: any = {}, authorized = true) {
      const response = await handler!(new Request('https://example.test/claim-advent', {
        method: 'POST', headers: { ...(authorized ? { Authorization: 'Bearer test' } : {}), 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body),
      }));
      return { status: response.status, body: await response.json() };
    },
  };
}

test('UTC window includes only December 1–25, including timezone boundaries', () => {
  for (const date of ['2026-11-30T23:59:59Z', '2026-12-26T00:00:00Z', '2027-01-01T00:00:00Z']) assert.equal(shared.getUTCAdventDay(new Date(date)), null);
  assert.equal(shared.getUTCAdventDay(new Date('2026-11-30T23:30:00-01:00')), 1);
  assert.equal(shared.getUTCAdventDay(new Date('2026-12-26T00:30:00+01:00')), 25);
});

test('missing/invalid authentication never reads inventory or calls RPC', async () => {
  for (const options of [{}, { noUser: true }, { authError: true }]) {
    const h = harness(options);
    assert.equal((await h.request({ day: 1 }, {}, Object.keys(options).length > 0)).status, 401);
    assert.deepEqual(h.calls, []);
  }
});

test('future days, out-of-season requests and ALL body/header overrides fail without RPC', async () => {
  const cases = [
    { body: { day: 2 } }, { body: { day: 1, dayOverride: 1 } },
    { body: { day: 25, dayOverride: 25 } }, { body: { day: 1, luck: 100, cardCount: 999 } },
    { body: { day: 1 }, headers: { 'x-advent-day-override': '1' } },
    { body: { day: 25 }, headers: { 'x-advent-day-override': '25' } },
    { date: '2026-11-01T12:00:00Z', body: { day: 1 } },
    { date: '2026-11-01T12:00:00Z', body: { day: 1, dayOverride: 1 } },
    { date: '2026-12-26T12:00:00Z', body: { day: 25 } },
    { body: { day: '1' } }, { body: { day: 0 } }, { body: { day: 1.5 } },
  ];
  for (const entry of cases) {
    const h = harness(entry);
    assert.ok((await h.request(entry.body, entry.headers)).status >= 400);
    assert.deepEqual(h.calls, []);
  }
});

test('all 25 server rewards use the current shared UI amounts and preserve metadata', async () => {
  const counts = [5,5,10,5,7,5,5,5,6,8,10,8,5,6,10,6,8,10,7,12,12,14,15,15,20];
  const lucks = [1,1.2,1,1.2,1.5,1,1.3,1,1.3,1.6,1.2,1.6,1.4,1.4,2,1.5,1.8,2,1.6,2.2,2.4,2.5,2.8,3,3.5];
  for (let day = 1; day <= 25; day++) {
    const h = harness({ date: `2026-12-${String(day).padStart(2, '0')}T12:00:00Z` });
    const result = await h.request();
    assert.equal(result.status, 200);
    assert.deepEqual(result.body.reward, shared.ADVENT_REWARDS[day]);
    assert.equal(result.body.cards.length, counts[day - 1]);
    assert.equal(result.body.reward.pack.luck, lucks[day - 1]);
    assert.equal(result.body.reward.potion, undefined);
    assert.equal(result.body.reward.shields, undefined);
    const rpc = h.calls.find(call => call[0] === 'rpc');
    assert.equal(rpc[1], 'advent_claim_commit');
    assert.equal(rpc[2]._user_id, USER);
    assert.deepEqual(rpc[2]._reward, shared.ADVENT_REWARDS[day]);
  }
  assert.equal(shared.ADVENT_REWARDS[25].badge, 'Père Noël FLIPZ');
  assert.equal(shared.ADVENT_REWARDS[25].avatarFrame, 'noel_gold');
});

for (const day of [1, 25]) test(`gift ${day} returns actual persisted enriched cards, not the pre-commit draw`, async () => {
  const h = harness({ date: `2026-12-${String(day).padStart(2, '0')}T12:00:00Z` });
  const result = await h.request();
  assert.equal(result.status, 200);
  assert.deepEqual(result.body.cards, h.delivered);
  assert.ok(result.body.cards.every((card: any) => card.id === CARD && card.user_card_id && card.custom_rarity_color === '#123456'));
  assert.equal(result.body.cards[0].card_back_url, 'https://example.test/noel-back.png');
  assert.ok(h.calls.some(call => call[0] === 'lte' && call[2] === 'release_date'));
});

test('linked published cards use booster rarity/drop rate and shared luck', async () => {
  const random = Math.floor(0.4 * 0x100000000);
  const first = await harness({ random }).request();
  const last = await harness({ random, date: '2026-12-25T12:00:00Z' }).request();
  assert.equal(first.body.cards[0].id, CARD);
  assert.equal(last.body.cards[0].id, LINKED);
  assert.equal(last.body.cards[0].rarity, 'epic');
  assert.equal(last.body.cards[0].custom_rarity_icon, 'custom-icon');
});

test('no links still restricts the draw to the exact Christmas booster', async () => {
  const h = harness({ noLinks: true });
  const result = await h.request();
  assert.equal(result.status, 200);
  assert.ok(result.body.cards.every((card: any) => card.id === CARD));
});

for (const table of ['advent_claims', 'boosters', 'booster_cards', 'cards']) test(`read failure in ${table} is reported, never committed`, async () => {
  const h = harness({ readError: table });
  const result = await h.request();
  assert.equal(result.status, 500);
  assert.ok(result.body.error);
  assert.ok(!h.calls.some(call => call[0] === 'rpc'));
});

for (const options of [{ noBooster: true }, { emptyPool: true }, { rpcError: true }, { nullReceipt: true }]) test(`unavailable catalog/commit is not a successful claim: ${JSON.stringify(options)}`, async () => {
  const h = harness(options);
  assert.equal((await h.request()).status, 500);
  assert.equal(h.delivered.length, 0);
});

test('receipt replay skips catalog and RPC, delivering no duplicate inventory', async () => {
  const h = harness();
  const first = await h.request();
  const callsBefore = h.calls.length;
  const replay = await h.request();
  assert.deepEqual(replay, first);
  assert.equal(h.delivered.length, 5);
  assert.ok(h.calls.slice(callsBefore).every(call => call[1] === 'advent_claims'));
});

test('stale initial read still returns the receipt supplied by the commit RPC', async () => {
  const h = harness({ staleRead: true });
  const first = await h.request();
  const replay = await h.request();
  assert.deepEqual(replay, first);
  assert.equal(h.calls.filter(call => call[0] === 'rpc').length, 2);
  assert.equal(h.delivered.length, 5); // mock contract, not a live concurrency test
});

test('legacy claims without receipts return alreadyClaimed and no cards or RPC', async () => {
  const h = harness({ existing: { receipt: null, reward: { badge: 'legacy' } } });
  const result = await h.request();
  assert.equal(result.status, 200);
  assert.equal(result.body.alreadyClaimed, true);
  assert.deepEqual(result.body.cards, []);
  assert.equal(h.delivered.length, 0);
  assert.ok(!h.calls.some(call => call[0] === 'rpc'));
});
