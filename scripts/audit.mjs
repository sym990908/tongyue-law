// Compliance & parity audit for the built site. Run after build: `node scripts/audit.mjs`
// Exits non-zero on any violation so deployment can be blocked.
import { readFile, readdir } from 'node:fs/promises';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');

// Banned promotional wording (advertising-law & bar-rule red lines).
const BANNED_ZH = ['中国', '中华', '全国', '最', '第一', '顶尖', '顶级', '一流', '领先', '权威', '首席', '金牌', '王牌', '唯一', '胜诉率', '成功率', '包赢', '保证胜诉', '必胜', '百分百', '100%', '国家级', '著名', '知名', '大律师'];
const BANNED_EN = [/\bchina\b/i, /\bchinese\b(?! *·)/i, /\bbest\b/i, /\bleading\b/i, /\btop\b/i, /\bno\.? ?1\b/i, /\bnumber one\b/i, /\bguarantee/i, /\bwin(ning)? rate/i, /\bsuccess rate/i, /\bfamous\b/i, /\bpremier\b/i, /\bunrivall?ed\b/i, /\bexpert/i, /\bnational\b/i, /\bnationwide\b/i];

const errors = [];
const files = [];
async function walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) await walk(p);
    else if (e.name.endsWith('.html')) files.push(p);
  }
}
await walk(DIST);

const textOf = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, (m) => (m.includes('ld+json') ? ' ' + m.replace(/<[^>]+>/g, ' ') + ' ' : ' '))
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/\s(?:content|alt|title|placeholder|aria-label|data-msg-[a-z]+)="([^"]*)"/g, ' $1 ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/g, ' ')
    .replace(/\s+/g, ' ');

const counts = {};
for (const f of files) {
  const rel = relative(DIST, f).replace(/\\/g, '/');
  if (rel.startsWith('admin/')) continue;
  const html = await readFile(f, 'utf8');
  const text = textOf(html);
  for (const w of BANNED_ZH) if (text.includes(w)) errors.push(`${rel}: banned wording “${w}” … ${ctx(text, text.indexOf(w))}`);
  for (const re of BANNED_EN) {
    const m = text.match(re);
    if (m) errors.push(`${rel}: banned wording “${m[0]}” … ${ctx(text, m.index)}`);
  }
  // Every page must show lawyer name + full firm name (footer + header).
  const isEn = rel.startsWith('en/');
  const need = isEn ? ['Tong Yue', 'Zhejiang Jindao Law Firm'] : ['童越', '浙江金道律师事务所'];
  for (const n of need) if (!text.includes(n)) errors.push(`${rel}: missing required “${n}”`);
  const footer = html.slice(html.indexOf('<footer'));
  for (const n of need) if (!footer.includes(n)) errors.push(`${rel}: footer missing “${n}”`);
  if (/(^|\/)index\.html$/.test(rel) && (rel === 'index.html' || rel === 'en/index.html')) {
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    for (const n of need) if (!main.includes(n)) errors.push(`${rel}: home main content missing “${n}”`);
  }
  if (rel.endsWith('contact/index.html')) {
    const phrase = isEn ? 'does not create a lawyer-client relationship' : '不构成委托关系';
    if (!text.includes(phrase)) errors.push(`${rel}: contact page missing “${phrase}”`);
  }
  // Structural parity fingerprint
  const fp = ['<h1', '<h2', '<h3', '<li', '<p', '<input', '<option', '<a '].map((tag) => (html.match(new RegExp(tag, 'g')) || []).length);
  counts[rel] = fp;
}

for (const rel of Object.keys(counts)) {
  if (rel.startsWith('en/') || rel === '404.html') continue;
  const en = 'en/' + rel;
  if (!counts[en]) errors.push(`${rel}: no English counterpart`);
  else if (JSON.stringify(counts[rel]) !== JSON.stringify(counts[en]))
    errors.push(`${rel} vs ${en}: structure differs ${JSON.stringify(counts[rel])} / ${JSON.stringify(counts[en])}`);
}

function ctx(s, i) {
  return s.slice(Math.max(0, i - 20), i + 25).trim();
}

if (errors.length) {
  console.error('AUDIT FAILED\n' + errors.map((e) => ' - ' + e).join('\n'));
  process.exit(1);
}
console.log(`Audit passed: ${Object.keys(counts).length} pages checked (banned wording, required identity, disclaimer, zh/en parity).`);
