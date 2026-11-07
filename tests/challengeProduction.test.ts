import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHALLENGE_TIERS, guessOdds, winsRarityGuess } from '../supabase/functions/_shared/challenge/rules';
import { interpolateWeights } from '../supabase/functions/_shared/challenge/probabilities';
import { getCycleId, MARKET_CYCLE_DURATION_MS, MINIGAME_SHOP_CATALOG } from '../supabase/functions/_shared/challenge/catalog';

test('seven cashout tiers pay 15, 40, 100, 250, 600, 1400 and 3500 coins', () => {
  assert.deepEqual(CHALLENGE_TIERS.map(t => t.coins), [15, 40, 100, 250, 600, 1400, 3500]);
});
test('jackpot delivers five ultra cards and one guaranteed legendary', () => {
  assert.equal(CHALLENGE_TIERS[6].pack?.cardCount, 5);
  assert.equal(CHALLENGE_TIERS[6].pack?.type, 'ultra');
  assert.equal(CHALLENGE_TIERS[6].cardRarity, 'legendary');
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