// Dynamic English RSS feed merging built-in and live KV posts.
import { renderRssXml } from '../_lib/render.js';
import { getLangPosts } from '../_lib/store.js';

export async function onRequestGet({ request, env, next }) {
  if (!env?.MESSAGES) return next();
  const posts = await getLangPosts(env, 'en');
  const xml = renderRssXml({ lang: 'en', posts, origin: new URL(request.url).origin });
  return new Response(xml, {
    status: 200,
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=300',
    },
  });
}
