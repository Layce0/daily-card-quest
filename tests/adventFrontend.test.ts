import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import * as shared from '../supabase/functions/_shared/advent.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const hookSource = read('../src/hooks/useAdventCalendar.ts');
const pageSource = read('../src/pages/AdventCalendar.tsx');
const boosterSource = read('../src/lib/christmasBooster.ts');
const plain = (value: any) => JSON.parse(JSON.stringify(value));
function load(source: string, imports: Record<string, any>, globals: any = {}) {
  const exports: any = {};
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  runInNewContext(code, { exports, console, ...globals, require(name: string) { assert.ok(name in imports, `Unexpected import ${name}`); return imports[name]; } });
  return exports;
}

function hookHarness(options: any = {}) {
  const storage = new Map<string, string>();
  if (options.override) storage.set('flipz_advent_day_override', String(options.override));
  storage.set('flipz_advent_local_claims_player', '[1,25]');
  const writes: any[] = [], calls: any[] = [], cache: any[] = [], queries: any[] = [];
  const user = options.guest ? null : { id: 'player' };
  const receipt = { success: true, day: 1, reward: shared.ADVENT_REWARDS[1], cards: [{ id: 'server-card', user_card_id: 'persisted' }] };
  const queryClient = {
    setQueryData(key: any, update: any) { cache.push(['set', plain(key), plain(update([]))]); },
    invalidateQueries(input: any) { cache.push(['invalidate', plain(input.queryKey)]); },
  };
  const api = load(hookSource.replaceAll('import.meta.env.DEV', String(!!options.dev)), {
    react: { useEffect() {}, useState: () => [0, () => {}] },
    '@tanstack/react-query': { useQueryClient: () => queryClient, useMutation: (opts: any) => opts, useQuery(opts: any) { queries.push(opts); return { data: options.claims ?? [], isLoading: false }; } },
    '@/contexts/AuthContext': { useAuth: () => ({ user, isAdmin: !!options.admin, isModerator: !!options.mod }) },
    '@/integrations/supabase/client': { supabase: {
      functions: { async invoke(name: string, input: any) { calls.push([name, plain(input)]); return { data: options.badReceipt ?? receipt, error: options.invokeError ? new Error('edge failed') : null }; } },
      from(name: string) { calls.push(['read', name]); return { select: () => ({ eq: async () => ({ data: [{ day: 2 }], error: options.readError ? new Error('read failed') : null }) }) }; },
    } },
    '../../supabase/functions/_shared/advent': { ...shared, getUTCAdventDay: () => shared.getUTCAdventDay(new Date(options.date ?? '2026-12-02T12:00:00Z')) },
  }, {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => { writes.push([key, value]); storage.set(key, value); },
      removeItem: (key: string) => { storage.delete(key); },
    },
    window: new EventTarget(), Event,
  });
  return { api, storage, writes, calls, cache, queries, receipt };
}

test('UI exports the same shared reward object, preserving existing hook imports', () => {
  assert.equal(hookHarness().api.ADVENT_REWARDS, shared.ADVENT_REWARDS);
});

test('ordinary production ignores override and local claims; only current UTC door is available', async () => {
  const h = hookHarness({ override: 25 });
  const calendar = h.api.useAdventCalendar();
  assert.equal(calendar.isPreview, false);
  assert.equal(calendar.todayDay, 2);
  assert.equal(calendar.doors[0].status, 'missed');
  assert.equal(calendar.doors[1].status, 'available');
  assert.equal(calendar.doors[24].status, 'future');
  assert.deepEqual(plain(await h.queries[0].queryFn()), [2]);
  assert.deepEqual(plain(h.queries[0].queryKey), ['advent-claims', 'player', 'production']);
  assert.equal(hookHarness({ override: 25, date: '2026-11-13T12:00:00Z' }).api.getTodayAdventDay(), null);
});

test('production claim returns the persisted receipt, writes no local compensation and scopes cache', async () => {
  const h = hookHarness({ override: 25 });
  const mutation = h.api.useClaimAdventDoor();
  const receipt = await mutation.mutationFn(1);
  assert.equal(receipt, h.receipt);
  assert.deepEqual(h.calls, [['claim-advent', { body: { day: 1 } }]]);
  assert.deepEqual(h.writes, []);
  mutation.onSuccess(receipt);
  assert.deepEqual(h.cache, [
    ['set', ['advent-claims', 'player', 'production'], [1]],
    ['invalidate', ['advent-claims', 'player']],
  ]);
});

