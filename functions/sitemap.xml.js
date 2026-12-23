// Dynamic sitemap merging built-in pages with live KV posts and tags.
import { collectLangTags, getLangPosts, hasLangContent, tagSlug } from './_lib/store.js';
import { PRIMARY_ORIGIN, xmlEscape } from './_lib/seo.js';

const STATIC_PAGES = ['', 'blog/', 'tags/', 'practice/', 'about/', 'faq/', 'contact/', 'privacy/'];

function urlEntry(loc, lastmod, alternates) {
  const alt = alternates
    ? `\n    <xhtml:link rel="alternate" hreflang="zh-CN" href="${xmlEscape(alternates.zh)}" />` +
      `\n    <xhtml:link rel="alternate" hreflang="en" href="${xmlEscape(alternates.en)}" />` +
      `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${xmlEscape(alternates.zh)}" />`
    : '';
  return `  <url>\n    <loc>${xmlEscape(loc)}</loc>\n    <lastmod>${xmlEscape(lastmod)}</lastmod>${alt}\n  </url>`;
}

function iso(value) {
  return String(value || '').slice(0, 10) || new Date().toISOString().slice(0, 10);
}

export async function onRequestGet({ env, next }) {
  if (!env?.MESSAGES) return next();

  const zhPosts = await getLangPosts(env, 'zh');
  const enPosts = await getLangPosts(env, 'en');
  const latest = [...zhPosts, ...enPosts]
    .map((p) => iso(p.updatedDate || p.pubDate))
    .sort()
    .at(-1) || iso();

  const entries = [];
  for (const page of STATIC_PAGES) {
    const zh = `${PRIMARY_ORIGIN}/${page}`;
    const en = `${PRIMARY_ORIGIN}/en/${page}`;
    entries.push(urlEntry(zh, latest, { zh, en }));
    entries.push(urlEntry(en, latest, { zh, en }));
  }

  const enBySlug = new Map(enPosts.map((p) => [p.slug, p]));
  for (const post of zhPosts) {
    const zh = `${PRIMARY_ORIGIN}/blog/${post.slug}/`;
    const paired = enBySlug.get(post.slug);
    const lastmod = iso(post.updatedDate || post.pubDate);
    if (paired && hasLangContent(paired, 'en')) {
      const en = `${PRIMARY_ORIGIN}/en/blog/${post.slug}/`;
      entries.push(urlEntry(zh, lastmod, { zh, en }));
      entries.push(urlEntry(en, iso(paired.updatedDate || paired.pubDate), { zh, en }));
    } else {
      entries.push(urlEntry(zh, lastmod));
    }
  }
  for (const post of enPosts) {
    if (!zhPosts.some((p) => p.slug === post.slug)) {
      entries.push(urlEntry(`${PRIMARY_ORIGIN}/en/blog/${post.slug}/`, iso(post.updatedDate || post.pubDate)));
    }
  }

  for (const item of collectLangTags(zhPosts, 'zh')) {
    if (item.count < 2) continue;
    entries.push(urlEntry(`${PRIMARY_ORIGIN}/tags/${encodeURIComponent(tagSlug(item.tag))}/`, latest));
  }
  for (const item of collectLangTags(enPosts, 'en')) {
    if (item.count < 2) continue;
    entries.push(urlEntry(`${PRIMARY_ORIGIN}/en/tags/${encodeURIComponent(tagSlug(item.tag))}/`, latest));
  }

  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    entries.join('\n') +
    `\n</urlset>\n`;

  return new Response(body, {
    status: 200,
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=300',
    },
  });
}
