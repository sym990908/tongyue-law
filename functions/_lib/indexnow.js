// Best-effort IndexNow pings for Bing and other participating search engines.
import { PRIMARY_ORIGIN } from './seo.js';
import { tagSlug } from './store.js';

export const INDEXNOW_KEY = 'tongyue-law-indexnow-7f3c9a2e1b84';
const INDEXNOW_HOST = 'tongyue-law.pages.dev';

export function isPrimaryHost(request) {
  try {
    return new URL(request.url).hostname === INDEXNOW_HOST;
  } catch {
    return false;
  }
}

export function discoveryUrls() {
  return [
    `${PRIMARY_ORIGIN}/`,
    `${PRIMARY_ORIGIN}/en/`,
    `${PRIMARY_ORIGIN}/blog/`,
    `${PRIMARY_ORIGIN}/en/blog/`,
    `${PRIMARY_ORIGIN}/tags/`,
    `${PRIMARY_ORIGIN}/en/tags/`,
  ];
}

export function postIndexUrls(slug, { zh = true, en = true, zhTags = [], enTags = [] } = {}) {
  const urls = discoveryUrls();
  if (zh) urls.push(`${PRIMARY_ORIGIN}/blog/${slug}/`);
  if (en) urls.push(`${PRIMARY_ORIGIN}/en/blog/${slug}/`);
  for (const tg of zhTags) {
    const ts = tagSlug(tg);
    if (ts) urls.push(`${PRIMARY_ORIGIN}/tags/${encodeURIComponent(ts)}/`);
  }
  for (const tg of enTags) {
    const ts = tagSlug(tg);
    if (ts) urls.push(`${PRIMARY_ORIGIN}/en/tags/${encodeURIComponent(ts)}/`);
  }
  return urls;
}

export async function pingIndexNow(urls) {
  const urlList = [...new Set((urls || []).filter(Boolean))].slice(0, 10000);
  if (!urlList.length) return;
  try {
    await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: INDEXNOW_HOST,
        key: INDEXNOW_KEY,
        keyLocation: `${PRIMARY_ORIGIN}/${INDEXNOW_KEY}.txt`,
        urlList,
      }),
    });
  } catch {
    // Publishing must succeed even if IndexNow is unreachable.
  }
}

export function scheduleIndexNow(requestOrFlag, waitUntil, urls) {
  const allowed = typeof requestOrFlag === 'boolean' ? requestOrFlag : isPrimaryHost(requestOrFlag);
  if (!allowed) return;
  const job = pingIndexNow(urls);
  if (typeof waitUntil === 'function') waitUntil(job);
  return job;
}