test('production visitors must log in and errors never become simulated success', async () => {
  for (const options of [{ guest: true }, { invokeError: true }, { badReceipt: { success: true } }, { badReceipt: { error: 'RPC failed' } }]) {
    const h = hookHarness(options);
    await assert.rejects(h.api.useClaimAdventDoor().mutationFn(1));
    assert.deepEqual(h.writes, []);
    assert.deepEqual(h.cache, []);
    if (options.guest) assert.deepEqual(h.calls, []);
  }
});

test('production claim reads propagate errors rather than merging local claims', async () => {
  const h = hookHarness({ readError: true });
  h.api.useAdventCalendar();
  await assert.rejects(h.queries[0].queryFn(), /read failed/);
});

for (const options of [{ dev: true }, { dev: true, guest: true }, { admin: true, override: 25 }, { mod: true, override: 25 }]) test(`authorized preview is local only: ${JSON.stringify(options)}`, async () => {
  const h = hookHarness(options);
  assert.equal(h.api.useAdventCalendar().isPreview, true);
  await h.queries[0].queryFn();
  const mutation = h.api.useClaimAdventDoor();
  const receipt = await mutation.mutationFn(25);
  assert.equal(receipt.simulated, true);
  assert.deepEqual(plain(receipt.cards), []);
  assert.equal(receipt.reward, shared.ADVENT_REWARDS[25]);
  assert.deepEqual(h.calls, []);
  assert.equal(h.writes.length, 1);
  mutation.onSuccess(receipt);
  assert.equal(h.cache[0][1][2], 'preview');
  h.api.resetAdventTestClaims('player');
  assert.equal(h.storage.has('flipz_advent_local_claims_player'), false);
  assert.deepEqual(h.calls, []);
});

test('admin/mod without explicit override still claims in production', async () => {
  for (const options of [{ admin: true }, { mod: true }]) {
    const h = hookHarness(options);
    assert.equal(h.api.useAdventCalendar().isPreview, false);
    assert.equal((await h.api.useClaimAdventDoor().mutationFn(1)).simulated, undefined);
    assert.equal(h.calls[0][0], 'claim-advent');
  }
});

test('test reset clears only the current user preview cache', async () => {
  const match = pageSource.match(/onClick=\{async \(\) => \{([\s\S]*?)\}\}/);
  assert.ok(match);
  const cache: unknown[][] = [];
  const api = load(`export async function resetPreview() {${match[1]}}`, {}, {
    user: { id: 'player' },
    resetAdventTestClaims: async () => {},
    setAdventDayOverride: () => {},
    setOpeningDoor: () => {},
    t: (key: string) => key,
    toast: { info: () => {} },
    queryClient: {
      setQueryData: (key: unknown, value: unknown) => cache.push(['set', plain(key), plain(value)]),
      invalidateQueries: (options: unknown) => cache.push(['invalidate', plain(options)]),
    },
  });
  await api.resetPreview();
  assert.deepEqual(cache, [
    ['set', ['advent-claims', 'player', 'preview'], []],
    ['invalidate', { queryKey: ['advent-claims', 'player'] }],
  ]);
});

function pageClaim(receipt: any, fail = false) {
  const start = pageSource.indexOf('  const handleClaim = ');
  const end = pageSource.indexOf('\n\n  return (', start);
  assert.ok(start > 0 && end > start);
  const calls: any[] = [];
  const snippet = pageSource.slice(start, end).replace('const handleClaim', 'export const handleClaim');
  const state = (name: string) => (value: any) => calls.push([name, value]);
  const api = load(snippet, {}, {
    lastClaimedDayRef: { current: null },
    setShowMerryChristmasModal: state('celebration'),
    claimDoor: async () => { if (fail) throw new Error('commit failed'); return receipt; },
    drawChristmasPackCards: async (options: any) => { calls.push(['draw', plain(options)]); return [{ id: 'preview-card' }]; },
    isPreview: !!receipt.simulated, todayDay: 1, user: { id: 'player' },
    play: state('play'), setOpeningDoor: state('door'), setAdventDayOverride: state('override'),
    setPackRevealCards: state('cards'), setPackRevealType: state('type'), setPackRevealName: state('name'),
    setPackRevealImage: state('image'), setIsPackRevealing: state('reveal'),
    queryClient: { invalidateQueries: state('invalidate') },
    localizePackName: (name: string) => name, rewardName: () => 'reward', t: (key: string) => key,
    CHRISTMAS_BOOSTER_IMAGE_URL: 'noel.png', packNoelImg: 'noel.png',
    toast: { success: state('success'), error: state('error'), info: state('info') },
  });
  return { api, calls };
}

