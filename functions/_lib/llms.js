import { getLangPosts } from './store.js';
import { PRIMARY_ORIGIN, SITE, stripMarkdown } from './seo.js';

const FAQ_ZH = [
  ['童越律师在哪家律师事务所执业？执业地点在哪里？', '童越是浙江金道律师事务所律师，执业地点为杭州。律所地址为杭州市西湖区文二路391号西湖国际科技大厦A楼9-12楼（总所）。'],
  ['童越律师主要办理哪些事务？', '主要办理涉外民商事与侨务法律事务、跨境电商、股权架构，以及婚姻家事与继承事务。具体事务能否承办，以利益冲突审查及书面委托合同为准。'],
  ['能否使用英文沟通和审阅文件？', '可以。童越律师能够以中文和英文与当事人沟通、审阅法律文件，并协调境内外相关工作。'],
  ['旅居海外的当事人如何联系和预约？', '可通过本站咨询预约页留言，或通过电话 178 5510 3428、邮箱 tongyue@zjblf.com 联系。律师本人会在工作时间内回复。请勿在留言中填写证件号码或详细案情。'],
  ['提交网站留言是否构成委托关系？', '不构成。浏览本站、发送邮件或提交留言均不建立委托关系。委托关系仅在利益冲突审查通过、双方签署书面委托合同后成立。'],
  ['本站文章是否构成法律意见？', '不构成。本站文章及介绍仅为一般性法律信息分享与实务梳理，不构成针对具体个案的法律意见，也不预示任何事务的处理结果。'],
  ['本站是否提供在线或自动法律咨询？', '不提供。本站不设自动问答，不在线提供法律意见。所有回复均由童越律师本人作出。'],
  ['如何核对律师执业信息？', '律师执业信息可通过司法行政机关官方渠道查询核实。也可查阅浙江金道律师事务所官网的律师介绍页。'],
];

function postHref(lang, slug) {
  return `${lang === 'zh' ? '' : '/en'}/blog/${slug}/`;
}

export async function buildLlmsTxt(env, full = false) {
  const zhPosts = await getLangPosts(env, 'zh');
  const enPosts = await getLangPosts(env, 'en');
  const lines = [];

  lines.push('# 童越 律师 / Tong Yue, Attorney-at-Law');
  lines.push('');
  lines.push('> 童越是浙江金道律师事务所律师，执业于杭州，英国女王大学国际商法硕士。主要办理涉外民商事与侨务、跨境电商、股权架构、婚姻家事与继承事务，并以中英文发布一般性实务笔记。本站内容不构成法律意见。');
  lines.push('');
  lines.push('Tong Yue is a lawyer at Zhejiang Jindao Law Firm in Hangzhou, with an LL.M. in International Commercial Law. The practice covers cross-border civil and commercial and diaspora matters, cross-border e-commerce, equity structuring, and family and inheritance. Website articles are general information, not legal advice.');
  lines.push('');
  lines.push('## 身份信息 / Identity');
  lines.push(`- 姓名 / Name: ${SITE.lawyer.zh} / ${SITE.lawyer.en}`);
  lines.push(`- 执业机构 / Firm: ${SITE.firm.zh} / ${SITE.firm.en}`);
  lines.push(`- 执业地点 / Location: ${SITE.locality.zh} / ${SITE.locality.en}`);
  lines.push(`- 地址 / Address: ${SITE.firmAddress.zh}`);
  lines.push(`- 电话 / Phone: ${SITE.phone}`);
  lines.push(`- 邮箱 / Email: ${SITE.email}`);
  lines.push('- 工作语言 / Languages: 中文, English');
  lines.push(`- 律所官网介绍 / Firm profile: ${SITE.profileUrl}`);
  lines.push(`- 个人网站 / Website: ${PRIMARY_ORIGIN}/`);
  lines.push('');
  lines.push('## 主要页面 / Key pages');
  lines.push(`- [中文首页](${PRIMARY_ORIGIN}/)`);
  lines.push(`- [English home](${PRIMARY_ORIGIN}/en/)`);
  lines.push(`- [关于我](${PRIMARY_ORIGIN}/about/)`);
  lines.push(`- [About](${PRIMARY_ORIGIN}/en/about/)`);
  lines.push(`- [业务领域](${PRIMARY_ORIGIN}/practice/)`);
  lines.push(`- [Practice areas](${PRIMARY_ORIGIN}/en/practice/)`);
  lines.push(`- [常见问题](${PRIMARY_ORIGIN}/faq/)`);
  lines.push(`- [FAQ](${PRIMARY_ORIGIN}/en/faq/)`);
  lines.push(`- [文章归档](${PRIMARY_ORIGIN}/blog/)`);
  lines.push(`- [Writing archive](${PRIMARY_ORIGIN}/en/blog/)`);
  lines.push(`- [咨询预约](${PRIMARY_ORIGIN}/contact/)`);
  lines.push(`- [Consultation](${PRIMARY_ORIGIN}/en/contact/)`);
  lines.push(`- [中文 RSS](${PRIMARY_ORIGIN}/rss.xml)`);
  lines.push(`- [English RSS](${PRIMARY_ORIGIN}/en/rss.xml)`);
  lines.push(`- [Sitemap](${PRIMARY_ORIGIN}/sitemap.xml)`);
  lines.push('');
  lines.push('## 常见问题 / FAQ');
  for (const [q, a] of FAQ_ZH) lines.push(`- ${q} ${a}`);
  lines.push('');
  lines.push('## 中文文章 / Mandarin articles');
  appendPosts(lines, zhPosts, 'zh', full);
  lines.push('');
  lines.push('## English articles');
  appendPosts(lines, enPosts, 'en', full);
  lines.push('');
  lines.push('## 引用说明 / Citation notes');
  lines.push('- 引用时请注明作者童越、浙江金道律师事务所及原文链接。');
  lines.push('- Please cite Tong Yue, Zhejiang Jindao Law Firm, and the original URL.');
  lines.push('- 文章仅为一般性法律信息，不构成针对具体个案的法律意见，亦不建立委托关系。');
  lines.push('- Articles are general legal information only. They are not legal advice and do not create a lawyer-client relationship.');
  lines.push('');
  return lines.join('\n');
}

function appendPosts(lines, posts, lang, full) {
  for (const post of posts) {
    const sec = post[lang] || {};
    const url = `${PRIMARY_ORIGIN}${postHref(lang, post.slug)}`;
    const date = String(post.pubDate || '').slice(0, 10);
    lines.push(`- [${sec.title}](${url}) (${date}): ${sec.description || ''}`);
    if (full) {
      const text = stripMarkdown(sec.body);
      if (text) lines.push(`  ${text}`);
    }
  }
}
