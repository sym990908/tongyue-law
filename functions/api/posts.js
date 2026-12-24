// GET /api/posts           — public published posts (or all posts incl. drafts when ?admin=1 + authed)
// POST /api/posts          — create or update a post in KV (owner only);
//                            publishing fills an empty search snippet with DeepSeek-V3.2, then translates English when requested.
// DELETE /api/posts?slug=  — delete an online post or hide a built-in post (owner only)
import { isAuthorized, json } from '../_lib/auth.js';
import { auditPostCompliance } from '../_lib/compliance.js';
import { BUILTIN_POSTS } from '../_lib/builtin-posts.js';
import { CATEGORIES, CATEGORY_KEYS, getKvPost, getMergedPostBySlug, getMergedPosts, hasLangContent, normalizeSlug } from '../_lib/store.js';
import { generateArticleSlug, generateArticleTags, generateListSummary, generateSearchSnippet, translateZhToEn } from '../_lib/translate.js';
import { isPrimaryHost, postIndexUrls, scheduleIndexNow } from '../_lib/indexnow.js';

function cleanTags(raw) {
  if (Array.isArray(raw)) {
    return [...new Set(raw.map((s) => String(s || '').trim()).filter(Boolean))].slice(0, 10);
  }
  return [
    ...new Set(
      String(raw || '')
        .split(/[,，、\n]/)
        .map((s) => s.trim())
        .filter(Boolean)
    ),
  ].slice(0, 10);
}

async function uniqueSlug(env, base, today) {
  const fallback = `article-${today}-${crypto.randomUUID().slice(0, 6)}`;
  const root = normalizeSlug(base) || fallback;
  for (let i = 0; i < 40; i += 1) {
    const candidate = i === 0 ? root : normalizeSlug(`${root}-${i + 1}`);
    if (!candidate) continue;
    const taken = await getMergedPostBySlug(env, candidate, { includeDrafts: true });
    if (!taken) return candidate;
  }
  return `${fallback}-${crypto.randomUUID().slice(0, 4)}`;
}

function keptSnippet(existing, builtin, lang) {
  const limit = lang === 'en' ? 165 : 105;
  return String(existing?.[lang]?.metaDescription || builtin?.[lang]?.metaDescription || '')
    .trim()
    .slice(0, limit);
}

function cleanLangSection(raw, lang) {
  const metaLimit = lang === 'en' ? 165 : 105;
  return {
    title: String(raw?.title ?? '').trim().slice(0, 160),
    description: String(raw?.description ?? '').trim().slice(0, 400),
    metaDescription: String(raw?.metaDescription ?? '').trim().slice(0, metaLimit),
    tags: cleanTags(raw?.tags),
    body: String(raw?.body ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 200000),
  };
}

async function runPublishEnrichment(env, slug, savedAt, shouldAutoTranslate, isPrimary) {
  const loadCurrent = async () => {
    const latest = await getKvPost(env, slug);
    if (!latest || latest.deleted || latest.draft || latest.savedAt !== savedAt) return null;
    return latest;
  };

  try {
    let latest = await loadCurrent();
    if (!latest) return;

    if (hasLangContent(latest, 'zh') && !String(latest.zh.metaDescription || '').trim()) {
      latest.zh.metaDescription = await generateSearchSnippet(latest.zh, 'zh', env);
      await env.MESSAGES.put(`post:${slug}`, JSON.stringify(latest));
    }

    latest = await loadCurrent();
    if (!latest) return;
    if (shouldAutoTranslate && hasLangContent(latest, 'zh')) {
      await runBackgroundTranslation(env, slug, latest.zh, isPrimary);
      latest = await loadCurrent();
      if (latest && hasLangContent(latest, 'en') && !String(latest.en.metaDescription || '').trim()) {
        latest.en.metaDescription = await generateSearchSnippet(latest.en, 'en', env);
        await env.MESSAGES.put(`post:${slug}`, JSON.stringify(latest));
      }
    } else if (hasLangContent(latest, 'en') && !String(latest.en.metaDescription || '').trim()) {
      latest.en.metaDescription = await generateSearchSnippet(latest.en, 'en', env);
      await env.MESSAGES.put(`post:${slug}`, JSON.stringify(latest));
    }
  } finally {
    const latest = await loadCurrent();
    if (isPrimary && latest) {
      await scheduleIndexNow(
        true,
        null,
        postIndexUrls(slug, {
          zh: hasLangContent(latest, 'zh'),
          en: hasLangContent(latest, 'en'),
          zhTags: latest.zh?.tags || [],
          enTags: latest.en?.tags || [],
        })
      );
    }
  }
}

