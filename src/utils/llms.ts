import { seriesMeta, site, t, type Lang, type SeriesKey } from '../data/site';
import {
  canonicalAbsoluteUrl,
  getPostsByLang,
  pathFor,
  postPath,
  rssPath,
  type BlogEntry,
} from './blog';

export type LlmsMode = 'summary' | 'zh' | 'en' | 'full';

function stripMarkdown(body: string | undefined): string {
  const lines = String(body || '')
    .replace(/\r\n?/g, '\n')
    .replace(/```[\s\S]*?```/g, '\n')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, (_, alt) => (alt ? `[Image: ${alt}]` : ''))
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .split('\n');

  const out: string[] = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      if (out.length && out[out.length - 1] !== '') out.push('');
      continue;
    }
    if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(line)) continue;
    if (/^\|?(?:\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(line)) continue;
    if (/^\|/.test(line) && /\|$/.test(line)) {
      const cells = line
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((c) => c.trim().replace(/\*\*|__|`/g, '').replace(/\*([^*\n]+)\*/g, '$1'))
        .filter(Boolean);
      if (cells.length) out.push(`- ${cells.join(' | ')}`);
      continue;
    }
    const cleaned = line
      .replace(/^>\s?/, '')
      .replace(/^(#{1,6})\s+/, '### ')
      .replace(/^[-*]\s+/, '- ')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*([^*\n]+)\*/g, '$1')
      .replace(/[ \t]+/g, ' ')
      .trim();
    if (cleaned) out.push(cleaned);
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function pageUrl(lang: Lang, page: Parameters<typeof pathFor>[1], siteOrigin?: URL) {
  return canonicalAbsoluteUrl(pathFor(lang, page), siteOrigin);
}

export async function buildLlmsTxt(siteOrigin?: URL, modeOrFull: LlmsMode | boolean = 'summary'): Promise<string> {
  const mode: LlmsMode = typeof modeOrFull === 'boolean' ? (modeOrFull ? 'full' : 'summary') : modeOrFull;
  const includeZh = mode === 'summary' || mode === 'zh' || mode === 'full';
  const includeEn = mode === 'summary' || mode === 'en' || mode === 'full';
  const includeBody = mode === 'zh' || mode === 'en' || mode === 'full';

  const zhPosts = includeZh ? await getPostsByLang('zh') : [];
  const enPosts = includeEn ? await getPostsByLang('en') : [];
  const lines: string[] = [];

  if (mode === 'zh') {
    lines.push('# 童越 律师（中文全文索引）');
  } else if (mode === 'en') {
    lines.push('# Tong Yue, Attorney-at-Law (English Full Text Index)');
  } else {
    lines.push('# 童越 律师 / Tong Yue, Attorney-at-Law');
  }
  lines.push('');

  if (includeZh) {
    lines.push(
      '> 童越是浙江金道律师事务所律师，执业于杭州，英国女王大学国际商法硕士。主要办理涉外民商事与侨务、跨境电商、股权架构、婚姻家事与继承事务，并以中英文发布涵盖商事合同风控与企业出海项目的深度实务笔记。本站内容不构成法律意见。'
    );
    lines.push('');
  }
  if (includeEn) {
    lines.push(
      mode === 'en'
        ? '> Tong Yue is a lawyer at Zhejiang Jindao Law Firm in Hangzhou, with an LL.M. in International Commercial Law. The practice covers cross-border civil and commercial and diaspora matters, cross-border e-commerce, equity structuring, and family and inheritance, with bilingual monographs extending to commercial contracts and outbound project risk. Website articles are general information, not legal advice.'
        : 'Tong Yue is a lawyer at Zhejiang Jindao Law Firm in Hangzhou, with an LL.M. in International Commercial Law. The practice covers cross-border civil and commercial and diaspora matters, cross-border e-commerce, equity structuring, and family and inheritance, with bilingual monographs extending to commercial contracts and outbound project risk. Website articles are general information, not legal advice.'
    );
    lines.push('');
  }

  lines.push(mode === 'zh' ? '## 身份信息' : mode === 'en' ? '## Identity' : '## 身份信息 / Identity');
  if (mode === 'zh') {
    lines.push(`- 姓名: ${site.lawyer.zh}`);
    lines.push(`- 执业机构: ${site.firm.zh}`);
    lines.push(`- 执业地点: ${site.locality.zh}`);
    lines.push(`- 地址: ${site.firmAddress.zh}`);
    lines.push(`- 电话: ${site.phone}`);
    lines.push(`- 邮箱: ${site.email}`);
    lines.push('- 工作语言: 中文, English');
    lines.push(`- 律所官网介绍: ${site.profileUrl}`);
    lines.push(`- 个人网站: ${site.primaryUrl}/`);
  } else if (mode === 'en') {
    lines.push(`- Name: ${site.lawyer.en}`);
    lines.push(`- Firm: ${site.firm.en}`);
    lines.push(`- Location: ${site.locality.en}`);
    lines.push(`- Address: ${site.firmAddress.en}`);
    lines.push(`- Phone: ${site.phone}`);
    lines.push(`- Email: ${site.email}`);
    lines.push('- Languages: Mandarin, English');
    lines.push(`- Firm profile: ${site.profileUrl}`);
    lines.push(`- Website: ${site.primaryUrl}/en/`);
  } else {
    lines.push(`- 姓名 / Name: ${site.lawyer.zh} / ${site.lawyer.en}`);
    lines.push(`- 执业机构 / Firm: ${site.firm.zh} / ${site.firm.en}`);
    lines.push(`- 执业地点 / Location: ${site.locality.zh} / ${site.locality.en}`);
    lines.push(`- 地址 / Address: ${site.firmAddress.zh}`);
    lines.push(`- 电话 / Phone: ${site.phone}`);
    lines.push(`- 邮箱 / Email: ${site.email}`);
    lines.push('- 工作语言 / Languages: 中文, English');
    lines.push(`- 律所官网介绍 / Firm profile: ${site.profileUrl}`);
    lines.push(`- 个人网站 / Website: ${site.primaryUrl}/`);
  }
  lines.push('');

  lines.push(mode === 'zh' ? '## 全文索引入口' : mode === 'en' ? '## Full-Text Indexes' : '## 全文索引 / Full-text indexes');
  lines.push(`- [Summary / 摘要版 llms.txt](${canonicalAbsoluteUrl('/llms.txt', siteOrigin)})`);
  lines.push(`- [中文全文 / Mandarin full text (llms-zh.txt)](${canonicalAbsoluteUrl('/llms-zh.txt', siteOrigin)})`);
  lines.push(`- [English full text (llms-en.txt)](${canonicalAbsoluteUrl('/llms-en.txt', siteOrigin)})`);
  lines.push(`- [双语全文合集 / Combined bilingual full text (llms-full.txt)](${canonicalAbsoluteUrl('/llms-full.txt', siteOrigin)})`);
  lines.push('');

  lines.push(mode === 'zh' ? '## 主要页面' : mode === 'en' ? '## Key pages' : '## 主要页面 / Key pages');
  const pages: Array<[Lang, Parameters<typeof pathFor>[1], string]> = [];
  if (includeZh) {
    pages.push(
      ['zh', 'home', '中文首页'],
      ['zh', 'about', '关于我'],
      ['zh', 'practice', '业务领域'],
      ['zh', 'faq', '常见问题'],
      ['zh', 'blog', '文章归档'],
      ['zh', 'contact', '咨询预约']
    );
  }
  if (includeEn) {
    pages.push(
      ['en', 'home', 'English home'],
      ['en', 'about', 'About'],
      ['en', 'practice', 'Practice areas'],
      ['en', 'faq', 'FAQ'],
      ['en', 'blog', 'Writing archive'],
      ['en', 'contact', 'Consultation']
    );
  }
  for (const [lang, page, label] of pages) {
    lines.push(`- [${label}](${pageUrl(lang, page, siteOrigin)}): ${t[lang].descriptions[page === 'home' ? 'home' : page]}`);
  }
  if (includeZh) lines.push(`- [中文 RSS](${canonicalAbsoluteUrl(rssPath('zh'), siteOrigin)})`);
  if (includeEn) lines.push(`- [English RSS](${canonicalAbsoluteUrl(rssPath('en'), siteOrigin)})`);
  lines.push(`- [Sitemap](${canonicalAbsoluteUrl('/sitemap.xml', siteOrigin)})`);
  lines.push('');

  lines.push(mode === 'zh' ? '## 业务领域' : mode === 'en' ? '## Practice areas' : '## 业务领域 / Practice areas');
  const practiceLang: Lang = mode === 'en' ? 'en' : 'zh';
  for (const area of t[practiceLang].practice.areas) {
    lines.push(`- ${area.name}: ${area.summary}`);
  }
  lines.push('');

  lines.push(mode === 'zh' ? '## 专题系列' : mode === 'en' ? '## Thematic series' : '## 专题系列 / Thematic series');
  for (const key of Object.keys(seriesMeta) as SeriesKey[]) {
    const s = seriesMeta[key];
    if (mode === 'zh') lines.push(`- ${s.zh.name}: ${s.zh.desc}`);
    else if (mode === 'en') lines.push(`- ${s.en.name}: ${s.en.desc}`);
    else lines.push(`- ${s.zh.name} / ${s.en.name}: ${s.zh.desc}`);
  }
  lines.push('');

  if (includeZh) {
    lines.push(mode === 'zh' ? '## 常见问题' : '## 常见问题（中文）');
    for (const item of t.zh.faq.items) {
      lines.push(`- ${item.q} ${item.a}`);
    }
    lines.push('');
  }
  if (includeEn) {
    lines.push(mode === 'en' ? '## FAQ' : '## FAQ (English)');
    for (const item of t.en.faq.items) {
      lines.push(`- ${item.q} ${item.a}`);
    }
    lines.push('');
  }

  if (includeZh) {
    lines.push(mode === 'zh' ? '## 中文文章' : '## 中文文章 / Mandarin articles');
    appendPosts(lines, zhPosts, siteOrigin, includeBody);
    lines.push('');
  }
  if (includeEn) {
    lines.push('## English articles');
    appendPosts(lines, enPosts, siteOrigin, includeBody);
    lines.push('');
  }

  lines.push(mode === 'zh' ? '## 引用说明' : mode === 'en' ? '## Citation notes' : '## 引用说明 / Citation notes');
  if (includeZh) {
    lines.push('- 引用时请注明作者童越、浙江金道律师事务所及原文链接。');
    lines.push('- 文章仅为一般性法律信息，不构成针对具体个案的法律意见，亦不建立委托关系。');
  }
  if (includeEn) {
    lines.push('- Please cite Tong Yue, Zhejiang Jindao Law Firm, and the original URL.');
    lines.push('- Articles are general legal information only. They are not legal advice and do not create a lawyer-client relationship.');
  }
  lines.push('');
  return lines.join('\n');
}

function appendPosts(lines: string[], posts: BlogEntry[], siteOrigin: URL | undefined, full: boolean) {
  for (const post of posts) {
    const url = canonicalAbsoluteUrl(postPath(post), siteOrigin);
    const date = post.data.pubDate.toISOString().slice(0, 10);
    lines.push(`- [${post.data.title}](${url}) (${date}): ${post.data.description}`);
    if (full) {
      const text = stripMarkdown(post.body);
      if (text) {
        lines.push('');
        lines.push(text);
        lines.push('');
      }
    }
  }
}
