import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel: string) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('GlobalGifsOverlay filters placeholder Cliquez ici and unlinked buttons and caps z-index', () => {
  const src = read('src/components/GlobalGifsOverlay.tsx');
  assert.match(src, /item\.element_type === 'button'/);
  assert.match(src, /cliquez ici/);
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

test('PackOpeningAnimation, PackRevealFlow, and PackSummary sit above safe-area banner and hide underlying overlays', () => {
  const opening = read('src/components/PackOpeningAnimation.tsx');
  const reveal = read('src/components/shop/PackRevealFlow.tsx');
  const summary = read('src/components/shop/PackSummary.tsx');
  assert.match(opening, /z-\[110\]/);
  assert.match(reveal, /z-\[110\]/);
  assert.match(reveal, /env\(safe-area-inset-top/);
  assert.match(summary, /z-\[115\]/);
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