async function runBackgroundTranslation(env, slug, zh, isPrimary) {
  try {
    const { en, complianceIssues } = await translateZhToEn(zh, env);
    const latest = await getKvPost(env, slug);
    if (!latest || latest.deleted) return;
    // Preserve any manual English edits made while background translation was running? Only overwrite if still marked translating.
    if (latest.translationStatus !== 'translating') return;
    latest.en = en;
    latest.translationStatus = complianceIssues.length ? 'review' : 'done';
    latest.translationError = complianceIssues.length ? `译文含待确认用词：${complianceIssues.join('；')}` : '';
    latest.translatedAt = new Date().toISOString();
    await env.MESSAGES.put(`post:${slug}`, JSON.stringify(latest));
  } catch (err) {
    const latest = await getKvPost(env, slug);
    if (!latest || latest.deleted) return;
    latest.translationStatus = 'error';
    latest.translationError = err?.message || '自动翻译失败';
    await env.MESSAGES.put(`post:${slug}`, JSON.stringify(latest));
  }
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const wantsAdmin = url.searchParams.get('admin') === '1';

  if (wantsAdmin) {
    if (!(await isAuthorized(request, env))) return json({ ok: false, code: 'unauthorized' }, 401);
    const posts = await getMergedPosts(env, { includeDrafts: true });
    return json({ ok: true, items: posts });
  }

  const lang = url.searchParams.get('lang') === 'en' ? 'en' : url.searchParams.get('lang') === 'zh' ? 'zh' : null;
  const posts = await getMergedPosts(env, { includeDrafts: false });
  const filtered = lang ? posts.filter((p) => hasLangContent(p, lang)) : posts;

  const publicItems = filtered.map((p) => ({
    slug: p.slug,
    category: p.category,
    pubDate: p.pubDate,
    updatedDate: p.updatedDate || '',
    source: p.source,
    zh: hasLangContent(p, 'zh')
      ? {
          title: p.zh.title,
          description: p.zh.description,
          tags: p.zh.tags,
          excerptText: p.zh.body.slice(0, 4000),
        }
      : null,
    en: hasLangContent(p, 'en')
      ? {
          title: p.en.title,
          description: p.en.description,
          tags: p.en.tags,
          excerptText: p.en.body.slice(0, 4000),
        }
      : null,
  }));

  return json({ ok: true, items: publicItems });
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (!(await isAuthorized(request, env))) return json({ ok: false, code: 'unauthorized' }, 401);
  if (!env.MESSAGES) return json({ ok: false, code: 'storage_unavailable' }, 503);

  let raw = null;
  try {
    raw = await request.json();
  } catch {
    return json({ ok: false, code: 'bad_request' }, 400);
  }

  const today = new Date().toISOString().slice(0, 10);
  const prevSlug = normalizeSlug(raw?.previousSlug);
  const category = CATEGORY_KEYS.includes(raw?.category) ? raw.category : 'notes';
  const pubDate = /^\d{4}-\d{2}-\d{2}$/.test(String(raw?.pubDate || '')) ? String(raw.pubDate) : today;
  const draft = Boolean(raw?.draft);

  const zh = cleanLangSection(raw?.zh, 'zh');
  const en = cleanLangSection(raw?.en, 'en');

  if (!draft && zh.body && !zh.title) {
    return json({ ok: false, code: 'invalid', message: '请填写中文标题，或先写好正文后点击「AI 生成标题」。' }, 422);
  }
  if (!draft && zh.title && zh.body) {
    const fillSummary = !zh.description;
    const fillTags = zh.tags.length === 0;
    const [summary, tags] = await Promise.all([
      fillSummary ? generateListSummary(zh, env) : Promise.resolve(zh.description),
      fillTags ? generateArticleTags(zh, env, CATEGORIES[category]?.zh || '') : Promise.resolve(zh.tags),
    ]);
    if (fillSummary) zh.description = String(summary || '').trim().slice(0, 400);
    if (fillTags) zh.tags = Array.isArray(tags) ? tags : [];
  }

  const hasZh = hasLangContent({ zh }, 'zh');
  const hasEn = hasLangContent({ en }, 'en');

  if (draft) {
    if (!zh.body && !en.body) {
      return json({ ok: false, code: 'invalid', message: '请先写入正文后再保存草稿。' }, 422);
    }
  } else if (!hasZh && !hasEn) {
    return json({ ok: false, code: 'invalid', message: '请至少完整填写中文标题和正文。' }, 422);
  }

  const slug = prevSlug || (await uniqueSlug(env, await generateArticleSlug(zh, env), today));

  const shouldAutoTranslate = !draft && hasZh && (raw?.autoTranslate === true || (raw?.autoTranslate !== false && !hasEn));
  const existing = await getKvPost(env, slug);
  const builtin = BUILTIN_POSTS.find((item) => item.slug === slug);
  if (!draft) {
    if (hasZh && !zh.metaDescription) zh.metaDescription = keptSnippet(existing, builtin, 'zh');
    if (!shouldAutoTranslate && hasEn && !en.metaDescription) en.metaDescription = keptSnippet(existing, builtin, 'en');
  }
  const post = {
    slug,
    category,
    pubDate,
    updatedDate: existing && !existing.deleted ? today : '',
    draft,
    zh,
    en,
    translationStatus: shouldAutoTranslate ? 'translating' : hasEn ? 'done' : 'idle',
    translationError: '',
    savedAt: new Date().toISOString(),
  };

  const issues = auditPostCompliance(post);
  if (!draft && issues.length > 0) {
    return json(
      {
        ok: false,
        code: 'compliance',
        message: '内容触发律师合规检查，请修改后再发布（可先保存为草稿）。',
        issues,
      },
      422
    );
  }

  await env.MESSAGES.put(`post:${slug}`, JSON.stringify(post));

  // If renaming an existing post, clean up old slug
  if (prevSlug && prevSlug !== slug) {
    const isBuiltin = BUILTIN_POSTS.some((p) => p.slug === prevSlug);
    if (isBuiltin) {
      await env.MESSAGES.put(`post:${prevSlug}`, JSON.stringify({ slug: prevSlug, deleted: true }));
    } else {
      await env.MESSAGES.delete(`post:${prevSlug}`);
    }
  }

  const primaryHost = isPrimaryHost(request);
  const needsSnippet = (hasZh && !zh.metaDescription) || (!shouldAutoTranslate && hasEn && !en.metaDescription);
  const shouldEnrich = !draft && (shouldAutoTranslate || needsSnippet);
  if (shouldEnrich) {
    const job = runPublishEnrichment(env, slug, post.savedAt, shouldAutoTranslate, primaryHost);
    if (typeof waitUntil === 'function') waitUntil(job);
    else await job;
  }

  const pingUrls = [];
  if (!draft && !shouldEnrich) {
    pingUrls.push(...postIndexUrls(slug, { zh: hasZh, en: hasEn, zhTags: zh.tags, enTags: en.tags }));
  } else if (draft && existing && !existing.deleted && !existing.draft) {
    pingUrls.push(...postIndexUrls(slug, { zh: true, en: true }));
  }
  if (prevSlug && prevSlug !== slug) {
    pingUrls.push(...postIndexUrls(prevSlug, { zh: true, en: true }));
  }
  if (pingUrls.length) scheduleIndexNow(primaryHost, waitUntil, pingUrls);

  return json({
    ok: true,
    post: { ...post, source: 'online' },
    translating: shouldAutoTranslate,
    warnings: issues,
  });
}

export async function onRequestDelete({ request, env, waitUntil }) {
  if (!(await isAuthorized(request, env))) return json({ ok: false, code: 'unauthorized' }, 401);
  if (!env.MESSAGES) return json({ ok: false, code: 'storage_unavailable' }, 503);

  const slug = normalizeSlug(new URL(request.url).searchParams.get('slug'));
  if (!slug) return json({ ok: false, code: 'bad_slug' }, 400);

  const isBuiltin = BUILTIN_POSTS.some((p) => p.slug === slug);
  if (isBuiltin) {
    await env.MESSAGES.put(`post:${slug}`, JSON.stringify({ slug, deleted: true }));
  } else {
    await env.MESSAGES.delete(`post:${slug}`);
  }
  scheduleIndexNow(request, waitUntil, postIndexUrls(slug, { zh: true, en: true }));
  return json({ ok: true, slug });
}
