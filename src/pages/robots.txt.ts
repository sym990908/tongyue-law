import type { APIContext } from 'astro';
import { absoluteUrl, withBase } from '../utils/blog';

export function GET(context: APIContext) {
  const sitemap = absoluteUrl(withBase('/sitemap.xml'), context.site);
  const body = `User-agent: *\nDisallow: ${withBase('/admin/')}\nDisallow: ${withBase('/api/')}\nSitemap: ${sitemap}\n`;
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