test('page reveals receipt.cards without client draw/override; failed claims reveal nothing', async () => {
  const receipt = { success: true, day: 1, reward: shared.ADVENT_REWARDS[1], cards: [{ id: 'persisted-card' }] };
  const h = pageClaim(receipt);
  await h.api.handleClaim(1);
  assert.equal(h.calls.find(call => call[0] === 'cards')[1], receipt.cards);
  assert.ok(!h.calls.some(call => call[0] === 'draw' || call[0] === 'override'));
  const failed = pageClaim(receipt, true);
  await failed.api.handleClaim(1);
  assert.ok(failed.calls.some(call => call[0] === 'error'));
  assert.ok(!failed.calls.some(call => ['cards', 'reveal', 'door', 'success'].includes(call[0])));
});

test('page draws without userId only for simulated receipts and advances preview only', async () => {
  const h = pageClaim({ simulated: true, day: 1, reward: shared.ADVENT_REWARDS[1], cards: [] });
  await h.api.handleClaim(1);
  assert.deepEqual(h.calls.find(call => call[0] === 'draw'), ['draw', { count: 5, luck: 1 }]);
  assert.deepEqual(h.calls.find(call => call[0] === 'override'), ['override', 2]);
});

test('legacy receipt reveals no fabricated cards; current-day click does not require past gifts', async () => {
  const h = pageClaim({ alreadyClaimed: true, day: 1, reward: shared.ADVENT_REWARDS[1], cards: [] });
  await h.api.handleClaim(1);
  assert.ok(h.calls.some(call => call[0] === 'info'));
  assert.ok(!h.calls.some(call => ['draw', 'cards', 'reveal'].includes(call[0])));
  assert.doesNotMatch(pageSource, /previousUnclaimed/);
  assert.match(pageSource, /door\.status !== 'available'/);
  assert.match(pageSource, /isActive \? "z-\[25\]"/);
});

function pageHarness(options: any = {}) {
  const state: any[] = [];
  let index = 0;
  const claims = options.claims ?? [];
  const todayDay = options.day ?? 8;
  const doors = Array.from({ length: 25 }, (_, i) => {
    const day = i + 1;
    const claimed = claims.includes(day);
    return { day, claimed, reward: shared.ADVENT_REWARDS[day], status: claimed ? 'claimed' : day === todayDay ? 'available' : day < todayDay ? 'missed' : 'future' };
  });
  const imports: Record<string, any> = {};
  for (const match of pageSource.matchAll(/from ['"]([^'"]+)['"]/g)) {
    imports[match[1]] = new Proxy({}, { get: (_target, name) => name === 'default' ? match[1] : String(name) });
  }
  const calls: any[] = [];
  Object.assign(imports, {
    react: {
      useEffect() {}, useMemo: (fn: any) => fn(),
      useState(initial: any) { const slot = index++; if (!(slot in state)) state[slot] = initial; return [state[slot], (value: any) => { state[slot] = typeof value === 'function' ? value(state[slot]) : value; }]; },
      useRef(initial: any) { const slot = index++; if (!(slot in state)) state[slot] = { current: initial }; return state[slot]; },
    },
    'react/jsx-runtime': { jsx: (type: any, props: any) => ({ type, props }), jsxs: (type: any, props: any) => ({ type, props }) },
    'react-router-dom': { useNavigate: () => () => {} },
    '@tanstack/react-query': { useQueryClient: () => ({ invalidateQueries() {} }) },
    'react-i18next': { useTranslation: () => ({ t: (key: string) => key }) },
    '@/contexts/AuthContext': { useAuth: () => ({ user: options.guest ? null : { id: 'player' }, isAdmin: false, isModerator: false }) },
    '@/hooks/useSfx': { useSfx: () => ({ play() {} }) },
    '@/hooks/useAdventCalendar': {
      useAdventCalendar: () => ({ doors, claims, todayDay, isPreview: !!options.preview }),
      useClaimAdventDoor: () => ({ mutateAsync: () => calls.push('claim'), isPending: !!options.busy }),
    },
    '@/lib/catalogI18n': { localizePackName: (name: string) => name },
    '@/lib/utils': { cn: (...args: any[]) => args.filter(Boolean).join(' ') },
    '@/lib/christmasBooster': { CHRISTMAS_BOOSTER_IMAGE_URL: 'noel.png' },
    sonner: { toast: { error: () => calls.push('login-required'), info: () => calls.push('unavailable') } },
  });
  const api = load(pageSource.replaceAll('import.meta.env.DEV', 'false'), imports, {
    window: { innerWidth: 390, innerHeight: 844 },
    localStorage: { getItem: () => options.preview ? String(todayDay) : null },
  });
  const render = () => { index = 0; return api.default(); };
  return { render, calls };
}

