// Cloudflare Pages Function: /api/videos (ডেটা থাকে Supabase-এ)
const reply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

async function db(env, query = '', options = {}) {
  const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
  if (!env.SUPABASE_URL || !key) throw new Error('Supabase সেটিংস বাকি আছে');
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
  const r = await fetch(`${env.SUPABASE_URL.replace(/\/+$/, '')}/rest/v1/videos${query}`, { ...options, headers });
  const r = await fetch(\`\${env.SUPABASE_URL.replace(/\/+$/, '')}/rest/v1/videos\${query}\`, { ...options, headers });
  if (!r.ok) throw new Error('Supabase error ' + r.status);
  return r;
}
const list = async env => (await db(env, '?select=id,title,url&order=id.desc')).json();

export async function onRequestGet({ env }) {
  try { return reply(await list(env)); }
  catch (e) { return reply({ error: e.message }, 500); }
}

export async function onRequestPost({ request, env }) {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = env;
      await db(env, `?id=eq.${body.id}`, { method: 'DELETE' });
  const body = await request.json().catch(() => null);
  if (String(body?.email).toLowerCase() !== ADMIN_EMAIL.toLowerCase() || body?.password !== ADMIN_PASSWORD) {
    await new Promise(r => setTimeout(r, 1000));
    return reply({ error: 'Gmail বা পাসওয়ার্ড ভুল' }, 401);
  }
  try {
    if (body.action === 'add') {
      const title = String(body.title || '').trim(), url = String(body.url || '').trim();
      if (!title || !url.startsWith('https://')) return reply({ error: 'নাম ও সঠিক https লিংক দিন' }, 400);
      await db(env, '', { method: 'POST', body: JSON.stringify({ title, url }) });
    } else if (body.action === 'delete') {
      if (!Number.isSafeInteger(body.id)) return reply({ error: 'ভুল তথ্য' }, 400);
      await db(env, \`?id=eq.\${body.id}\`, { method: 'DELETE' });
    }
    return reply({ videos: await list(env) });
  } catch (e) { return reply({ error: e.message }, 502); }
}
