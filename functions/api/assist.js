// POST /api/assist — Owner-only writing helpers. Currently generates a Chinese title from the article body.
import { isAuthorized, json } from '../_lib/auth.js';
import { generateArticleTitle } from '../_lib/translate.js';

export async function onRequestPost({ request, env }) {
  if (!(await isAuthorized(request, env))) return json({ ok: false, code: 'unauthorized' }, 401);

  let raw = null;
  try {
    raw = await request.json();
  } catch {
    return json({ ok: false, code: 'bad_request' }, 400);
  }

  const body = String(raw?.body || '').trim();
  if (!body) return json({ ok: false, code: 'invalid', message: '请先写入正文，再生成标题。' }, 422);

  try {
    const title = await generateArticleTitle(
      {
        description: String(raw?.description || '').trim(),
        body,
      },
      env
    );
    return json({ ok: true, title });
  } catch (err) {
    return json({ ok: false, code: 'assist_failed', message: err?.message || '标题生成失败' }, 502);
  }
}
