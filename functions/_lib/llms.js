import { getLangPosts } from './store.js';
import { PRIMARY_ORIGIN, SITE, stripMarkdown } from './seo.js';

const PRACTICE_ZH = [
  ['涉外民商事与侨务法律事务', '面向旅居海外的个人、境外企业及涉外交易主体，协助处理跨境诉讼、授权认证、财产确权、合同与债权执行等事务。'],
  ['跨境电商法律事务', '围绕跨境店铺运营、知识产权地域性风险、境外临时限制令（TRO）应对、供应链与代运营合同开展梳理与风控支持。'],
  ['股权架构与公司治理', '协助创业团队与中小企业梳理合伙创业股权协议、员工持股平台、股东会/董事会治理及僵局化解与退出安排。'],
  ['婚姻家事与继承', '针对涉外婚姻、婚内股权与多地资产隔离、子女抚养探望、跨境遗嘱继承与家庭财富安排提供一般性梳理与实务代理。'],
];

const PRACTICE_EN = [
  ['Cross-border Civil, Commercial & Diaspora Matters', 'Assisting overseas individuals, foreign entities, and cross-border counterparties with litigation, notarisation and apostille, property confirmation, contracts, and enforcement.'],
  ['Cross-border E-commerce Law', 'Risk review and dispute support covering storefront operations, IP territoriality, Schedule A TRO freezes, supply-chain agreements, and agency contracts.'],
  ['Equity Structuring & Corporate Governance', 'Helping founding teams and SMEs structure co-founder agreements, LP ESOP platforms, board governance, deadlock resolution, and exit mechanisms.'],
  ['Family & Inheritance', 'Practical guidance and representation on cross-border divorce, equity ring-fencing, custody and visitation, split-law succession, and family wealth planning.'],
];

const SERIES_LIST = [
  ['涉外民商事与侨务实务系列', 'Cross-border Civil & Diaspora Practice Series', '从授权委托公证认证、域外送达举证与时效，到跨境管辖及仲裁裁决/判决执行。', 'From POA notarisation and apostille, cross-border service, evidence and limitation, to jurisdiction and enforcement.'],
  ['跨境电商合规与争议解决系列', 'Cross-border E-commerce Compliance & Disputes Series', '拆解境外 TRO 冻结应对、知识产权地域性与平台投诉，以及供应链与代运营合同风控。', 'Covering Schedule A TRO freezes, IP territoriality and platform complaints, and supply-chain or agency contracts.'],
  ['公司股权架构与治理实务系列', 'Corporate Equity & Governance Series', '结合新修订《公司法》，梳理合伙协议、出资责任、有限合伙持股平台与僵局化解机制。', 'Practical analysis of co-founder agreements, capital-contribution liability, LP ESOP vehicles, and deadlock resolution.'],
  ['涉外婚姻家事与跨境继承系列', 'Cross-border Family & Inheritance Series', '围绕涉外离婚管辖、财产协议与股权隔离，子女抚养、动产/不动产区别制继承与多地财富传承。', 'International divorce jurisdiction, equity ring-fencing, cross-border custody, split-law succession, and multi-jurisdictional planning.'],
  ['商事合同与交易风控系列', 'Commercial Contracts & Trade Risk Series', '深度剖析买卖合同解除与违约赔偿、商办租赁清退追租，以及国际货物买卖 CISG 与 Incoterms 2020。', 'Sale contract termination and damages, commercial lease arrears, and international sale of goods under CISG and Incoterms 2020.'],
  ['企业出海与跨境项目风控系列', 'Outbound Projects & Overseas Investment Series', '聚焦海外低注册资本项目公司尽调与保函增信、境外建厂许可与索赔，以及合资公司退出安排。', 'Low-capital project SPV due diligence and credit enhancement, overseas EPC permits and delay claims, and local JV governance and exit.'],
];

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

