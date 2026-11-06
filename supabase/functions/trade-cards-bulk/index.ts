import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const TRADE_CONFIG = {
  common:    { required: 6, reward: 2,  keep: 1 },
  rare:      { required: 6, reward: 4,  keep: 1 },
  epic:      { required: 6, reward: 7,  keep: 1 },
  legendary: { required: 4, reward: 15, keep: 1 },
};

const VALID_RARITIES = ['common', 'rare', 'epic', 'legendary'];
const FALLBACK_WEIGHTS = { common: 60, rare: 25, epic: 12, legendary: 3 };

function generateWeightedCards(cards, weights, count) {
  const rarityOrder = ['common', 'rare', 'epic', 'legendary'];
  const cardsByRarity = cards.reduce((acc, card) => {
    if (!acc[card.rarity]) acc[card.rarity] = [];
    acc[card.rarity].push(card);
    return acc;
  }, {});
  const effectiveWeights = {};
  rarityOrder.forEach(r => { effectiveWeights[r] = cardsByRarity[r]?.length ? Math.max(0, Number(weights[r] ?? 0)) : 0; });
  let totalWeight = rarityOrder.reduce((s, r) => s + effectiveWeights[r], 0);
  if (totalWeight <= 0) { rarityOrder.forEach(r => { if (cardsByRarity[r]?.length) effectiveWeights[r] = 1; }); totalWeight = rarityOrder.reduce((s,r)=>s+effectiveWeights[r],0); }
  const pickRarity = () => { let roll = Math.random()*totalWeight, sel='common'; for(const r of rarityOrder){roll-=effectiveWeights[r];if(roll<=0){sel=r;break;}}return sel;};
  const result = [];
  for(let i=0;i<count;i++){const r=pickRarity();const pool=cardsByRarity[r]??cards;result.push(pool[Math.floor(Math.random()*pool.length)]);}
  return result;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAdmin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'));
    const supabaseAnon = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY'), { global: { headers: { Authorization: authHeader } } });

    const authUser = (await supabaseAnon.auth.getUser()).data.user;
    if (!authUser) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    const userId = authUser.id;

    const { plan } = await req.json();
    if (!Array.isArray(plan) || plan.length === 0) return new Response(JSON.stringify({ error: 'Missing plan' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

    const uniqueCardIds = [...new Set(plan.map(e => e.cardId))];
    const { data: ownedRows, error: ownedError } = await supabaseAdmin.from('user_cards').select('id, card_id').eq('user_id', userId).in('card_id', uniqueCardIds);
    if (ownedError) throw ownedError;

    const ownedByCard = {};
    for (const row of ownedRows ?? []) { if (!ownedByCard[row.card_id]) ownedByCard[row.card_id] = []; ownedByCard[row.card_id].push(row.id); }

    const scheduledForDeletion = new Set();
    const allIdsToDelete = [];
    let totalRewardCount = 0;

    for (const entry of plan) {
      const config = TRADE_CONFIG[entry.rarity];
      if (!config || !VALID_RARITIES.includes(entry.rarity)) continue;
      const available = (ownedByCard[entry.cardId] ?? []).filter(id => !scheduledForDeletion.has(id));
      if (available.length < config.required) continue;
      const toDelete = available.slice(0, config.required - config.keep);
      toDelete.forEach(id => { scheduledForDeletion.add(id); allIdsToDelete.push(id); });
      totalRewardCount += config.reward;
    }

    if (allIdsToDelete.length === 0) return new Response(JSON.stringify({ error: 'No valid trades' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

    const { error: deleteError } = await supabaseAdmin.from('user_cards').delete().in('id', allIdsToDelete);
    if (deleteError) throw deleteError;

    let luckMult = 1, bonusCards = 0, cardMult = 1;
    const boostNow = new Date().toISOString();
    const applyBoost = (rt, cfg) => { if(rt==='boost_luck'&&cfg?.multiplier) luckMult=Math.max(luckMult,Number(cfg.multiplier)); if(rt==='boost_pack'){if(cfg?.bonus)bonusCards=Math.max(bonusCards,Number(cfg.bonus));if(cfg?.multiplier)cardMult=Math.max(cardMult,Number(cfg.multiplier));} };
    const { data: cr } = await supabaseAdmin.from('code_redemptions').select('code_id').eq('user_id', userId).gt('boost_expires_at', boostNow);
    if (cr?.length) { const { data: codes } = await supabaseAdmin.from('reward_codes').select('reward_type, reward_config').in('id', cr.map(b => b.code_id)); codes?.forEach(c => applyBoost(c.reward_type, c.reward_config || {})); }
    const { data: wc } = await supabaseAdmin.from('winstreak_claims').select('reward_id').eq('user_id', userId).gt('boost_expires_at', boostNow);
    if (wc?.length) { const { data: rws } = await supabaseAdmin.from('winstreak_rewards').select('reward_type, reward_config').in('id', wc.map(c => c.reward_id)); rws?.forEach(r => applyBoost(r.reward_type, r.reward_config || {})); }

    let { data: allCards, error: cardsError } = await supabaseAdmin.from('cards').select('*').is('booster_id', null);
    if (!allCards || allCards.length === 0) {
      const { data: fallbackCards } = await supabaseAdmin.from('cards').select('*');
      allCards = fallbackCards || [];
    }
    if (!allCards?.length) return new Response(JSON.stringify({ error: 'No cards' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

    const { data: probRows } = await supabaseAdmin.from('pack_probability_tables').select('*').eq('pack_type', 'trade');
    let weights = FALLBACK_WEIGHTS;
    if (probRows?.length) { const row = probRows.find(r => Number(r.luck_multiplier) === luckMult) ?? probRows.find(r => Number(r.luck_multiplier) === 1) ?? probRows[0]; weights = { common: Number(row.common_rate), rare: Number(row.rare_rate), epic: Number(row.epic_rate), legendary: Number(row.legendary_rate) }; }
    if (luckMult > 1 && !probRows?.some(r => Number(r.luck_multiplier) === luckMult)) weights = { ...weights, rare: weights.rare*luckMult, epic: weights.epic*luckMult, legendary: weights.legendary*luckMult };

    const finalReward = Math.round(totalRewardCount * cardMult) + bonusCards;
    const rewardCards = generateWeightedCards(allCards, weights, finalReward);

    const { error: insertError } = await supabaseAdmin.from('user_cards').insert(rewardCards.map(card => ({ user_id: userId, card_id: card.id })));
    if (insertError) throw insertError;

    return new Response(JSON.stringify({ success: true, cards: rewardCards, deletedCount: allIdsToDelete.length, rewardCount: finalReward }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  } catch (error) {
    console.error('Bulk trade error:', error);
    return new Response(JSON.stringify({ error: 'Erreur serveur' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
