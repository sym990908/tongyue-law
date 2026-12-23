import { site, t, type Lang } from '../data/site';
import {
  canonicalAbsoluteUrl,
  otherLang,
  pathFor,
  rssPath,
  withBase,
} from './blog';

export interface Crumb {
  name: string;
  path: string;
}

export interface ArticleSeo {
  pubDate: Date;
  updatedDate?: Date;
  headline: string;
  tags?: string[];
  category?: string;
  wordCount?: number;
  readingMinutes?: number;
}

export interface FaqItem {
  q: string;
  a: string;
}

const PERSON_ID = `${site.primaryUrl}/#person`;
const FIRM_ID = `${site.primaryUrl}/#firm`;
const SITE_ID = `${site.primaryUrl}/#website`;

export function htmlLang(lang: Lang): string {
  return lang === 'zh' ? 'zh-CN' : 'en';
}

export function ogLocale(lang: Lang): string {
  return lang === 'zh' ? 'zh_CN' : 'en_US';
}

export function portraitUrl(siteOrigin?: URL): string {
  return canonicalAbsoluteUrl(withBase('/assets/portrait.jpg'), siteOrigin);
}

export function ogImageUrl(siteOrigin?: URL): string {
  return canonicalAbsoluteUrl(withBase('/assets/og-cover.png'), siteOrigin);
}

function postalAddress(lang: Lang) {
  return {
    '@type': 'PostalAddress',
    streetAddress: site.streetAddress[lang],
    addressLocality: site.locality[lang],
    addressRegion: site.region[lang],
    addressCountry: 'CN',
  };
}

export function personNode(lang: Lang, siteOrigin?: URL) {
  const image = portraitUrl(siteOrigin);
  return {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: site.lawyer[lang],
    alternateName: [site.lawyer[otherLang(lang)], site.name[lang], site.name[otherLang(lang)]],
    jobTitle: lang === 'zh' ? '律师' : 'Lawyer',
    image,
    email: site.email,
    telephone: '+86-178-5510-3428',
    url: canonicalAbsoluteUrl(pathFor(lang, 'about'), siteOrigin),
    address: postalAddress(lang),
    alumniOf: {
      '@type': 'CollegeOrUniversity',
      name: site.alumniOf[lang],
    },
    hasCredential: {
      '@type': 'EducationalOccupationalCredential',
      credentialCategory: 'degree',
      name: site.degree[lang],
    },
    worksFor: { '@id': FIRM_ID },
    knowsLanguage: ['zh', 'en'],
    knowsAbout: t[lang].practice.areas.map((area) => area.name),
    sameAs: [site.profileUrl],
  };
}

export function firmNode(lang: Lang) {
  return {
    '@type': 'LegalService',
    '@id': FIRM_ID,
    name: site.firm[lang],
    url: 'https://www.zjblf.com/',
    telephone: '+86-571-8700-6666',
    address: postalAddress(lang),
    areaServed: {
      '@type': 'City',
      name: site.locality[lang],
    },
  };
}

export function websiteNode(siteOrigin?: URL) {
  return {
    '@type': 'WebSite',
    '@id': SITE_ID,
    name: site.name.zh,
    alternateName: site.name.en,
    url: canonicalAbsoluteUrl(pathFor('zh', 'home'), siteOrigin),
    inLanguage: ['zh-CN', 'en'],
    publisher: { '@id': PERSON_ID },
    about: { '@id': PERSON_ID },
  };
}

export function breadcrumbNode(crumbs: Crumb[], siteOrigin?: URL) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: canonicalAbsoluteUrl(crumb.path, siteOrigin),
    })),
  };
}

export function faqNode(items: FaqItem[], pageUrl: string, lang: Lang) {
  return {
    '@type': 'FAQPage',
    url: pageUrl,
    inLanguage: htmlLang(lang),
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };
}

export function buildJsonLd(options: {
  lang: Lang;
  title: string;
  description: string;
  canonicalUrl: string;
  pageType?: 'website' | 'profile' | 'article' | 'faq' | 'collection' | 'contact';
  articleMeta?: ArticleSeo;
  breadcrumbs?: Crumb[];
  faqItems?: FaqItem[];
  siteOrigin?: URL;
}) {
  const { lang, title, description, canonicalUrl, articleMeta, breadcrumbs, faqItems, siteOrigin } = options;
  const pageType = options.pageType || (articleMeta ? 'article' : 'website');
  const graph: Record<string, unknown>[] = [
    websiteNode(siteOrigin),
    personNode(lang, siteOrigin),
    firmNode(lang),
  ];

  if (pageType === 'article' && articleMeta) {
    graph.push({
      '@type': 'BlogPosting',
      '@id': `${canonicalUrl}#article`,
      headline: articleMeta.headline,
      description,
      inLanguage: htmlLang(lang),
      datePublished: articleMeta.pubDate.toISOString(),
      dateModified: (articleMeta.updatedDate || articleMeta.pubDate).toISOString(),
      url: canonicalUrl,
      mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
      image: {
        '@type': 'ImageObject',
        url: ogImageUrl(siteOrigin),
        width: 1200,
        height: 630,
      },
      author: { '@id': PERSON_ID },
      publisher: { '@id': PERSON_ID },
      isPartOf: { '@id': SITE_ID },
      ...(articleMeta.category ? { articleSection: articleMeta.category } : {}),
      ...(articleMeta.tags?.length ? { keywords: articleMeta.tags.join(', ') } : {}),
      ...(articleMeta.wordCount ? { wordCount: articleMeta.wordCount } : {}),
      ...(articleMeta.readingMinutes ? { timeRequired: `PT${Math.max(1, articleMeta.readingMinutes)}M` } : {}),
    });
  } else if (pageType === 'faq' && faqItems?.length) {
    graph.push(faqNode(faqItems, canonicalUrl, lang));
    graph.push({
      '@type': 'WebPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: title,
      description,
      inLanguage: htmlLang(lang),
      isPartOf: { '@id': SITE_ID },
      about: { '@id': PERSON_ID },
    });
  } else {
    const type =
      pageType === 'profile' ? 'ProfilePage' : pageType === 'contact' ? 'ContactPage' : pageType === 'collection' ? 'CollectionPage' : 'WebPage';
    graph.push({
      '@type': type,
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: title,
      description,
      inLanguage: htmlLang(lang),
      isPartOf: { '@id': SITE_ID },
      about: { '@id': PERSON_ID },
      ...(pageType === 'profile' ? { mainEntity: { '@id': PERSON_ID } } : {}),
    });
  }

  if (breadcrumbs?.length) graph.push(breadcrumbNode(breadcrumbs, siteOrigin));

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export function defaultCrumbs(lang: Lang, currentName: string, currentPath: string): Crumb[] {
  return [
    { name: t[lang].nav.home, path: pathFor(lang, 'home') },
    { name: currentName, path: currentPath },
  ];
}

export { rssPath };
