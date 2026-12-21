import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { site, t } from '../../data/site';
import { absoluteUrl, getPostsByLang, postPath } from '../../utils/blog';

export async function GET(context: APIContext) {
  const posts = await getPostsByLang('en');
  return rss({
    title: `${site.name.en} | Personal Blog`,
    description: t.en.descriptions.home,
    site: context.site || 'https://tongyue-law.pages.dev',
    customData: `<language>en</language>`,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: absoluteUrl(postPath(post), context.site),
    })),
  });
}
