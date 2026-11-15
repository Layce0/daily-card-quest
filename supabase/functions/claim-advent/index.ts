import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-advent-day-override, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const reply = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

// Reward definitions — mirrored from frontend useAdventCalendar.ts
const ADVENT_REWARDS: Record<number, Record<string, unknown>> = {
  1:  { booster: { type: 'standard', count: 1 } },
  2:  { potion: { type: 'boost_luck', multiplier: 1.2, durationHours: 1, name: 'Potion de Chance' } },
  3:  { pack: { type: 'noel_common', cardCount: 10, luck: 1, name: 'Double Booster de Noël (10 cartes)' } },
  4:  { potion: { type: 'boost_pack', bonus: 1, durationHours: 24, name: 'Potion de Packs' } },
  5:  { pack: { type: 'noel_common', cardCount: 5, luck: 1 } },
  6:  { booster: { type: 'standard', count: 1 }, potion: { type: 'boost_luck', multiplier: 1.2, durationHours: 1, name: 'Potion de Chance' } },
  7:  { shields: 1 },
  8:  { booster: { type: 'lucky', count: 1 } },
  9:  { booster: { type: 'standard', count: 1 }, potion: { type: 'boost_pack', bonus: 1, durationHours: 24, name: 'Potion de Packs' } },
  10: { potion: { type: 'boost_luck', multiplier: 1.35, durationHours: 2, name: 'Grande Potion de Chance' } },
  11: { booster: { type: 'standard', count: 2 } },
  12: { pack: { type: 'noel_rare', cardCount: 10, luck: 1.5 } },
  13: { booster: { type: 'lucky', count: 1 }, potion: { type: 'boost_luck', multiplier: 1.2, durationHours: 1, name: 'Potion de Chance' } },
  14: { booster: { type: 'lucky', count: 1 }, shields: 1 },
  15: { booster: { type: 'lucky', count: 1 } },
  16: { potion: { type: 'boost_luck', multiplier: 1.35, durationHours: 2, name: 'Grande Potion de Chance' } },
  17: { pack: { type: 'noel_epic', cardCount: 15, luck: 2 } },
  18: { booster: { type: 'lucky', count: 2 } },
  19: { shields: 2, potion: { type: 'boost_luck', multiplier: 1.35, durationHours: 2, name: 'Grande Potion' } },
  20: { booster: { type: 'lucky', count: 1 }, pack: { type: 'noel_rare', cardCount: 10, luck: 1.5 } },
  21: { pack: { type: 'noel_epic', cardCount: 15, luck: 2 }, booster: { type: 'lucky', count: 1 } },
  22: { booster: { type: 'lucky', count: 1 }, potion: { type: 'boost_luck', multiplier: 1.35, durationHours: 2, name: 'Grande Potion' } },
  23: { pack: { type: 'noel_legendary', cardCount: 20, luck: 3 }, booster: { type: 'lucky', count: 1 } },
  24: { booster: { type: 'lucky', count: 1 }, shields: 3, potion: { type: 'boost_luck', multiplier: 1.35, durationHours: 2, name: 'Grande Potion' } },
  25: { pack: { type: 'noel_legendary', cardCount: 20, luck: 3 }, booster: { type: 'lucky', count: 2 }, shields: 3, badge: 'noel_2024', avatarFrame: 'noel_gold_2024' },
};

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
    const day = Number(body?.day);
    if (!Number.isInteger(day) || day < 1 || day > 25) return reply({ error: 'Jour invalide.' }, 400);

    // Verify it's the right day (December, day matches)
    const now = new Date();
    const isDecember = now.getMonth() === 11; // 0-indexed
    const todayDay = now.getDate();
    // Allow dev override via header or body
    const devOverride = req.headers.get('x-advent-day-override') ?? body?.dayOverride;
    const effectiveDay = devOverride ? parseInt(String(devOverride)) : todayDay;

    if (isDecember && day !== effectiveDay) {
      return reply({ error: `Ce cadeau n'est pas disponible aujourd'hui. Ouvre le cadeau du ${effectiveDay} décembre !` }, 409);
    }

    const db = createClient(url, key);

    // Check already claimed
    const { data: existing } = await db
      .from('advent_claims')
      .select('day')
      .eq('user_id', user.id)
      .eq('day', day)
      .maybeSingle();

    if (existing) return reply({ error: 'Ce cadeau a déjà été récupéré.', alreadyClaimed: true }, 409);

    const reward = ADVENT_REWARDS[day] ?? {};

    // Apply rewards
    const tasks: Promise<unknown>[] = [];

    // Shields
    if (typeof reward.shields === 'number' && reward.shields > 0) {
      tasks.push(
        db.rpc('add_streak_shields', { _user_id: user.id, _count: reward.shields })
      );
    }

    // Potions / Boosters / Packs → store in challenge_inventory
    const inventoryItems: { kind: string; payload: unknown }[] = [];

    if (reward.booster) {
      const b = reward.booster as any;
      for (let i = 0; i < (b.count || 1); i++) {
        inventoryItems.push({ kind: 'booster', payload: { type: b.type, name: b.type === 'lucky' ? 'Booster Chanceux' : 'Booster Standard' } });
      }
    }

    if (reward.potion) {
      const p = reward.potion as any;
      inventoryItems.push({ kind: 'potion', payload: { type: p.type, name: p.name, config: { multiplier: p.multiplier, bonus: p.bonus, duration_hours: p.durationHours } } });
    }

    if (reward.pack) {
      const p = reward.pack as any;
      inventoryItems.push({ kind: 'advent_pack', payload: { packType: p.type, cardCount: p.cardCount, luck: p.luck, name: p.name || p.type } });
    }

    if (inventoryItems.length > 0) {
      tasks.push(
        db.from('challenge_inventory').insert(
          inventoryItems.map(item => ({ user_id: user.id, kind: item.kind, payload: item.payload }))
        )
      );
    }

    // Record the claim
    tasks.push(
      db.from('advent_claims').insert({ user_id: user.id, day, reward })
    );

    await Promise.all(tasks);

    return reply({ success: true, day, reward });
  } catch (error) {
    console.error('claim-advent:', error);
    return reply({ error: 'Impossible de récupérer ce cadeau. Réessayez.' }, 500);
  }
});
