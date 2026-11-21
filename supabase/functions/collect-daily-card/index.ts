import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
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

    // 1. Determine today's card (1h slot logic)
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

    const CHRISTMAS_BOOSTER_ID = 'b0d006d5-69e3-4282-8346-49717b139b44';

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
      todayCard.custom_rarity = todayCard.custom_rarity || 'Noël';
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
