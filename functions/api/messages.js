// GET /api/messages     — list stored messages (newest first)
// DELETE /api/messages?key=msg:...  — delete one message
// Both require `Authorization: Bearer <ADMIN_TOKEN>` (ADMIN_TOKEN is a Pages secret).
async function digest(s) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
}
async function authorized(request, env) {
  if (!env.ADMIN_TOKEN) return false;
  const given = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const [a, b] = await Promise.all([digest(given), digest(env.ADMIN_TOKEN)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export async function onRequestGet({ request, env }) {
  if (!(await authorized(request, env))) return json({ ok: false, code: 'unauthorized' }, 401);
  if (!env.MESSAGES) return json({ ok: false, code: 'storage_unavailable' }, 503);
  const keys = [];
  let cursor;
  do {
    const page = await env.MESSAGES.list({ prefix: 'msg:', cursor });
    keys.push(...page.keys.map((k) => k.name));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor && keys.length < 2000);
  keys.sort().reverse();
  const items = await Promise.all(keys.map(async (key) => ({ key, data: JSON.parse((await env.MESSAGES.get(key)) || '{}') })));
  return json({ ok: true, items });
}

export async function onRequestDelete({ request, env }) {
  if (!(await authorized(request, env))) return json({ ok: false, code: 'unauthorized' }, 401);
  const key = new URL(request.url).searchParams.get('key') || '';
  if (!key.startsWith('msg:')) return json({ ok: false, code: 'bad_key' }, 400);
  await env.MESSAGES.delete(key);
  return json({ ok: true });
}
