import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MINIGAME_SHOP_CATALOG } from '../supabase/functions/_shared/challenge/catalog.ts';
import { resolveJokerCards } from '../supabase/functions/_shared/challenge/jokers.ts';

const poolFor = (rarity: string) => Array.from({ length: 8 }, (_, index) => ({ id: `${rarity}-${index}`, rarity }));

test('triple epic joker resolves three choices independently of pool search order', () => {
  const item = MINIGAME_SHOP_CATALOG.find(item => item.id === 'joker_epic_trio');
  assert.ok(item);
  const ids = ['epic-7', 'epic-3', 'epic-5'];
  assert.deepEqual(resolveJokerCards(item.reward, ids, poolFor).map(card => card.id), ids);
});

test('all single, multiple, mixed-rarity and event joker bundles resolve every required choice', () => {
  const items = MINIGAME_SHOP_CATALOG.filter(item => item.reward.jokers?.length);
  assert.ok(items.length > 1);
  for (const item of items) {
    const rarities = (item.reward.jokers ?? []).flatMap(joker => Array(joker.count).fill(joker.rarity));
    const ids = rarities.map((rarity, index) => `${rarity}-${7 - index}`);
    const cards = resolveJokerCards(item.reward, ids, poolFor);
    assert.deepEqual(cards.map(card => card.id), ids, item.id);
    assert.deepEqual(cards.map(card => card.rarity), rarities, item.id);
  }
});

test('missing, extra, unavailable and wrong-rarity selections remain rejected', () => {
  const reward = { jokers: [{ rarity: 'epic' as const, count: 2 }] };
  for (const ids of [[], ['epic-7'], ['epic-7', 'epic-3', 'epic-5'], ['epic-7', 'rare-3'], ['epic-7', 'epic-missing']]) {
    assert.throws(() => resolveJokerCards(reward, ids, poolFor));
  }
  assert.throws(() => resolveJokerCards({}, ['epic-7'], poolFor));
});

test('choosing the same card twice still delivers two copies', () => {
  const cards = resolveJokerCards({ jokers: [{ rarity: 'rare', count: 2 }] }, ['rare-7', 'rare-7'], poolFor);
  assert.deepEqual(cards.map(card => card.id), ['rare-7', 'rare-7']);
});