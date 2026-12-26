import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel: string) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('Home initializes the auth user before restoring the last drawn card', () => {
  const src = read('src/pages/Index.tsx');
  const auth = src.indexOf('const { user, isLoading: authLoading, startGuestSession } = useAuth();');
  const restore = src.indexOf('useState<GameCard | null>(() => readLastDrawn(user?.id))');
  assert.ok(auth >= 0 && restore > auth, 'The lazy state initializer must not read user in its temporal dead zone');
});

test('GlobalGifsOverlay filters placeholder Cliquez ici, Badge, and unlinked (Copie) placeholders and caps z-index', () => {
  const src = read('src/components/GlobalGifsOverlay.tsx');
  assert.match(src, /item\.element_type === 'button'/);
  assert.match(src, /item\.element_type === 'badge'/);
  assert.match(src, /cliquez ici/);
  assert.match(src, /baseLabel\.endsWith\('badge'\)/);
  assert.match(src, /\\\(copie\\\)/);
  assert.match(src, /!hasAction/);
  assert.match(src, /Math\.min\(25/);
  assert.doesNotMatch(src, /9999/);
});

test('ActiveBoostsOverlay stays below booster reveal animations and respects safe-area top', () => {
  const src = read('src/components/ActiveBoostsOverlay.tsx');
  assert.doesNotMatch(src, /2147483647/);
  assert.match(src, /env\(safe-area-inset-top/);
  assert.match(src, /\bz-30\b/);
});

test('useHasCollectedToday respects cooldownHours parameter instead of hardcoding 1h', () => {
  const src = read('src/hooks/useCards.ts');
  const fnStart = src.indexOf('export const useHasCollectedToday');
  const fnEnd = src.indexOf('export const useCollectCard');
  const body = src.slice(fnStart, fnEnd);
  assert.match(body, /Math\.max\(1,\s*cooldownHours\)\s*\*\s*60\s*\*\s*60\s*\*\s*1000/);
});

test('IndexHalloween claims Christmas/event booster through collect-daily-card edge function', () => {
  const src = read('src/pages/IndexHalloween.tsx');
  assert.match(src, /invokeEdgeFunction<[^>]+>\('collect-daily-card'/);
  assert.doesNotMatch(src, /saveCardsToUserCollection/);
  assert.doesNotMatch(src, /drawChristmasPackCards/);
  assert.match(src, /\{!showPackReveal && <Navigation \/>\}/);
});

test('edgeFunctions.ts parses error payloads when supabase.functions.invoke returns { error }', () => {
  const src = read('src/lib/edgeFunctions.ts');
  assert.match(src, /if \(result\.error\)/);
  assert.match(src, /parseEdgeInvokeError\(result\.error\)/);
});

test('PackOpeningAnimation, PackRevealFlow, and PackSummary portal above safe-area banner and hide underlying overlays', () => {
  const opening = read('src/components/PackOpeningAnimation.tsx');
  const reveal = read('src/components/shop/PackRevealFlow.tsx');
  const summary = read('src/components/shop/PackSummary.tsx');
  assert.match(opening, /z-\[110\]/);
  assert.match(opening, /createPortal/);
  assert.match(reveal, /z-\[110\]/);
  assert.match(reveal, /createPortal/);
  assert.match(reveal, /env\(safe-area-inset-top/);
  assert.match(summary, /z-\[115\]/);
  assert.match(summary, /createPortal/);
});

test('Packs uses PackRevealFlow without redundant Minigame/Market tabs, and Home hides MinigameBadge', () => {
  const packs = read('src/pages/Packs.tsx');
  const home = read('src/pages/Index.tsx');
  const homeEvent = read('src/pages/IndexHalloween.tsx');
  assert.match(packs, /<PackRevealFlow/);
  assert.doesNotMatch(packs, /MinigameSection/);
  assert.doesNotMatch(home, /MinigameBadge/);
  assert.doesNotMatch(homeEvent, /MinigameBadge/);
});

test('collect-daily-card delivers the home booster through one atomic service-only RPC', () => {
  const src = read('supabase/functions/collect-daily-card/index.ts');
  const boosterBlock = src.slice(src.indexOf('mode === "christmas_booster" || mode === "event_booster"'), src.indexOf('let cards: any[] = [];'));
  const draw = boosterBlock.indexOf('const selectedCards = drawWeightedCards');
  const commit = boosterBlock.indexOf('.rpc("collect_booster_cards"');
  assert.ok(draw > 0 && commit > draw);
  // No separate cooldown write or card insert may remain outside the transaction.
  assert.doesNotMatch(boosterBlock, /\.update\(|\.insert\(/);

  const sql = read('drizzle/migrations/0019_atomic_booster_collect.sql');
  const lock = sql.indexOf('FROM public.profiles WHERE id = _user_id FOR UPDATE');
  const cooldown = sql.indexOf("'status', 'cooldown'");
  const insert = sql.indexOf('INSERT INTO public.user_cards');
  const update = sql.indexOf('UPDATE public.profiles SET last_daily_card_at');
  assert.ok(lock > 0 && cooldown > lock && insert > cooldown && update > insert);
  assert.doesNotMatch(sql, /EXCEPTION\s+WHEN/i);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.collect_booster_cards\(uuid, uuid\[\], integer\) FROM PUBLIC, anon, authenticated/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.collect_booster_cards\(uuid, uuid\[\], integer\) TO service_role/);
});

test('App launches into silent guest auth + offline cache without login redirect wall', () => {
  const authCtx = read('src/contexts/AuthContext.tsx');
  const guestFn = read('supabase/functions/guest-auth/index.ts');
  const cardsHook = read('src/hooks/useCards.ts');
  const home = read('src/pages/Index.tsx');
  const homeEvent = read('src/pages/IndexHalloween.tsx');
  assert.match(authCtx, /ensureGuestSession/);
  assert.match(guestFn, /guest\.flipz\.local/);
  assert.match(guestFn, /CODE_TAKEN/);
  assert.match(cardsHook, /readOfflineCache/);
  assert.doesNotMatch(home, /if \(!authLoading && !user\)\s*\{\s*navigate\('\/auth'\)/);
  assert.doesNotMatch(homeEvent, /if \(!authLoading && !user\)\s*\{\s*navigate\('\/auth'\)/);
});

test('OnboardingTutorial is streamlined and Collection shows French comma decimal progress', () => {
  const tour = read('src/components/OnboardingTutorial.tsx');
  const col = read('src/pages/Collection.tsx');
  const hero = read('src/components/CollectionProgressHero.tsx');
  assert.doesNotMatch(tour, /rarityCommonTitle/);
  assert.doesNotMatch(tour, /langTitle/);
  assert.match(col, /CollectionProgressHero/);
  assert.match(col, /newVisibleCount/);
  assert.match(hero, /toFixed\(1\)\.replace\('\.', ','\)/);
  assert.match(hero, /translate3d\(/);
});
