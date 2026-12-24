// POST /api/translate — Owner-only DeepSeek-V3.2 Chinese -> English translation endpoint.
// Mode 1: { slug } -> translates a saved post in KV (runs immediately or updates KV)
// Mode 2: { zh: { title, description, metaDescription, tags, body } } -> returns translated English JSON for editor preview
import { isAuthorized, json } from '../_lib/auth.js';
import { getMergedPostBySlug, normalizeSlug } from '../_lib/store.js';
import { translateZhToEn } from '../_lib/translate.js';

export async function onRequestPost({ request, env }) {
  if (!(await isAuthorized(request, env))) return json({ ok: false, code: 'unauthorized' }, 401);

  let raw = null;
  try {
    raw = await request.json();
  } catch {
    return json({ ok: false, code: 'bad_request' }, 400);
  }

  // Mode 1: re-translate an existing post by slug and persist into KV
  if (raw?.slug && !raw?.zh) {
    const slug = normalizeSlug(raw.slug);
    const post = await getMergedPostBySlug(env, slug, { includeDrafts: true });
    if (!post || !post.zh?.title || !post.zh?.body) {
      return json({ ok: false, code: 'not_found', message: '未找到包含中文内容的文章。' }, 404);
    }
    try {
      const { en, complianceIssues } = await translateZhToEn(post.zh, env);
      const updated = {
        ...post,
        en,
        translationStatus: complianceIssues.length ? 'review' : 'done',
        translationError: complianceIssues.length ? `译文含待确认用词：${complianceIssues.join('；')}` : '',
        translatedAt: new Date().toISOString(),
      };
      delete updated.source;
      await env.MESSAGES.put(`post:${slug}`, JSON.stringify(updated));
      return json({ ok: true, en, post: { ...updated, source: 'online' }, complianceIssues });
    } catch (err) {
      const msg = err?.message || '自动翻译失败';
      const failed = {
        ...post,
        translationStatus: 'error',
        translationError: msg,
      };
      delete failed.source;
      if (env?.MESSAGES) await env.MESSAGES.put(`post:${slug}`, JSON.stringify(failed));
      return json({ ok: false, code: 'translate_failed', message: msg }, 502);
    }
  }

  // Mode 2: direct editor preview translation (does not persist until user clicks Save/Publish)
  const zh = {
    title: String(raw?.zh?.title || '').trim(),
    description: String(raw?.zh?.description || '').trim(),
    metaDescription: String(raw?.zh?.metaDescription || '').trim(),
    tags: Array.isArray(raw?.zh?.tags)
      ? raw.zh.tags
      : String(raw?.zh?.tags || '')
          .split(/[,，、\n]/)
          .map((s) => s.trim())
          .filter(Boolean),
    body: String(raw?.zh?.body || '').trim(),
  };

  try {
    const { en, complianceIssues } = await translateZhToEn(zh, env);
    return json({ ok: true, en, complianceIssues });
  } catch (err) {
    return json({ ok: false, code: 'translate_failed', message: err?.message || '翻译失败' }, 502);
  }
}
