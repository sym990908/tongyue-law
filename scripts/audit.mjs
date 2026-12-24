// Compliance & bilingual parity audit for the built Astro site.
// Run after build: `node scripts/audit.mjs`
// Exits non-zero on any violation so non-compliant changes cannot be deployed.
import { access, readFile, readdir } from 'node:fs/promises';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const BLOG_SRC = join(ROOT, 'src', 'content', 'blog');

// Banned promotional wording (advertising-law & bar-rule red lines).
const BANNED_ZH = [
  '中国', '中华', '全国', '最', '第一', '顶尖', '顶级', '一流', '领先', '权威',
  '首席', '金牌', '王牌', '唯一', '胜诉率', '成功率', '包赢', '保证胜诉',
  '必胜', '百分百', '100%', '国家级', '著名', '知名', '大律师',
];
const BANNED_EN = [
  /\bchina\b/i,
  /\bchinese\b(?! *·)/i,
  /\bbest\b/i,
  /\bleading\b/i,
  /\btop\b/i,
  /\bno\.? ?1\b/i,
  /\bnumber one\b/i,
  /\bguarantee/i,
  /\bwin(ning)? rate/i,
  /\bsuccess rate/i,
  /\bfamous\b/i,
  /\bpremier\b/i,
  /\bunrivall?ed\b/i,
  /\bexpert/i,
  /\bnational\b/i,
  /\bnationwide\b/i,
];

const CORE_PAGES = [
  'index.html',
  'blog/index.html',
  'tags/index.html',
  'practice/index.html',
  'about/index.html',
  'faq/index.html',
  'contact/index.html',
  'privacy/index.html',
];

const errors = [];
const htmlFiles = [];

async function walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === 'pagefind' || e.name === '_astro') continue;
      await walk(p);
    } else if (e.name.endsWith('.html')) {
      htmlFiles.push(p);
    }
  }
}
await walk(DIST);

const textOf = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, (m) => (m.includes('ld+json') ? ' ' + m.replace(/<[^>]+>/g, ' ') + ' ' : ' '))
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/\s(?:content|alt|title|placeholder|aria-label|data-msg-[a-z]+)="([^"]*)"/g, ' $1 ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ');

function ctx(s, i) {
  return s.slice(Math.max(0, i - 20), i + 25).trim();
}

const counts = {};
let blogPostCount = 0;

