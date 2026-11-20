import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHALLENGE_TIERS, CHALLENGE_MAX_STREAK, tierForStreak, guessOdds, winsRarityGuess } from '../supabase/functions/_shared/challenge/rules.ts';
import { interpolateWeights } from '../supabase/functions/_shared/challenge/probabilities.ts';
import { getCycleId, MARKET_CYCLE_DURATION_MS, MINIGAME_SHOP_CATALOG } from '../supabase/functions/_shared/challenge/catalog.ts';

test('challenge has twenty consecutive cashout tiers and ends at streak 20', () => {
  assert.equal(CHALLENGE_MAX_STREAK, 20);
  assert.deepEqual(CHALLENGE_TIERS.map(t => t.level), Array.from({ length: 20 }, (_, index) => index + 1));
  assert.deepEqual(CHALLENGE_TIERS.map(t => t.coins), [15, 40, 100, 250, 600, 1400, 3500, 8000, 20000, 50000, 65000, 85000, 110000, 140000, 180000, 225000, 280000, 340000, 415000, 500000]);
});
test('tier 20 pays 500000 coins rather than 50000', () => {
  assert.equal(tierForStreak(20)?.coins, 500000);
});
test('all twenty tiers pay coins only, with no pack, potion or card bonus', () => {
  for (const tier of CHALLENGE_TIERS) {
    assert.equal(tier.pack, undefined);
    assert.equal(tier.potion, undefined);
    assert.equal(tier.cardRarity, undefined);
  }
});
test('equal rarity only wins the lower-or-equal prediction', () => {
  assert.equal(winsRarityGuess('epic', 'epic', 'higher'), false);
  assert.equal(winsRarityGuess('epic', 'epic', 'lower_or_equal'), true);
});
test('odds exclude the reference card from the next draw', () => {
  assert.deepEqual(guessOdds('rare', { common: 1, rare: 1, epic: 1, legendary: 1 }), { higher: 2 / 3, lowerOrEqual: 1 / 3 });
});
test('market rotates on fixed five-minute boundaries', () => {
  assert.equal(MARKET_CYCLE_DURATION_MS, 300000);
  assert.equal(getCycleId(299999), 0);
  assert.equal(getCycleId(300000), 1);
});
test('10 percent potion interpolates the admin probability table rather than falling back', () => {
  const table = { 1: { common: 61, rare: 30, epic: 8, legendary: 1 }, 1.5: { common: 53.5, rare: 32.5, epic: 12, legendary: 2 } };
  const result = interpolateWeights(table, 1.1, table[1]);
  assert.ok(Math.abs(result.epic - 8.8) < 1e-9);
  assert.ok(Math.abs(result.legendary - 1.2) < 1e-9);
});
test('double joker really requires two selected cards', () => {
  const double = MINIGAME_SHOP_CATALOG.find(item => item.title.toLowerCase().includes('double joker'));
  assert.ok(double);
  assert.equal(double.reward.jokers?.reduce((sum, joker) => sum + joker.count, 0), 2);
});