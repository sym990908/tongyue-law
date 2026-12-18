// Static site generator for the bilingual (zh / en) lawyer website. No dependencies.
// Usage: node build.mjs   (SITE_URL env var overrides the canonical origin)
import { mkdir, rm, writeFile, readFile, copyFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { site, t } from './src/content.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const SRC = join(ROOT, 'src');
const DIST = join(ROOT, 'dist');
const SITE_URL = (process.env.SITE_URL || 'https://tongyue-law.pages.dev').replace(/\/$/, '');
// Empty for a site served at the domain root (Cloudflare Pages). Set to /repo for GitHub project pages.
const BASE = (process.env.BASE_PATH || '').replace(/\/$/, '');

const LANGS = ['zh', 'en'];
const HTML_LANG = { zh: 'zh-CN', en: 'en' };
const OG_LOCALE = { zh: 'zh_CN', en: 'en_US' };
const PAGES = { home: '/', practice: '/practice/', about: '/about/', contact: '/contact/', privacy: '/privacy/' };
const NAV = ['home', 'practice', 'about', 'contact'];

const routeFor = (lang, page) => (lang === 'zh' ? '' : '/en') + PAGES[page];
const pathFor = (lang, page) => BASE + routeFor(lang, page);
const withBase = (p) => BASE + p;
const other = (lang) => (lang === 'zh' ? 'en' : 'zh');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pad = (n) => String(n).padStart(2, '0');

// ---------- parity check: every key/array shape must match between languages ----------
function shape(v) {
  if (Array.isArray(v)) return v.map(shape);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, shape(v[k])]));
  return typeof v;
}
if (JSON.stringify(shape(t.zh)) !== JSON.stringify(shape(t.en))) {
  console.error('Content parity check FAILED: zh and en content structures differ.');
  process.exit(1);
}

// ---------- assets ----------
let assetVersion = '';
async function buildAssets() {
  await mkdir(join(DIST, 'assets'), { recursive: true });
  const h = createHash('sha256');
  for (const f of await readdir(join(SRC, 'assets'))) {
    if (f.includes('original')) continue;
    const buf = await readFile(join(SRC, 'assets', f));
    h.update(buf);
    await copyFile(join(SRC, 'assets', f), join(DIST, 'assets', f));
  }
  assetVersion = h.digest('hex').slice(0, 10);
  for (const f of ['_headers', 'robots.txt']) await copyFile(join(SRC, 'static', f), join(DIST, f));
}

// ---------- layout ----------
function head(lang, page, { noindex = false } = {}) {
  const L = t[lang];
  const url = SITE_URL + pathFor(lang, page);
  const title = L.titles[page];
  const desc = L.descriptions[page] || L.descriptions.home;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: site.lawyer[lang],
    alternateName: site.lawyer[other(lang)],
    jobTitle: lang === 'zh' ? '律师' : 'Lawyer',
    image: SITE_URL + withBase('/assets/portrait.jpg'),
    email: 'mailto:' + site.email,
    telephone: '+86-178-5510-3428',
    url,
    worksFor: { '@type': 'LegalService', name: site.firm[lang], telephone: '+86-571-8700-6666', address: site.firmAddress[lang] },
    knowsLanguage: ['zh', 'en'],
  };
  return `<!doctype html>
<html lang="${HTML_LANG[lang]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="zh-CN" href="${SITE_URL + pathFor('zh', page)}">
<link rel="alternate" hreflang="en" href="${SITE_URL + pathFor('en', page)}">
<link rel="alternate" hreflang="x-default" href="${SITE_URL + pathFor('zh', page)}">
<meta property="og:type" content="profile">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE_URL}${withBase('/assets/portrait.jpg')}">
<meta property="og:locale" content="${OG_LOCALE[lang]}">
<meta name="theme-color" content="#1f3a5a">
<link rel="icon" href="${withBase('/assets/favicon.svg')}" type="image/svg+xml">
<link rel="stylesheet" href="${withBase('/assets/styles.css')}?v=${assetVersion}">
<noscript><link rel="stylesheet" href="${withBase('/assets/noscript.css')}?v=${assetVersion}"></noscript>
<script defer src="${withBase('/assets/main.js')}?v=${assetVersion}"></script>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>`;
}

