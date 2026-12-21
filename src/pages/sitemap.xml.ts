import type { APIContext } from 'astro';
import type { Lang, StaticPageKey } from '../data/site';
import { absoluteUrl, collectTags, getPostsByLang, pathFor, postPath, tagPath } from '../utils/blog';

const STATIC_PAGES: StaticPageKey[] = ['home', 'blog', 'tags', 'practice', 'about', 'contact', 'privacy'];
const LANGS: Lang[] = ['zh', 'en'];

export async function GET(context: APIContext) {
  const urls: string[] = [];

  for (const lang of LANGS) {
    for (const p of STATIC_PAGES) {
      urls.push(absoluteUrl(pathFor(lang, p), context.site));
    }
    const posts = await getPostsByLang(lang);
    for (const post of posts) {
      urls.push(absoluteUrl(postPath(post), context.site));
    }
    for (const tg of collectTags(posts)) {
      urls.push(absoluteUrl(tagPath(lang, tg.tag), context.site));
    }
  }

  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n') +
    `\n</urlset>\n`;

  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
