import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

async function deriveGuestPassword(guestCode: string, guestSecret: string, serverSalt: string): Promise<string> {
  const payload = new TextEncoder().encode(`flipz-guest:${guestCode}:${guestSecret}:${serverSalt}`);
  const digest = await crypto.subtle.digest('SHA-256', payload);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 48);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    if (!supabaseUrl || !serviceRoleKey || !anonKey) {
      return json({ error: 'Server configuration missing' }, 500);
    }

    const body = await req.json().catch(() => ({}));
    const rawCode = typeof body?.guestCode === 'string' ? body.guestCode.trim().toUpperCase() : '';
    const guestSecret = typeof body?.guestSecret === 'string' ? body.guestSecret.trim() : '';

    if (!/^[A-Z0-9]{4,12}$/.test(rawCode) || guestSecret.length < 32 || guestSecret.length > 128) {
      return json({ error: 'Identifiants invités invalides' }, 400);
    }

    const internalEmail = `guest_${rawCode.toLowerCase()}@guest.flipz.local`;
    const derivedPassword = await deriveGuestPassword(rawCode, guestSecret, serviceRoleKey.slice(-24));

    const supabaseAnon = createClient(supabaseUrl, anonKey);
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    // 1. Tenter la connexion sur le numéro existant
    const existingSignIn = await supabaseAnon.auth.signInWithPassword({
      email: internalEmail,
      password: derivedPassword,
    });

    if (!existingSignIn.error && existingSignIn.data.session) {
      return json({
        success: true,
        guestCode: rawCode,
        created: false,
        session: existingSignIn.data.session,
        user: existingSignIn.data.user,
      });
    }

    // 2. Créer un compte silencieux sans e-mail réel si le numéro n'existe pas encore
    const { data: createdData, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: internalEmail,
      password: derivedPassword,
      email_confirm: true,
      user_metadata: {
        is_guest: true,
        guest_code: rawCode,
      },
    });

    if (createError) {
      const msg = createError.message.toLowerCase();
      if (msg.includes('already') || msg.includes('registered') || msg.includes('exists') || createError.status === 422) {
        return json({ code: 'CODE_TAKEN', error: 'Ce numéro invité est déjà attribué' }, 409);
      }
      return json({ error: createError.message }, 500);
    }

    if (createdData.user?.id) {
      await supabaseAdmin
        .from('profiles')
        .update({
          username: `Joueur #${rawCode}`,
          email: null,
        })
        .eq('id', createdData.user.id);
    }

    const freshSignIn = await supabaseAnon.auth.signInWithPassword({
      email: internalEmail,
      password: derivedPassword,
    });

    if (freshSignIn.error || !freshSignIn.data.session) {
      return json({ error: freshSignIn.error?.message || 'Session invitée indisponible' }, 500);
    }

    return json({
      success: true,
      guestCode: rawCode,
      created: true,
      session: freshSignIn.data.session,
      user: freshSignIn.data.user,
    });
  } catch (error) {
    console.error('guest-auth error:', error);
    return json({ error: 'Erreur serveur guest-auth' }, 500);
  }
});