const FAQ_EN = [
  ['Which law firm does Tong Yue practise with, and where?', 'Tong Yue is a lawyer at Zhejiang Jindao Law Firm in Hangzhou. The head-office address is Floors 9-12, Tower A, West Lake International Technology Building, 391 Wen’er Road, Xihu District, Hangzhou, Zhejiang.'],
  ['What matters does Tong Yue handle?', 'The practice focuses on cross-border civil and commercial and diaspora matters, cross-border e-commerce, equity structuring, and family and inheritance. Whether a matter can be accepted depends on a conflict-of-interest check and a signed engagement agreement.'],
  ['Can communication and document review be done in English?', 'Yes. Tong Yue communicates with clients and reviews legal documents in both Mandarin and English, and coordinates work at home and abroad.'],
  ['How can a client living abroad make contact?', 'Leave a message on the consultation page, or contact by phone at 178 5510 3428 or by email at tongyue@zjblf.com. The lawyer replies personally during business hours. Please do not include ID numbers or detailed facts in the message.'],
  ['Does submitting a website message create a lawyer-client relationship?', 'No. Browsing this site, sending an email or submitting a message does not create a lawyer-client relationship. Such a relationship is formed only after a conflict-of-interest check and a signed written engagement agreement.'],
  ['Do the articles on this site constitute legal advice?', 'No. Articles and descriptions on this site are general legal information and practical notes. They are not legal advice for any specific matter and do not predict the outcome of any matter.'],
  ['Does this site provide online or automated legal consultation?', 'No. This site has no automated Q&A and provides no legal advice online. All replies are made by Tong Yue personally.'],
  ['How can licensing information be checked?', 'Lawyer licensing information can be verified through official judicial administration channels. The lawyer profile on the Zhejiang Jindao Law Firm website may also be consulted.'],
];

function postHref(lang, slug) {
  return `${lang === 'zh' ? '' : '/en'}/blog/${slug}/`;
}

