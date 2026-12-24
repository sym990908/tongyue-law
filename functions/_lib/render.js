// Server-side HTML & RSS renderers for Cloudflare Pages Functions.
// Matches the Astro static pages pixel-for-pixel via /assets/site.css.
import { escHtml, renderMarkdown } from './markdown.js';
import {
  CATEGORIES,
  collectLangCategories,
  collectLangTags,
  formatDate,
  hasLangContent,
  readingMinutes,
  tagSlug,
} from './store.js';
import { PRIMARY_ORIGIN, articleJsonLd, collectionJsonLd, countWords } from './seo.js';

const SITE = {
  name: { zh: '童越 律师', en: 'Tong Yue, Attorney-at-Law' },
  lawyer: { zh: '童越', en: 'Tong Yue' },
  firm: { zh: '浙江金道律师事务所', en: 'Zhejiang Jindao Law Firm' },
  firmAddress: {
    zh: '杭州市西湖区文二路391号西湖国际科技大厦A楼9-12楼（总所）',
    en: 'Floors 9-12, Tower A, West Lake International Technology Building, 391 Wen’er Road, Xihu District, Hangzhou, Zhejiang (Head Office)',
  },
  phone: '178 5510 3428',
  phoneHref: 'tel:+8617855103428',
  email: 'tongyue@zjblf.com',
  firmPhone: '+86 571 8700 6666',
  firmPhoneHref: 'tel:+8657187006666',
  profileUrl: 'https://www.zjblf.com/index.php/lawyer-info.html?id=238',
  year: 2026,
};

const COPY = {
  zh: {
    htmlLang: 'zh-CN',
    ogLocale: 'zh_CN',
    otherLang: 'English',
    otherHtmlLang: 'en',
    skip: '跳到正文',
    menu: '菜单',
    close: '关闭',
    navLabel: '主导航',
    nav: { home: '首页', blog: '文章', about: '关于我', practice: '业务领域', contact: '咨询预约' },
    readMore: '阅读全文',
    readingTime: '约 {n} 分钟阅读',
    published: '发布于',
    updated: '更新于',
    tocTitle: '本文目录',
    otherVersion: 'Read in English',
    tagsLabel: '标签',
    prevPost: '上一篇',
    nextPost: '下一篇',
    backToBlog: '返回文章列表',
    allCategories: '全部',
    draftBadge: '草稿预览',
    disclaimerTitle: '声明',
    disclaimer:
      '本文由童越律师（浙江金道律师事务所）撰写，仅供一般性法律信息交流与参考，不构成针对任何特定事务的法律意见，亦不建立律师与读者之间的委托关系。各地司法实践及个案事实存在差异，具体事务请结合完整材料另行评估。',
    authorBio:
      '浙江金道律师事务所律师，英国女王大学国际商法硕士，主要办理涉外民商事与侨务、跨境电商、股权架构及婚姻家事与继承事务。',
    photoAlt: '童越律师照片',
    ctaTitle: '有具体事务需要沟通？',
    ctaText: '文章无法替代针对个案的核查。如需讨论具体情况，请先留言预约，律师本人将在工作时间内回复。',
    ctaBtn: '咨询预约',
    profileLink: '律所官网律师页面',
    tagsPage: '分类与标签',
    tagHeading: '标签：{tag}',
    postCount: '共 {n} 篇文章',
    backToTags: '查看全部分类与标签',
    footer: {
      firmLabel: '执业机构',
      addressLabel: '律所地址',
      phoneLabel: '电话',
      emailLabel: '邮箱',
      firmPhoneLabel: '律所总机',
      privacy: '法律声明与隐私政策',
      faq: '常见问题',
      rss: 'RSS 订阅',
      rights: '童越 律师',
      disclaimer:
        '本站为律师个人博客与执业介绍网站，所载文章与内容仅供一般信息参考，不构成法律意见。访问本站或提交留言均不建立委托关系。本站不提供 AI 或在线法律咨询。',
      verify: '律师执业信息可通过司法行政机关官方渠道查询核实。',
    },
    rssTitle: '童越 律师｜个人博客',
    rssDesc: '童越，浙江金道律师事务所律师。本博客记录涉外民商事与侨务、跨境电商、股权架构、婚姻家事与继承领域的实务笔记与中英文观察。',
  },
  en: {
    htmlLang: 'en',
    ogLocale: 'en_US',
    otherLang: '中文',
    otherHtmlLang: 'zh-CN',
    skip: 'Skip to content',
    menu: 'Menu',
    close: 'Close',
    navLabel: 'Main',
    nav: { home: 'Home', blog: 'Writing', about: 'About', practice: 'Practice', contact: 'Consultation' },
    readMore: 'Read article',
    readingTime: '{n} min read',
    published: 'Published',
    updated: 'Updated',
    tocTitle: 'On this page',
    otherVersion: '阅读中文版',
    tagsLabel: 'Tags',
    prevPost: 'Previous',
    nextPost: 'Next',
    backToBlog: 'Back to all articles',
    allCategories: 'All',
    draftBadge: 'Draft preview',
    disclaimerTitle: 'Disclaimer',
    disclaimer:
      'Written by Tong Yue (Zhejiang Jindao Law Firm) for general legal information and reference only. This article does not constitute legal advice for any specific matter and does not create a lawyer-client relationship. Judicial practice and individual facts vary; specific matters require review of complete materials.',
    authorBio:
      'Lawyer at Zhejiang Jindao Law Firm with an LL.M. in International Commercial Law (Queen’s University, UK), focusing on cross-border civil and commercial and diaspora matters, cross-border e-commerce, equity structuring, and family and inheritance.',
    photoAlt: 'Photo of lawyer Tong Yue',
    ctaTitle: 'Have a specific matter to discuss?',
    ctaText:
      'General articles cannot replace reviewing your actual facts. Please leave a message first; the lawyer will personally reply during business hours.',
    ctaBtn: 'Book a Consultation',
    profileLink: 'Profile on the firm’s website',
    tagsPage: 'Categories & Tags',
    tagHeading: 'Tag: {tag}',
    postCount: '{n} article(s)',
    backToTags: 'All categories & tags',
    footer: {
      firmLabel: 'Law firm',
      addressLabel: 'Firm address',
      phoneLabel: 'Phone',
      emailLabel: 'Email',
      firmPhoneLabel: 'Firm switchboard',
      privacy: 'Legal Notice & Privacy Policy',
      faq: 'FAQ',
      rss: 'RSS Feed',
      rights: 'Tong Yue',
      disclaimer:
        'This is a lawyer’s personal blog and professional website. All articles and content are general information only and are not legal advice. Visiting this site or submitting a message does not create a lawyer-client relationship. No AI or online legal consultation is provided.',
      verify: 'Lawyer licensing information can be verified through official judicial administration channels.',
    },
    rssTitle: 'Tong Yue, Attorney-at-Law | Personal Blog',
    rssDesc:
      'Personal bilingual blog of Tong Yue, lawyer at Zhejiang Jindao Law Firm. Practical notes on cross-border civil and commercial and diaspora matters, cross-border e-commerce, equity structuring, and family and inheritance.',
  },
};

