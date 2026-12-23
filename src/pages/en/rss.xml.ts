import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { site, t } from '../../data/site';
import { canonicalAbsoluteUrl, canonicalOrigin, getPostsByLang, postPath } from '../../utils/blog';

export async function GET(context: APIContext) {
  const posts = await getPostsByLang('en');
  const selfUrl = canonicalAbsoluteUrl('/en/rss.xml', context.site);
  const latest = posts
    .map((p) => (p.data.updatedDate || p.data.pubDate).toISOString().slice(0, 10))
    .sort()
    .at(-1);
  const lastBuild = latest ? new Date(`${latest}T00:00:00Z`).toUTCString() : new Date().toUTCString();
  return rss({
    title: `${site.name.en} | Personal Blog`,
    description: t.en.descriptions.home,
    site: canonicalOrigin(context.site),
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    customData: `<language>en</language><lastBuildDate>${lastBuild}</lastBuildDate><atom:link href="${selfUrl}" rel="self" type="application/rss+xml" />`,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: canonicalAbsoluteUrl(postPath(post), context.site),
    })),
  });
}
