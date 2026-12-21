// GET /api/auth    — check session status + issue fresh math human-verification challenge
// POST /api/auth   — verify math challenge + owner password under strict progressive lockout
// DELETE /api/auth — sign out (clears cookie)
import {
  checkAuthRateLimit,
  clearAuthFailures,
  clearSessionCookie,
  createMathChallenge,
  createSessionCookie,
  isAuthorized,
  json,
  recordAuthFailure,
  sleep,
  verifyMathChallenge,
  verifyPassword,
} from '../_lib/auth.js';

function formatWait(seconds) {
  if (seconds >= 3600) return `${Math.ceil(seconds / 3600)} 小时`;
  return `${Math.max(1, Math.ceil(seconds / 60))} 分钟`;
}

export async function onRequestGet({ request, env }) {
  const authenticated = await isAuthorized(request, env);
  if (authenticated) {
    return json({ ok: true, authenticated: true });
  }
  const challenge = await createMathChallenge(request, env);
  return json({ ok: true, authenticated: false, challenge });
}

export async function onRequestPost({ request, env }) {
  const rl = await checkAuthRateLimit(request, env);
  if (rl.limited) {
    const waitText = formatWait(rl.retryAfter);
    const scopeHint = rl.scope === 'global' ? '检测到多次异常登录尝试，后台已触发全局保护锁定' : '登录失败次数过多，当前已锁定';
    return json(
      {
        ok: false,
        code: 'rate_limited',
        retryAfter: rl.retryAfter,
        message: `${scopeHint}，请约 ${waitText} 后再试。`,
      },
      429,
      { 'Retry-After': String(rl.retryAfter) }
    );
  }

  let body = null;
  try {
    body = await request.json();
  } catch {
    body = null;
  }

  // 1. Verify one-time math challenge first
  const chal = await verifyMathChallenge(request, env, body?.challengeToken, body?.challengeAnswer);
  if (!chal.ok) {
    const fail = await recordAuthFailure(rl, env);
    await sleep(900);
    const nextChallenge = await createMathChallenge(request, env);
    const reasonText =
      chal.reason === 'expired' || chal.reason === 'replayed'
        ? '人机验证题目已过期，请重新计算新题目。'
        : '人机计算结果不正确，请重新计算。';
    const msg =
      fail.lockedSeconds > 0
        ? `验证失败次数过多，已锁定约 ${formatWait(fail.lockedSeconds)}。`
        : `${reasonText}（当前窗口剩余 ${fail.remaining} 次机会）`;
    return json(
      { ok: false, code: 'challenge_failed', message: msg, challenge: nextChallenge },
      fail.lockedSeconds > 0 ? 429 : 400
    );
  }

  // 2. Verify owner password
  const password = String(body?.password ?? '');
  if (!(await verifyPassword(password, env))) {
    const fail = await recordAuthFailure(rl, env);
    await sleep(1200); // deliberate tarpit against brute-force
    const nextChallenge = await createMathChallenge(request, env);
    const msg =
      fail.lockedSeconds > 0
        ? `密码错误次数已达上限，系统已自动锁定约 ${formatWait(fail.lockedSeconds)}。`
        : `管理密码错误，请重新计算验证题后重试（剩余 ${fail.remaining} 次机会）。`;
    return json(
      { ok: false, code: 'invalid_password', message: msg, challenge: nextChallenge },
      fail.lockedSeconds > 0 ? 429 : 401
    );
  }

  await clearAuthFailures(rl, env);
  const cookie = await createSessionCookie(request, env);
  return json({ ok: true, authenticated: true }, 200, { 'Set-Cookie': cookie });
}

export async function onRequestDelete({ request, env }) {
  const challenge = await createMathChallenge(request, env);
  return json({ ok: true, authenticated: false, challenge }, 200, { 'Set-Cookie': clearSessionCookie(request) });
}
