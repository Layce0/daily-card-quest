export const GRANTABLE_PACK_TYPES = ['standard', 'lucky', 'ultra', 'noel'] as const;
export type GrantablePackType = (typeof GRANTABLE_PACK_TYPES)[number];

export const GRANT_MIN_CARDS = 1;
export const GRANT_MAX_CARDS = 50;
export const GRANT_MIN_LUCK = 1;
export const GRANT_MAX_LUCK = 5;

export interface GrantPackRequest {
  packType: GrantablePackType;
  cardCount: number;
  luck: number;
}

/** Server-side validation for the administrator "offer a booster" action. */
export function parseGrantPackRequest(raw: unknown): { ok: true; request: GrantPackRequest } | { ok: false; error: string } {
  const body = (raw ?? {}) as Record<string, unknown>;
  const packType = String(body.packType ?? 'standard');
  if (!(GRANTABLE_PACK_TYPES as readonly string[]).includes(packType)) {
    return { ok: false, error: 'Type de booster inconnu' };
  }

  const cardCount = Math.round(Number(body.packCount) || 0);
  if (cardCount < GRANT_MIN_CARDS || cardCount > GRANT_MAX_CARDS) {
    return { ok: false, error: 'Nombre de cartes invalide' };
  }

  const luck = Math.min(GRANT_MAX_LUCK, Math.max(GRANT_MIN_LUCK, Number(body.packLuck) || 1));
  return { ok: true, request: { packType: packType as GrantablePackType, cardCount, luck } };
}

export function grantPackName(packType: GrantablePackType, cardCount: number): string {
  if (packType === 'noel') return `Booster de Noël (${cardCount} cartes)`;
  if (packType === 'lucky') return `Pack Chanceux (${cardCount} cartes)`;
  if (packType === 'ultra') return `Pack Ultra Chanceux (${cardCount} cartes)`;
  return `Pack Standard (${cardCount} cartes)`;
}
