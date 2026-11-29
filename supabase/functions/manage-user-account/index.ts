import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { CHRISTMAS_BOOSTER_ID } from "../_shared/advent.ts";
import { interpolateWeights } from "../_shared/challenge/probabilities.ts";
import { grantPackName, parseGrantPackRequest } from "../_shared/challenge/grant.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Non autorisé" }, 401);

    const supabaseAuth = createClient(supabaseUrl, serviceRoleKey);
    const token = authHeader.replace("Bearer ", "");
    const callerResult = await supabaseAuth.auth.getUser(token);
    const caller = callerResult.data.user;
    const authError = callerResult.error;
    if (authError || !caller) return json({ error: "Non autorisé" }, 401);

    const body = await req.json();
    const { action, targetUserId, streakValue } = body;
    if (!action) return json({ error: "Paramètres manquants" }, 400);

    const admin = createClient(supabaseUrl, serviceRoleKey);

    // ---------- Self-service: any authenticated user can delete their own account ----------
    // Required by Apple App Store Review Guideline 5.1.1(v). Must run BEFORE role checks.
    if (action === "delete_self") {
      await Promise.all([
        admin.from("user_cards").delete().eq("user_id", caller.id),
        admin.from("winstreak_claims").delete().eq("user_id", caller.id),
        admin.from("code_redemptions").delete().eq("user_id", caller.id),
        admin.from("purchase_transactions").delete().eq("user_id", caller.id),
        admin.from("user_streaks").delete().eq("user_id", caller.id),
        admin.from("user_roles").delete().eq("user_id", caller.id),
        admin.from("profiles").delete().eq("id", caller.id),
      ]);
      const { error: deleteError } = await admin.auth.admin.deleteUser(caller.id);
      if (deleteError) return json({ error: deleteError.message }, 500);
      return json({ success: true, message: "Compte supprimé" });
    }

    // Role check: admin OR moderator (for all other actions)
    const { data: roles } = await supabaseAuth
      .from("user_roles")
      .select("role")
      .eq("user_id", caller.id);

    const roleSet = new Set((roles ?? []).map((r: any) => r.role));
    const isAdmin = roleSet.has("admin");
    const isModerator = isAdmin || roleSet.has("moderator");
    if (!isModerator) return json({ error: "Accès modérateur requis" }, 403);

    // ---------- Moderator-only tools ----------
    if (action === "skip_my_daily_timer") {
      const { error } = await admin
        .from("profiles")
        .update({ last_daily_card_at: null })
        .eq("id", caller.id);
      if (error) throw error;
      return json({ success: true, message: "Ton timer quotidien est reset" });
    }

    if (action === "skip_all_daily_timers") {
      if (!isAdmin) return json({ error: "Action admin uniquement" }, 403);
      const { error } = await admin
        .from("profiles")
        .update({ last_daily_card_at: null })
        .not("id", "is", null);
      if (error) throw error;
      return json({ success: true, message: "Timers quotidiens reset pour tous les utilisateurs" });
    }

    if (action === "increment_my_streak") {
      const { data: existing } = await admin
        .from("user_streaks")
        .select("current_streak")
        .eq("user_id", caller.id)
        .maybeSingle();

      const newVal = (existing?.current_streak ?? 0) + 1;
      const today = new Date().toISOString().split("T")[0];

      if (!existing) {
        const { error } = await admin
          .from("user_streaks")
          .insert({ user_id: caller.id, current_streak: newVal, streak_progress: 0, last_streak_date: today });
        if (error) throw error;
      } else {
        const { error } = await admin
          .from("user_streaks")
          .update({
            current_streak: newVal,
            streak_progress: 0,
            last_streak_date: today,
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", caller.id);
        if (error) throw error;
      }
      return json({ success: true, message: `Winstreak: ${newVal}`, current_streak: newVal });
    }

    if (action === "set_my_streak") {
      const value = Math.max(0, Math.min(1000, Number(streakValue) || 0));
      const today = new Date().toISOString().split("T")[0];
      const { data: existing } = await admin
        .from("user_streaks")
        .select("user_id")
        .eq("user_id", caller.id)
        .maybeSingle();
      if (!existing) {
        const { error } = await admin
          .from("user_streaks")
          .insert({ user_id: caller.id, current_streak: value, streak_progress: 0, last_streak_date: today });
        if (error) throw error;
      } else {
        const { error } = await admin
          .from("user_streaks")
          .update({
            current_streak: value,
            streak_progress: 0,
            last_streak_date: today,
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", caller.id);
        if (error) throw error;
      }
      return json({ success: true, message: `Winstreak réglée à ${value}` });
    }

    if (action === "reset_my_streak") {
      await admin
        .from("user_streaks")
        .update({ current_streak: 0, streak_progress: 0, last_streak_date: null, updated_at: new Date().toISOString() })
        .eq("user_id", caller.id);
      await admin.from("winstreak_claims").delete().eq("user_id", caller.id);
      return json({ success: true, message: "Ta winstreak est remise à 0" });
    }

    if (action === "delete_self") {
      // Already handled above before role checks
      return json({ success: true });
    }



    // ---------- Admin-only tools (existing) ----------
    if (!isAdmin) return json({ error: "Accès admin requis" }, 403);
    if (!targetUserId) return json({ error: "Paramètres manquants" }, 400);

    // ---------- Admin: offer a booster into the player's server inventory ----------
    if (action === "grant_pack") {
      const parsed = parseGrantPackRequest(body);
      if (!parsed.ok) return json({ error: parsed.error }, 400);
      const { packType, cardCount, luck } = parsed.request;

      const target = await admin.from("profiles").select("id").eq("id", targetUserId).maybeSingle();
      if (target.error) throw target.error;
      if (!target.data) return json({ error: "Utilisateur introuvable" }, 404);

      const releaseCut = new Date().toISOString().slice(0, 10);
      const roll = () => crypto.getRandomValues(new Uint32Array(1))[0] / 0x100000000;
      let cards: any[] = [];

      if (packType === "noel") {
        const booster = await admin.from("boosters").select("*").eq("id", CHRISTMAS_BOOSTER_ID).maybeSingle();
        if (booster.error) throw booster.error;
        if (!booster.data) return json({ error: "Booster de Noël introuvable" }, 404);

        const links = await admin
          .from("booster_cards")
          .select("card_id, rarity, custom_rarity, drop_rate")
          .eq("booster_id", CHRISTMAS_BOOSTER_ID);
        if (links.error) throw links.error;

        const linkedIds = (links.data ?? []).map((link: any) => link.card_id).filter(Boolean);
        let poolQuery = admin.from("cards").select("*").lte("release_date", releaseCut);
        poolQuery = linkedIds.length
          ? poolQuery.or(`booster_id.eq.${CHRISTMAS_BOOSTER_ID},id.in.(${linkedIds.join(",")})`)
          : poolQuery.eq("booster_id", CHRISTMAS_BOOSTER_ID);
        const pool = await poolQuery;
        if (pool.error) throw pool.error;
        if (!pool.data?.length) return json({ error: "Aucune carte de Noël publiée" }, 404);

        const linkById = new Map((links.data ?? []).map((link: any) => [link.card_id, link]));
        const colors = (booster.data as any).rarity_colors ?? {};
        const weighted = pool.data
          .map((card: any) => {
            const link = linkById.get(card.id);
            const rarity = link?.rarity ?? card.rarity;
            const customRarity = link?.custom_rarity || card.custom_rarity || null;
            const isXmas = typeof customRarity === "string" && ["noël", "noel", "christmas"].includes(customRarity.toLowerCase());
            const base = Number(link?.drop_rate ?? card.drop_rate ?? 20);
            if (!Number.isFinite(base) || base < 0) throw new Error("Probabilité de Noël invalide");
            return {
              weight: base * (rarity === "epic" || rarity === "legendary" ? luck : 1),
              card: {
                ...card,
                rarity,
                custom_rarity: customRarity,
                custom_rarity_color: customRarity ? (colors[customRarity] || card.custom_rarity_color || (isXmas ? "#dc2626" : null)) : null,
                custom_rarity_icon: customRarity ? (colors["__icon_" + customRarity] || card.custom_rarity_icon || (isXmas ? "\u{1F385}" : null)) : null,
                card_back_url: (booster.data as any).card_back_url ?? null,
              },
            };
          })
          .filter((item: any) => item.weight > 0);

        const total = weighted.reduce((sum: number, item: any) => sum + item.weight, 0);
        if (!Number.isFinite(total) || total <= 0) return json({ error: "Probabilités de Noël vides" }, 500);

        cards = Array.from({ length: cardCount }, () => {
          let remaining = roll() * total;
          for (const item of weighted) {
            remaining -= item.weight;
            if (remaining < 0) return item.card;
          }
          return weighted[weighted.length - 1].card;
        });
      } else {
        const rows = await admin.from("pack_probability_tables").select("*").eq("pack_type", `paid_${packType}`);
        if (rows.error) throw rows.error;
        const table = Object.fromEntries(
          (rows.data ?? []).map((row: any) => [
            Number(row.luck_multiplier),
            {
              common: Number(row.common_rate),
              rare: Number(row.rare_rate),
              epic: Number(row.epic_rate),
              legendary: Number(row.legendary_rate),
            },
          ]),
        );
        const weights = interpolateWeights(table, luck, { common: 60, rare: 25, epic: 12, legendary: 3 });

        const all = await admin.from("cards").select("*").lte("release_date", releaseCut);
        if (all.error) throw all.error;
        const base = (all.data ?? []).filter((card: any) => !card.booster_id);
        if (!base.length) return json({ error: "Aucune carte disponible" }, 404);

        const pools: Record<string, any[]> = Object.fromEntries(
          ["common", "rare", "epic", "legendary"].map((rarity) => [
            rarity,
            base.filter((card: any) => card.rarity === rarity),
          ]),
        );
        const effective = Object.entries(pools).map(([rarity, pool]) => ({
          rarity,
          weight: pool.length ? Number(weights[rarity]) || 0 : 0,
        }));
        const total = effective.reduce((sum: number, item) => sum + item.weight, 0);
        if (total <= 0) return json({ error: "Probabilités de booster vides" }, 500);

        cards = Array.from({ length: cardCount }, () => {
          let remaining = roll() * total;
          let rarity = effective[0].rarity;
          for (const item of effective) {
            remaining -= item.weight;
            if (remaining < 0) {
              rarity = item.rarity;
              break;
            }
          }
          const pool = pools[rarity];
          return pool[Math.floor(roll() * pool.length)];
        });
      }

      const name = grantPackName(packType, cards.length);
      const inserted = await admin
        .from("challenge_inventory")
        .insert({
          user_id: targetUserId,
          kind: "pack",
          payload: { packId: `grant_${packType}_${cardCount}`, packType, name, cardCount: cards.length, cards },
        })
        .select("id")
        .single();
      if (inserted.error) throw inserted.error;

      return json({
        success: true,
        message: `${name} offert`,
        inventoryId: inserted.data.id,
        cardCount: cards.length,
      });
    }

    if (action === "delete" && targetUserId === caller.id) {
      return json({ error: "Vous ne pouvez pas supprimer votre propre compte" }, 400);
    }

    if (action === "reset") {
      await Promise.all([
        admin.from("user_cards").delete().eq("user_id", targetUserId),
        admin.from("winstreak_claims").delete().eq("user_id", targetUserId),
        admin.from("code_redemptions").delete().eq("user_id", targetUserId),
        admin.from("purchase_transactions").delete().eq("user_id", targetUserId),
      ]);
      await admin
        .from("user_streaks")
        .update({ current_streak: 0, last_streak_date: null, last_free_pack_at: null })
        .eq("user_id", targetUserId);
      return json({ success: true, message: "Compte réinitialisé" });
    }

    if (action === "delete") {
      await Promise.all([
        admin.from("user_cards").delete().eq("user_id", targetUserId),
        admin.from("winstreak_claims").delete().eq("user_id", targetUserId),
        admin.from("code_redemptions").delete().eq("user_id", targetUserId),
        admin.from("purchase_transactions").delete().eq("user_id", targetUserId),
        admin.from("user_streaks").delete().eq("user_id", targetUserId),
        admin.from("user_roles").delete().eq("user_id", targetUserId),
        admin.from("profiles").delete().eq("id", targetUserId),
      ]);
      const { error: deleteError } = await admin.auth.admin.deleteUser(targetUserId);
      if (deleteError) return json({ error: deleteError.message }, 500);
      return json({ success: true, message: "Compte supprimé" });
    }

    return json({ error: "Action inconnue" }, 400);
  } catch (err) {
    console.error("manage-user-account error:", err);
    return json({ error: "Erreur serveur" }, 500);
  }
});
