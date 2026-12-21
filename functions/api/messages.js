// GET /api/messages                  — list stored consultation messages (newest first)
// DELETE /api/messages?key=msg:...   — delete one message
// Protected by the unified single-owner session cookie (or legacy Bearer ADMIN_TOKEN).
import { isAuthorized, json } from '../_lib/auth.js';

export async function onRequestGet({ request, env }) {
  if (!(await isAuthorized(request, env))) return json({ ok: false, code: 'unauthorized' }, 401);
  if (!env.MESSAGES) return json({ ok: false, code: 'storage_unavailable' }, 503);

  const keys = [];
  let cursor;
  do {
    const page = await env.MESSAGES.list({ prefix: 'msg:', cursor });
    keys.push(...page.keys.map((k) => k.name));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor && keys.length < 2000);

  keys.sort().reverse();
  const items = await Promise.all(
    keys.map(async (key) => ({ key, data: JSON.parse((await env.MESSAGES.get(key)) || '{}') }))
  );
  return json({ ok: true, items });
}

export async function onRequestDelete({ request, env }) {
  if (!(await isAuthorized(request, env))) return json({ ok: false, code: 'unauthorized' }, 401);
  if (!env.MESSAGES) return json({ ok: false, code: 'storage_unavailable' }, 503);

  const key = new URL(request.url).searchParams.get('key') || '';
  if (!key.startsWith('msg:')) return json({ ok: false, code: 'bad_key' }, 400);
  await env.MESSAGES.delete(key);
  return json({ ok: true });
}
