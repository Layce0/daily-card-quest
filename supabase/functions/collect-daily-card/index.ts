import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { CHRISTMAS_BOOSTER_ID } from "../_shared/advent.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const drawWeightedCards = (pool: any[], bcMap: Map<string, any>, count: number, booster: any) => {
  const rarityColors = (booster?.rarity_colors as Record<string, string>) || {};
  const cardBack = booster?.card_back_url || "/christmas/card-back-noel.png";

  const enrichedPool = pool.map((c: any) => {
    const bc = bcMap.get(c.id);
    const customRarity = bc?.custom_rarity || c.custom_rarity || null;
    const isXmas =
      typeof customRarity === "string" &&
      ["noël", "noel", "christmas"].includes(customRarity.toLowerCase());
    const customColor = customRarity
      ? rarityColors[customRarity] || c.custom_rarity_color || (isXmas ? "#dc2626" : null)
      : null;
    const customIcon = customRarity
      ? rarityColors["__icon_" + customRarity] || c.custom_rarity_icon || (isXmas ? "🎅" : null)
      : null;

    return {
      ...c,
      rarity: bc?.rarity || c.rarity || "common",
      custom_rarity: customRarity,
      custom_rarity_color: customColor,
      custom_rarity_icon: customIcon,
      card_back_url: cardBack || c.card_back_url || null,
    };
  });

  const weighted = enrichedPool.map((c: any) => {
    const bc = bcMap.get(c.id);
    const weight = Math.max(0.0001, Number(bc?.drop_rate ?? (c.custom_rarity ? 20 : 30)));
    return { card: c, weight };
  });

  const totalWeight = weighted.reduce((sum: number, item: any) => sum + item.weight, 0);
  const selected: any[] = [];
  for (let i = 0; i < count; i++) {
    let roll = (crypto.getRandomValues(new Uint32Array(1))[0] / 0x100000000) * totalWeight;
    let picked = enrichedPool[0];
    for (const item of weighted) {
      roll -= item.weight;
      if (roll <= 0) {
        picked = item.card;
        break;
      }
    }
    selected.push(picked);
  }
  return selected;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Non autorisé" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnon = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Validate user JWT
    const userClient = createClient(supabaseUrl, supabaseAnon, {
      global: { headers: { Authorization: authHeader } },
    });
    const authResult = await userClient.auth.getUser();
    const user = authResult.data.user;
    const userError = authResult.error;

    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Non autorisé" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = user.id;
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);
    const body = await req.json().catch(() => ({}));
    const mode = typeof body?.mode === "string" ? body.mode : "daily_card";

    // 1. Determine today's date & event state
    const now = new Date();
    const today = now.toISOString().split("T")[0];
    const period = now.getUTCHours(); // 0-23 for hourly slots

    // Christmas event condition: Dec 1st - Jan 6th, or explicit app_config flag
    const isDecemberOrEarlyJan = (now.getUTCMonth() === 11 && now.getUTCDate() >= 1) || (now.getUTCMonth() === 0 && now.getUTCDate() <= 6);
    let isChristmasEvent = isDecemberOrEarlyJan;
    try {
      const { data: configRow } = await adminClient
        .from("app_config")
        .select("value")
        .eq("key", "christmas_event_active")
        .maybeSingle();
      if (configRow?.value === "true") isChristmasEvent = true;
      else if (configRow?.value === "false") isChristmasEvent = false;
    } catch (e) {
      console.warn("Could not read app_config.christmas_event_active:", e);
    }

    // Event / Christmas home booster pack mode (5 cards or booster.card_count)
    if (mode === "christmas_booster" || mode === "event_booster") {
      const useChristmas = mode === "christmas_booster" || isChristmasEvent;
      let boosterId: string | null = useChristmas
        ? CHRISTMAS_BOOSTER_ID
        : (typeof body?.boosterId === "string" ? body.boosterId : null);

      let booster: any = null;
      if (boosterId) {
        const { data: bData } = await adminClient
          .from("boosters")
          .select("*")
          .eq("id", boosterId)
          .maybeSingle();
        booster = bData;
      }

      if (!booster && useChristmas) {
        const { data: xmasBooster } = await adminClient
          .from("boosters")
          .select("*")
          .or(`id.eq.${CHRISTMAS_BOOSTER_ID},name.ilike.%noel%,name.ilike.%noël%`)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        booster = xmasBooster;
        boosterId = xmasBooster?.id ?? CHRISTMAS_BOOSTER_ID;
      }

      const parsedCycle = Number(booster?.rarity_colors?.__daily_cycle_hours || body?.cycleHours);
      const cycleHours = useChristmas ? 2 : Math.max(1, Number.isFinite(parsedCycle) ? parsedCycle : 12);
      const cardCount = useChristmas ? 5 : Math.max(1, Number(booster?.card_count || 5));
      const cooldownMs = cycleHours * 60 * 60 * 1000;

      // Enforce cooldown atomically using profiles.last_daily_card_at
      const { data: profile, error: profileErr } = await adminClient
        .from("profiles")
        .select("last_daily_card_at")
        .eq("id", userId)
        .single();
      if (profileErr) throw profileErr;

      const prevLastAt = profile?.last_daily_card_at ?? null;
      const elapsed = prevLastAt ? now.getTime() - new Date(prevLastAt).getTime() : cooldownMs * 2;
      const storedCards = Math.min(2, Math.max(0, Math.floor(elapsed / cooldownMs)));
      if (storedCards <= 0) {
        return new Response(
          JSON.stringify({ error: "Le prochain booster n'est pas encore prêt !" }),
          { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Draw card pool before mutating cooldown so missing/empty pools never consume a booster
      const effectiveBoosterId = boosterId || CHRISTMAS_BOOSTER_ID;
      const { data: bcLinks, error: bcErr } = await adminClient
        .from("booster_cards")
        .select("card_id, rarity, custom_rarity, drop_rate")
        .eq("booster_id", effectiveBoosterId);
      if (bcErr) throw bcErr;

      const bcMap = new Map((bcLinks || []).map((bc: any) => [bc.card_id, bc]));
      const linkedCardIds = (bcLinks || []).map((bc: any) => bc.card_id).filter(Boolean);

      let poolQuery = adminClient.from("cards").select("*");
      if (linkedCardIds.length > 0) {
        poolQuery = poolQuery.or(`booster_id.eq.${effectiveBoosterId},id.in.(${linkedCardIds.join(",")})`);
      } else if (useChristmas) {
        poolQuery = poolQuery.or(`booster_id.eq.${effectiveBoosterId},custom_rarity.ilike.%noel%,custom_rarity.ilike.%noël%`);
      } else {
        poolQuery = poolQuery.eq("booster_id", effectiveBoosterId);
      }

      let { data: pool, error: poolErr } = await poolQuery.lte("release_date", today);
      if (poolErr) throw poolErr;

      if (!pool || pool.length === 0) {
        const { data: fallbackPool, error: fallbackErr } = await adminClient
          .from("cards")
          .select("*")
          .is("booster_id", null)
          .lte("release_date", today);
        if (fallbackErr) throw fallbackErr;
        pool = fallbackPool || [];
      }

      if (!pool || pool.length === 0) {
        return new Response(
          JSON.stringify({ error: "Aucune carte disponible" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const selectedCards = drawWeightedCards(pool, bcMap, cardCount, booster);
      const nextLastAt =
        storedCards >= 2
          ? new Date(now.getTime() - cooldownMs).toISOString()
          : now.toISOString();

      let updateQuery = adminClient
        .from("profiles")
        .update({ last_daily_card_at: nextLastAt })
        .eq("id", userId);
      updateQuery = prevLastAt
        ? updateQuery.eq("last_daily_card_at", prevLastAt)
        : updateQuery.is("last_daily_card_at", null);

      const { data: updatedProfile, error: updateErr } = await updateQuery.select("id").maybeSingle();
      if (updateErr || !updatedProfile) {
        return new Response(
          JSON.stringify({ error: "Le prochain booster n'est pas encore prêt !" }),
          { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const obtainedAt = now.toISOString();
      const { error: insertErr } = await adminClient
        .from("user_cards")
        .insert(selectedCards.map((c: any) => ({ user_id: userId, card_id: c.id, obtained_at: obtainedAt })));

      if (insertErr) {
        // Restore previous cooldown if card insertion failed so the player never loses their booster
        await adminClient
          .from("profiles")
          .update({ last_daily_card_at: prevLastAt })
          .eq("id", userId)
          .eq("last_daily_card_at", nextLastAt);
        throw insertErr;
      }

      return new Response(
        JSON.stringify({
          success: true,
          cards: selectedCards,
          obtained_at: obtainedAt,
          last_daily_card_at: nextLastAt,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let cards: any[] = [];
    if (isChristmasEvent) {
      // Fetch cards linked to Christmas booster or tagged with Noël custom rarity
      const { data: bcLinks } = await adminClient
        .from("booster_cards")
        .select("card_id")
        .eq("booster_id", CHRISTMAS_BOOSTER_ID);
      const linkedCardIds = (bcLinks || []).map((bc: any) => bc.card_id).filter(Boolean);

      let bQuery = adminClient.from("cards").select("*");
      if (linkedCardIds.length > 0) {
        bQuery = bQuery.or(`booster_id.eq.${CHRISTMAS_BOOSTER_ID},id.in.(${linkedCardIds.join(',')}),custom_rarity.ilike.%noel%,custom_rarity.ilike.%noël%`);
      } else {
        bQuery = bQuery.or(`booster_id.eq.${CHRISTMAS_BOOSTER_ID},custom_rarity.ilike.%noel%,custom_rarity.ilike.%noël%`);
      }

      const { data: christmasCards, error: xCardsError } = await bQuery
        .lte("release_date", today)
        .order("id");
      
      if (!xCardsError && christmasCards && christmasCards.length > 0) {
        cards = christmasCards;
      }
    }

    if (cards.length === 0) {
      const { data: standardCards, error: cardsError } = await adminClient
        .from("cards")
        .select("*")
        .is("booster_id", null)
        .lte("release_date", today)
        .order("id");

      if (cardsError) throw cardsError;
      cards = standardCards || [];
    }

    if (!cards || cards.length === 0) {
      return new Response(
        JSON.stringify({ error: "Aucune carte disponible" }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Seeded random — 1h slot per user
    const seed = `${today}-${period}-${userId}`;
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash << 5) - hash + seed.charCodeAt(i);
      hash |= 0; // force 32-bit
    }
    const index = Math.abs(hash) % cards.length;
    let todayCard = { ...cards[index] };
    if (isChristmasEvent) {
      todayCard.card_back_url = todayCard.card_back_url || '/christmas/card-back-noel.png';
    }

    const { data: lastAt, error: claimError } = await adminClient.rpc('collect_hourly_card', { _user_id: userId, _card_id: todayCard.id });
    if (claimError) return new Response(JSON.stringify({ error: 'La prochaine carte n’est pas encore disponible.' }), { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

    return new Response(
      JSON.stringify({ success: true, card: todayCard, obtained_at: now.toISOString(), last_daily_card_at: lastAt }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: any) {
    console.error("collect-daily-card error:", error);
    return new Response(
      JSON.stringify({ error: "Erreur serveur" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