function header(lang, page) {
  const L = t[lang];
  const links = NAV.map((p) => {
    const cur = p === page ? ' aria-current="page"' : '';
    const cls = p === 'contact' ? ' class="nav-cta"' : '';
    return `<li><a href="${pathFor(lang, p)}"${cur}${cls}>${L.nav[p]}</a></li>`;
  }).join('');
  const o = other(lang);
  return `<a class="skip" href="#main">${L.skip}</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="${pathFor(lang, 'home')}">
      <span class="brand-name">${site.name[lang]}</span>
      <span class="brand-firm">${site.firm[lang]}</span>
    </a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" data-open="${L.menu}" data-close="${L.close}">${L.menu}</button>
    <nav id="site-nav" class="site-nav" aria-label="${lang === 'zh' ? '主导航' : 'Main'}">
      <ul>${links}</ul>
      <a class="lang-switch" href="${pathFor(o, page)}" hreflang="${HTML_LANG[o]}" lang="${HTML_LANG[o]}">${t[lang].otherLang}</a>
    </nav>
  </div>
</header>`;
}

function footer(lang) {
  const F = t[lang].footer;
  const C = t[lang].contact;
  return `<footer class="site-footer">
  <div class="wrap">
    <div class="footer-grid">
      <div>
        <p class="footer-name">${site.name[lang]}</p>
        <p><span class="footer-k">${F.firmLabel}</span>${site.firm[lang]}</p>
        <p><span class="footer-k">${F.addressLabel}</span>${site.firmAddress[lang]}</p>
      </div>
      <div>
        <p><span class="footer-k">${C.phoneLabel}</span><a href="${site.phoneHref}">${site.phone}</a></p>
        <p><span class="footer-k">${C.emailLabel}</span><a href="mailto:${site.email}">${site.email}</a></p>
        <p><span class="footer-k">${C.firmPhoneLabel}</span><a href="${site.firmPhoneHref}">${site.firmPhone}</a></p>
      </div>
    </div>
    <div class="footer-legal">
      <p>${F.disclaimer}</p>
      <p>${F.verify}</p>
      <p><a href="${pathFor(lang, 'privacy')}">${F.privacy}</a><span aria-hidden="true"> · </span>© ${site.year} ${F.rights} · ${site.firm[lang]}</p>
    </div>
  </div>
</footer>`;
}

const page = (lang, key, main, opts) =>
  `${head(lang, key, opts)}
<body class="page-${key}">
${header(lang, key)}
<main id="main">
${main}
</main>
${footer(lang)}
</body>
</html>
`;

const ctaBand = (lang) => {
  const H = t[lang].home;
  return `<section class="cta-band">
  <div class="wrap">
    <h2>${H.ctaBandTitle}</h2>
    <p>${H.ctaBandText}</p>
    <a class="btn btn-light" href="${pathFor(lang, 'contact')}">${H.ctaPrimary}</a>
  </div>
</section>`;
};

const pageHead = (title, intro) => `<section class="page-head">
  <div class="wrap">
    <h1>${title}</h1>
    ${intro ? `<p class="lead">${intro}</p>` : ''}
  </div>
</section>`;

const portrait = (lang, cls) =>
  `<img class="${cls}" src="${withBase('/assets/portrait.jpg')}?v=${assetVersion}" width="375" height="563" alt="${esc(t[lang].about.photoAlt)}" decoding="async">`;

