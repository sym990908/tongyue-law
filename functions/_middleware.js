// Middleware: seamlessly injects live KV posts into static listing pages (/, /en/, /blog/, /en/blog/, /tags/, /en/tags/)
// via native Cloudflare HTMLRewriter so online-published articles appear immediately in SSR HTML for visitors and crawlers.
import {
  renderCategoryButtonsHtml,
  renderCategoryCloudHtml,
  renderPostCardHtml,
  renderTagCloudHtml,
} from './_lib/render.js';
import { getLangPosts, listKvPosts } from './_lib/store.js';

const LISTING_ROUTES = new Map([
  ['/', { kind: 'home', lang: 'zh' }],
  ['/en', { kind: 'home', lang: 'en' }],
  ['/en/', { kind: 'home', lang: 'en' }],
  ['/blog', { kind: 'blog', lang: 'zh' }],
  ['/blog/', { kind: 'blog', lang: 'zh' }],
  ['/en/blog', { kind: 'blog', lang: 'en' }],
  ['/en/blog/', { kind: 'blog', lang: 'en' }],
  ['/tags', { kind: 'tags', lang: 'zh' }],
  ['/tags/', { kind: 'tags', lang: 'zh' }],
  ['/en/tags', { kind: 'tags', lang: 'en' }],
  ['/en/tags/', { kind: 'tags', lang: 'en' }],
]);

export async function onRequest({ request, env, next }) {
  if (request.method !== 'GET' || !env?.MESSAGES) return next();
  const route = LISTING_ROUTES.get(new URL(request.url).pathname);
  if (!route) return next();

  const kvPosts = await listKvPosts(env);
  if (kvPosts.length === 0) return next();

  const response = await next();
  const ct = response.headers.get('content-type') || '';
  if (!ct.includes('text/html') || response.status !== 200) return response;

  const posts = await getLangPosts(env, route.lang);
  let rewriter = new HTMLRewriter();

  if (route.kind === 'home') {
    const cardsHtml = posts
      .slice(0, 5)
      .map((p) => renderPostCardHtml(p, route.lang))
      .join('');
    rewriter = rewriter.on('#home-post-list', {
      element(el) {
        el.setInnerContent(cardsHtml, { html: true });
      },
    });
  } else if (route.kind === 'blog') {
    const cardsHtml = posts.map((p) => renderPostCardHtml(p, route.lang)).join('');
    const catBtnsHtml = renderCategoryButtonsHtml(posts, route.lang);
    rewriter = rewriter
      .on('#post-list', {
        element(el) {
          el.setInnerContent(cardsHtml, { html: true });
        },
      })
      .on('#cat-filters', {
        element(el) {
          el.setInnerContent(catBtnsHtml, { html: true });
        },
      });
  } else if (route.kind === 'tags') {
    const catCloudHtml = renderCategoryCloudHtml(posts, route.lang);
    const tagCloudHtml = renderTagCloudHtml(posts, route.lang);
    rewriter = rewriter
      .on('#cat-cloud', {
        element(el) {
          el.setInnerContent(catCloudHtml, { html: true });
        },
      })
      .on('#tag-cloud', {
        element(el) {
          el.setInnerContent(tagCloudHtml, { html: true });
        },
      });
  }

  const transformed = rewriter.transform(response);
  const headers = new Headers(transformed.headers);
  headers.set('cache-control', 'public, max-age=0, must-revalidate');
  return new Response(transformed.body, { status: transformed.status, headers });
}
