// Dynamic SSR route for /blog/:slug/ — serves KV-created or KV-edited Chinese articles immediately,
// supports owner draft preview, handles tombstones, and falls back to static Astro pages.
import { isAuthorized } from '../_lib/auth.js';
import { renderArticlePage } from '../_lib/render.js';
import { getKvPost, getLangPosts, hasLangContent, normalizeSlug } from '../_lib/store.js';

export async function onRequestGet({ request, params, env, next }) {
  const slug = normalizeSlug(params?.slug);
  if (!slug || !env?.MESSAGES) return next();

  const kv = await getKvPost(env, slug);
  if (!kv) return next();

  if (kv.deleted) {
    const res404 = await env.ASSETS.fetch(new URL('/404.html', request.url));
    return new Response(res404.body, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
  }

  const authed = kv.draft ? await isAuthorized(request, env) : false;
  if (kv.draft && !authed) {
    const res404 = await env.ASSETS.fetch(new URL('/404.html', request.url));
    return new Response(res404.body, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
  }

  if (!hasLangContent(kv, 'zh')) {
    const res404 = await env.ASSETS.fetch(new URL('/404.html', request.url));
    return new Response(res404.body, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
  }

  const allLangPosts = await getLangPosts(env, 'zh', { includeDrafts: false });
  const origin = new URL(request.url).origin;
  const html = renderArticlePage({ post: { ...kv, source: 'online' }, lang: 'zh', allLangPosts, origin });
  return new Response(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': kv.draft ? 'no-store' : 'public, max-age=0, must-revalidate',
    },
  });
}
