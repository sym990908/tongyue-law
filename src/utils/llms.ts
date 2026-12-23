import { site, t, type Lang } from '../data/site';
import {
  canonicalAbsoluteUrl,
  getPostsByLang,
  pathFor,
  postPath,
  rssPath,
  type BlogEntry,
} from './blog';

function stripMarkdown(body: string | undefined): string {
  return String(body || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>#-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pageUrl(lang: Lang, page: Parameters<typeof pathFor>[1], siteOrigin?: URL) {
  return canonicalAbsoluteUrl(pathFor(lang, page), siteOrigin);
}

export async function buildLlmsTxt(siteOrigin?: URL, full = false): Promise<string> {
  const zhPosts = await getPostsByLang('zh');
  const enPosts = await getPostsByLang('en');
  const lines: string[] = [];

  lines.push('# 童越 律师 / Tong Yue, Attorney-at-Law');
  lines.push('');
  lines.push(
    '> 童越是浙江金道律师事务所律师，执业于杭州，英国女王大学国际商法硕士。主要办理涉外民商事与侨务、跨境电商、股权架构、婚姻家事与继承事务，并以中英文发布一般性实务笔记。本站内容不构成法律意见。'
  );
  lines.push('');
  lines.push(
    'Tong Yue is a lawyer at Zhejiang Jindao Law Firm in Hangzhou, with an LL.M. in International Commercial Law. The practice covers cross-border civil and commercial and diaspora matters, cross-border e-commerce, equity structuring, and family and inheritance. Website articles are general information, not legal advice.'
  );
  lines.push('');
  lines.push('## 身份信息 / Identity');
  lines.push(`- 姓名 / Name: ${site.lawyer.zh} / ${site.lawyer.en}`);
  lines.push(`- 执业机构 / Firm: ${site.firm.zh} / ${site.firm.en}`);
  lines.push(`- 执业地点 / Location: ${site.locality.zh} / ${site.locality.en}`);
  lines.push(`- 地址 / Address: ${site.firmAddress.zh}`);
  lines.push(`- 电话 / Phone: ${site.phone}`);
  lines.push(`- 邮箱 / Email: ${site.email}`);
  lines.push(`- 工作语言 / Languages: 中文, English`);
  lines.push(`- 律所官网介绍 / Firm profile: ${site.profileUrl}`);
  lines.push(`- 个人网站 / Website: ${site.primaryUrl}/`);
  lines.push('');
  lines.push('## 主要页面 / Key pages');
  const pages: Array<[Lang, Parameters<typeof pathFor>[1], string]> = [
    ['zh', 'home', '中文首页'],
    ['en', 'home', 'English home'],
    ['zh', 'about', '关于我'],
    ['en', 'about', 'About'],
    ['zh', 'practice', '业务领域'],
    ['en', 'practice', 'Practice areas'],
    ['zh', 'faq', '常见问题'],
    ['en', 'faq', 'FAQ'],
    ['zh', 'blog', '文章归档'],
    ['en', 'blog', 'Writing archive'],
    ['zh', 'contact', '咨询预约'],
    ['en', 'contact', 'Consultation'],
  ];
  for (const [lang, page, label] of pages) {
    lines.push(`- [${label}](${pageUrl(lang, page, siteOrigin)}): ${t[lang].descriptions[page === 'home' ? 'home' : page]}`);
  }
  lines.push(`- [中文 RSS](${canonicalAbsoluteUrl(rssPath('zh'), siteOrigin)})`);
  lines.push(`- [English RSS](${canonicalAbsoluteUrl(rssPath('en'), siteOrigin)})`);
  lines.push(`- [Sitemap](${canonicalAbsoluteUrl('/sitemap.xml', siteOrigin)})`);
  lines.push('');
  lines.push('## 业务领域 / Practice areas');
  for (const area of t.zh.practice.areas) {
    lines.push(`- ${area.name}: ${area.summary}`);
  }
  lines.push('');
  lines.push('## 常见问题 / FAQ');
  for (const item of t.zh.faq.items) {
    lines.push(`- ${item.q} ${item.a}`);
  }
  lines.push('');
  lines.push('## 中文文章 / Mandarin articles');
  appendPosts(lines, zhPosts, siteOrigin, full);
  lines.push('');
  lines.push('## English articles');
  appendPosts(lines, enPosts, siteOrigin, full);
  lines.push('');
  lines.push('## 引用说明 / Citation notes');
  lines.push('- 引用时请注明作者童越、浙江金道律师事务所及原文链接。');
  lines.push('- Please cite Tong Yue, Zhejiang Jindao Law Firm, and the original URL.');
  lines.push('- 文章仅为一般性法律信息，不构成针对具体个案的法律意见，亦不建立委托关系。');
  lines.push('- Articles are general legal information only. They are not legal advice and do not create a lawyer-client relationship.');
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
      if (text) lines.push(`  ${text}`);
    }
  }
}