const SERIES = {
  'cross-border-litigation': { zh: '涉外民商事与侨务实务系列', en: 'Cross-border Civil & Diaspora Practice Series' },
  'cross-border-ecommerce': { zh: '跨境电商合规与争议解决系列', en: 'Cross-border E-commerce Compliance & Disputes Series' },
  'startup-equity': { zh: '公司股权架构与治理实务系列', en: 'Corporate Equity & Governance Series' },
  'cross-border-family': { zh: '涉外婚姻家事与跨境继承系列', en: 'Cross-border Family & Inheritance Series' },
  'commercial-contracts': { zh: '商事合同与交易风控系列', en: 'Commercial Contracts & Trade Risk Series' },
  'outbound-investment': { zh: '企业出海与跨境项目风控系列', en: 'Outbound Projects & Overseas Investment Series' },
};

const routePrefix = (lang) => (lang === 'zh' ? '' : '/en');
const postHref = (lang, slug) => `${routePrefix(lang)}/blog/${slug}/`;
const tagHref = (lang, tag) => `${routePrefix(lang)}/tags/${encodeURIComponent(tagSlug(tag))}/`;
const pageHref = (lang, page) => `${routePrefix(lang)}${page === 'home' ? '/' : `/${page}/`}`;

export function renderPostCardHtml(post, lang) {
  const C = COPY[lang];
  const sec = post[lang];
  const catLabel = (CATEGORIES[post.category] || CATEGORIES.notes)[lang];
  const catUrl = `${pageHref(lang, 'blog')}?category=${encodeURIComponent(post.category)}`;
  const mins = readingMinutes(sec.body, lang);
  const href = postHref(lang, post.slug);
  const tags = Array.isArray(sec.tags) ? sec.tags : [];

  const tagsHtml = tags.length
    ? `<ul class="tag-list">${tags
        .map((tg) => `<li><a class="tag-chip" href="${tagHref(lang, tg)}">#${escHtml(tg)}</a></li>`)
        .join('')}</ul>`
    : '<span></span>';

  const sLabel = post.series && SERIES[post.series] ? SERIES[post.series][lang] : '';
  const pLabel = post.series && post.seriesOrder ? (lang === 'zh' ? `第 ${post.seriesOrder} 篇` : `Part ${post.seriesOrder}`) : '';
  const seriesBadge = sLabel
    ? `<span class="series-badge">${escHtml(sLabel)}${pLabel ? ` · ${escHtml(pLabel)}` : ''}</span>`
    : '';

  return `<li class="post-card" data-category="${escHtml(post.category)}"${post.series ? ` data-series="${escHtml(post.series)}"` : ''}>
  <div class="post-meta">
    <a class="post-cat" href="${catUrl}">${escHtml(catLabel)}</a>
    ${seriesBadge}
    <time datetime="${escHtml(String(post.pubDate || '').slice(0, 10))}">${escHtml(formatDate(post.pubDate, lang))}</time>
    <span aria-hidden="true">·</span>
    <span>${escHtml(C.readingTime.replace('{n}', String(mins)))}</span>
  </div>
  <h3><a href="${href}">${escHtml(sec.title)}</a></h3>
  <p class="post-excerpt">${escHtml(sec.description || '')}</p>
  <div class="post-foot">${tagsHtml}<a class="read-more" href="${href}">${escHtml(C.readMore)} <span aria-hidden="true">→</span></a></div>
