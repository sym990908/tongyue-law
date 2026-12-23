import { getCollection, type CollectionEntry } from 'astro:content';
import { categories, seriesMeta, type CategoryKey, type Lang, type SeriesKey, type StaticPageKey } from '../data/site';

export type BlogEntry = CollectionEntry<'blog'>;

const PAGES: Record<StaticPageKey, string> = {
  home: '/',
  blog: '/blog/',
  tags: '/tags/',
  practice: '/practice/',
  about: '/about/',
  faq: '/faq/',
  contact: '/contact/',
  privacy: '/privacy/',
};

export function basePrefix(): string {
  const b = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  return b === '/' ? '' : b;
}

export function withBase(path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${basePrefix()}${clean}`;
}

export function routeFor(lang: Lang, page: StaticPageKey): string {
  return (lang === 'zh' ? '' : '/en') + PAGES[page];
}

export function pathFor(lang: Lang, page: StaticPageKey): string {
  return withBase(routeFor(lang, page));
}

export function otherLang(lang: Lang): Lang {
  return lang === 'zh' ? 'en' : 'zh';
}

export function postLang(entry: BlogEntry): Lang {
  return entry.id.startsWith('en/') ? 'en' : 'zh';
}

export function postSlug(entry: BlogEntry): string {
  return entry.id.replace(/^(zh|en)\//, '').replace(/\.md$/i, '');
}

export function postRoute(entry: BlogEntry): string {
  const lang = postLang(entry);
  const slug = postSlug(entry);
  return `${lang === 'zh' ? '' : '/en'}/blog/${slug}/`;
}

export function postPath(entry: BlogEntry): string {
  return withBase(postRoute(entry));
}

export function tagSlug(tag: string): string {
  return tag.trim().toLowerCase().replace(/\s+/g, '-');
}

export function tagRoute(lang: Lang, tag: string): string {
  return `${lang === 'zh' ? '' : '/en'}/tags/${encodeURIComponent(tagSlug(tag))}/`;
}

export function tagPath(lang: Lang, tag: string): string {
  return withBase(tagRoute(lang, tag));
}

export function rssPath(lang: Lang): string {
  return withBase(lang === 'zh' ? '/rss.xml' : '/en/rss.xml');
}

export function isMirrorBuild(): boolean {
  return Boolean(basePrefix());
}

/** Tag pages with fewer posts than this stay available for browsing but are not indexed. */
export const MIN_INDEXABLE_TAG_POSTS = 2;

export function isIndexableTag(count: number): boolean {
  return count >= MIN_INDEXABLE_TAG_POSTS;
}

export function canonicalOrigin(siteOrigin?: URL): string {
  if (isMirrorBuild()) {
    return 'https://tongyue-law.pages.dev';
  }
  return (siteOrigin?.origin || import.meta.env.SITE || 'https://tongyue-law.pages.dev').replace(/\/$/, '');
}

export function canonicalPathname(routeWithOrWithoutBase: string): string {
  const prefix = basePrefix();
  let clean = routeWithOrWithoutBase.startsWith('/') ? routeWithOrWithoutBase : `/${routeWithOrWithoutBase}`;
  if (prefix && (clean === prefix || clean.startsWith(`${prefix}/`))) {
    clean = clean.slice(prefix.length) || '/';
  }
  return clean;
}

export function absoluteUrl(routeWithOrWithoutBase: string, siteOrigin?: URL): string {
  const origin = (siteOrigin?.origin || import.meta.env.SITE || 'https://tongyue-law.pages.dev').replace(/\/$/, '');
  const clean = routeWithOrWithoutBase.startsWith('/') ? routeWithOrWithoutBase : `/${routeWithOrWithoutBase}`;
  return `${origin}${clean}`;
}

export function canonicalAbsoluteUrl(routeWithOrWithoutBase: string, siteOrigin?: URL): string {
  return `${canonicalOrigin(siteOrigin)}${canonicalPathname(routeWithOrWithoutBase)}`;
}

export async function getAllPublishedPosts(): Promise<BlogEntry[]> {
  const all = await getCollection('blog', ({ data }) => !data.draft);
  return all.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

export async function getPostsByLang(lang: Lang): Promise<BlogEntry[]> {
  const all = await getAllPublishedPosts();
  return all.filter((entry) => postLang(entry) === lang);
}

export async function getPairedPost(entry: BlogEntry): Promise<BlogEntry | undefined> {
  const targetLang = otherLang(postLang(entry));
  const posts = await getPostsByLang(targetLang);
  return posts.find((p) => p.data.translationKey === entry.data.translationKey);
}

export function wordCount(body: string | undefined, lang: Lang): number {
  if (!body) return 0;
  const plain = String(body)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~\-|]/g, ' ');
  if (lang === 'zh') {
    const cjk = (plain.match(/[\u4e00-\u9fff]/g) || []).length;
    const latinWords = (plain.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
    return cjk + latinWords;
  }
  return (plain.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
}

export function readingMinutes(body: string | undefined, lang: Lang): number {
  if (!body) return 1;
  const plain = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/[#>*_~\-|]/g, ' ');
  if (lang === 'zh') {
    const cjk = (plain.match(/[\u4e00-\u9fff]/g) || []).length;
    const latinWords = (plain.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length;
    return Math.max(1, Math.round((cjk + latinWords * 1.5) / 360));
  }
  const words = (plain.match(/[A-Za-z0-9’'-]+/g) || []).length;
  return Math.max(1, Math.round(words / 210));
}

export function formatDate(date: Date, lang: Lang): string {
  if (lang === 'zh') {
    const y = date.getUTCFullYear();
    const m = date.getUTCMonth() + 1;
    const d = date.getUTCDate();
    return `${y}年${m}月${d}日`;
  }
  return new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function categoryLabel(key: CategoryKey, lang: Lang): string {
  return categories[key][lang];
}

export function collectTags(posts: BlogEntry[]): Array<{ tag: string; slug: string; count: number }> {
  const map = new Map<string, { tag: string; slug: string; count: number }>();
  for (const post of posts) {
    for (const raw of post.data.tags) {
      const slug = tagSlug(raw);
      const existing = map.get(slug);
      if (existing) existing.count += 1;
      else map.set(slug, { tag: raw.trim(), slug, count: 1 });
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export function collectCategories(posts: BlogEntry[], lang: Lang): Array<{ key: CategoryKey; label: string; count: number }> {
  const counts = new Map<CategoryKey, number>();
  for (const post of posts) {
    counts.set(post.data.category, (counts.get(post.data.category) || 0) + 1);
  }
  return (Object.keys(categories) as CategoryKey[])
    .filter((k) => (counts.get(k) || 0) > 0)
    .map((key) => ({ key, label: categories[key][lang], count: counts.get(key) || 0 }));
}

export function seriesName(key: SeriesKey, lang: Lang): string {
  return seriesMeta[key][lang].name;
}

export async function getSeriesPosts(lang: Lang, seriesKey: SeriesKey): Promise<BlogEntry[]> {
  const posts = await getPostsByLang(lang);
  return posts
    .filter((p) => p.data.series === seriesKey)
    .sort((a, b) => (a.data.seriesOrder || 999) - (b.data.seriesOrder || 999));
}

export function collectSeries(
  posts: BlogEntry[],
  lang: Lang
): Array<{ key: SeriesKey; name: string; desc: string; count: number; firstPostPath: string }> {
  const groups = new Map<SeriesKey, BlogEntry[]>();
  for (const post of posts) {
    const key = post.data.series;
    if (!key) continue;
    const list = groups.get(key) || [];
    list.push(post);
    groups.set(key, list);
  }
  return (Object.keys(seriesMeta) as SeriesKey[])
    .filter((k) => (groups.get(k) || []).length > 0)
    .map((key) => {
      const sorted = (groups.get(key) || []).sort(
        (a, b) => (a.data.seriesOrder || 999) - (b.data.seriesOrder || 999)
      );
      return {
        key,
        name: seriesMeta[key][lang].name,
        desc: seriesMeta[key][lang].desc,
        count: sorted.length,
        firstPostPath: postPath(sorted[0]),
      };
    });
}
