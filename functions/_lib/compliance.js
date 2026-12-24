// Legal advertising & bar-rule compliance checker for online blog publishing.
// Mirrors scripts/audit.mjs so online posts respect the same red lines.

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

function stripUrls(text) {
  // Ignore URLs themselves (e.g. youtube/bilibili/external links) when scanning prose wording.
  return String(text || '').replace(/https?:\/\/[^\s)>"']+/gi, ' ');
}

function snippet(text, index) {
  return text.slice(Math.max(0, index - 12), index + 18).replace(/\s+/g, ' ').trim();
}

export function auditPostCompliance(post) {
  const issues = [];
  const sections = [
    { label: '中文标题', text: post?.zh?.title },
    { label: '中文摘要', text: post?.zh?.description },
    { label: '中文搜索摘要', text: post?.zh?.metaDescription },
    { label: '中文标签', text: Array.isArray(post?.zh?.tags) ? post.zh.tags.join(' ') : '' },
    { label: '中文正文', text: post?.zh?.body },
    { label: 'English Title', text: post?.en?.title },
    { label: 'English Summary', text: post?.en?.description },
    { label: 'English Search Description', text: post?.en?.metaDescription },
    { label: 'English Tags', text: Array.isArray(post?.en?.tags) ? post.en.tags.join(' ') : '' },
    { label: 'English Body', text: post?.en?.body },
  ];

  for (const s of sections) {
    const clean = stripUrls(s.text);
    if (!clean.trim()) continue;
    for (const w of BANNED_ZH) {
      const idx = clean.indexOf(w);
      if (idx !== -1) {
        issues.push(`${s.label} 含禁用词“${w}”（…${snippet(clean, idx)}…）`);
      }
    }
    for (const re of BANNED_EN) {
      const m = clean.match(re);
      if (m) {
        issues.push(`${s.label} contains restricted wording “${m[0]}” (…${snippet(clean, m.index)}…)`);
      }
    }
  }

  return issues;
}
