import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const reply = (body: object, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});
const hex = (bytes: Uint8Array) => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return reply({ error: 'Méthode non autorisée' }, 405);
  try {
    if (Number(req.headers.get('content-length')) > 16000) return reply({ error: 'Requête trop grande' }, 413);
    const body = await req.json();
    const url = Deno.env.get('SUPABASE_URL');
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !key) return reply({ error: 'Service indisponible' }, 503);
    const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    // No credentials are readable through the Data API by app users.
    await admin.from('native_oauth_handoffs').delete().lt('expires_at', new Date().toISOString());
    if (body.action === 'create') {
      if (typeof body.challenge !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(body.challenge) ||
        typeof body.refresh_token !== 'string' || body.refresh_token.length < 10 || body.refresh_token.length > 4096) {
        return reply({ error: 'Demande invalide' }, 400);
      }
      const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
      if (!token) return reply({ error: 'Non autorisé' }, 401);
      const { data: { user }, error } = await admin.auth.getUser(token);
      if (error || !user || user.is_anonymous) return reply({ error: 'Non autorisé' }, 401);
      // Bound per-account creation without exposing an existing handoff.
      const { count, error: countError } = await admin.from('native_oauth_handoffs').select('id', { count: 'exact', head: true }).eq('access_token', token);
      if (countError) return reply({ error: 'Service indisponible' }, 503);
      if ((count ?? 0) >= 3) return reply({ error: 'Trop de demandes. Réessayez plus tard.' }, 429);
      // Validate the refresh token belongs to the same authenticated account.
      const isolated = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
      const verified = await isolated.auth.setSession({ access_token: token, refresh_token: body.refresh_token });
      if (verified.error || verified.data.user?.id !== user.id) return reply({ error: 'Non autorisé' }, 401);
      const code = hex(crypto.getRandomValues(new Uint8Array(32)));
      const { error: insertError } = await admin.from('native_oauth_handoffs').insert({
        id: code, challenge: body.challenge, access_token: token, refresh_token: body.refresh_token,
      });
      if (insertError) return reply({ error: 'Service indisponible' }, 503);
      return reply({ code });
    }
    if (body.action === 'exchange') {
      if (typeof body.code !== 'string' || !/^[a-f0-9]{64}$/.test(body.code) ||
        typeof body.verifier !== 'string' || !/^[a-f0-9]{64}$/.test(body.verifier)) return reply({ error: 'Demande invalide' }, 400);
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body.verifier));
      const challenge = btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      // DELETE ... RETURNING makes the exchange atomic and single-use; wrong proofs never consume the record.
      const { data, error } = await admin.from('native_oauth_handoffs').delete()
        .eq('id', body.code).eq('challenge', challenge).gt('expires_at', new Date().toISOString())
        .select('access_token, refresh_token').maybeSingle();
      if (error || !data) return reply({ error: 'Connexion expirée ou invalide' }, 401);
      return reply(data);
    }
    return reply({ error: 'Demande invalide' }, 400);
  } catch { return reply({ error: 'Demande invalide' }, 400); }
});