for (const f of htmlFiles) {
  const rel = relative(DIST, f).replace(/\\/g, '/');
  if (rel.startsWith('admin/')) continue;
  const html = await readFile(f, 'utf8');
  const text = textOf(html);

  for (const w of BANNED_ZH) {
    const idx = text.indexOf(w);
    if (idx !== -1) errors.push(`${rel}: banned wording “${w}” … ${ctx(text, idx)}`);
  }
  for (const re of BANNED_EN) {
    const m = text.match(re);
    if (m) errors.push(`${rel}: banned wording “${m[0]}” … ${ctx(text, m.index)}`);
  }

  const isEn = rel.startsWith('en/');
  const need = isEn ? ['Tong Yue', 'Zhejiang Jindao Law Firm'] : ['童越', '浙江金道律师事务所'];
  for (const n of need) {
    if (!text.includes(n)) errors.push(`${rel}: missing required “${n}”`);
  }

  const footerIdx = html.indexOf('<footer');
  if (footerIdx === -1) {
    errors.push(`${rel}: missing <footer>`);
  } else {
    const footer = html.slice(footerIdx);
    for (const n of need) {
      if (!footer.includes(n)) errors.push(`${rel}: footer missing “${n}”`);
    }
  }

  if (rel === 'index.html' || rel === 'en/index.html') {
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    for (const n of need) {
      if (!main.includes(n)) errors.push(`${rel}: home main content missing “${n}”`);
    }
  }

  if (rel.endsWith('contact/index.html')) {
    const phrase = isEn ? 'does not create a lawyer-client relationship' : '不构成委托关系';
    if (!text.includes(phrase)) errors.push(`${rel}: contact page missing “${phrase}”`);
  }

  if (/^(en\/)?blog\/[^/]+\/index\.html$/.test(rel)) {
    blogPostCount += 1;
    const phrase = isEn ? 'does not constitute legal advice' : '不构成针对任何特定事务的法律意见';
    if (!text.includes(phrase)) errors.push(`${rel}: blog post missing compliance disclaimer`);
    const metaDescMatch = html.match(/<meta name="description" content="([^"]*)"/);
    const metaLen = metaDescMatch ? metaDescMatch[1].length : 0;
    if (!metaLen) errors.push(`${rel}: missing meta description`);
    else if (isEn && metaLen > 165) errors.push(`${rel}: EN meta description too long (${metaLen} > 165)`);
    else if (!isEn && metaLen > 105) errors.push(`${rel}: ZH meta description too long (${metaLen} > 105)`);
  }

  if (CORE_PAGES.includes(rel) || CORE_PAGES.includes(rel.replace(/^en\//, ''))) {
    const fp = ['<h1', '<h2', '<h3', '<li', '<input', '<option'].map(
      (tag) => (html.match(new RegExp(tag, 'g')) || []).length
    );
    counts[rel] = fp;
  }
}

// Check core page zh/en structural parity
for (const rel of CORE_PAGES) {
  const en = 'en/' + rel;
  if (!counts[rel]) errors.push(`${rel}: missing zh page`);
  if (!counts[en]) errors.push(`${en}: missing en counterpart`);
  else if (counts[rel] && JSON.stringify(counts[rel]) !== JSON.stringify(counts[en])) {
    errors.push(`${rel} vs ${en}: structure differs ${JSON.stringify(counts[rel])} / ${JSON.stringify(counts[en])}`);
  }
}

// Check RSS feeds exist, have atom:link/lastBuildDate, and pass wording audit
for (const rssFile of ['rss.xml', 'en/rss.xml']) {
  const p = join(DIST, rssFile);
  try {
    const xml = await readFile(p, 'utf8');
    if (!xml.includes('atom:link')) errors.push(`${rssFile}: missing atom:link self reference`);
    if (!xml.includes('<lastBuildDate>')) errors.push(`${rssFile}: missing lastBuildDate`);
    const plain = xml.replace(/<[^>]+>/g, ' ');
    for (const w of BANNED_ZH) {
      const idx = plain.indexOf(w);
      if (idx !== -1) errors.push(`${rssFile}: banned wording “${w}” … ${ctx(plain, idx)}`);
    }
    for (const re of BANNED_EN) {
      const m = plain.match(re);
      if (m) errors.push(`${rssFile}: banned wording “${m[0]}” … ${ctx(plain, m.index)}`);
    }
  } catch {
    errors.push(`${rssFile}: missing RSS feed`);
  }
}

// Check Pagefind search index exists
try {
  await access(join(DIST, 'pagefind', 'pagefind.js'));
} catch {
  errors.push('dist/pagefind/pagefind.js: missing search index (run pagefind after astro build)');
}

async function readDist(rel) {
  try {
    return await readFile(join(DIST, rel), 'utf8');
  } catch {
    errors.push(`${rel}: missing`);
    return '';
  }
}

const robots = await readDist('robots.txt');
const mirrorRobots = Boolean(robots && robots.includes('Disallow: /tongyue-law/admin/'));
if (robots && !robots.includes('Sitemap:')) errors.push('robots.txt: missing Sitemap');
if (mirrorRobots) {
  if (robots && !robots.includes('Sitemap: https://tongyue-law.pages.dev/sitemap.xml')) {
    errors.push('robots.txt: mirror build must point Sitemap at the primary host');
  }
} else {
  if (robots && !robots.includes('GPTBot')) errors.push('robots.txt: missing GPTBot allow rule');
  if (robots && !robots.includes('OAI-SearchBot')) errors.push('robots.txt: missing OAI-SearchBot allow rule');
  if (robots && !robots.includes('Allow: /api/media/')) errors.push('robots.txt: missing Allow: /api/media/ for uploaded article images');
  if (robots && !robots.includes('Disallow: /admin/')) errors.push('robots.txt: missing admin disallow');
}
if (robots && /User-agent:\s*Bytespider\r?\nDisallow:\s*\//.test(robots)) {
  errors.push('robots.txt: Bytespider should be allowed to crawl public pages');
}
if (robots && !robots.includes('Bytespider')) {
  errors.push('robots.txt: missing Bytespider allow rule');
}
if (robots && !/User-agent:\s*CCBot\r?\nDisallow:\s*\//.test(robots)) {
  errors.push('robots.txt: missing CCBot Disallow: / rule');
}

const sitemap = await readDist('sitemap.xml');
if (sitemap && !sitemap.includes('<lastmod>')) errors.push('sitemap.xml: missing lastmod');
if (sitemap && !sitemap.includes('/faq/')) errors.push('sitemap.xml: missing FAQ URL');
if (sitemap && !sitemap.includes('hreflang="zh-CN"')) errors.push('sitemap.xml: missing hreflang');
if (sitemap && !mirrorRobots) {
  const allLocs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  for (const loc of allLocs) {
    if (!loc.startsWith('https://tongyue-law.pages.dev/')) {
      errors.push(`sitemap.xml: unexpected origin in ${loc}`);
      continue;
    }
    let relPath = decodeURIComponent(loc.slice('https://tongyue-law.pages.dev/'.length));
    if (relPath.startsWith('admin/') || relPath === '404.html') {
      errors.push(`sitemap.xml: disallowed URL ${loc}`);
      continue;
    }
    const targetFile = relPath.endsWith('/') || relPath === '' ? `${relPath}index.html` : relPath;
    try {
      const pageHtml = await readFile(join(DIST, targetFile), 'utf8');
      if (/<meta name="robots" content="[^"]*noindex/i.test(pageHtml)) {
        errors.push(`sitemap.xml: points to noindex page ${loc}`);
      }
    } catch {
      errors.push(`sitemap.xml: URL missing in dist (${loc} -> ${targetFile})`);
    }
  }
}

