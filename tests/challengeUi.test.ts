import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import * as rules from '../supabase/functions/_shared/challenge/rules.ts';

function component(file: string, overrides: Record<string, unknown>, globals: Record<string, unknown> = {}) {
  const state: unknown[] = [];
  const effects: (() => unknown)[] = [];
  let index = 0;
  const exports: Record<string, any> = {};
  const dependencies: Record<string, unknown> = {
    react: {
      lazy: () => 'LazyPage',
      memo: (fn: unknown) => fn,
      useMemo: (fn: () => unknown) => fn(),
      useCallback: (fn: unknown) => fn,
      useEffect: (fn: () => unknown) => { effects.push(fn); },
      useRef: (initial: unknown) => { const slot = index++; if (!(slot in state)) state[slot] = { current: initial }; return state[slot]; },
      useState: (initial: unknown) => { const slot = index++; if (!(slot in state)) state[slot] = typeof initial === 'function' ? initial() : initial; return [state[slot], (value: unknown) => { state[slot] = typeof value === 'function' ? value(state[slot]) : value; }]; },
    },
    'react/jsx-runtime': { jsx: (type: unknown, props: unknown) => ({ type, props }), jsxs: (type: unknown, props: unknown) => ({ type, props }) },
    'react-i18next': { useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'fr' } }) },
    '@/lib/utils': { cn: (...args: unknown[]) => args.filter(Boolean).join(' ') },
    '@/hooks/useSfx': { useSfx: () => ({ play() {} }) },
    '@/lib/boosterAppearance': { cardDisplayColor: () => '#ffffff' },
    '@/lib/catalogI18n': { catalogTitle: (item: any) => item.title, catalogDescription: () => '' },
    sonner: { toast: { success() {}, error() {} } },
    ...overrides,
  };
  const compiled = ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(compiled, { exports, Error, URLSearchParams, localStorage: { getItem: () => null }, require: (id: string) => dependencies[id] ?? new Proxy({}, { get: (_target, key) => String(key) }), ...globals });
  return Object.assign((name: string, props: unknown = {}) => { index = 0; return exports[name](props); }, { effects });
}

function nodes(node: any): any[] {
  if (!node || typeof node !== 'object') return [];
  if (Array.isArray(node)) return node.flatMap(nodes);
  return [node, ...nodes(node.props?.children)];
}

test('global page decorations never cover any Packs subtab', () => {
  const location = { pathname: '/packs', search: '' };
  const render = component('../src/App.tsx', {
    '@tanstack/react-query': { QueryClient: class {}, QueryClientProvider: 'QueryClientProvider' },
    'react-router-dom': { useLocation: () => location, useNavigate: () => () => {} },
    '@/contexts/AuthContext': { useAuth: () => ({ isLoading: false }) },
    '@/hooks/useSfx': { useGlobalClickSfx() {} },
    '@/hooks/useAdMob': { useAdMob: () => ({}) },
    '@/hooks/useForceUpdate': { useForceUpdate: () => ({ updateRequired: false }) },
    '@/hooks/useActiveDailyBooster': { useActiveDailyBooster: () => ({ data: null }) },
    '@/hooks/useAdventCalendar': { isChristmasEventActive: () => false },
    '@/components/GlobalGifsOverlay': { GlobalGifsOverlay: 'GlobalGifsOverlay', isCanvasPreview: false },
  });
  for (const [pathname, search, visible] of [
    ['/packs', '', false],
    ['/packs', '?tab=packs', false],
    ['/packs', '?tab=unknown', false],
    ['/packs', '?tab=jeu', false],
    ['/packs', '?tab=marche', false],
    ['/packs', '?other=1&tab=marche', false],
    ['/packs', '?tab=jeu&canvas-preview=1', false],
    ['/collection', '?tab=jeu', true],
    ['/shop', '?tab=marche', true],
  ] as const) {
    Object.assign(location, { pathname, search });
    const content = nodes(render('default')).find(node => typeof node.type === 'function' && node.type.name === 'AppContent');
    assert.ok(content);
    const tree = nodes(content.type());
    assert.equal(tree.some(node => node.type === 'GlobalGifsOverlay'), visible, `${pathname}${search}`);
  }
});

