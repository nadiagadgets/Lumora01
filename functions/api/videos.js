// Cloudflare Pages Function: /api/videos — public listing, admin writes verified by Supabase Auth
const reply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
async function db(env, query = '', options = {}) {
  const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
  if (!env.SUPABASE_URL || !key) throw new Error('Supabase ডেটাবেস Secret Key সেটিংস বাকি আছে');
  const headers = { apikey: key, 'Content-Type': 'application/json' };
  if (key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + key;
  const base = env.SUPABASE_URL.endsWith('/') ? env.SUPABASE_URL.slice(0, -1) : env.SUPABASE_URL;
  const r = await fetch(base + '/rest/v1/videos' + query, { ...options, headers });
  if (!r.ok) throw new Error('Supabase database error ' + r.status);
  return r;
}
const list = async env => (await db(env, '?select=id,title,url&order=id.desc')).json();
export async function onRequestGet({ env }) {
  try { return reply(await list(env)); }
  catch (e) { return reply({ error: e.message }, 500); }
}
async function verifyAdmin(request, env) {
  const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return false;
  const base = env.SUPABASE_URL.endsWith('/') ? env.SUPABASE_URL.slice(0, -1) : env.SUPABASE_URL;
  const r = await fetch(base + '/auth/v1/user', { headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token } });
  if (!r.ok) return false;
  const user = await r.json().catch(() => null);
  return String(user?.email || '').toLowerCase() === String(env.ADMIN_EMAIL || '').toLowerCase();
}
export async function onRequestPost({ request, env }) {
  if (!await verifyAdmin(request, env)) return reply({ error: 'Admin Auth সেশন বৈধ নয়। আবার লগইন করুন।' }, 401);
  const body = await request.json().catch(() => null);
  try {
    if (body?.action === 'list') return reply({ videos: await list(env) });
    if (body?.action === 'add') {
      const title = String(body.title || '').trim(), url = String(body.url || '').trim();
      if (!title || title.length > 160 || !url.startsWith('https://')) return reply({ error: 'নাম ও সঠিক HTTPS লিংক দিন' }, 400);
      await db(env, '', { method: 'POST', headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ title, url }) });
    } else if (body?.action === 'delete') {
      if (!Number.isSafeInteger(body.id)) return reply({ error: 'ভুল ভিডিও ID' }, 400);
      await db(env, '?id=eq.' + body.id, { method: 'DELETE' });
    } else return reply({ error: 'অজানা Action' }, 400);
    return reply({ videos: await list(env) });
  } catch (e) { return reply({ error: e.message }, 502); }
}
