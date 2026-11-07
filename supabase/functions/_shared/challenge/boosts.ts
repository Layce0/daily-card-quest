import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
export async function readChallengeBoosts(client: SupabaseClient, userId: string) {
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