try {
  await access(join(DIST, 'tongyue-law-indexnow-7f3c9a2e1b84.txt'));
} catch {
  errors.push('IndexNow key file missing');
}

const llms = await readDist('llms.txt');
if (llms && !llms.includes('童越')) errors.push('llms.txt: missing lawyer name');
if (llms && !llms.includes('Tong Yue')) errors.push('llms.txt: missing English name');
if (llms && !llms.includes('浙江金道律师事务所')) errors.push('llms.txt: missing firm name');
if (llms && !llms.includes('FAQ (English)')) errors.push('llms.txt: missing English FAQ section');
if (llms && !llms.includes('llms-zh.txt')) errors.push('llms.txt: missing llms-zh.txt link');
if (llms && !llms.includes('llms-en.txt')) errors.push('llms.txt: missing llms-en.txt link');

const llmsZh = await readDist('llms-zh.txt');
const llmsEn = await readDist('llms-en.txt');
const llmsFull = await readDist('llms-full.txt');
if (llmsFull && llmsFull.length < llms.length) errors.push('llms-full.txt: shorter than llms.txt');
if (llmsZh && llmsFull && llmsZh.length >= llmsFull.length) errors.push('llms-zh.txt: should be smaller than llms-full.txt');
if (llmsEn && llmsFull && llmsEn.length >= llmsFull.length) errors.push('llms-en.txt: should be smaller than llms-full.txt');
if (llmsFull && llmsFull.includes('| : | : |')) errors.push('llms-full.txt: contains broken table separator artifacts');
if (llmsZh && llmsZh.includes('| : | : |')) errors.push('llms-zh.txt: contains broken table separator artifacts');
if (llmsEn && !llmsEn.includes('cross-border')) errors.push('llms-en.txt: hyphens stripped from English text');
if (llmsFull && !llmsFull.includes('cross-border')) errors.push('llms-full.txt: hyphens stripped from English text');

for (const [name, content] of [['llms.txt', llms], ['llms-zh.txt', llmsZh], ['llms-en.txt', llmsEn], ['llms-full.txt', llmsFull]]) {
  if (!content) continue;
  for (const w of BANNED_ZH) {
    const idx = content.indexOf(w);
    if (idx !== -1) errors.push(`${name}: banned wording “${w}” … ${ctx(content, idx)}`);
  }
  for (const re of BANNED_EN) {
    const m = content.match(re);
    if (m) errors.push(`${name}: banned wording “${m[0]}” … ${ctx(content, m.index)}`);
  }
}

