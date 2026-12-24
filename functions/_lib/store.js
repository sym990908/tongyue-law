// Unified blog post store combining built-in static posts with live Cloudflare KV posts.
// Each KV record lives at key `post:<slug>` with shape:
// {
//   slug, category, pubDate (YYYY-MM-DD), updatedDate?, draft: boolean, deleted?: boolean,
//   zh: { title, description, metaDescription, tags: string[], body },
//   en: { title, description, metaDescription, tags: string[], body }
// }
import { BUILTIN_POSTS } from './builtin-posts.js';

export const CATEGORY_KEYS = ['cross-border', 'ecommerce', 'equity', 'family', 'notes'];

export const CATEGORIES = {
  'cross-border': { zh: '涉外与侨务', en: 'Cross-border & Diaspora' },
  ecommerce: { zh: '跨境电商', en: 'Cross-border E-commerce' },
  equity: { zh: '股权架构', en: 'Equity Structuring' },
  family: { zh: '婚姻家事与继承', en: 'Family & Inheritance' },
  notes: { zh: '执业随笔', en: 'Practice Notes' },
};

export function normalizeSlug(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

export function tagSlug(tag) {
  return String(tag || '').trim().toLowerCase().replace(/\s+/g, '-');
}

export function readingMinutes(body, lang) {
  if (!body) return 1;
  const plain = String(body)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/[#>*_~\-|]/g, ' ');
  if (lang === 'zh') {
    const cjk = (plain.match(/[\u4e00-\u9fff]/g) || []).length;
    const latinWords = (plain.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length;
    return Math.max(1, Math.round((cjk + latinWords * 1.5) / 360));
  }
  const words = (plain.match(/[A-Za-z0-9’'-]+/g) || []).length;
  return Math.max(1, Math.round(words / 210));
}

export function formatDate(iso, lang) {
  const d = new Date(`${String(iso || '').slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return String(iso || '');
  if (lang === 'zh') {
    return `${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月${d.getUTCDate()}日`;
  }
  return new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

export function hasLangContent(post, lang) {
  const sec = post?.[lang];
  return Boolean(sec && String(sec.title || '').trim() && String(sec.body || '').trim());
}

export async function listKvPosts(env) {
  if (!env?.MESSAGES) return [];
  const keys = [];
  let cursor;
  do {
    const page = await env.MESSAGES.list({ prefix: 'post:', cursor });
    keys.push(...page.keys.map((k) => k.name));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor && keys.length < 1000);

  const items = await Promise.all(
    keys.map(async (key) => {
      try {
        const raw = await env.MESSAGES.get(key);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    })
  );
  return items.filter(Boolean);
}

export async function getKvPost(env, slug) {
  if (!env?.MESSAGES || !slug) return null;
  try {
    const raw = await env.MESSAGES.get(`post:${slug}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function getMergedPosts(env, { includeDrafts = false } = {}) {
  const map = new Map();
  for (const p of BUILTIN_POSTS) {
    map.set(p.slug, { ...p, source: 'builtin' });
  }
  const kvPosts = await listKvPosts(env);
  for (const p of kvPosts) {
    if (p.deleted) {
      map.delete(p.slug);
    } else {
      map.set(p.slug, { ...p, source: 'online' });
    }
  }
  const all = [...map.values()].filter((p) => includeDrafts || !p.draft);
  all.sort((a, b) => String(b.pubDate || '').localeCompare(String(a.pubDate || '')) || a.slug.localeCompare(b.slug));
  return all;
}

export async function getMergedPostBySlug(env, slug, { includeDrafts = false } = {}) {
  const kv = await getKvPost(env, slug);
  if (kv) {
    if (kv.deleted) return null;
    if (kv.draft && !includeDrafts) return null;
    return { ...kv, source: 'online' };
  }
  const bi = BUILTIN_POSTS.find((p) => p.slug === slug);
  if (!bi) return null;
  if (bi.draft && !includeDrafts) return null;
  return { ...bi, source: 'builtin' };
}

export async function getLangPosts(env, lang, opts = {}) {
  const all = await getMergedPosts(env, opts);
  return all.filter((p) => hasLangContent(p, lang));
}

export function collectLangCategories(posts, lang) {
  const counts = new Map();
  for (const p of posts) counts.set(p.category, (counts.get(p.category) || 0) + 1);
  return CATEGORY_KEYS.filter((k) => (counts.get(k) || 0) > 0).map((key) => ({
    key,
    label: CATEGORIES[key][lang],
    count: counts.get(key) || 0,
  }));
}

export function collectLangTags(posts, lang) {
  const map = new Map();
  for (const p of posts) {
    const tags = Array.isArray(p[lang]?.tags) ? p[lang].tags : [];
    for (const raw of tags) {
      const slug = tagSlug(raw);
      if (!slug) continue;
      const cur = map.get(slug);
      if (cur) cur.count += 1;
      else map.set(slug, { tag: String(raw).trim(), slug, count: 1 });
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}
