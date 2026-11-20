import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isValidMarketPrice, marketItemPrice } from '../supabase/functions/_shared/challenge/prices.ts';

test('custom market prices replace catalogue prices for the specified item only', () => {
  assert.equal(marketItemPrice({ id: 'potion_luck_10', price: 120 }, { potion_luck_10: 321 }), 321);
  assert.equal(marketItemPrice({ id: 'other', price: 250 }, { potion_luck_10: 321 }), 250);
});
test('zero is a valid custom price and removing an override restores the original', () => {
  assert.equal(marketItemPrice({ id: 'a', price: 120 }, { a: 0 }), 0);
  assert.equal(marketItemPrice({ id: 'a', price: 120 }, {}), 120);
});
test('prices must be nonnegative whole numbers supported by the wallet', () => {
  for (const invalid of [-1, 1.5, NaN, Infinity, 2147483648]) assert.equal(isValidMarketPrice(invalid), false);
  for (const valid of [0, 321, 2147483647]) assert.equal(isValidMarketPrice(valid), true);
});