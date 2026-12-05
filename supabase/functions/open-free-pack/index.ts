import { readChallengeBoosts } from '../_shared/challenge/boosts.ts';
import { interpolateWeights } from '../_shared/challenge/probabilities.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};


// In-memory rate limiter
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 10;

const checkRateLimit = (userId: string): { allowed: boolean; retryAfter?: number } => {
  const now = Date.now();
  const entry = rateLimitMap.get(userId);

  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(userId, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true };
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return { allowed: false, retryAfter: Math.ceil((entry.resetTime - now) / 1000) };
  }

  entry.count++;
  return { allowed: true };
};

// Probability tables are now fetched from the database (pack_probability_tables)
// Fallback in case DB is empty
const FALLBACK_WEIGHTS: Record<string, number> = { common: 60, rare: 25, epic: 12, legendary: 3 };

function generateWeightedCards(cards: any[], weights: Record<string, number>, count: number): any[] {
  const rarityOrder = ['common', 'rare', 'epic', 'legendary'];
  const cardsByRarity = cards.reduce((acc: Record<string, any[]>, card: any) => {
    const rarity = card.rarity as string;
    if (!acc[rarity]) acc[rarity] = [];
    acc[rarity].push(card);
    return acc;
  }, {});

  const effectiveWeights: Record<string, number> = {};
  rarityOrder.forEach((rarity) => {
    effectiveWeights[rarity] = cardsByRarity[rarity]?.length ? Math.max(0, Number(weights[rarity] ?? 0)) : 0;
  });

  let totalWeight = rarityOrder.reduce((sum, rarity) => sum + effectiveWeights[rarity], 0);
  if (totalWeight <= 0) {
    rarityOrder.forEach((rarity) => {
      if (cardsByRarity[rarity]?.length) effectiveWeights[rarity] = 1;
    });
    totalWeight = rarityOrder.reduce((sum, rarity) => sum + effectiveWeights[rarity], 0);
  }

  const pickRarity = () => {
    let roll = Math.random() * totalWeight;
    let selected = 'common';
    for (let ri = 0; ri < rarityOrder.length; ri++) {
      const rarity = rarityOrder[ri];
      roll -= effectiveWeights[rarity];
      if (roll <= 0) { selected = rarity; break; }
    }
    return selected;
  };

  const result: any[] = [];
  for (let i = 0; i < count; i++) {
    const rarity = pickRarity();
    const pool = cardsByRarity[rarity] ?? cards;
    result.push(pool[Math.floor(Math.random() * pool.length)]);
  }
  return result;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAnon = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } }
    });
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const authResult = await supabaseAnon.auth.getUser();
    const authUser = authResult.data.user;
    const userError = authResult.error;
    if (userError || !authUser) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const userId = authUser.id;

    // Rate limit
    const rl = checkRateLimit(userId);
    if (!rl.allowed) {
      return new Response(JSON.stringify({
        success: false,
        code: 'FREE_PACK_RATE_LIMIT',
        error: 'Too many requests',
        retryAfter: rl.retryAfter,
      }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Retry-After': String(rl.retryAfter) }
      });
    }

    // Free packs are unlimited — no cooldown

    // Fetch cards, active boost lookups, challenge boosts, and probability table in parallel
    const nowIso = new Date().toISOString();
    const [cardsRes, redemptionsRes, wsClaimsRes, challengeBoosts, probRes] = await Promise.all([
      supabaseAdmin.from('cards').select('*').is('booster_id', null),
      supabaseAdmin.from('code_redemptions').select('code_id, boost_expires_at').eq('user_id', userId).gt('boost_expires_at', nowIso),
      supabaseAdmin.from('winstreak_claims').select('reward_id, boost_expires_at').eq('user_id', userId).gt('boost_expires_at', nowIso),
      readChallengeBoosts(supabaseAdmin, userId),
      supabaseAdmin.from('pack_probability_tables').select('*').eq('pack_type', 'free'),
    ]);

    if (cardsRes.error) throw cardsRes.error;
    const cards = cardsRes.data;
    if (!cards || cards.length === 0) {
      return new Response(JSON.stringify({ error: 'No cards available' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
    if (probRes.error) throw probRes.error;
    const probRows = probRes.data;

    let luckMultiplier = 1;
    let bonusCards = 0;
    let cardMultiplier = 1;

    const applyBoost = (rewardType: string, config: Record<string, any>) => {
      if (rewardType === 'boost_luck' && config?.multiplier) {
        luckMultiplier = Math.max(luckMultiplier, config.multiplier);
      }
      if (rewardType === 'boost_pack') {
        if (config?.bonus) bonusCards = Math.max(bonusCards, config.bonus);
        if (config?.multiplier) cardMultiplier = Math.max(cardMultiplier, config.multiplier);
      }
    };

    const codeIds = (redemptionsRes.data || []).map((r: any) => r.code_id);
    const rewardIds = (wsClaimsRes.data || []).map((c: any) => c.reward_id);

    const [codesRes, rewardsRes] = await Promise.all([
      codeIds.length > 0
        ? supabaseAdmin.from('reward_codes').select('id, reward_type, reward_config').in('id', codeIds)
        : Promise.resolve({ data: [] as any[] }),
      rewardIds.length > 0
        ? supabaseAdmin.from('winstreak_rewards').select('id, reward_type, reward_config').in('id', rewardIds)
        : Promise.resolve({ data: [] as any[] }),
    ]);

    (codesRes.data || []).forEach((code: any) => applyBoost(code.reward_type, code.reward_config as Record<string, any>));
    (rewardsRes.data || []).forEach((r: any) => applyBoost(r.reward_type, r.reward_config as Record<string, any>));

    luckMultiplier = Math.max(luckMultiplier, challengeBoosts.luck);
    bonusCards = Math.max(bonusCards, challengeBoosts.bonus);
    cardMultiplier = Math.max(cardMultiplier, challengeBoosts.count);

    // Apply pack boost to card count
    let finalCardCount = 5; // free pack = 5 cards
    finalCardCount = Math.round(finalCardCount * cardMultiplier) + bonusCards;

    // Build lookup: { luck_multiplier: { rarity: rate } }
    const dbTable: Record<number, Record<string, number>> = {};
    (probRows || []).forEach((row: any) => {
      dbTable[Number(row.luck_multiplier)] = {
        common: Number(row.common_rate),
        rare: Number(row.rare_rate),
        epic: Number(row.epic_rate),
        legendary: Number(row.legendary_rate),
      };
    });

    const effectiveLuck = luckMultiplier > 1 ? luckMultiplier : 1;
    const weights = interpolateWeights(dbTable, effectiveLuck, FALLBACK_WEIGHTS);

    const selectedCards = generateWeightedCards(cards, weights, finalCardCount);

    // Insert cards server-side
    const { error: insertError } = await supabaseAdmin
      .from('user_cards')
      .insert(selectedCards.map((c: any) => ({ user_id: userId, card_id: c.id })));

    if (insertError) throw insertError;

    // Update daily cooldown timestamp (mandatory, fail hard if it can't persist)
    const { error: streakUpdateError } = await supabaseAdmin
      .from('user_streaks')
      .upsert({ user_id: userId, last_free_pack_at: nowIso }, { onConflict: 'user_id' });

    if (streakUpdateError) throw streakUpdateError;

    return new Response(JSON.stringify({ success: true, cards: selectedCards }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('open-free-pack error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
