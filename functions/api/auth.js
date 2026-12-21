// GET /api/auth    — check session status
// POST /api/auth   — sign in with single-owner password (issues HttpOnly signed cookie)
// DELETE /api/auth — sign out (clears cookie)
import {
  checkAuthRateLimit,
  clearAuthFailures,
  clearSessionCookie,
  createSessionCookie,
  isAuthorized,
  json,
  recordAuthFailure,
  verifyPassword,
} from '../_lib/auth.js';

export async function onRequestGet({ request, env }) {
  const authenticated = await isAuthorized(request, env);
  return json({ ok: true, authenticated });
}

export async function onRequestPost({ request, env }) {
  const rl = await checkAuthRateLimit(request, env);
  if (rl.limited) {
    return json({ ok: false, code: 'rate_limited', message: '尝试次数过多，请 15 分钟后再试。' }, 429);
  }

  let body = null;
  try {
    body = await request.json();
  } catch {
    body = null;
  }

  const password = String(body?.password ?? '');
  if (!(await verifyPassword(password, env))) {
    await recordAuthFailure(rl.key, rl.count, env);
    return json({ ok: false, code: 'invalid_password', message: '密码错误 / Invalid password' }, 401);
  }

  await clearAuthFailures(rl.key, env);
  const cookie = await createSessionCookie(request, env);
  return json({ ok: true, authenticated: true }, 200, { 'Set-Cookie': cookie });
}

export async function onRequestDelete({ request }) {
  return json({ ok: true, authenticated: false }, 200, { 'Set-Cookie': clearSessionCookie(request) });
}
