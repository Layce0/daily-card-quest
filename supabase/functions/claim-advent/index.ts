import { createClient } from 'npm:@supabase/supabase-js@2';
import { ADVENT_REWARDS, CHRISTMAS_BOOSTER_ID, getUTCAdventDay } from '../_shared/advent.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const reply = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

async function checked<T>(query: PromiseLike<{ data: T; error: unknown }>): Promise<T> {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return reply({ error: 'Méthode non autorisée.' }, 405);

  try {
    const url = Deno.env.get('SUPABASE_URL');
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const anon = Deno.env.get('SUPABASE_ANON_KEY');
    if (!url || !key || !anon) return reply({ error: 'Service indisponible.' }, 503);

    const authorization = req.headers.get('Authorization');
    if (!authorization?.startsWith('Bearer ')) return reply({ error: 'Connexion requise.' }, 401);

    const auth = createClient(url, anon, { global: { headers: { Authorization: authorization } } });
    const { data: { user }, error: authError } = await auth.auth.getUser();
    if (!user || authError) return reply({ error: 'Connexion requise.' }, 401);

    const body = await req.json().catch(() => null);
    // Production has no preview protocol, even for admins: only the requested day is accepted.
    if (!body || typeof body !== 'object' || Array.isArray(body)
      || Object.keys(body).some(key => key !== 'day')
      || req.headers.has('x-advent-day-override')) {
      return reply({ error: 'Les simulations sont uniquement locales.' }, 400);
    }
    const day = body.day;
    if (!Number.isInteger(day) || day < 1 || day > 25) return reply({ error: 'Jour invalide.' }, 400);

    const now = new Date();
    const today = getUTCAdventDay(now);
    if (today === null || day !== today) {
      return reply({ error: 'Seul le cadeau du jour UTC, du 1 au 25 décembre, peut être récupéré.' }, 409);
    }

    const db = createClient(url, key);
    const existing = await checked(db.from('advent_claims')
      .select('day, reward, receipt').eq('user_id', user.id).eq('day', day).maybeSingle());
    if (existing) {
      return reply(existing.receipt ?? {
        success: true, day, reward: existing.reward ?? {}, alreadyClaimed: true, cards: [],
      });
    }

    const reward = ADVENT_REWARDS[day];
    const pack = reward.pack;
    if (!pack) throw new Error('Récompense de Noël non configurée.');
    const booster = await checked(db.from('boosters').select('*').eq('id', CHRISTMAS_BOOSTER_ID).maybeSingle());
    if (!booster) throw new Error('Booster de Noël introuvable.');
    const links = await checked(db.from('booster_cards')
      .select('card_id, rarity, custom_rarity, drop_rate').eq('booster_id', CHRISTMAS_BOOSTER_ID));
    const linkedIds = (links ?? []).map(link => link.card_id);
    let query = db.from('cards').select('*').lte('release_date', now.toISOString().slice(0, 10));
    query = linkedIds.length
      ? query.or(`booster_id.eq.${CHRISTMAS_BOOSTER_ID},id.in.(${linkedIds.join(',')})`)
      : query.eq('booster_id', CHRISTMAS_BOOSTER_ID);
    const pool = await checked(query);
    if (!pool?.length) throw new Error('Aucune carte de Noël publiée.');

    const linkById = new Map((links ?? []).map(link => [link.card_id, link]));
    const colors = booster.rarity_colors ?? {};
    const weighted = pool.map(card => {
      const link = linkById.get(card.id);
      const rarity = link?.rarity ?? card.rarity;
      const customRarity = link?.custom_rarity || 'Noël';
      const base = Number(link?.drop_rate ?? card.drop_rate ?? 20);
      if (!Number.isFinite(base) || base < 0) throw new Error('Probabilité de Noël invalide.');
      const weight = base * (rarity === 'epic' || rarity === 'legendary' ? pack.luck : 1);
      return {
        weight,
        card: {
          ...card,
          rarity,
          custom_rarity: customRarity,
          custom_rarity_color: colors[customRarity] || '#dc2626',
          custom_rarity_icon: colors['__icon_' + customRarity] || '\u{1F385}',
          card_back_url: booster.card_back_url ?? null,
        },
      };
    }).filter(item => item.weight > 0);
    const total = weighted.reduce((sum, item) => sum + item.weight, 0);
    if (!Number.isFinite(total) || total <= 0) throw new Error('Probabilités de Noël vides.');

    const cards = Array.from({ length: pack.cardCount }, () => {
      const random = crypto.getRandomValues(new Uint32Array(1))[0] / 0x100000000;
      let roll = random * total;
      for (const item of weighted) {
        roll -= item.weight;
        if (roll < 0) return item.card;
      }
      return weighted[weighted.length - 1].card;
    });

    // The only write: the RPC serializes concurrent requests and returns its stored receipt.
    const receipt = await checked(db.rpc('advent_claim_commit', {
      _user_id: user.id, _day: day, _reward: reward, _cards: cards,
    }));
    if (!receipt) throw new Error('Reçu de Noël absent.');
    return reply(receipt);
  } catch (error) {
    console.error('claim-advent:', error);
    return reply({ error: 'Impossible de récupérer ce cadeau. Réessayez.' }, 500);
  }
});