test('Packs places decorations beside the ad button only on the pack tab', () => {
  const params = new URLSearchParams();
  const render = component('../src/pages/Packs.tsx', {
    '@tanstack/react-query': { useQueryClient: () => ({ invalidateQueries() {} }) },
    'react-router-dom': { useSearchParams: () => [params, () => {}], useNavigate: () => () => {} },
    '@/contexts/AuthContext': { useAuth: () => ({ user: { id: 'player' }, isLoading: false }) },
    '@/hooks/useActiveDailyBooster': { useActiveDailyBooster: () => ({ data: null }) },
    '@/hooks/useActiveBoosts': { useActiveBoosts: () => ({ data: [] }) },
    '@/hooks/useMinigame': { useMinigame: () => ({ coins: 0 }) },
    '@/hooks/useAdMob': { useAdMob: () => ({}) },
    '@/hooks/useCards': { useUserCards: () => ({ data: [] }) },
  });
  const tree = nodes(render('default'));
  const row = tree.find(node => Array.isArray(node.props?.children)
    && node.props.children.some((child: any) => child?.type === 'GlobalGifsOverlay')
    && node.props.children.some((child: any) => child?.type === 'Button'));
  assert.ok(row);
  for (const className of ['relative', 'flex', 'items-center', 'justify-center']) {
    assert.ok(row.props.className.split(' ').includes(className));
  }
  assert.equal(row.props.children.find((child: any) => child?.type === 'GlobalGifsOverlay').props.placement, 'packs-ad');
  for (const tab of ['jeu', 'marche']) {
    params.set('tab', tab);
    assert.ok(!nodes(render('default')).some(node => node.type === 'GlobalGifsOverlay'));
  }
});

test('challenge balance stays in the wrapping header flow and preserves the full coin amount', () => {
  const params = new URLSearchParams('tab=jeu');
  const game = { coins: 495340 };
  const render = component('../src/pages/Packs.tsx', {
    '@tanstack/react-query': { useQueryClient: () => ({ invalidateQueries() {} }) },
    'react-router-dom': { useSearchParams: () => [params, () => {}], useNavigate: () => () => {} },
    '@/contexts/AuthContext': { useAuth: () => ({ user: { id: 'player' }, isLoading: false }) },
    '@/hooks/useActiveDailyBooster': { useActiveDailyBooster: () => ({ data: null }) },
    '@/hooks/useActiveBoosts': { useActiveBoosts: () => ({ data: [] }) },
    '@/hooks/useMinigame': { useMinigame: () => game },
    '@/hooks/useAdMob': { useAdMob: () => ({}) },
    '@/hooks/useCards': { useUserCards: () => ({ data: [] }) },
  });
  for (const tab of ['jeu', 'marche']) {
    params.set('tab', tab);
    for (const coins of [0, 495340, 2147483647]) {
      game.coins = coins;
      const tree = nodes(render('default'));
      const nav = tree.find(node => node.props?.role === 'group');
      const balance = tree.find(node => Array.isArray(node.props?.children) && node.props.children.some((child: any) => child?.type === 'ChallengeCoin'));
      assert.ok(balance);
      const header = tree.find(node => Array.isArray(node.props?.children) && node.props.children.includes(nav) && node.props.children.includes(balance));
      assert.ok(header.props.className.split(' ').includes('flex-wrap'));
      assert.ok(!balance.props.className.split(' ').includes('absolute'));
      const amount = balance.props.children.find((child: any) => child?.props?.className?.includes('tabular-nums'));
      assert.equal(amount.props.children, coins.toLocaleString('fr-FR'));
      const label = balance.props.children.find((child: any) => child?.props?.children === 'minigame.coins');
      assert.ok(label);
      assert.ok(!label.props.className.split(' ').includes('hidden'));
    }
  }
  params.delete('tab');
  assert.ok(!nodes(render('default')).some(node => node.type === 'ChallengeCoin'));
});