function pageNodes(node: any): any[] {
  if (!node || typeof node !== 'object') return [];
  if (Array.isArray(node)) return node.flatMap(pageNodes);
  return [node, ...pageNodes(node.props?.children)];
}

const findClass = (tree: any[], name: string) => tree.find(node => node.props?.className?.split(' ').includes(name));

test('Christmas design keeps all gifts, starts with the complete scene and opens only a dialog', () => {
  const h = pageHarness({ day: 8, claims: [1, 3] });
  const tree = pageNodes(h.render());
  assert.equal(tree.find(node => node.props?.role === 'progressbar').props['aria-valuenow'], 2);
  assert.equal(tree.filter(node => node.type === 'button' && node.props?.['aria-label'] === 'christmas.giftAria').length, 25);
  const days = tree.filter(node => node.props?.className?.split(' ').includes('advent-calendar-day'));
  assert.equal(days.length, 25);
  assert.equal(days.filter(node => !node.props.disabled).length, 1);
  assert.equal(days.find(node => node.props['aria-current'] === 'date').props.children[0].props.children, 8);
  assert.equal(tree.find(node => node.type === 'button' && 'aria-pressed' in node.props).props['aria-pressed'], false);
  const action = findClass(tree, 'advent-open-button');
  assert.equal(action.props.disabled, false);
  action.props.onClick();
  assert.equal(pageNodes(h.render()).find(node => node.type === 'AdventOpeningDialog').props.door.day, 8);
  assert.deepEqual(h.calls, []);
});

test('Christmas design does not enable already collected gifts or pending claims in production', () => {
  for (const options of [{ claims: [8] }, { busy: true }]) {
    const h = pageHarness(options);
    assert.equal(findClass(pageNodes(h.render()), 'advent-open-button').props.disabled, true);
    assert.deepEqual(h.calls, []);
  }
  const h = pageHarness({ guest: true });
  findClass(pageNodes(h.render()), 'advent-open-button').props.onClick();
  assert.deepEqual(h.calls, ['login-required']);
  assert.equal(pageNodes(h.render()).find(node => node.type === 'AdventOpeningDialog').props.door, null);
});

test('Christmas completed scene celebrates without claiming again', () => {
  const h = pageHarness({ day: 25, claims: Array.from({ length: 25 }, (_, i) => i + 1) });
  const tree = pageNodes(h.render());
  assert.equal(tree.find(node => node.props?.role === 'progressbar').props['aria-valuenow'], 25);
  assert.equal(tree.filter(node => node.props?.['aria-label'] === 'christmas.giftAria').length, 0);
  assert.ok(tree.some(node => node.type === 'img' && node.props.src === '/christmas-tree-completed.jpg'));
  findClass(tree, 'advent-open-button').props.onClick();
  assert.equal(pageNodes(h.render()).find(node => node.type === 'MerryChristmasDialog').props.isOpen, true);
  assert.deepEqual(h.calls, []);
});

test('Christmas future-day actions still refuse to open or claim a gift', () => {
  const h = pageHarness({ day: 8 });
  const future = pageNodes(h.render()).filter(node => node.props?.className?.split(' ').includes('advent-calendar-day'))[8];
  assert.equal(future.props.disabled, true);
  future.props.onClick({ stopPropagation() {} });
  assert.deepEqual(h.calls, ['unavailable']);
  assert.equal(pageNodes(h.render()).find(node => node.type === 'AdventOpeningDialog').props.door, null);
});

