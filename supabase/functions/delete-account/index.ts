// Deletes the signed-in person's Anchor account from the server: their login, friend profile, friendships,
// messages and reports (all removed by "on delete cascade"). Progress on the phone is wiped by the app itself.
// Needs no extra secret: Supabase gives every function SUPABASE_SERVICE_ROLE_KEY.
// Deploy with: supabase functions deploy delete-account
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const url = Deno.env.get('SUPABASE_URL')!;
  const user = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: who } = await user.auth.getUser();
  if (!who.user) return json({ error: 'Not signed in' }, 401);
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { error } = await admin.auth.admin.deleteUser(who.user.id);
  if (error) return json({ error: 'Could not delete the account' }, 500);
  return json({ ok: true });
});
