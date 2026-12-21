// Single-owner authentication with:
//  - Server-signed, single-use arithmetic human-verification challenge (bound to IP + 3-min TTL)
//  - Strict multi-layer progressive brute-force lockout:
//      * 3 failures per IP -> 30 min lockout
//      * 5 failures per IP in 24h -> 24 hour lockout
//      * 8 failures globally in 1h -> 60 min global circuit-breaker lockout
//  - Server-side failure tarpit (1200ms)
//  - HMAC-SHA256 signed HttpOnly SameSite=Strict session cookie (7 days)
//  - Optional Cloudflare Pages secret ADMIN_PASSWORD (overrides default salted hash)
const PASSWORD_SALT = 'ty-law-owner-v1';
const DEFAULT_PASSWORD_HASH = '9e19faf492b414244cb3c73d86af84252939d77bf979682299c129b0513f5d98';
const SESSION_COOKIE = 'ty_session';
const SESSION_TTL_SECONDS = 7 * 24 * 3600;

const CHALLENGE_TTL_SECONDS = 180; // 3 minutes
const IP_SHORT_MAX = 3;
const IP_SHORT_LOCK_SECONDS = 30 * 60; // 30 minutes
const IP_DAILY_MAX = 5;
const IP_DAILY_LOCK_SECONDS = 24 * 3600; // 24 hours
const GLOBAL_MAX = 8;
const GLOBAL_LOCK_SECONDS = 60 * 60; // 60 minutes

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
  return `${env?.ADMIN_PASSWORD || ''}|${env?.ADMIN_TOKEN || ''}|${env?.RATE_SALT || ''}|${DEFAULT_PASSWORD_HASH}|ty-session-v2`;
}

async function clientIpHash(request, env) {
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const h = await sha256Hex(`${ip}|${env?.RATE_SALT || 'tongyue-law'}|ip-v2`);
  return h.slice(0, 24);
}

function randInt(min, max) {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return min + (arr[0] % (max - min + 1));
}

function randomHex(bytes = 12) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return [...arr].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ---------- Human verification: server-signed one-time math challenge ----------
export async function createMathChallenge(request, env) {
  const op = randInt(0, 2);
  let a, b, answer, question;
  if (op === 0) {
    a = randInt(12, 48);
    b = randInt(11, 47);
    answer = a + b;
    question = `${a} + ${b} = ?`;
  } else if (op === 1) {
    a = randInt(32, 85);
    b = randInt(11, 29);
    answer = a - b;
    question = `${a} - ${b} = ?`;
  } else {
    a = randInt(3, 9);
    b = randInt(4, 9);
    answer = a * b;
    question = `${a} × ${b} = ?`;
  }

  const nonce = randomHex(12);
  const exp = Math.floor(Date.now() / 1000) + CHALLENGE_TTL_SECONDS;
  const ipH = await clientIpHash(request, env);
  const sig = await hmacHex(signingSecret(env), `chal.v1.${nonce}.${exp}.${ipH}.${answer}`);
  return {
    question,
    token: `v1.${nonce}.${exp}.${sig}`,
    expiresIn: CHALLENGE_TTL_SECONDS,
  };
}

export async function verifyMathChallenge(request, env, token, rawAnswer) {
  const ansStr = String(rawAnswer ?? '').trim();
  if (!/^-?\d{1,4}$/.test(ansStr)) return { ok: false, reason: 'invalid_answer' };
  const parts = String(token || '').split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') return { ok: false, reason: 'invalid_token' };

  const [, nonce, expStr, sig] = parts;
  if (!/^[a-f0-9]{16,32}$/.test(nonce)) return { ok: false, reason: 'invalid_token' };
  const exp = parseInt(expStr, 10);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(exp) || exp < now) return { ok: false, reason: 'expired' };

  const ipH = await clientIpHash(request, env);
  const expected = await hmacHex(signingSecret(env), `chal.v1.${nonce}.${exp}.${ipH}.${parseInt(ansStr, 10)}`);
  if (!timingSafeEqualHex(sig, expected)) return { ok: false, reason: 'wrong_answer' };

  // Enforce single-use via KV (prevents replaying a solved challenge)
  if (env?.MESSAGES) {
    const usedKey = `chal_used:${nonce}`;
    if (await env.MESSAGES.get(usedKey)) return { ok: false, reason: 'replayed' };
    await env.MESSAGES.put(usedKey, '1', { expirationTtl: CHALLENGE_TTL_SECONDS + 120 });
  }
  return { ok: true };
}

