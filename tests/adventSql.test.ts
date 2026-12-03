import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Structural guards only: these tests do not execute PostgreSQL or prove live rollback/concurrency.
const sql = readFileSync(new URL('../drizzle/migrations/0014_advent_atomic_claim.sql', import.meta.url), 'utf8');
const original = readFileSync(new URL('../drizzle/migrations/0011_advent_calendar.sql', import.meta.url), 'utf8');
const restored = readFileSync(new URL('../drizzle/migrations/0018_restore_advent_atomic_claim.sql', import.meta.url), 'utf8');

test('deployment repair restores the exact atomic receipt contract expected by claim-advent', () => {
  assert.equal(restored.trim(), sql.replace(/^BEGIN;\s*/, '').replace(/\s*COMMIT;\s*$/, '').trim());
});

test('SQL structure: additive receipt migration and service-only security definer RPC', () => {
  assert.match(sql, /ALTER TABLE public\.advent_claims ADD COLUMN IF NOT EXISTS receipt jsonb/i);
  assert.match(sql, /CREATE FUNCTION public\.advent_claim_commit\(_user_id uuid, _day integer, _reward jsonb, _cards jsonb\)/i);
  assert.match(sql, /SECURITY DEFINER\s+SET search_path = public/i);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.advent_claim_commit\(uuid, integer, jsonb, jsonb\) FROM PUBLIC, anon, authenticated/i);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.advent_claim_commit\(uuid, integer, jsonb, jsonb\) TO service_role/i);
  assert.doesNotMatch(sql, /(?:CREATE|ALTER|DROP) POLICY|GRANT .* TO (?:PUBLIC|anon|authenticated)|challenge_inventory|add_streak_shields/i);
  assert.equal((sql.match(/CREATE FUNCTION/gi) ?? []).length, 1);
  assert.match(sql, /^BEGIN;[\s\S]*COMMIT;\s*$/);
});

test('SQL structure: parent lock precedes receipt lookup, replay precedes every write', () => {
  const lock = sql.indexOf('FROM public.profiles WHERE id = _user_id FOR UPDATE');
  const lookup = sql.indexOf('SELECT * INTO existing FROM public.advent_claims');
  const replay = sql.indexOf('RETURN existing.receipt');
  const insert = sql.indexOf('INSERT INTO public.user_cards');
  assert.ok(lock >= 0 && lookup > lock && replay > lookup && insert > replay);
  assert.match(sql, /IF NOT FOUND THEN RAISE EXCEPTION 'Profil introuvable/);
  assert.match(sql, /'alreadyClaimed', true, 'cards', '\[\]'::jsonb/);
  assert.match(original, /PRIMARY KEY \(user_id, day\)/);
});

test('SQL structure: all cards and full reward/receipt commit together without swallowed exceptions', () => {
  assert.match(sql, /FOR entry IN SELECT value FROM jsonb_array_elements\(_cards\) LOOP/);
  assert.match(sql, /INSERT INTO public\.user_cards\(user_id, card_id\)/);
  assert.match(sql, /RETURNING id, obtained_at INTO inventory_id, obtained/);
  assert.match(sql, /'reward', _reward, 'cards', delivered/);
  assert.match(sql, /INSERT INTO public\.advent_claims\(user_id, day, reward, receipt\)\s+VALUES \(_user_id, _day, _reward, result\)/);
  assert.doesNotMatch(sql, /EXCEPTION\s+WHEN|ON CONFLICT|COMMIT;[\s\S]*INSERT/i);
  assert.match(sql, /AT TIME ZONE 'UTC'/);
  assert.match(sql, /jsonb_array_length\(_cards\) IS DISTINCT FROM \(_reward->'pack'->>'cardCount'\)::integer/);
  assert.match(sql, /c\.release_date <= today/);
  assert.equal((sql.match(/b0d006d5-69e3-4282-8346-49717b139b44/g) ?? []).length, 2);
});