</li>`;
}

export function renderCategoryButtonsHtml(posts, lang) {
  const C = COPY[lang];
  const cats = collectLangCategories(posts, lang);
  return (
    `<button type="button" class="cat-btn active" data-cat-btn="all" aria-pressed="true">${escHtml(C.allCategories)} (${posts.length})</button>` +
    cats
      .map(
        (c) =>
          `<button type="button" class="cat-btn" data-cat-btn="${escHtml(c.key)}" aria-pressed="false">${escHtml(c.label)} (${c.count})</button>`
      )
      .join('')
  );
}

export function renderCategoryCloudHtml(posts, lang) {
  const cats = collectLangCategories(posts, lang);
  return cats
    .map(
      (c) =>
        `<li><a class="tag-pill" href="${pageHref(lang, 'blog')}?category=${encodeURIComponent(c.key)}"><span>${escHtml(c.label)}</span><small>(${c.count})</small></a></li>`
    )
    .join('');
}

export function renderTagCloudHtml(posts, lang) {
  const tags = collectLangTags(posts, lang);
  return tags
    .map(
      (item) =>
        `<li><a class="tag-pill" href="${tagHref(lang, item.tag)}"><span>#${escHtml(item.tag)}</span><small>(${item.count})</small></a></li>`
    )
    .join('');
}