test('Christmas pack scenery stays on the pack tab and keeps the original booster', () => {
  const params = new URLSearchParams();
  const render = component('../src/pages/Packs.tsx', {
    '@tanstack/react-query': { useQueryClient: () => ({ invalidateQueries() {} }) },
    'react-router-dom': { useSearchParams: () => [params, () => {}], useNavigate: () => () => {} },
    '@/contexts/AuthContext': { useAuth: () => ({ user: { id: 'player' }, isLoading: false }) },
    '@/hooks/useActiveDailyBooster': { useActiveDailyBooster: () => ({ data: null }) },
    '@/hooks/useActiveBoosts': { useActiveBoosts: () => ({ data: [] }) },
    '@/hooks/useMinigame': { useMinigame: () => ({ coins: 0 }) },
    '@/hooks/useAdMob': { useAdMob: () => ({}) },
    '@/hooks/useCards': { useUserCards: () => ({ data: [] }) },
    '@/assets/pack-booster.png': { default: 'original-booster.png' },
  });
  const tree = nodes(render('default'));
  assert.ok(tree.some(node => node.props?.className?.split(' ').includes('winter-packs')));
  const stage = tree.find(node => node.props?.className?.split(' ').includes('winter-pack-stage'));
  assert.equal(nodes(stage).find(node => node.type === 'img').props.src, 'original-booster.png');
  assert.ok(tree.some(node => node.props?.className?.split(' ').includes('winter-ad-button')));
  assert.ok(tree.some(node => node.props?.children?.includes?.('christmas.seasonLabel')));
  for (const tab of ['jeu', 'marche']) {
    params.set('tab', tab);
    const tabTree = nodes(render('default'));
    assert.ok(tabTree.some(node => node.props?.className?.split(' ').includes('winter-packs-tabs')));
    assert.ok(!tabTree.some(node => ['winter-packs', 'winter-pack-stage', 'winter-season-label'].some(className => node.props?.className?.split(' ').includes(className))));
  }
});

test('Christmas shop styling preserves pack types, local prices and purchase guards', () => {
  const purchases: string[] = [];
  const render = component('../src/components/shop/PackCard.tsx', {
    '@/types/pack': { formatPrice: () => 'fallback price' },
  });
  for (const type of ['standard', 'lucky', 'ultra', 'noel', 'halloween']) {
    const props = { pack: { id: `${type}_5`, type, cardCount: 5, multiplier: 1, price: 2 }, onPurchase: (id: string) => purchases.push(id), localPrice: '2,49 €', isLoading: false, disabled: false };
    const card = render('PackCard', props);
    assert.equal(card.props['data-pack-type'], type);
    assert.ok(card.props.className.includes('winter-pack-card'));
    assert.equal(nodes(card).find(node => node.type === 'Button').props.children, '2,49 €');
    card.props.onClick();
    assert.equal(purchases.at(-1), props.pack.id);
    const before = purchases.length;
    for (const state of [{ disabled: true }, { isLoading: true }]) {
      const blocked = render('PackCard', { ...props, ...state });
      assert.equal(nodes(blocked).find(node => node.type === 'Button').props.disabled, true);
      blocked.props.onClick();
      assert.equal(purchases.length, before);
    }
  }
});