// ---------- pages ----------
function home(lang) {
  const H = t[lang].home;
  const P = t[lang].practice;
  const facts = H.facts.map((f) => `<div><dt>${f.k}</dt><dd>${f.v}</dd></div>`).join('');
  const cards = P.areas
    .map(
      (a, i) => `<li><a class="card" href="${pathFor(lang, 'practice')}#${a.id}">
        <span class="card-num">${pad(i + 1)}</span>
        <h3>${a.name}</h3>
        <p>${a.summary}</p>
        <span class="card-more">${H.practiceMore} <span aria-hidden="true">→</span></span>
      </a></li>`
    )
    .join('');
  const steps = H.process.map((s) => `<li><h3>${s.h}</h3><p>${s.p}</p></li>`).join('');
  return page(
    lang,
    'home',
    `<section class="hero">
  <div class="wrap hero-grid">
    <div class="hero-text">
      <p class="kicker">${H.kicker}</p>
      <h1>${H.title}</h1>
      <p class="lead">${H.lead}</p>
      <div class="actions">
        <a class="btn" href="${pathFor(lang, 'contact')}">${H.ctaPrimary}</a>
        <a class="btn btn-ghost" href="${pathFor(lang, 'practice')}">${H.ctaSecondary}</a>
      </div>
    </div>
    <div class="hero-photo">${portrait(lang, 'portrait')}</div>
  </div>
  <div class="wrap"><dl class="facts">${facts}</dl></div>
</section>
<section class="section">
  <div class="wrap">
    <h2>${H.practiceTitle}</h2>
    <p class="section-intro">${H.practiceIntro}</p>
    <ul class="cards">${cards}</ul>
  </div>
</section>
<section class="section section-alt">
  <div class="wrap">
    <h2>${H.processTitle}</h2>
    <p class="section-intro">${H.processIntro}</p>
    <ol class="steps">${steps}</ol>
  </div>
</section>
<section class="section">
  <div class="wrap">
    <aside class="notice" aria-labelledby="home-notice">
      <h2 id="home-notice">${H.noticeTitle}</h2>
      <p>${H.notice}</p>
    </aside>
  </div>
</section>
${ctaBand(lang)}`
  );
}

function practice(lang) {
  const P = t[lang].practice;
  const areas = P.areas
    .map(
      (a, i) => `<article class="area" id="${a.id}">
      <div class="area-head">
        <span class="card-num">${pad(i + 1)}</span>
        <h2>${a.name}</h2>
      </div>
      <p class="area-summary">${a.summary}</p>
      <div class="area-body">
        <div>
          <h3>${P.servicesLabel}</h3>
          <ul class="ticks">${a.services.map((s) => `<li>${s}</li>`).join('')}</ul>
        </div>
        <div>
          <h3>${P.clientsLabel}</h3>
          <p>${a.clients}</p>
        </div>
      </div>
    </article>`
    )
    .join('');
  return page(
    lang,
    'practice',
    `${pageHead(P.title, P.intro)}
<section class="section section-tight">
  <div class="wrap">
    ${areas}
    <p class="fineprint">${P.footnote}</p>
  </div>
</section>
${ctaBand(lang)}`
  );
}

function about(lang) {
  const A = t[lang].about;
  return page(
    lang,
    'about',
    `${pageHead(A.title)}
<section class="section section-tight">
  <div class="wrap about-grid">
    <div class="about-photo">${portrait(lang, 'portrait')}</div>
    <div class="about-text">
      <h2>${A.bioTitle}</h2>
      ${A.bio.map((p) => `<p>${p}</p>`).join('')}
      <div class="about-lists">
        <div>
          <h3>${A.eduTitle}</h3>
          <ul class="plain">${A.edu.map((e) => `<li>${e}</li>`).join('')}</ul>
        </div>
        <div>
          <h3>${A.rolesTitle}</h3>
          <ul class="plain">${A.roles.map((r) => `<li>${r}</li>`).join('')}</ul>
        </div>
      </div>
      <p class="fineprint"><a href="${site.profileUrl}" rel="noopener" target="_blank">${A.profileLink} ↗</a></p>
    </div>
  </div>
</section>
<section class="section section-alt">
  <div class="wrap">
    <h2>${A.valuesTitle}</h2>
    <ul class="values">${A.values.map((v) => `<li><h3>${v.h}</h3><p>${v.p}</p></li>`).join('')}</ul>
  </div>
</section>
<section class="section">
  <div class="wrap">
    <h2>${A.casesTitle}</h2>
    <ul class="cases">${A.cases.map((c) => `<li><span class="tag">${c.tag}</span><p>${c.p}</p></li>`).join('')}</ul>
    <p class="fineprint">${A.casesNote}</p>
  </div>
</section>
${ctaBand(lang)}`
  );
}

