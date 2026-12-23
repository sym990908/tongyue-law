// Shared SEO helpers for Cloudflare Pages Functions (SSR articles, tags, sitemap, llms.txt).

export const PRIMARY_ORIGIN = 'https://tongyue-law.pages.dev';

export const SITE = {
  name: { zh: '童越 律师', en: 'Tong Yue, Attorney-at-Law' },
  lawyer: { zh: '童越', en: 'Tong Yue' },
  firm: { zh: '浙江金道律师事务所', en: 'Zhejiang Jindao Law Firm' },
  firmAddress: {
    zh: '杭州市西湖区文二路391号西湖国际科技大厦A楼9-12楼（总所）',
    en: 'Floors 9-12, Tower A, West Lake International Technology Building, 391 Wen’er Road, Xihu District, Hangzhou, Zhejiang (Head Office)',
  },
  locality: { zh: '杭州', en: 'Hangzhou' },
  region: { zh: '浙江', en: 'Zhejiang' },
  streetAddress: {
    zh: '西湖区文二路391号西湖国际科技大厦A楼9-12楼（总所）',
    en: 'Floors 9-12, Tower A, West Lake International Technology Building, 391 Wen’er Road, Xihu District',
  },
  phone: '178 5510 3428',
  email: 'tongyue@zjblf.com',
  firmPhone: '+86 571 8700 6666',
  profileUrl: 'https://www.zjblf.com/index.php/lawyer-info.html?id=238',
  alumniOf: { zh: '英国女王大学', en: "Queen's University Belfast" },
  degree: { zh: '国际商法硕士', en: 'LL.M. in International Commercial Law' },
  knowsAbout: {
    zh: ['涉外民商事与侨务法律事务', '跨境电商法律事务', '股权架构与公司治理', '婚姻家事与继承'],
    en: ['Cross-border Civil, Commercial & Diaspora Matters', 'Cross-border E-commerce Law', 'Equity Structuring & Corporate Governance', 'Family & Inheritance'],
  },
};

const PERSON_ID = `${PRIMARY_ORIGIN}/#person`;
const FIRM_ID = `${PRIMARY_ORIGIN}/#firm`;
const SITE_ID = `${PRIMARY_ORIGIN}/#website`;

export function xmlEscape(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function postalAddress(lang) {
  return {
    '@type': 'PostalAddress',
    streetAddress: SITE.streetAddress[lang],
    addressLocality: SITE.locality[lang],
    addressRegion: SITE.region[lang],
    addressCountry: 'CN',
  };
}

export function personNode(lang) {
  const other = lang === 'zh' ? 'en' : 'zh';
  return {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: SITE.lawyer[lang],
    alternateName: [SITE.lawyer[other], SITE.name[lang], SITE.name[other]],
    jobTitle: lang === 'zh' ? '律师' : 'Lawyer',
    image: `${PRIMARY_ORIGIN}/assets/portrait.jpg`,
    email: SITE.email,
    telephone: '+86-178-5510-3428',
    url: `${PRIMARY_ORIGIN}${lang === 'zh' ? '/about/' : '/en/about/'}`,
    address: postalAddress(lang),
    alumniOf: { '@type': 'CollegeOrUniversity', name: SITE.alumniOf[lang] },
    hasCredential: {
      '@type': 'EducationalOccupationalCredential',
      credentialCategory: 'degree',
      name: SITE.degree[lang],
    },
    worksFor: { '@id': FIRM_ID },
    knowsLanguage: ['zh', 'en'],
    knowsAbout: SITE.knowsAbout[lang],
    sameAs: [SITE.profileUrl],
  };
}

export function firmNode(lang) {
  return {
    '@type': 'LegalService',
    '@id': FIRM_ID,
    name: SITE.firm[lang],
    url: 'https://www.zjblf.com/',
    telephone: '+86-571-8700-6666',
    address: postalAddress(lang),
    areaServed: {
      '@type': 'City',
      name: SITE.locality[lang],
    },
  };
}

export function websiteNode() {
  return {
    '@type': 'WebSite',
    '@id': SITE_ID,
    name: SITE.name.zh,
    alternateName: SITE.name.en,
    url: `${PRIMARY_ORIGIN}/`,
    inLanguage: ['zh-CN', 'en'],
    publisher: { '@id': PERSON_ID },
    about: { '@id': PERSON_ID },
  };
}

export function breadcrumbNode(crumbs) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: crumb.item,
    })),
  };
}

export function articleJsonLd({ lang, title, description, canonicalUrl, pubDate, updatedDate, tags, category, wordCount, readingMinutes, crumbs }) {
  const graph = [
    websiteNode(),
    personNode(lang),
    firmNode(lang),
    {
      '@type': 'BlogPosting',
      '@id': `${canonicalUrl}#article`,
      headline: title,
      description,
      inLanguage: lang === 'zh' ? 'zh-CN' : 'en',
      datePublished: `${String(pubDate || '').slice(0, 10)}T00:00:00.000Z`,
      dateModified: `${String(updatedDate || pubDate || '').slice(0, 10)}T00:00:00.000Z`,
      url: canonicalUrl,
      mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
      image: {
        '@type': 'ImageObject',
        url: `${PRIMARY_ORIGIN}/assets/og-cover.png`,
        width: 1200,
        height: 630,
      },
      author: { '@id': PERSON_ID },
      publisher: { '@id': PERSON_ID },
      isPartOf: { '@id': SITE_ID },
      ...(category ? { articleSection: category } : {}),
      ...(Array.isArray(tags) && tags.length ? { keywords: tags.join(', ') } : {}),
      ...(wordCount ? { wordCount } : {}),
      ...(readingMinutes ? { timeRequired: `PT${Math.max(1, readingMinutes)}M` } : {}),
    },
  ];
  if (crumbs?.length) graph.push(breadcrumbNode(crumbs));
  return { '@context': 'https://schema.org', '@graph': graph };
}

export function collectionJsonLd({ lang, title, description, canonicalUrl, crumbs }) {
  const graph = [
    websiteNode(),
    personNode(lang),
    firmNode(lang),
    {
      '@type': 'CollectionPage',
      '@id': `${canonicalUrl}#webpage`,
      name: title,
      description,
      url: canonicalUrl,
      inLanguage: lang === 'zh' ? 'zh-CN' : 'en',
      isPartOf: { '@id': SITE_ID },
      about: { '@id': PERSON_ID },
    },
  ];
  if (crumbs?.length) graph.push(breadcrumbNode(crumbs));
  return { '@context': 'https://schema.org', '@graph': graph };
}

export function countWords(body, lang) {
  const plain = String(body || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~\-|]/g, ' ');
  if (lang === 'zh') {
    const cjk = (plain.match(/[\u4e00-\u9fff]/g) || []).length;
    const latin = (plain.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
    return cjk + latin;
  }
  return (plain.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
}

export function stripMarkdown(body) {
  const lines = String(body || '')
    .replace(/\r\n?/g, '\n')
    .replace(/```[\s\S]*?```/g, '\n')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, (_, alt) => (alt ? `[Image: ${alt}]` : ''))
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .split('\n');

  const out = [];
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