test('seasonal page styling is gated by the global Christmas theme and localized', () => {
  const source = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const css = source('../src/index.css');
  assert.match(css, /\.winter-season-label\s*\{\s*display: none;/);
  const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(match => match[1].includes('.winter-'));
  assert.ok(blocks.length > 15);
  for (const [index, selector, declaration] of blocks.map((match, index) => [index, match[1], match[2]] as const)) {
    if (selector.trim() === '.winter-season-label' && declaration.includes('display: none')) continue;
    assert.ok(selector.split(',').every(part => part.trim().startsWith('html.christmas-theme ')), `seasonal selector ${index}`);
    assert.ok(!/animation\s*:/.test(declaration));
  }
  for (const [page, className] of [['Collection', 'winter-collection'], ['Shop', 'winter-shop']]) {
    assert.ok(source(`../src/pages/${page}.tsx`).includes(className));
    assert.ok(source(`../src/pages/${page}.tsx`).includes("t('christmas.seasonLabel')"));
  }
  assert.ok(source('../src/components/CollectionBook.tsx').includes('winter-collection-book'));
  for (const language of ['fr', 'en', 'es']) {
    const strings = JSON.parse(source(`../src/i18n/locales/${language}.json`));
    assert.ok(strings.christmas.seasonLabel.length > 0);
  }
});

test('Christmas corner branches are local, lightweight and purely decorative', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const css = read('../src/index.css');
  const svg = read('../src/assets/christmas-garland.svg');
  assert.ok(svg.startsWith('<svg '));
  assert.ok(Buffer.byteLength(svg) < 4000);
  assert.ok(!/<(?:script|foreignObject|text|image)\b/i.test(svg));
  assert.ok(!/href="(?!#)/.test(svg));
  assert.ok(!/id="(?:bow|ribbon|bauble)"/.test(svg));
  assert.ok([...svg.matchAll(/stroke-width="([\d.]+)"/g)].every(match => Number(match[1]) <= 1.5));
  assert.ok(css.includes("url('./assets/christmas-garland.svg')"));
  for (const className of ['winter-header::before', 'winter-header::after', 'winter-packs::before', 'winter-packs::after']) {
    assert.ok(css.includes(className));
  }
  assert.match(css, /@media \(max-height: 650px\)/);
});

test('Christmas theme keeps cards and booster free of bulky decorations', () => {
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  const winter = css.slice(0, css.indexOf('  .advent-event {'));
  assert.ok(!/christmas-gifts|repeat-x|repeating-linear-gradient/.test(winter));
  const label = winter.match(/html\.christmas-theme \.winter-season-label\s*\{([^}]+)\}/)?.[1];
  assert.ok(label);
  assert.ok(!/border|background|box-shadow/.test(label));
  assert.match(winter, /\.winter-collection-book\s*\{[^}]*border-width: 1px;/);
});