function contact(lang) {
  const C = t[lang].contact;
  const F = C.form;
  const req = `<span class="req" aria-hidden="true">*</span><span class="sr-only">(${F.required})</span>`;
  const methods = F.methods
    .map((m, i) => `<label class="radio"><input type="radio" name="method" value="${esc(m)}"${i === 0 ? ' checked' : ''}> ${m}</label>`)
    .join('');
  const areas = F.areas.map((a) => `<option value="${esc(a)}">${a}</option>`).join('');
  return page(
    lang,
    'contact',
    `${pageHead(C.title, C.intro)}
<section class="section section-tight">
  <div class="wrap contact-grid">
    <div>
      <aside class="notice notice-strong" aria-labelledby="contact-notice">
        <h2 id="contact-notice">${C.noticeTitle}</h2>
        <ul>${C.notice.map((n) => `<li>${n}</li>`).join('')}</ul>
      </aside>
      <form class="form" id="contact-form" action="${withBase('/api/contact')}" method="post" novalidate
        data-msg-sending="${esc(F.sending)}" data-msg-success="${esc(F.success)}" data-msg-error="${esc(F.error)}"
        data-msg-invalid="${esc(F.invalid)}" data-mail="${site.email}" data-mail-label="${esc(F.mailFallback)}"
        data-mail-subject="${esc(lang === 'zh' ? '咨询预约留言' : 'Consultation booking request')}">
        <input type="hidden" name="lang" value="${lang}">
        <div class="hp" aria-hidden="true"><label>Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
        <div class="field">
          <label for="f-name">${F.name}${req}</label>
          <input id="f-name" name="name" type="text" required maxlength="50" autocomplete="name" placeholder="${esc(F.namePh)}">
        </div>
        <div class="field">
          <label for="f-contact">${F.contact}${req}</label>
          <input id="f-contact" name="contact" type="text" required maxlength="100" autocomplete="tel" placeholder="${esc(F.contactPh)}">
        </div>
        <fieldset class="field">
          <legend>${F.method}</legend>
          <div class="radios">${methods}</div>
        </fieldset>
        <div class="field">
          <label for="f-area">${F.area}${req}</label>
          <select id="f-area" name="area" required>
            <option value="">${F.areaPh}</option>${areas}
          </select>
        </div>
        <div class="field">
          <label for="f-time">${F.time}</label>
          <input id="f-time" name="time" type="text" maxlength="60" placeholder="${esc(F.timePh)}">
        </div>
        <div class="field">
          <label for="f-message">${F.message}</label>
          <textarea id="f-message" name="message" rows="4" maxlength="500" placeholder="${esc(F.messagePh)}"></textarea>
        </div>
        <div class="field">
          <label class="check"><input type="checkbox" name="consent" value="yes" required> <span>${F.consent.replace('{privacy}', pathFor(lang, 'privacy'))}${req}</span></label>
        </div>
        <button class="btn btn-block" type="submit">${F.submit}</button>
        <div class="form-status" role="status" aria-live="polite"></div>
      </form>
    </div>
    <aside class="direct">
      <h2>${C.directTitle}</h2>
      <dl>
        <dt>${C.phoneLabel}</dt><dd><a href="${site.phoneHref}">${site.phone}</a></dd>
        <dt>${C.emailLabel}</dt><dd><a href="mailto:${site.email}">${site.email}</a></dd>
        <dt>${C.firmPhoneLabel}</dt><dd><a href="${site.firmPhoneHref}">${site.firmPhone}</a></dd>
        <dt>${C.addressLabel}</dt><dd>${site.firm[lang]}<br>${site.firmAddress[lang]}</dd>
      </dl>
      <p class="fineprint">${C.hours}</p>
    </aside>
  </div>
</section>`
  );
}

