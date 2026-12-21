// Dynamic SSR route for /en/tags/:tag/ — reflects online KV posts and newly created English tags immediately.
import { renderTagPage } from '../../_lib/render.js';
import { getLangPosts, listKvPosts, tagSlug } from '../../_lib/store.js';

export async function onRequestGet({ request, params, env, next }) {
  if (!env?.MESSAGES) return next();
  const kv = await listKvPosts(env);
  if (kv.length === 0) return next();

  let targetSlug = '';
  try {
    targetSlug = tagSlug(decodeURIComponent(String(params?.tag || '')));
  } catch {
    targetSlug = tagSlug(String(params?.tag || ''));
  }
  if (!targetSlug) return next();

  const posts = await getLangPosts(env, 'en');
  let displayTag = '';
  const matched = posts.filter((p) =>
    (p.en?.tags || []).some((tg) => {
      if (tagSlug(tg) === targetSlug) {
        if (!displayTag) displayTag = tg;
        return true;
      }
      return false;
    })
  );

  if (!matched.length) {
    const res404 = await env.ASSETS.fetch(new URL('/404.html', request.url));
    return new Response(res404.body, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
  }

  const html = renderTagPage({ lang: 'en', tagLabel: displayTag || targetSlug, posts: matched, origin: new URL(request.url).origin });
  return new Response(html, {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, must-revalidate' },
  });
}
