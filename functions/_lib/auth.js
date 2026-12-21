// Single-owner authentication for Tong Yue's blog & message admin portal.
// Supports:
//  - Signed HttpOnly cookie issued by POST /api/auth
//  - Optional Cloudflare Pages env var ADMIN_PASSWORD (overrides default salted hash)
//  - Optional legacy Bearer ADMIN_TOKEN for programmatic clients
const PASSWORD_SALT = 'ty-law-owner-v1';
const DEFAULT_PASSWORD_HASH = '9e19faf492b414244cb3c73d86af84252939d77bf979682299c129b0513f5d98';
const SESSION_COOKIE = 'ty_session';
const SESSION_TTL_SECONDS = 7 * 24 * 3600;
const AUTH_MAX_FAILURES = 10;
const AUTH_LOCK_SECONDS = 15 * 60;

const enc = new TextEncoder();

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(String(text)));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function signingSecret(env) {
  return `${env?.ADMIN_PASSWORD || ''}|${env?.ADMIN_TOKEN || ''}|${env?.RATE_SALT || ''}|${DEFAULT_PASSWORD_HASH}|ty-session-v1`;
}

export async function verifyPassword(input, env) {
  const given = String(input ?? '');
  if (!given) return false;
  if (env?.ADMIN_PASSWORD) {
    const [a, b] = await Promise.all([sha256Hex(given), sha256Hex(env.ADMIN_PASSWORD)]);
    return timingSafeEqualHex(a, b);
  }
  const hashed = await sha256Hex(`${PASSWORD_SALT}:${given}`);
  return timingSafeEqualHex(hashed, DEFAULT_PASSWORD_HASH);
}

export async function createSessionCookie(request, env) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = `v1.${exp}`;
  const sig = await hmacHex(signingSecret(env), payload);
  const token = `${payload}.${sig}`;
  const isHttps = new URL(request.url).protocol === 'https:';
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_TTL_SECONDS}${isHttps ? '; Secure' : ''}`;
}

export function clearSessionCookie(request) {
  const isHttps = new URL(request.url).protocol === 'https:';
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${isHttps ? '; Secure' : ''}`;
}

function readCookie(request, name) {
  const raw = request.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return part.slice(idx + 1).trim();
  }
  return '';
}

export async function isAuthorized(request, env) {
  // 1. Check signed HttpOnly session cookie
  const cookie = readCookie(request, SESSION_COOKIE);
  if (cookie) {
    const parts = cookie.split('.');
    if (parts.length === 3 && parts[0] === 'v1') {
      const exp = parseInt(parts[1], 10);
      if (Number.isFinite(exp) && exp > Math.floor(Date.now() / 1000)) {
        const expected = await hmacHex(signingSecret(env), `v1.${exp}`);
        if (timingSafeEqualHex(parts[2], expected)) return true;
      }
    }
  }

  // 2. Fallback: Authorization: Bearer <password or ADMIN_TOKEN>
  const authHeader = request.headers.get('authorization') || '';
  if (/^Bearer\s+/i.test(authHeader)) {
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (await verifyPassword(token, env)) return true;
    if (env?.ADMIN_TOKEN) {
      const [a, b] = await Promise.all([sha256Hex(token), sha256Hex(env.ADMIN_TOKEN)]);
      if (timingSafeEqualHex(a, b)) return true;
    }
  }

  return false;
}

export async function checkAuthRateLimit(request, env) {
  if (!env?.MESSAGES) return { limited: false, key: '' };
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const hash = await sha256Hex(`${ip}|${env.RATE_SALT || 'tongyue-law'}|auth`);
  const key = `auth_rl:${hash.slice(0, 32)}`;
  const count = parseInt((await env.MESSAGES.get(key)) || '0', 10);
  return { limited: count >= AUTH_MAX_FAILURES, key, count };
}

export async function recordAuthFailure(key, count, env) {
  if (!env?.MESSAGES || !key) return;
  await env.MESSAGES.put(key, String((count || 0) + 1), { expirationTtl: AUTH_LOCK_SECONDS });
}

export async function clearAuthFailures(key, env) {
  if (!env?.MESSAGES || !key) return;
  await env.MESSAGES.delete(key);
}

export function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...extraHeaders,
    },
  });
}
