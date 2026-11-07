import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Non autoris├®' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabaseAnon = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } }
    })
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

    // Get authenticated user
    const authResponse = await supabaseAnon.auth.getUser();
    const user = authResponse.data.user;
    const userError = authResponse.error;
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Non autoris├®' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const userId = user.id

    let reqBody: any = {};
    const bodyText = await req.text();
    if (bodyText) {
      try { reqBody = JSON.parse(bodyText); } catch (_e) { /* ignore */ }
    }
    let today = reqBody.localDate;
    if (!today || !/^\d{4}-\d{2}-\d{2}$/.test(today)) {
      today = new Date().toISOString().split('T')[0];
    }

    // Fetch current streak using service role
    const { data: existing } = await supabaseAdmin
      .from('user_streaks')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle()

    const now = new Date();

    if (!existing) {
      // First card ever: streak goes directly to 1
      const { error } = await supabaseAdmin
        .from('user_streaks')
        .insert({ user_id: userId, current_streak: 1, streak_progress: 0, last_streak_date: today, last_collection_at: now.toISOString() })
      if (error) throw error
      return new Response(JSON.stringify({ success: true, current_streak: 1, streak_progress: 0 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Day-based streak using the phone's local date.
    const lastDate: string | null = existing.last_streak_date ?? null;
    const prev = new Date(today + 'T00:00:00Z');
    prev.setUTCDate(prev.getUTCDate() - 1);
    const yesterday = prev.toISOString().split('T')[0];

    let newStreak: number = existing.current_streak ?? 0;
    let newProgress = 0;
    let streakReset = false;

    // 36h rule: the streak survives only if the last card was collected
    // less than 36 hours ago, regardless of calendar days.
    const lastUpdateMs = existing.last_collection_at ? new Date(existing.last_collection_at).getTime() : 0;
    const hoursSinceLast = lastUpdateMs > 0 ? (now.getTime() - lastUpdateMs) / (60 * 60 * 1000) : Infinity;
    const within36h = hoursSinceLast <= 36;

    if (lastDate === today && newStreak > 0) {
      return new Response(JSON.stringify({ success: true, current_streak: newStreak, streak_progress: 0, already_today: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    } else if (within36h && (lastDate === yesterday || (lastDate === today && newStreak === 0) || (lastDate && lastDate < today))) {
      newStreak = newStreak + 1;
    } else if (lastDate && lastDate > today) {
      // Clock moved backwards: don't change anything
      return new Response(JSON.stringify({ success: true, current_streak: newStreak, streak_progress: 0 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    } else {
      if ((existing.streak_shields || 0) > 0 && (existing.current_streak || 0) > 0) {
        const { data: protectedStreak, error: shieldError } = await supabaseAdmin.rpc('challenge_consume_shield', { _user_id: userId, _date: today, _expected_date: lastDate });
        if (shieldError) throw shieldError;
        if (protectedStreak) return new Response(JSON.stringify({ success: true, current_streak: protectedStreak, streak_progress: 0, shield_used: true }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
      const prevStreakForRestore = existing.current_streak ?? 0;
      streakReset = prevStreakForRestore > 0;
      newStreak = 1;
      if (streakReset) {
        await supabaseAdmin.auth.admin.updateUserById(userId, {
          user_metadata: {
            previous_streak: prevStreakForRestore,
            restore_expires_at: new Date(now.getTime() + 48*60*60*1000).toISOString()
          }
        });
      }
    }

    const { error } = await supabaseAdmin
      .from('user_streaks')
      .update({
        current_streak: newStreak,
        streak_progress: newProgress,
        last_streak_date: today,
        last_collection_at: now.toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
    if (error) throw error

    // When the streak breaks, clear past winstreak_claims so the user can
    // re-earn the rewards on the new cycle.
    if (streakReset) {
      await supabaseAdmin
        .from('winstreak_claims')
        .delete()
        .eq('user_id', userId)
    }

    return new Response(JSON.stringify({ 
      success: true, 
      current_streak: newStreak, 
      streak_progress: newProgress,
      streak_reset: streakReset 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (error) {
    console.error('update-streak error:', error)
    return new Response(JSON.stringify({ error: 'Erreur serveur' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
