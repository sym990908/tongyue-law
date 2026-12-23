import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { site, t } from '../data/site';
import { canonicalAbsoluteUrl, canonicalOrigin, getPostsByLang, postPath } from '../utils/blog';

export async function GET(context: APIContext) {
  const posts = await getPostsByLang('zh');
  return rss({
    title: `${site.name.zh}｜个人博客`,
    description: t.zh.descriptions.home,
    site: canonicalOrigin(context.site),
    customData: `<language>zh-CN</language>`,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: canonicalAbsoluteUrl(postPath(post), context.site),
    })),
  });
}