export async function buildLlmsTxt(env, modeOrFull = 'summary') {
  const mode = typeof modeOrFull === 'boolean' ? (modeOrFull ? 'full' : 'summary') : modeOrFull;
  const includeZh = mode === 'summary' || mode === 'zh' || mode === 'full';
  const includeEn = mode === 'summary' || mode === 'en' || mode === 'full';
  const includeBody = mode === 'zh' || mode === 'en' || mode === 'full';

  const zhPosts = includeZh ? await getLangPosts(env, 'zh') : [];
  const enPosts = includeEn ? await getLangPosts(env, 'en') : [];
  const lines = [];

  if (mode === 'zh') {
    lines.push('# 童越 律师（中文全文索引）');
  } else if (mode === 'en') {
    lines.push('# Tong Yue, Attorney-at-Law (English Full Text Index)');
  } else {
    lines.push('# 童越 律师 / Tong Yue, Attorney-at-Law');
  }
  lines.push('');

  if (includeZh) {
    lines.push('> 童越是浙江金道律师事务所律师，执业于杭州，英国女王大学国际商法硕士。主要办理涉外民商事与侨务、跨境电商、股权架构、婚姻家事与继承事务，并以中英文发布涵盖商事合同风控与企业出海项目的深度实务笔记。本站内容不构成法律意见。');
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
    lines.push(`- 姓名: ${SITE.lawyer.zh}`);
    lines.push(`- 执业机构: ${SITE.firm.zh}`);
    lines.push(`- 执业地点: ${SITE.locality.zh}`);
    lines.push(`- 地址: ${SITE.firmAddress.zh}`);
    lines.push(`- 电话: ${SITE.phone}`);
    lines.push(`- 邮箱: ${SITE.email}`);
    lines.push('- 工作语言: 中文, English');
    lines.push(`- 律所官网介绍: ${SITE.profileUrl}`);
    lines.push(`- 个人网站: ${PRIMARY_ORIGIN}/`);
  } else if (mode === 'en') {
    lines.push(`- Name: ${SITE.lawyer.en}`);
    lines.push(`- Firm: ${SITE.firm.en}`);
    lines.push(`- Location: ${SITE.locality.en}`);
    lines.push(`- Address: ${SITE.firmAddress.en}`);
    lines.push(`- Phone: ${SITE.phone}`);
    lines.push(`- Email: ${SITE.email}`);
    lines.push('- Languages: Mandarin, English');
    lines.push(`- Firm profile: ${SITE.profileUrl}`);
    lines.push(`- Website: ${PRIMARY_ORIGIN}/en/`);
  } else {
    lines.push(`- 姓名 / Name: ${SITE.lawyer.zh} / ${SITE.lawyer.en}`);
    lines.push(`- 执业机构 / Firm: ${SITE.firm.zh} / ${SITE.firm.en}`);
    lines.push(`- 执业地点 / Location: ${SITE.locality.zh} / ${SITE.locality.en}`);
    lines.push(`- 地址 / Address: ${SITE.firmAddress.zh}`);
    lines.push(`- 电话 / Phone: ${SITE.phone}`);
    lines.push(`- 邮箱 / Email: ${SITE.email}`);
    lines.push('- 工作语言 / Languages: 中文, English');
    lines.push(`- 律所官网介绍 / Firm profile: ${SITE.profileUrl}`);
    lines.push(`- 个人网站 / Website: ${PRIMARY_ORIGIN}/`);
  }
  lines.push('');

  lines.push(mode === 'zh' ? '## 全文索引入口' : mode === 'en' ? '## Full-Text Indexes' : '## 全文索引 / Full-text indexes');
  lines.push(`- [Summary / 摘要版 llms.txt](${PRIMARY_ORIGIN}/llms.txt)`);
  lines.push(`- [中文全文 / Mandarin full text (llms-zh.txt)](${PRIMARY_ORIGIN}/llms-zh.txt)`);
  lines.push(`- [English full text (llms-en.txt)](${PRIMARY_ORIGIN}/llms-en.txt)`);
  lines.push(`- [双语全文合集 / Combined bilingual full text (llms-full.txt)](${PRIMARY_ORIGIN}/llms-full.txt)`);
  lines.push('');

  lines.push(mode === 'zh' ? '## 主要页面' : mode === 'en' ? '## Key pages' : '## 主要页面 / Key pages');
  if (includeZh) {
    lines.push(`- [中文首页](${PRIMARY_ORIGIN}/)`);
    lines.push(`- [关于我](${PRIMARY_ORIGIN}/about/)`);
    lines.push(`- [业务领域](${PRIMARY_ORIGIN}/practice/)`);
    lines.push(`- [常见问题](${PRIMARY_ORIGIN}/faq/)`);
    lines.push(`- [文章归档](${PRIMARY_ORIGIN}/blog/)`);
    lines.push(`- [咨询预约](${PRIMARY_ORIGIN}/contact/)`);
  }
  if (includeEn) {
    lines.push(`- [English home](${PRIMARY_ORIGIN}/en/)`);
    lines.push(`- [About](${PRIMARY_ORIGIN}/en/about/)`);
    lines.push(`- [Practice areas](${PRIMARY_ORIGIN}/en/practice/)`);
    lines.push(`- [FAQ](${PRIMARY_ORIGIN}/en/faq/)`);
    lines.push(`- [Writing archive](${PRIMARY_ORIGIN}/en/blog/)`);
    lines.push(`- [Consultation](${PRIMARY_ORIGIN}/en/contact/)`);
  }
  if (includeZh) lines.push(`- [中文 RSS](${PRIMARY_ORIGIN}/rss.xml)`);
  if (includeEn) lines.push(`- [English RSS](${PRIMARY_ORIGIN}/en/rss.xml)`);
  lines.push(`- [Sitemap](${PRIMARY_ORIGIN}/sitemap.xml)`);
  lines.push('');

  lines.push(mode === 'zh' ? '## 业务领域' : mode === 'en' ? '## Practice areas' : '## 业务领域 / Practice areas');
  for (const [name, desc] of mode === 'en' ? PRACTICE_EN : PRACTICE_ZH) lines.push(`- ${name}: ${desc}`);
  lines.push('');

  lines.push(mode === 'zh' ? '## 专题系列' : mode === 'en' ? '## Thematic series' : '## 专题系列 / Thematic series');
  for (const [zhName, enName, zhDesc, enDesc] of SERIES_LIST) {
    if (mode === 'zh') lines.push(`- ${zhName}: ${zhDesc}`);
    else if (mode === 'en') lines.push(`- ${enName}: ${enDesc}`);
    else lines.push(`- ${zhName} / ${enName}: ${zhDesc}`);
  }
  lines.push('');

  if (includeZh) {
    lines.push(mode === 'zh' ? '## 常见问题' : '## 常见问题（中文）');
    for (const [q, a] of FAQ_ZH) lines.push(`- ${q} ${a}`);
    lines.push('');
  }
  if (includeEn) {
    lines.push(mode === 'en' ? '## FAQ' : '## FAQ (English)');
    for (const [q, a] of FAQ_EN) lines.push(`- ${q} ${a}`);
    lines.push('');
  }

  if (includeZh) {
    lines.push(mode === 'zh' ? '## 中文文章' : '## 中文文章 / Mandarin articles');
    appendPosts(lines, zhPosts, 'zh', includeBody);
    lines.push('');
  }
  if (includeEn) {
    lines.push('## English articles');
    appendPosts(lines, enPosts, 'en', includeBody);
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

function appendPosts(lines, posts, lang, full) {
  for (const post of posts) {
    const sec = post[lang] || {};
    const url = `${PRIMARY_ORIGIN}${postHref(lang, post.slug)}`;
    const date = String(post.pubDate || '').slice(0, 10);
    lines.push(`- [${sec.title}](${url}) (${date}): ${sec.description || ''}`);
    if (full) {
      const text = stripMarkdown(sec.body);
      if (text) {
        lines.push('');
        lines.push(text);
        lines.push('');
      }
    }
  }
}