// ---------- Password verification & session cookie ----------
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
    if (part.slice(0, idx).trim() === name) return part.slice(idx + 1).trim();
  }
  return '';
}

export async function isAuthorized(request, env) {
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

  // Legacy Bearer ADMIN_TOKEN (kept strictly for programmatic compatibility, not raw short password)
  const authHeader = request.headers.get('authorization') || '';
  if (/^Bearer\s+/i.test(authHeader) && env?.ADMIN_TOKEN) {
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    const [a, b] = await Promise.all([sha256Hex(token), sha256Hex(env.ADMIN_TOKEN)]);
    if (timingSafeEqualHex(a, b)) return true;
  }

  return false;
}

// ---------- Strict multi-layer brute-force protection ----------
async function readCounter(env, key) {
  try {
    const raw = await env.MESSAGES.get(key);
    if (!raw) return { count: 0, lockUntil: 0 };
    const parsed = JSON.parse(raw);
    return { count: Number(parsed.count) || 0, lockUntil: Number(parsed.lockUntil) || 0 };
  } catch {
    return { count: 0, lockUntil: 0 };
  }
}

export async function checkAuthRateLimit(request, env) {
  if (!env?.MESSAGES) return { limited: false };
  const now = Math.floor(Date.now() / 1000);
  const ipH = await clientIpHash(request, env);
  const keys = {
    ipShort: `auth_ip_s:${ipH}`,
    ipDaily: `auth_ip_d:${ipH}`,
    global: 'auth_global_h',
  };

  const [s, d, g] = await Promise.all([
    readCounter(env, keys.ipShort),
    readCounter(env, keys.ipDaily),
    readCounter(env, keys.global),
  ]);

  const maxLock = Math.max(s.lockUntil, d.lockUntil, g.lockUntil);
  if (maxLock > now) {
    const retryAfter = maxLock - now;
    const scope = g.lockUntil === maxLock ? 'global' : d.lockUntil === maxLock ? 'daily' : 'short';
    return { limited: true, retryAfter, scope, keys, state: { s, d, g } };
  }
  return { limited: false, keys, state: { s, d, g } };
}

export async function recordAuthFailure(rl, env) {
  if (!env?.MESSAGES || !rl?.keys) return { remaining: 0, lockedSeconds: 0 };
  const now = Math.floor(Date.now() / 1000);
  const sCount = (rl.state?.s?.count || 0) + 1;
  const dCount = (rl.state?.d?.count || 0) + 1;
  const gCount = (rl.state?.g?.count || 0) + 1;

  const sLock = sCount >= IP_SHORT_MAX ? now + IP_SHORT_LOCK_SECONDS : 0;
  const dLock = dCount >= IP_DAILY_MAX ? now + IP_DAILY_LOCK_SECONDS : 0;
  const gLock = gCount >= GLOBAL_MAX ? now + GLOBAL_LOCK_SECONDS : 0;

  await Promise.all([
    env.MESSAGES.put(rl.keys.ipShort, JSON.stringify({ count: sCount, lockUntil: sLock }), {
      expirationTtl: IP_SHORT_LOCK_SECONDS,
    }),
    env.MESSAGES.put(rl.keys.ipDaily, JSON.stringify({ count: dCount, lockUntil: dLock }), {
      expirationTtl: IP_DAILY_LOCK_SECONDS,
    }),
    env.MESSAGES.put(rl.keys.global, JSON.stringify({ count: gCount, lockUntil: gLock }), {
      expirationTtl: GLOBAL_LOCK_SECONDS,
    }),
  ]);

  const lockedUntil = Math.max(sLock, dLock, gLock);
  const lockedSeconds = lockedUntil > now ? lockedUntil - now : 0;
  const remaining = Math.max(0, Math.min(IP_SHORT_MAX - sCount, IP_DAILY_MAX - dCount, GLOBAL_MAX - gCount));
  return { remaining, lockedSeconds };
}

export async function clearAuthFailures(rl, env) {
  if (!env?.MESSAGES || !rl?.keys) return;
  await env.MESSAGES.delete(rl.keys.ipShort);
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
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
