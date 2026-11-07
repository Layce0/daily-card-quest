import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MINIGAME_SHOP_CATALOG as catalog, getCycleMarketItems, getCycleId, findCatalogItem, MARKET_CYCLE_DURATION_MS, MARKET_SLOTS } from '../supabase/functions/_shared/challenge/catalog.ts';

test('100 articles distincts avec des récompenses non vides', () => {
  assert.equal(catalog.length, 100);
  assert.equal(new Set(catalog.map(item => item.id)).size, 100);
  for (const item of catalog) {
    assert.ok(Object.values(item.reward).some(value => Array.isArray(value) ? value.length > 0 : typeof value === 'number' && value > 0), item.id);
    for (const potion of item.reward.potions ?? []) assert.ok(potion.durationHours >= 1, item.id);
    for (const reward of [...(item.reward.cards ?? []), ...(item.reward.jokers ?? [])]) assert.ok(reward.count >= 1, item.id);
    if (item.reward.packs?.some(pack => pack.type === 'halloween') || [...(item.reward.cards ?? []), ...(item.reward.jokers ?? [])].some(reward => reward.rarity === 'event')) assert.equal(item.requiresHalloween, true, item.id);
    if (item.reward.dailyRecharges !== undefined) assert.ok([1, 2].includes(item.reward.dailyRecharges));
  }
});

test('sélection déterministe de 12 articles selon les quotas et Halloween', () => {
  for (const cycle of [0, 1, 2, 42, 12345, 5923456]) {
    for (const halloween of [false, true]) {
      const items = getCycleMarketItems(cycle, halloween);
      assert.equal(items.length, MARKET_SLOTS);
      assert.equal(new Set(items.map(item => item.id)).size, 12);
      assert.deepEqual(items.slice(0, 11).map(item => item.tier), [1,1,1,1,2,2,2,2,3,3,4]);
      assert.ok([5, 6].includes(items[11].tier));
      assert.deepEqual(items, getCycleMarketItems(cycle, halloween));
      if (!halloween) assert.ok(items.every(item => !item.requiresHalloween));
    }
  }
});

test('récompenses multiples et bonus promis', () => {
  const reward = (id: string) => findCatalogItem(id)!.reward;
  assert.deepEqual(reward('pack_bundle_master').jokers, [{ rarity: 'rare', count: 2 }]);
  assert.deepEqual(reward('relic_full_pantheon').jokers, [{ rarity: 'epic', count: 1 }, { rarity: 'legendary', count: 1 }]);
  assert.deepEqual(reward('relic_infinity_deck').cards, [{ rarity: 'legendary', count: 2 }]);
  assert.deepEqual(reward('joker_legendary_x2').jokers, [{ rarity: 'legendary', count: 2 }]);
  assert.deepEqual(reward('pack_bundle_ultimate_halloween').jokers, [{ rarity: 'event', count: 1 }]);
  assert.equal(reward('daily_double_pass').dailyRecharges, 2);
  for (const item of catalog) for (const pack of item.reward.packs ?? []) {
    if (pack.type === 'halloween' && pack.name.includes('x2')) assert.equal(pack.lucky, true);
    if (pack.lucky) assert.equal(pack.type, 'halloween');
  }
});

test('helpers et absence totale d’imports dans le module partagé', () => {
  assert.equal(getCycleId(MARKET_CYCLE_DURATION_MS - 1), 0);
  assert.equal(getCycleId(MARKET_CYCLE_DURATION_MS), 1);
  assert.equal(findCatalogItem('inconnu'), undefined);
  assert.equal(findCatalogItem(catalog[0].id), catalog[0]);
  const source = readFileSync(new URL('../supabase/functions/_shared/challenge/catalog.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\bimport\s*(?:[({*'"]|[\w]+\s+from)/);
});
