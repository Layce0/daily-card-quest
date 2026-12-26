// Use the shared public query interface, not a nominal SDK class tied to one import URL.
type BoostQueryResult = {
  data: { payload: { type: string; config: { multiplier?: number; bonus?: number } } }[] | null;
  error: unknown;
};
type BoostQuery = PromiseLike<BoostQueryResult> & {
  eq(column: string, value: string): BoostQuery;
  gt(column: string, value: string): BoostQuery;
};
type BoostClient = {
  from(table: 'challenge_inventory'): { select(columns: 'payload'): BoostQuery };
};

export async function readChallengeBoosts(client: BoostClient, userId: string) {
  const { data, error } = await client.from('challenge_inventory').select('payload').eq('user_id', userId).eq('kind', 'potion').gt('expires_at', new Date().toISOString());
  if (error) throw error;
  let luck = 1, bonus = 0, count = 1;
  for (const item of data || []) {
    const p = item.payload;
    if (p.type === 'boost_luck') luck = Math.max(luck, Number(p.config.multiplier) || 1);
    if (p.type === 'boost_pack') { bonus = Math.max(bonus, Number(p.config.bonus) || 0); count = Math.max(count, Number(p.config.multiplier) || 1); }
  }
  return { luck, bonus, count };
}