test('Christmas opening preloads only the four stages of the selected gift', () => {
  const source = read('../src/components/christmas/AdventOpeningDialog.tsx');
  const constants = source.slice(source.indexOf('const STAGE_IMAGES_DAY1 ='), source.indexOf('function getRewardImage'));
  const effect = source.match(/useEffect\(\(\) => \{([\s\S]*?)\}, \[door\?\.day\]\);/);
  assert.ok(effect);
  const requested: string[] = [];
  const api = load(`${constants}\nexport function preload(door) {${effect[1]}}`, {}, {
    Image: class { set src(value: string) { requested.push(value); } },
  });
  api.preload(null);
  assert.deepEqual(requested, []);
  for (const day of [1, 2, 13, 25]) {
    requested.length = 0;
    api.preload({ day });
    assert.deepEqual(requested, Array.from({ length: 4 }, (_, stage) => `/christmas/gift-opening/gift${day === 1 ? '' : day}-stage-${stage}.png`));
  }
});

test('Christmas authorized preview can still review all 25 gifts', () => {
  const tree = pageNodes(pageHarness({ day: 25, preview: true, claims: [1] }).render());
  const days = tree.filter(node => node.props?.className?.split(' ').includes('advent-calendar-day'));
  assert.equal(days.filter(node => !node.props.disabled).length, 25);
  assert.equal(days.find(node => node.props['aria-current'] === 'date').props.children[0].props.children, 25);
});

test('Christmas design text exists in all supported locales and styling respects reduced motion', () => {
  const keys = ['adventHeading', 'seasonDates', 'winterSubtitle', 'giftsCollected', 'todayGift', 'giftCollected', 'openGift', 'calendarDays', 'calendarComplete', 'previewTools'];
  for (const language of ['fr', 'en', 'es']) {
    const locale = JSON.parse(read(`../src/i18n/locales/${language}.json`));
    for (const key of keys) assert.ok(locale.christmas[key], `${language}: ${key}`);
  }
  assert.match(read('../src/index.css'), /prefers-reduced-motion: reduce[\s\S]*\.advent-snow \{ animation: none; \}/);
});

function boosterHarness(options: any = {}) {
  const inserts: any[] = [], reads: any[] = [];
  const supabase = {
    from(table: string) {
      reads.push(table);
      const data = table === 'boosters' ? { id: shared.CHRISTMAS_BOOSTER_ID, card_back_url: 'back', rarity_colors: {} }
        : table === 'booster_cards' ? [] : options.empty ? [] : [{ id: 'real-card', rarity: 'common' }];
      const query: any = {
        select: () => query, eq: () => query, lte: () => query, or: () => query, limit: () => query, maybeSingle: () => query,
        then: (resolve: any, reject: any) => Promise.resolve({ data, error: options.readError === table ? new Error('read denied') : null }).then(resolve, reject),
        async insert(rows: any) { inserts.push(plain(rows)); return { error: options.insertError ? new Error('RLS denied') : null }; },
      };
      return query;
    },
  };
  const api = load(boosterSource, {
    '@/assets/card-back-noel.png': { default: 'back' }, '@/integrations/supabase/client': { supabase },
    '../../supabase/functions/_shared/advent': shared,
  }, { Math: Object.assign(Object.create(Math), { random: () => 0 }) });
  return { api, inserts, reads };
}

test('Christmas helper allows placeholder/fallback only without a userId', async () => {
  const preview = boosterHarness({ empty: true });
  const cards = await preview.api.drawChristmasPackCards({ count: 5 });
  assert.equal(cards.length, 5);
  assert.ok(cards[0].id.startsWith('noel-sample-'));
  assert.deepEqual(preview.inserts, []);
  const real = boosterHarness({ empty: true });
  await assert.rejects(real.api.drawChristmasPackCards({ userId: 'player' }), /Aucune carte/);
  assert.equal(real.reads.filter(table => table === 'cards').length, 1);
  assert.deepEqual(real.inserts, []);
});

test('remaining Shop helper propagates RLS insert failures instead of returning cards', async () => {
  const h = boosterHarness({ insertError: true });
  await assert.rejects(h.api.drawChristmasPackCards({ userId: 'player', count: 50 }), /RLS denied/);
  assert.equal(h.inserts.length, 1);
  assert.equal(h.inserts[0].length, 50);
});

for (const table of ['boosters', 'booster_cards', 'cards']) test(`real Christmas helper propagates ${table} read errors`, async () => {
  const h = boosterHarness({ readError: table });
  await assert.rejects(h.api.drawChristmasPackCards({ userId: 'player' }), /read denied/);
  assert.deepEqual(h.inserts, []);
});
