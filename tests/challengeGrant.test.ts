import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  GRANT_MAX_CARDS,
  GRANTABLE_PACK_TYPES,
  grantPackName,
  parseGrantPackRequest,
} from '../supabase/functions/_shared/challenge/grant.ts';

describe('grant_pack request validation', () => {
  it('accepts a Christmas booster of 10 cards at neutral luck', () => {
    const parsed = parseGrantPackRequest({ packType: 'noel', packCount: 10 });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.request).toEqual({ packType: 'noel', cardCount: 10, luck: 1 });
    }
  });

  it('rejects a booster type the server cannot draw', () => {
    const parsed = parseGrantPackRequest({ packType: 'mythic', packCount: 5 });
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toBe('Type de booster inconnu');
  });

  it('rejects an empty booster and one bigger than the server limit', () => {
    expect(parseGrantPackRequest({ packType: 'standard', packCount: 0 }).ok).toBe(false);
    expect(parseGrantPackRequest({ packType: 'standard', packCount: GRANT_MAX_CARDS + 1 }).ok).toBe(false);
    expect(parseGrantPackRequest({ packType: 'standard', packCount: GRANT_MAX_CARDS }).ok).toBe(true);
  });

  it('clamps the luck multiplier into the supported range', () => {
    const high = parseGrantPackRequest({ packType: 'ultra', packCount: 5, packLuck: 99 });
    const low = parseGrantPackRequest({ packType: 'ultra', packCount: 5, packLuck: 0.2 });
    expect(high.ok && high.request.luck).toBe(5);
    expect(low.ok && low.request.luck).toBe(1);
  });

  it('names each offered booster with its card count', () => {
    expect(grantPackName('noel', 10)).toBe('Booster de Noël (10 cartes)');
    expect(grantPackName('lucky', 5)).toBe('Pack Chanceux (5 cartes)');
    expect(GRANTABLE_PACK_TYPES).toEqual(['standard', 'lucky', 'ultra', 'noel']);
  });

  it('keeps the edge function on the shared validator and the server inventory', () => {
    const source = readFileSync(new URL('../supabase/functions/manage-user-account/index.ts', import.meta.url), 'utf8');
    expect(source).toContain('parseGrantPackRequest');
    expect(source).toContain('from("challenge_inventory")');
    expect(source).toContain('CHRISTMAS_BOOSTER_ID');
  });
});
