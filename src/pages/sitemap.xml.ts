import type { APIContext } from 'astro';
import type { Lang, StaticPageKey } from '../data/site';
import {
  canonicalAbsoluteUrl,
  collectTags,
  getPostsByLang,
  isIndexableTag,
  isoDate,
  pathFor,
  postPath,
  tagPath,
} from '../utils/blog';

const STATIC_PAGES: StaticPageKey[] = ['home', 'blog', 'tags', 'practice', 'about', 'faq', 'contact', 'privacy'];
const LANGS: Lang[] = ['zh', 'en'];

function xmlEscape(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function urlEntry(loc: string, lastmod: string, alternates?: { zh: string; en: string }): string {
  const alt = alternates
    ? `\n    <xhtml:link rel="alternate" hreflang="zh-CN" href="${xmlEscape(alternates.zh)}" />` +
      `\n    <xhtml:link rel="alternate" hreflang="en" href="${xmlEscape(alternates.en)}" />` +
      `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${xmlEscape(alternates.zh)}" />`
    : '';
  return `  <url>\n    <loc>${xmlEscape(loc)}</loc>\n    <lastmod>${lastmod}</lastmod>${alt}\n  </url>`;
}

export async function GET(context: APIContext) {
  const postsByLang = {
    zh: await getPostsByLang('zh'),
    en: await getPostsByLang('en'),
  };
  const latest = [...postsByLang.zh, ...postsByLang.en]
    .map((p) => isoDate(p.data.updatedDate || p.data.pubDate))
    .sort()
    .at(-1) || isoDate(new Date());

  const entries: string[] = [];

  for (const p of STATIC_PAGES) {
    const zh = canonicalAbsoluteUrl(pathFor('zh', p), context.site);
    const en = canonicalAbsoluteUrl(pathFor('en', p), context.site);
    entries.push(urlEntry(zh, latest, { zh, en }));
    entries.push(urlEntry(en, latest, { zh, en }));
  }

  const enByKey = new Map(postsByLang.en.map((p) => [p.data.translationKey, p]));
  for (const post of postsByLang.zh) {
    const zh = canonicalAbsoluteUrl(postPath(post), context.site);
    const paired = enByKey.get(post.data.translationKey);
    const lastmod = isoDate(post.data.updatedDate || post.data.pubDate);
    if (paired) {
      const en = canonicalAbsoluteUrl(postPath(paired), context.site);
      entries.push(urlEntry(zh, lastmod, { zh, en }));
      entries.push(urlEntry(en, isoDate(paired.data.updatedDate || paired.data.pubDate), { zh, en }));
    } else {
      entries.push(urlEntry(zh, lastmod));
    }
  }
  for (const post of postsByLang.en) {
    if (!postsByLang.zh.some((p) => p.data.translationKey === post.data.translationKey)) {
      entries.push(urlEntry(canonicalAbsoluteUrl(postPath(post), context.site), isoDate(post.data.updatedDate || post.data.pubDate)));
    }
  }

  for (const lang of LANGS) {
    for (const tg of collectTags(postsByLang[lang])) {
      if (!isIndexableTag(tg.count)) continue;
      entries.push(urlEntry(canonicalAbsoluteUrl(tagPath(lang, tg.tag), context.site), latest));
    }
  }

  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    entries.join('\n') +
    `\n</urlset>\n`;

  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