try {
  await access(join(DIST, 'assets', 'og-cover.png'));
} catch {
  errors.push('dist/assets/og-cover.png: missing Open Graph image');
}

const homeHtml = await readDist('index.html');
if (homeHtml && !homeHtml.includes('application/ld+json')) errors.push('index.html: missing JSON-LD');
if (homeHtml && !homeHtml.includes('og-cover.png')) errors.push('index.html: missing OG cover image');
if (homeHtml && !homeHtml.includes('杭州')) errors.push('index.html: missing location Hangzhou');
if (homeHtml && !homeHtml.includes('https://tongyue-law.pages.dev/')) errors.push('index.html: missing primary canonical host');
if (homeHtml && !homeHtml.includes('https://www.zjblf.com/index.php/lawyer-info.html?id=238')) {
  errors.push('index.html: missing firm profile link');
}
if (mirrorRobots && homeHtml && !homeHtml.includes('content="noindex, follow"')) {
  errors.push('index.html: mirror build should use noindex, follow (not nofollow)');
}

const enHomeHtml = await readDist('en/index.html');
if (enHomeHtml && !enHomeHtml.includes('"@id":"https://tongyue-law.pages.dev/#website","name":"童越 律师","alternateName":"Tong Yue, Attorney-at-Law","url":"https://tongyue-law.pages.dev/"')) {
  errors.push('en/index.html: WebSite @id entity conflicts with zh homepage definition');
}

const notFoundHtml = await readDist('404.html');
if (notFoundHtml && !notFoundHtml.includes('content="noindex, nofollow"')) {
  errors.push('404.html: missing noindex, nofollow');
}
if (notFoundHtml && notFoundHtml.includes('rel="canonical"')) {
  errors.push('404.html: should not emit rel="canonical"');
}

const aboutHtml = await readDist('about/index.html');
if (aboutHtml && !aboutHtml.includes('"ProfilePage"')) errors.push('about/index.html: missing ProfilePage JSON-LD');
if (aboutHtml && !aboutHtml.includes('https://tongyue-law.pages.dev/#person')) errors.push('about/index.html: missing Person @id');

// Verify thin tag pages use noindex, follow rather than noindex, nofollow
for (const f of htmlFiles) {
  const rel = relative(DIST, f).replace(/\\/g, '/');
  if (!/^(en\/)?tags\/[^/]+\/index\.html$/.test(rel)) continue;
  const th = await readFile(f, 'utf8');
  if (th.includes('content="noindex, nofollow"')) {
    errors.push(`${rel}: thin tag page should use noindex, follow instead of nofollow`);
    break;
  }
}

// Check bilingual blog post translationKey parity for published posts
async function listKeys(lang) {
  const dir = join(BLOG_SRC, lang);
  const keys = new Set();
  for (const f of await readdir(dir)) {
    if (!f.endsWith('.md')) continue;
    const raw = await readFile(join(dir, f), 'utf8');
    const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fm) continue;
    if (/^\s*draft\s*:\s*true\b/m.test(fm[1])) continue;
    const km = fm[1].match(/^\s*translationKey\s*:\s*["']?([^"'\r\n]+)["']?/m);
    if (km) keys.add(km[1].trim());
  }
  return keys;
}
const zhKeys = await listKeys('zh');
const enKeys = await listKeys('en');
for (const k of zhKeys) if (!enKeys.has(k)) errors.push(`blog parity: zh translationKey “${k}” has no published en counterpart`);
for (const k of enKeys) if (!zhKeys.has(k)) errors.push(`blog parity: en translationKey “${k}” has no published zh counterpart`);

if (errors.length) {
  console.error('AUDIT FAILED\n' + errors.map((e) => ' - ' + e).join('\n'));
  process.exit(1);
}

console.log(
  `Audit passed: ${htmlFiles.length} HTML pages (${blogPostCount} blog articles), 2 RSS feeds, Pagefind index, and zh/en parity verified.`
);
