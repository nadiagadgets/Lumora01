// Supabase Auth login proxy: /api/auth
const reply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
export async function onRequestPost({ request, env }) {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return reply({ error: 'Cloudflare-এ SUPABASE_URL ও SUPABASE_ANON_KEY সেট করুন।' }, 500);
  const body = await request.json().catch(() => null);
  const email = String(body?.email || '').trim();
  const password = String(body?.password || '');
  if (!email || !password) return reply({ error: 'ইমেইল ও পাসওয়ার্ড দিন।' }, 400);
  const base = env.SUPABASE_URL.endsWith('/') ? env.SUPABASE_URL.slice(0, -1) : env.SUPABASE_URL;
  const r = await fetch(base + '/auth/v1/token?grant_type=password', {
    method: 'POST',
    headers: { apikey: env.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.access_token) return reply({ error: data.msg || data.message || data.error_description || 'Supabase Auth লগইন ব্যর্থ। ইমেইল/পাসওয়ার্ড যাচাই করুন।' }, 401);
  if (String(data.user?.email || '').toLowerCase() !== String(env.ADMIN_EMAIL || '').toLowerCase()) {
    return reply({ error: 'এই ইমেইলটি Admin হিসেবে অনুমোদিত নয়।' }, 403);
  }
  return reply({ access_token: data.access_token, expires_in: data.expires_in, user: { email: data.user.email } });
}