test('winter frost and cartoon foliage are decorative and leave actions unchanged', () => {
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  const winter = css.slice(0, css.indexOf('  .advent-event {'));
  for (const selector of ['winter-ad-button::before', 'winter-packs-tabs button::before', 'winter-pack-artwork::before', 'winter-collection-book::before', 'winter-shop-featured::before', 'winter-pack-card::before']) {
    assert.ok(winter.includes(selector));
  }
  const decorations = [...winter.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(match => /::(?:before|after)/.test(match[1]) && /content:/.test(match[2]));
  assert.ok(decorations.every(match => match[2].includes('pointer-events: none')));
  const foliage = readFileSync(new URL('../src/assets/christmas-foliage.svg', import.meta.url), 'utf8');
  assert.ok(Buffer.byteLength(foliage) < 2500);
  assert.ok(!/<(?:script|foreignObject|text|image)\b/i.test(foliage));
  assert.ok(!/href="(?!#)/.test(foliage));
  assert.ok(css.includes("url('./assets/christmas-foliage.svg')"));
});

test('Christmas snow uses one foreground canvas and pauses for reduced motion and hidden pages', () => {
  for (const width of [390, 1024]) {
    const windowListeners = new Map<string, () => void>();
    const documentListeners = new Map<string, () => void>();
    const motionListeners = new Map<string, () => void>();
    const frames = new Map<number, (time: number) => void>();
    const document = { hidden: false, addEventListener: (event: string, fn: () => void) => documentListeners.set(event, fn), removeEventListener: (event: string) => documentListeners.delete(event) };
    const motion = { matches: width === 1024, addEventListener: (event: string, fn: () => void) => motionListeners.set(event, fn), removeEventListener: (event: string) => motionListeners.delete(event) };
    let id = 0;
    let circles = 0;
    const ctx = { clearRect() {}, save() {}, beginPath() {}, arc() { circles++; }, fill() {}, restore() {} };
    const render = component('../src/components/christmas/ChristmasThemeOverlay.tsx', {}, {
      document,
      window: { innerWidth: width, innerHeight: 800, matchMedia: () => motion, addEventListener: (event: string, fn: () => void) => windowListeners.set(event, fn), removeEventListener: (event: string) => windowListeners.delete(event) },
      performance: { now: () => 0 },
      requestAnimationFrame: (fn: (time: number) => void) => { frames.set(++id, fn); return id; },
      cancelAnimationFrame: (frame: number) => frames.delete(frame),
    });
    const snow = nodes(render('ChristmasThemeOverlay')).filter(node => node.type?.displayName === 'ChristmasSnowCanvas');
    assert.equal(snow.length, 1);
    const canvas = snow[0].type();
    assert.equal(canvas.props['aria-hidden'], 'true');
    assert.ok(canvas.props.className.includes('pointer-events-none'));
    assert.ok(canvas.props.className.includes('z-30'));
    canvas.props.ref.current = { width: 0, height: 0, getContext: () => ctx };
    const cleanup = render.effects[0]() as () => void;
    assert.equal(frames.size, motion.matches ? 0 : 1);
    motion.matches = false;
    motionListeners.get('change')!();
    const [frame, callback] = frames.entries().next().value!;
    frames.delete(frame);
    callback(40);
    assert.equal(circles, width < 768 ? 28 : 55);
    assert.equal(frames.size, 1);
    document.hidden = true;
    documentListeners.get('visibilitychange')!();
    assert.equal(frames.size, 0);
    document.hidden = false;
    documentListeners.get('visibilitychange')!();
    assert.equal(frames.size, 1);
    motion.matches = true;
    motionListeners.get('change')!();
    assert.equal(frames.size, 0);
    motion.matches = false;
    motionListeners.get('change')!();
    assert.equal(frames.size, 1);
    cleanup();
    assert.equal(frames.size, 0);
    assert.equal(windowListeners.size + documentListeners.size + motionListeners.size, 0);
  }
});

test('inline Packs decorations preserve their relative composition without fixed page offsets', () => {
  const location = { pathname: '/packs' };
  const media = [
    { id: 'duck', page: '/packs', url: 'duck.gif', x: 0, y: 666, width: 95, height: 132, visible: true },
    { id: 'bubble', page: '/packs', url: 'bubble.png', x: 12, y: 633, width: 228, height: 118, visible: true },
    { id: 'other-page', page: '/shop', url: 'other.png', x: 0, y: 0, width: 100, height: 100, visible: true },
  ];
  const render = component('../src/components/GlobalGifsOverlay.tsx', {
    'react-router-dom': { useLocation: () => location, useNavigate: () => () => {} },
    '@/hooks/useGlobalGifs': { useGlobalGifs: () => ({ data: media }) },
  });
  const inline = render('GlobalGifsOverlay', { placement: 'packs-ad' });
  assert.ok(inline.props.className.includes('absolute'));
  assert.ok(inline.props.className.includes('right-full'));
  assert.ok(inline.props.className.includes('top-1/2'));
  const images = nodes(inline).filter(node => node.type === 'img');
  assert.equal(images.length, 2);
  assert.equal(images[0].props.style.left, '0%');
  assert.equal(images[0].props.style.top, '0%');
  assert.equal(images[0].props.style.width, '100%');
  assert.equal(images[0].props.style.height, '100%');
  assert.equal(images[1].props.style.top, '-25%');
  assert.equal(images[1].props.style.width, '240%');
  assert.equal(images[1].props.style.maxWidth, 'none');
  const page = nodes(render('GlobalGifsOverlay')).filter(node => node.type === 'img');
  assert.equal(page[0].props.style.top, '666px');
  assert.equal(page[1].props.style.width, '228px');
  media.splice(0, media.length);
  assert.equal(render('GlobalGifsOverlay', { placement: 'packs-ad' }), null);
});

test('challenge and market require completed authentication before mounting', () => {
  const routes: string[] = [];
  const auth: { user: { id: string } | null; isLoading: boolean } = { user: null, isLoading: true };
  const params = new URLSearchParams('tab=jeu');
  const render = component('../src/components/minigame/MinigameSection.tsx', {
    '@/contexts/AuthContext': { useAuth: () => auth },
    'react-router-dom': {
      useNavigate: () => (path: string) => routes.push(path),
      useSearchParams: () => [params, () => {}],
    },
  });
  let tree = nodes(render('MinigameSection'));
  assert.ok(tree.some(n => n.props?.role === 'status'));
  assert.ok(!tree.some(n => ['FlipStreakGame', 'MarketplaceView', 'Button'].includes(n.type)));
  auth.isLoading = false;
  tree = nodes(render('MinigameSection'));
  const login = tree.find(n => n.type === 'Button');
  assert.ok(login);
  login.props.onClick();
  assert.deepEqual(routes, ['/auth']);
  assert.ok(!tree.some(n => ['FlipStreakGame', 'MarketplaceView'].includes(n.type)));
  auth.user = { id: 'player' };
  assert.ok(nodes(render('MinigameSection')).some(n => n.type === 'FlipStreakGame'));
  params.set('tab', 'marche');
  assert.ok(nodes(render('MinigameSection')).some(n => n.type === 'MarketplaceView'));
});

test('market load errors offer retry and cannot buy unconfirmed prices or cycles', async () => {
  let refreshes = 0;
  let purchases = 0;
  const item = { id: 'pack', title: 'Pack', description: '', price: 0, type: 'pack', tier: 'T1', rarity: 'rare', reward: {} };
  const game: any = {
    coins: 1000, cycleId: 41, data: undefined, error: new Error('Market unavailable'), isLoading: false,
    marketItems: [item], purchasedSlots: [], countdown: '01:00',
    refresh: () => { refreshes++; }, buyMarketItem: async () => { purchases++; return {}; },
  };
  const render = component('../src/components/minigame/MarketplaceView.tsx', { '@/hooks/useMinigame': { useMinigame: () => game } });
  let tree = nodes(render('MarketplaceView'));
  assert.equal(tree.find(n => n.props?.role === 'alert')?.props.children, 'Market unavailable');
  const retry = tree.find(n => n.type === 'Button' && !n.props['aria-label']);
  assert.ok(retry);
  retry.props.onClick();
  assert.equal(refreshes, 1);
  for (const state of [
    { data: undefined, error: game.error },
    { data: { cycleId: 41 }, error: game.error },
    { data: undefined, error: null },
    { data: { cycleId: 40 }, error: null },
  ]) {
    Object.assign(game, state);
    tree = nodes(render('MarketplaceView'));
    const buy = tree.find(n => n.type === 'Button' && n.props['aria-label']);
    assert.ok(buy);
    assert.equal(buy.props.disabled, true);
    buy.props.onClick();
  }
  assert.equal(purchases, 0);
  game.data = { cycleId: 41 };
  tree = nodes(render('MarketplaceView'));
  const buy = tree.find(n => n.type === 'Button' && n.props['aria-label']);
  assert.equal(buy.props.disabled, false);
  buy.props.onClick();
  await Promise.resolve();
  assert.equal(purchases, 1);
  assert.ok(!tree.some(n => n.props?.role === 'alert'));
});

test('failed game initialization exposes retry and recovers after the next response', async () => {
  let fail = true;
  const game = { action: async () => {
    if (fail) throw new Error('Network unavailable');
    return { run: { id: 'run', streak: 0, status: 'active', currentCard: { id: 'card', title: 'Test', rarity: 'rare' }, odds: { higher: 40, lowerOrEqual: 60 } } };
  } };
  const render = component('../src/components/minigame/FlipStreakGame.tsx', {
    '../../../supabase/functions/_shared/challenge/rules': rules,
    '@/hooks/useMinigame': { useMinigame: () => game },
    'react-router-dom': { useNavigate: () => () => {} },
    '@/contexts/AuthContext': { useAuth: () => ({ user: null, isModerator: false }) },
    '@/hooks/useAdMob': { useAdMob: () => ({}) },
    '@/hooks/useGoogleBilling': { useGoogleBilling: () => ({}) },
    '@/hooks/useAppleBilling': { useAppleBilling: () => ({}) },
  });
  render('FlipStreakGame');
  render.effects[0]();
  await new Promise(resolve => setImmediate(resolve));
  const failed = nodes(render('FlipStreakGame'));
  assert.equal(failed.find(n => n.props?.role === 'alert')?.props.children, 'Network unavailable');
  const retry = failed.find(n => n.type === 'Button');
  assert.ok(retry);
  assert.equal(retry.props.disabled, false);
  fail = false;
  await retry.props.onClick();
  const recovered = nodes(render('FlipStreakGame'));
  assert.ok(!recovered.some(n => n.props?.role === 'alert'));
  assert.ok(recovered.some(n => n.type === 'ChallengeFlipCard'));
});

test('joker selector only exposes server-approved IDs, including event cards', () => {
  const allCards = [{ id: 'allowed', title: 'Allowed', rarity: 'rare', booster_id: 'current' }, { id: 'old-event', title: 'Old event', rarity: 'rare', booster_id: 'old' }, { id: 'future', title: 'Unreleased', rarity: 'rare' }];
  const render = component('../src/components/minigame/CardSelectorDialog.tsx', { '@/hooks/useCards': { useAllCards: () => ({ data: allCards }) } });
  const props = { open: true, targetRarity: 'event', eligibleCardIds: ['allowed'], onOpenChange() {} };
  const tree = render('CardSelectorDialog', props);
  assert.deepEqual(nodes(tree).filter(n => n.type === 'img').map(n => n.props.alt), ['Allowed']);
  assert.equal(nodes(render('CardSelectorDialog', { ...props, eligibleCardIds: [] })).filter(n => n.type === 'img').length, 0);
});

test('multi-joker purchase retains its original cycle and quote after market rotation', async () => {
  const purchases: unknown[][] = [];
  const item = { id: 'joker', title: 'Double Joker', description: '', price: 500, type: 'joker_pick', tier: 'T1', reward: { jokers: [{ rarity: 'rare', count: 2 }] } };
  const game = { coins: 1000, cycleId: 41, data: { cycleId: 41, jokerCardIds: { rare: ['allowed'] } }, marketItems: [item], purchasedSlots: [], countdown: '01:00', buyMarketItem: async (...args: unknown[]) => { purchases.push(args); return {}; } };
  const render = component('../src/components/minigame/MarketplaceView.tsx', { '@/hooks/useMinigame': { useMinigame: () => game } });
  let tree = render('MarketplaceView');
  const buyButton = nodes(tree).find(n => n.type === 'Button' && typeof n.props.onClick === 'function');
  assert.ok(buyButton);
  buyButton.props.onClick();
  tree = render('MarketplaceView');
  let selector = nodes(tree).find(n => n.type === 'CardSelectorDialog');
  assert.deepEqual(selector.props.eligibleCardIds, ['allowed']);
  selector.props.onCardSelected({ id: 'allowed' });
  game.cycleId = 42;
  game.marketItems = [{ ...item, price: 800 }];
  tree = render('MarketplaceView');
  selector = nodes(tree).find(n => n.type === 'CardSelectorDialog');
  selector.props.onCardSelected({ id: 'allowed' });
  await Promise.resolve();
  assert.equal(purchases.length, 1);
  assert.equal((purchases[0][0] as typeof item).price, 500);
  assert.deepEqual(Array.from(purchases[0][1] as string[]), ['allowed', 'allowed']);
  assert.equal(purchases[0][2], 41);
});
