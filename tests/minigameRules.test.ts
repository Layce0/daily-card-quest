import { test } from 'node:test';
import assert from 'node:assert/strict';
import { winsRarityGuess } from '../src/lib/minigameRules.ts';

test('the central card is compared to the previous card, not itself', () => {
  assert.equal(winsRarityGuess({ rarity: 'rare' }, { rarity: 'epic' }, 'higher'), true);
  assert.equal(winsRarityGuess({ rarity: 'epic' }, { rarity: 'rare' }, 'higher'), false);
});

test('lower prediction retains the existing equal-rarity rule', () => {
  assert.equal(winsRarityGuess({ rarity: 'rare' }, { rarity: 'rare' }, 'lower_or_equal'), true);
  assert.equal(winsRarityGuess({ rarity: 'rare' }, { rarity: 'rare' }, 'higher'), false);
});