function privacy(lang) {
  const P = t[lang].privacy;
  return page(
    lang,
    'privacy',
    `${pageHead(P.title)}
<section class="section section-tight">
  <div class="wrap prose">
    ${P.sections.map((s) => `<h2>${s.h}</h2>${s.p.map((p) => `<p>${p}</p>`).join('')}`).join('')}
    <p class="fineprint">${P.updated}</p>
  </div>
</section>`
  );
}

function notFound() {
  const z = t.zh.notFound;
  const e = t.en.notFound;
  return `${head('zh', 'home', { noindex: true }).replace(/<title>.*<\/title>/, `<title>${t.zh.titles.notFound} / ${t.en.titles.notFound}</title>`)}
<body class="page-404">
${header('zh', 'home')}
<main id="main">
<section class="page-head">
  <div class="wrap">
    <h1>${z.title}</h1>
    <p class="lead">${z.text}</p>
    <p><a class="btn" href="${pathFor('zh', 'home')}">${z.back}</a></p>
    <h2 lang="en">${e.title}</h2>
    <p class="lead" lang="en">${e.text}</p>
    <p lang="en"><a class="btn btn-ghost" href="${pathFor('en', 'home')}">${e.back}</a></p>
  </div>
</section>
</main>
${footer('zh')}
</body>
</html>
`;
}

function admin() {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>留言管理 / Messages</title>
<link rel="icon" href="${withBase('/assets/favicon.svg')}" type="image/svg+xml">
<link rel="stylesheet" href="${withBase('/assets/styles.css')}?v=${assetVersion}">
<script defer src="${withBase('/assets/admin.js')}?v=${assetVersion}"></script>
</head>
<body class="page-admin">
<main id="main" class="section">
  <div class="wrap">
    <h1>留言管理 <small>Messages</small></h1>
    <p class="fineprint">仅供律师本人使用。留言保存 180 天后自动删除。/ For the lawyer only. Messages auto-expire after 180 days.</p>
    <form id="admin-form" class="form admin-form">
      <div class="field">
        <label for="a-token">访问令牌 / Access token</label>
        <input id="a-token" type="password" autocomplete="current-password" required>
      </div>
      <button class="btn" type="submit">载入 / Load</button>
    </form>
    <div id="admin-status" class="form-status" role="status"></div>
    <div id="admin-list"></div>
  </div>
</main>
</body>
</html>
`;
}

// ---------- write ----------
async function out(urlPath, html) {
  const rel = urlPath.replace(/^\/+/, '');
  const file = join(DIST, rel.endsWith('/') || rel === '' ? `${rel}index.html` : rel);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html.replace(/\n\s*\n/g, '\n'), 'utf8');
}

await rm(DIST, { recursive: true, force: true });
await buildAssets();
const builders = { home, practice, about, contact, privacy };
for (const lang of LANGS) for (const [key, fn] of Object.entries(builders)) await out(routeFor(lang, key), fn(lang));
await out('404.html', notFound());
await out('/admin/', admin());

const urls = LANGS.flatMap((lang) => Object.keys(builders).map((k) => SITE_URL + pathFor(lang, k)));
await writeFile(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u}</loc></url>`)
    .join('\n')}\n</urlset>\n`
);
await writeFile(join(DIST, 'robots.txt'), (await readFile(join(DIST, 'robots.txt'), 'utf8')) + `Sitemap: ${SITE_URL}${withBase('/sitemap.xml')}\n`);
console.log(`Built ${urls.length} pages + 404 + admin → dist/  (SITE_URL=${SITE_URL})`);