function renderShell({
  lang,
  title,
  description,
  canonicalUrl,
  zhUrl,
  enUrl,
  switchHref,
  activeNav,
  pageClass,
  ogType,
  articleMeta,
  jsonLd,
  bodyHtml,
  noindex = false,
  robotsDirective,
}) {
  const C = COPY[lang];
  const navKeys = ['home', 'blog', 'about', 'practice', 'contact'];
  const navLinks = navKeys
    .map((k) => {
      const cur = activeNav === k ? ' aria-current="page"' : '';
      const cls = k === 'contact' ? ' class="nav-cta"' : '';
      return `<li><a href="${pageHref(lang, k)}"${cur}${cls}>${escHtml(C.nav[k])}</a></li>`;
    })
    .join('');
  const shareImage = `${PRIMARY_ORIGIN}/assets/og-cover.png`;
  const F = C.footer;
  const robotsContent =
    robotsDirective ||
    (noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  const robots = `<meta name="robots" content="${robotsContent}" />`;
  const articleOgTags = articleMeta
    ? [
        `<meta property="article:published_time" content="${escHtml(`${String(articleMeta.pubDate || '').slice(0, 10)}T00:00:00.000Z`)}" />`,
        articleMeta.updatedDate
          ? `<meta property="article:modified_time" content="${escHtml(`${String(articleMeta.updatedDate).slice(0, 10)}T00:00:00.000Z`)}" />`
          : '',
        `<meta property="article:author" content="${escHtml(`${PRIMARY_ORIGIN}${pageHref(lang, 'about')}`)}" />`,
        articleMeta.category ? `<meta property="article:section" content="${escHtml(articleMeta.category)}" />` : '',
        ...(Array.isArray(articleMeta.tags)
          ? articleMeta.tags.map((tg) => `<meta property="article:tag" content="${escHtml(tg)}" />`)
          : []),
      ]
        .filter(Boolean)
        .join('\n  ')
    : '';

  return `<!doctype html>
<html lang="${C.htmlLang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escHtml(title)}</title>
  <meta name="description" content="${escHtml(description)}" />
  <meta name="author" content="${escHtml(SITE.lawyer[lang])}" />
  ${robots}
  <link rel="canonical" href="${escHtml(canonicalUrl)}" />
  ${zhUrl ? `<link rel="alternate" hreflang="zh-CN" href="${escHtml(zhUrl)}" />` : ''}
  ${enUrl ? `<link rel="alternate" hreflang="en" href="${escHtml(enUrl)}" />` : ''}
  ${zhUrl ? `<link rel="alternate" hreflang="x-default" href="${escHtml(zhUrl)}" />` : ''}
  <link rel="alternate" type="application/rss+xml" title="${escHtml(SITE.name.zh)} RSS" href="/rss.xml" />
  <link rel="alternate" type="application/rss+xml" title="${escHtml(SITE.name.en)} RSS" href="/en/rss.xml" />
  <link rel="alternate" type="text/plain" title="llms.txt" href="/llms.txt" />
  <meta property="og:type" content="${ogType || 'website'}" />
  <meta property="og:site_name" content="${escHtml(SITE.name[lang])}" />
  <meta property="og:title" content="${escHtml(title)}" />
  <meta property="og:description" content="${escHtml(description)}" />
  <meta property="og:url" content="${escHtml(canonicalUrl)}" />
  <meta property="og:image" content="${escHtml(shareImage)}" />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:alt" content="${escHtml(SITE.name[lang])}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:locale" content="${C.ogLocale}" />
  <meta property="og:locale:alternate" content="${lang === 'zh' ? 'en_US' : 'zh_CN'}" />
  ${articleOgTags}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escHtml(title)}" />
  <meta name="twitter:description" content="${escHtml(description)}" />
  <meta name="twitter:image" content="${escHtml(shareImage)}" />
  <meta name="twitter:image:alt" content="${escHtml(SITE.name[lang])}" />
  <meta name="theme-color" content="#1f3a5a" />
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="${escHtml(`${PRIMARY_ORIGIN}/assets/portrait.jpg`)}" />
  <link rel="stylesheet" href="/assets/site.css?v=20261223-3" />
  <noscript><link rel="stylesheet" href="/assets/noscript.css" /></noscript>
  <script defer src="/assets/main.js?v=20261223-3"></script>
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body class="page-${escHtml(pageClass)}">
  <a class="skip" href="#main">${escHtml(C.skip)}</a>
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="${pageHref(lang, 'home')}">
        <span class="brand-name">${escHtml(SITE.name[lang])}</span>
        <span class="brand-firm">${escHtml(SITE.firm[lang])}</span>
      </a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" data-open="${escHtml(C.menu)}" data-close="${escHtml(C.close)}">${escHtml(C.menu)}</button>
      <nav id="site-nav" class="site-nav" aria-label="${escHtml(C.navLabel)}">
        <ul>${navLinks}</ul>
        <a class="lang-switch" href="${escHtml(switchHref)}" hreflang="${C.otherHtmlLang}" lang="${C.otherHtmlLang}">${escHtml(C.otherLang)}</a>
      </nav>
    </div>
  </header>
  <main id="main">${bodyHtml}</main>
  <footer class="site-footer">
    <div class="wrap">
      <div class="footer-grid">
        <div>
          <p class="footer-name">${escHtml(SITE.name[lang])}</p>
          <p><span class="footer-k">${escHtml(F.firmLabel)}</span><span>${escHtml(SITE.firm[lang])}</span></p>
          <p><span class="footer-k">${escHtml(F.addressLabel)}</span><span>${escHtml(SITE.firmAddress[lang])}</span></p>
        </div>
        <div>
          <p><span class="footer-k">${escHtml(F.phoneLabel)}</span><a href="${SITE.phoneHref}">${SITE.phone}</a></p>
          <p><span class="footer-k">${escHtml(F.emailLabel)}</span><a href="mailto:${SITE.email}">${SITE.email}</a></p>
          <p><span class="footer-k">${escHtml(F.firmPhoneLabel)}</span><a href="${SITE.firmPhoneHref}">${SITE.firmPhone}</a></p>
        </div>
      </div>
      <div class="footer-legal">
        <p>${escHtml(F.disclaimer)}</p>
        <p>${escHtml(F.verify)}</p>
        <p>
          <a href="${pageHref(lang, 'privacy')}">${escHtml(F.privacy)}</a>
          <span aria-hidden="true"> · </span>
          <a href="${SITE.profileUrl}" rel="me noopener noreferrer" target="_blank">${escHtml(C.profileLink)}</a>
          <span aria-hidden="true"> · </span>
          <a href="${pageHref(lang, 'faq')}">${escHtml(F.faq)}</a>
          <span aria-hidden="true"> · </span>
          <a href="${lang === 'zh' ? '/rss.xml' : '/en/rss.xml'}">${escHtml(F.rss)}</a>
          <span aria-hidden="true"> · </span>
          © ${SITE.year} ${escHtml(F.rights)} · ${escHtml(SITE.firm[lang])}
        </p>
      </div>
    </div>
  </footer>
</body>
</html>`;
}

export function renderArticlePage({ post, lang, allLangPosts, origin }) {
  const C = COPY[lang];
  const other = lang === 'zh' ? 'en' : 'zh';
  const sec = post[lang];
  const hasOther = hasLangContent(post, other);
  const { html: contentHtml, headings } = renderMarkdown(sec.body);
  const mins = readingMinutes(sec.body, lang);
  const catLabel = (CATEGORIES[post.category] || CATEGORIES.notes)[lang];
  const catUrl = `${pageHref(lang, 'blog')}?category=${encodeURIComponent(post.category)}`;
  const tags = Array.isArray(sec.tags) ? sec.tags : [];

  const idx = allLangPosts.findIndex((p) => p.slug === post.slug);
  const newer = idx > 0 ? allLangPosts[idx - 1] : null;
  const older = idx >= 0 && idx < allLangPosts.length - 1 ? allLangPosts[idx + 1] : null;

  const curHref = postHref(lang, post.slug);
  const canonicalUrl = `${PRIMARY_ORIGIN}${curHref}`;
  const zhUrl = lang === 'zh' ? canonicalUrl : hasOther ? `${PRIMARY_ORIGIN}${postHref('zh', post.slug)}` : '';
  const enUrl = lang === 'en' ? canonicalUrl : hasOther ? `${PRIMARY_ORIGIN}${postHref('en', post.slug)}` : '';
  const switchHref = hasOther ? postHref(other, post.slug) : pageHref(other, 'blog');

  const tocHtml = headings.length
    ? `<aside class="article-toc" aria-labelledby="toc-heading"><h2 id="toc-heading">${escHtml(C.tocTitle)}</h2><ul>${headings
        .map((h) => `<li class="depth-${h.depth}"><a href="#${escHtml(h.slug)}">${escHtml(h.text)}</a></li>`)
        .join('')}</ul></aside>`
    : '';

  const tagsHtml = tags.length
    ? `<div class="article-tags"><span>${escHtml(C.tagsLabel)}:</span><ul class="tag-list">${tags
        .map((tg) => `<li><a class="tag-chip" href="${tagHref(lang, tg)}">#${escHtml(tg)}</a></li>`)
        .join('')}</ul></div>`
    : '';

  const navHtml =
    newer || older
      ? `<nav class="post-nav" aria-label="${escHtml(C.nav.blog)}">${
          newer
            ? `<a href="${postHref(lang, newer.slug)}"><span>← ${escHtml(C.prevPost)}</span><strong>${escHtml(newer[lang].title)}</strong></a>`
            : '<div></div>'
        }${
          older
            ? `<a href="${postHref(lang, older.slug)}"><span>${escHtml(C.nextPost)} →</span><strong>${escHtml(older[lang].title)}</strong></a>`
            : ''
        }</nav>`
      : '';

  const seoDescription = sec.metaDescription || sec.description || sec.title;
  const jsonLd = articleJsonLd({
    lang,
    title: sec.title,
    description: seoDescription,
    canonicalUrl,
    pubDate: post.pubDate,
    updatedDate: post.updatedDate,
    tags,
    category: catLabel,
    wordCount: countWords(sec.body, lang),
    readingMinutes: mins,
    crumbs: [
      { name: C.nav.home, item: `${PRIMARY_ORIGIN}${pageHref(lang, 'home')}` },
      { name: C.nav.blog, item: `${PRIMARY_ORIGIN}${pageHref(lang, 'blog')}` },
      { name: sec.title, item: canonicalUrl },
    ],
  });

  const crumbHtml = `<nav class="breadcrumb wrap" aria-label="${lang === 'zh' ? '面包屑导航' : 'Breadcrumb'}"><ol><li><a href="${pageHref(lang, 'home')}">${escHtml(C.nav.home)}</a></li><li><a href="${pageHref(lang, 'blog')}">${escHtml(C.nav.blog)}</a></li><li><span aria-current="page">${escHtml(sec.title)}</span></li></ol></nav>`;

  const bodyHtml = `${crumbHtml}<article>
    <header class="article-head">
      <div class="wrap">
        <div class="article-meta">
          <a class="post-cat" href="${catUrl}">${escHtml(catLabel)}</a>
          <span>${escHtml(SITE.name[lang])}</span>
          ${post.draft ? `<span class="draft-badge">${escHtml(C.draftBadge)}</span>` : ''}
          <span>${escHtml(C.published)} <time datetime="${escHtml(String(post.pubDate || '').slice(0, 10))}">${escHtml(formatDate(post.pubDate, lang))}</time></span>
          ${post.updatedDate ? `<span>· ${escHtml(C.updated)} <time datetime="${escHtml(String(post.updatedDate).slice(0, 10))}">${escHtml(formatDate(post.updatedDate, lang))}</time></span>` : ''}
          <span>· ${escHtml(C.readingTime.replace('{n}', String(mins)))}</span>
          ${hasOther ? `<a class="article-lang-link" href="${postHref(other, post.slug)}" hreflang="${C.otherHtmlLang}">${escHtml(C.otherVersion)}</a>` : ''}
        </div>
        <h1>${escHtml(sec.title)}</h1>
        <p class="article-subtitle">${escHtml(sec.description || '')}</p>
      </div>
    </header>
    <section class="section section-tight">
      <div class="wrap article-layout">
        ${tocHtml}
        <div class="article-main">
          <div class="prose">${contentHtml}</div>
          ${tagsHtml}
          <aside class="notice article-disclaimer" aria-labelledby="article-disclaimer-h">
            <h2 id="article-disclaimer-h">${escHtml(C.disclaimerTitle)}</h2>
            <p>${escHtml(C.disclaimer)}</p>
          </aside>
          <aside class="author-box" aria-label="${escHtml(SITE.name[lang])}">
            <img src="/assets/portrait.jpg" width="68" height="102" alt="${escHtml(C.photoAlt)}" decoding="async" loading="lazy" />
            <div>
              <h2>${escHtml(SITE.name[lang])}</h2>
              <div class="author-firm">${escHtml(SITE.firm[lang])}</div>
              <p>${escHtml(C.authorBio)}</p>
              <div class="author-links">
                <a href="${pageHref(lang, 'about')}">${escHtml(C.nav.about)}</a>
                <a href="${SITE.profileUrl}" rel="me noopener noreferrer" target="_blank">${escHtml(C.profileLink)}</a>
                <a href="${pageHref(lang, 'contact')}">${escHtml(C.nav.contact)}</a>
                <a href="${pageHref(lang, 'blog')}">${escHtml(C.backToBlog)}</a>
              </div>
            </div>
          </aside>
          ${navHtml}
        </div>
      </div>
    </section>
  </article>
  <section class="cta-band">
    <div class="wrap">
      <h2>${escHtml(C.ctaTitle)}</h2>
      <p>${escHtml(C.ctaText)}</p>
      <a class="btn btn-light" href="${pageHref(lang, 'contact')}">${escHtml(C.ctaBtn)}</a>
    </div>
  </section>`;

  return renderShell({
    lang,
    title: `${sec.title}｜${SITE.name[lang]}`,
    description: seoDescription,
    canonicalUrl,
    zhUrl,
    enUrl,
    switchHref,
    activeNav: 'blog',
    pageClass: 'article',
    ogType: 'article',
    articleMeta: {
      pubDate: post.pubDate,
      updatedDate: post.updatedDate,
      category: catLabel,
      tags,
    },
    jsonLd,
    bodyHtml,
    noindex: Boolean(post.draft),
  });
}

export function renderTagPage({ lang, tagLabel, posts, origin }) {
  const C = COPY[lang];
  const other = lang === 'zh' ? 'en' : 'zh';
  const heading = C.tagHeading.replace('{tag}', tagLabel);
  const canonicalUrl = `${PRIMARY_ORIGIN}${tagHref(lang, tagLabel)}`;
  const description = lang === 'zh' ? `童越律师博客中标签为「${tagLabel}」的文章列表。` : `Articles by Tong Yue tagged “${tagLabel}”.`;
  const crumbHtml = `<nav class="breadcrumb wrap" aria-label="${lang === 'zh' ? '面包屑导航' : 'Breadcrumb'}"><ol><li><a href="${pageHref(lang, 'home')}">${escHtml(C.nav.home)}</a></li><li><a href="${pageHref(lang, 'tags')}">${escHtml(C.tagsPage)}</a></li><li><span aria-current="page">${escHtml(heading)}</span></li></ol></nav>`;
  const bodyHtml = `${crumbHtml}<section class="page-head">
    <div class="wrap">
      <h1>${escHtml(heading)}</h1>
      <p class="lead">${escHtml(C.postCount.replace('{n}', String(posts.length)))} · <a href="${pageHref(lang, 'tags')}">${escHtml(C.backToTags)}</a></p>
    </div>
  </section>
  <section class="section section-tight">
    <div class="wrap">
      <ul class="post-list">${posts.map((p) => renderPostCardHtml(p, lang)).join('')}</ul>
    </div>
  </section>`;

  const jsonLd = collectionJsonLd({
    lang,
    title: heading,
    description,
    canonicalUrl,
    crumbs: [
      { name: C.nav.home, item: `${PRIMARY_ORIGIN}${pageHref(lang, 'home')}` },
      { name: C.tagsPage, item: `${PRIMARY_ORIGIN}${pageHref(lang, 'tags')}` },
      { name: heading, item: canonicalUrl },
    ],
  });

  return renderShell({
    lang,
    title: `${heading}｜${SITE.name[lang]}`,
    description,
    canonicalUrl,
    switchHref: pageHref(other, 'tags'),
    activeNav: 'blog',
    pageClass: 'tag-detail',
    jsonLd,
    bodyHtml,
    noindex: posts.length < 2,
    robotsDirective: posts.length < 2 ? 'noindex, follow' : undefined,
  });
}

export function renderRssXml({ lang, posts, origin }) {
  const C = COPY[lang];
  const selfUrl = `${PRIMARY_ORIGIN}${lang === 'zh' ? '/rss.xml' : '/en/rss.xml'}`;
  const lastDate = posts
    .map((p) => String(p.updatedDate || p.pubDate || '').slice(0, 10))
    .filter(Boolean)
    .sort()
    .at(-1);
  const lastBuild = lastDate ? new Date(`${lastDate}T00:00:00Z`).toUTCString() : new Date().toUTCString();
  const items = posts
    .map((p) => {
      const sec = p[lang];
      const link = `${PRIMARY_ORIGIN}${postHref(lang, p.slug)}`;
      const pubDate = new Date(`${String(p.pubDate || '').slice(0, 10)}T00:00:00Z`).toUTCString();
      return `    <item>
      <title>${escHtml(sec.title)}</title>
      <link>${escHtml(link)}</link>
      <guid isPermaLink="true">${escHtml(link)}</guid>
      <description>${escHtml(sec.description || '')}</description>
      <pubDate>${escHtml(pubDate)}</pubDate>
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escHtml(C.rssTitle)}</title>
    <description>${escHtml(C.rssDesc)}</description>
    <link>${escHtml(`${PRIMARY_ORIGIN}${pageHref(lang, 'home')}`)}</link>
    <atom:link href="${escHtml(selfUrl)}" rel="self" type="application/rss+xml" />
    <language>${C.htmlLang}</language>
    <lastBuildDate>${escHtml(lastBuild)}</lastBuildDate>
${items}
  </channel>
</rss>
`;
}
