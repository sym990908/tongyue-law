// POST /api/contact — stores a booking message in Workers KV (binding: MESSAGES).
// This endpoint never generates or returns any legal content; it only records the message.
const MAX = { name: 50, contact: 100, method: 20, area: 60, time: 60, message: 500, lang: 2 };
const RETENTION_SECONDS = 180 * 24 * 3600;
const RATE_LIMIT = 5; // submissions per visitor per hour

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function onRequestPost({ request, env }) {
  const isJson = (request.headers.get('content-type') || '').includes('application/json');
  let raw = null;
  try {
    raw = isJson ? await request.json() : Object.fromEntries(await request.formData());
  } catch (_) {
    raw = null;
  }
  const lang = raw && raw.lang === 'en' ? 'en' : 'zh';
  const back = lang === 'en' ? '/en/contact/' : '/contact/';
  const respond = (ok, status, code) =>
    isJson
      ? new Response(JSON.stringify({ ok, code }), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
      : Response.redirect(new URL(`${back}?status=${ok ? 'ok' : 'error'}`, request.url).toString(), 303);

  if (!raw || typeof raw !== 'object') return respond(false, 400, 'bad_request');
  if (raw.website) return respond(true, 200, 'ok'); // honeypot filled: silently drop

  const data = {};
  for (const [k, max] of Object.entries(MAX)) data[k] = String(raw[k] ?? '').trim().slice(0, max);
  data.lang = lang;
  if (!data.name || !data.contact || !data.area || raw.consent !== 'yes') return respond(false, 422, 'invalid');
  if (!env.MESSAGES) return respond(false, 503, 'storage_unavailable');

  const visitor = await sha256((request.headers.get('cf-connecting-ip') || 'unknown') + '|' + (env.RATE_SALT || 'tongyue-law'));
  const rlKey = 'rl:' + visitor.slice(0, 32);
  const count = parseInt((await env.MESSAGES.get(rlKey)) || '0', 10);
  if (count >= RATE_LIMIT) return respond(false, 429, 'rate_limited');
  await env.MESSAGES.put(rlKey, String(count + 1), { expirationTtl: 3600 });

  const receivedAt = new Date().toISOString();
  data.receivedAt = receivedAt;
  data.consent = 'yes';
  await env.MESSAGES.put(`msg:${receivedAt}:${crypto.randomUUID()}`, JSON.stringify(data), { expirationTtl: RETENTION_SECONDS });
  return respond(true, 200, 'ok');
}

export function onRequestGet() {
  return new Response('Method Not Allowed', { status: 405, headers: { allow: 'POST' } });
}
