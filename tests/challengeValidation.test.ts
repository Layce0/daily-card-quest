import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { CHALLENGE_MAX_STREAK } from '../supabase/functions/_shared/challenge/rules.ts';

test('challenge request validation accepts streaks through 20 and rejects invalid streaks', () => {
  const source = readFileSync(new URL('../supabase/functions/challenge/index.ts', import.meta.url), 'utf8');
  const expression = source.match(/^const Body = (.+);$/m)?.[1];
  assert.ok(expression, 'The deployed request schema must be present');
  const body = new Function('z', 'CHALLENGE_MAX_STREAK', `return ${expression}`)(z, CHALLENGE_MAX_STREAK) as z.ZodType;
  for (const streak of [0, 10, 11, 19, 20]) {
    assert.equal(body.safeParse({ action: 'guess', streak }).success, true, `accept streak ${streak}`);
  }
  for (const streak of [-1, 20.5, 21]) {
    assert.equal(body.safeParse({ action: 'guess', streak }).success, false, `reject streak ${streak}`);
  }
});