// Builds the static site into dist/. No dependencies: `node build.mjs`.
//   --strict   fail when legally required details are missing (used by the deploy)
//   SITE_URL   overrides siteUrl; the deploy passes the real GitHub Pages address
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PRESETS, convexHull, entropy, toAttr } from './src/assets/line.js';

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, 'src');
const dist = join(root, 'dist');
const strict = process.argv.includes('--strict');
const config = JSON.parse(readFileSync(join(root, 'site.config.json'), 'utf8'));

const siteUrl = (process.env.SITE_URL || config.siteUrl)
  .replace(/\/+$/, '')
  .replace(/^http:\/\/(?!localhost|127\.)/, 'https://');
const basePath = new URL(siteUrl).pathname.replace(/\/$/, '');

const LANGS = ['en', 'de'];
const SLUGS = {
  home: { en: '', de: 'de/' },
  technique: { en: 'climbing-technique-video-analysis/', de: 'de/klettertechnik-videoanalyse/' },
  metrics: { en: 'climbing-metrics/', de: 'de/klettermetriken/' },
  about: { en: 'about/', de: 'de/ueber-ascentai/' },
  contact: { en: 'contact/', de: 'de/kontakt/' },
  legal: { en: 'legal-notice/', de: 'de/impressum/' },
  privacy: { en: 'privacy/', de: 'de/datenschutz/' },
};
const T = {
  en: {
    locale: 'en_GB', skip: 'Skip to content', nav: 'Main', footerNav: 'Footer', other: 'Deutsch', cta: 'Get the app',
    technique: 'Technique', metrics: 'Metrics', about: 'About', contact: 'Contact',
    legal: 'Legal notice (Impressum)', privacy: 'Privacy', home: 'Home',
    tagline: 'Climbing video analysis for Android.',
    trademark: 'Google Play is a trademark of Google LLC.',
    updated: 'Updated', by: 'by',
    ogAlt: 'AscentAI on a phone: two climbing attempts side by side with body tracking',
    widget: {
      label: 'Climbing wall with a drawn path', value: 'Geometric entropy', direct: 'Direct line', detour: 'With detours',
      hint: 'Or draw your own line on the wall.', legend: 'Dashed: the outline around your path.',
    },
  },
  de: {
    locale: 'de_DE', skip: 'Zum Inhalt springen', nav: 'Hauptnavigation', footerNav: 'Fußzeile', other: 'English', cta: 'App holen',
    technique: 'Technik', metrics: 'Metriken', about: 'Über', contact: 'Kontakt',
    legal: 'Impressum', privacy: 'Datenschutz', home: 'Startseite',
    tagline: 'Videoanalyse fürs Klettern, für Android.',
    trademark: 'Google Play ist eine Marke von Google LLC.',
    updated: 'Aktualisiert am', by: 'von',
    ogAlt: 'AscentAI auf dem Smartphone: zwei Kletterversuche nebeneinander mit Körpererkennung',
    widget: {
      label: 'Kletterwand mit gezeichnetem Weg', value: 'Geometrische Entropie', direct: 'Direkte Linie', detour: 'Mit Umwegen',
      hint: 'Oder zeichne deine eigene Linie auf die Wand.', legend: 'Gestrichelt: der Umriss um deinen Weg.',
    },
  },
};

const REQUIRED_LEGAL = ['name', 'street', 'postalCode', 'city', 'country', 'email'];
const legalText = (key, lang) => (config.legal[key]?.[lang] ?? config.legal[key] ?? '').trim();
const missing = REQUIRED_LEGAL.filter((key) => LANGS.some((lang) => !legalText(key, lang)));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const path = (key, lang) => `${basePath}/${SLUGS[key][lang]}`;
const abs = (key, lang) => `${siteUrl}/${SLUGS[key][lang]}`;
const asset = (file) => `${basePath}/assets/${file}`;

// The referrer makes installs show up per button in Play Console > Acquisition,
// without any tracking on this website.
function playUrl(lang, placement) {
  const referrer = new URLSearchParams({ utm_source: 'website', utm_medium: placement, utm_campaign: `site_${lang}` });
  const params = new URLSearchParams({ id: config.playPackage, hl: lang, referrer: referrer.toString() });
  return `https://play.google.com/store/apps/details?${params}`;
}

function legalValue(key, lang) {
  const value = legalText(key, lang);
  if (value) return esc(value);
  return REQUIRED_LEGAL.includes(key) ? `<mark class="todo">[${key}: site.config.json]</mark>` : '';
}

function legalBlock(lang) {
  const l = config.legal;
  const v = (key) => legalValue(key, lang);
  return [
    l.businessName && v('businessName'), v('name'), v('street'), `${v('postalCode')} ${v('city')}`, v('country'),
  ].filter(Boolean).join('<br>\n');
}

function contactBlock(lang) {
  const { email, phone } = config.legal;
  const rows = [`${lang === 'de' ? 'E-Mail' : 'Email'}: ${emailLink()}`];
  if (phone) rows.push(`${lang === 'de' ? 'Telefon' : 'Phone'}: <a href="tel:${esc(phone.replace(/[^+\d]/g, ''))}">${esc(phone)}</a>`);
  return rows.join('<br>\n');
}

const emailLink = (subject = '', label = '') => {
  const { email } = config.legal;
  if (!email) return legalValue('email');
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : '';
  return `<a href="mailto:${esc(email)}${query}">${label || esc(email)}</a>`;
};

function vatBlock(lang) {
  if (!config.legal.vatId) return '';
  return lang === 'de'
    ? `<h2>Umsatzsteuer-ID</h2>\n<p>Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG: ${legalValue('vatId')}</p>`
    : `<h2>VAT ID</h2>\n<p>VAT identification number under § 27a of the German VAT Act: ${legalValue('vatId')}</p>`;
}

const HOLDS = [
  [204, 66, 30, 17, 8, 'k'], [96, 96, 22, 14, -20, 'y'], [318, 110, 26, 15, 24, 'b'], [250, 158, 17, 12, -10, 'y'],
  [146, 176, 27, 16, 14, 'k'], [340, 214, 18, 13, 0, 'y'], [70, 232, 24, 15, -28, 'b'], [226, 248, 28, 17, 6, 'b'],
  [146, 296, 18, 12, 20, 'y'], [300, 316, 27, 16, -14, 'k'], [92, 356, 26, 16, 10, 'k'], [212, 366, 20, 13, -8, 'y'],
  [334, 398, 23, 14, 18, 'b'], [148, 436, 25, 15, -6, 'b'], [262, 446, 22, 13, 12, 'k'],
];

function lineWidget(lang) {
  const t = T[lang].widget;
  const p = PRESETS.detour;
  const value = entropy(p).toFixed(2).replace('.', lang === 'de' ? ',' : '.');
  const holds = HOLDS.map(([x, y, rx, ry, r, c]) =>
    `<ellipse class="hold-${c}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${r} ${x} ${y})"/>`).join('');
  return `<div class="line-widget" data-line-widget>
<svg viewBox="0 0 400 480" role="img" aria-label="${esc(t.label)}">
<g aria-hidden="true">${holds}</g>
<polygon data-hull class="hull" points="${toAttr(convexHull(p))}"/>
<polyline data-line class="trace" points="${toAttr(p)}"/>
<circle data-start class="trace-start" cx="${p[0][0]}" cy="${p[0][1]}" r="7"/>
</svg>
<div class="line-widget-panel">
<p class="readout"><span>${t.value}</span> <output data-value>${value}</output></p>
<div class="live-only presets"><button type="button" data-preset="direct" aria-pressed="false">${t.direct}</button><button type="button" data-preset="detour" aria-pressed="true">${t.detour}</button></div>
<p class="small"><span class="live-only">${t.hint} </span>${t.legend}</p>
</div>
</div>`;
}

function fill(html, lang) {
  return html.replace(/\{\{([\w-]+)(?::([^}]*))?\}\}/g, (all, name, arg = '') => {
    switch (name) {
      case 'url': if (SLUGS[arg]) return path(arg, lang); break;
      case 'asset': return asset(arg);
      case 'play': return esc(playUrl(lang, arg));
      case 'legal': return legalValue(arg, lang);
      case 'app-privacy': return esc(config.appPrivacyUrl);
      case 'address': return legalBlock(lang);
      case 'contact': return contactBlock(lang);
      case 'vat': return vatBlock(lang);
      case 'email': return emailLink(...arg.split('|'));
      case 'widget': return lineWidget(lang);
    }
    throw new Error(`Unknown placeholder ${all}`);
  });
}

function structuredData(page, lang) {
  const id = (name) => `${siteUrl}/#${name}`;
  const developer = { '@type': 'Person', '@id': id('developer'), name: config.legal.name, url: abs('about', 'en') };
  const graph = [];
  if (page.key === 'home') {
    graph.push(
      { '@type': 'WebSite', '@id': id('website'), name: 'AscentAI', url: abs('home', 'en'), inLanguage: LANGS, publisher: { '@id': id('developer') } },
      developer,
      {
        '@type': 'MobileApplication', '@id': id('app'), name: 'AscentAI', url: abs('home', lang),
        description: page.description, operatingSystem: 'Android 10 or later', applicationCategory: 'SportsApplication',
        image: `${siteUrl}/assets/img/og.jpg`, screenshot: `${siteUrl}/assets/img/split-screen.webp`,
        installUrl: `https://play.google.com/store/apps/details?id=${config.playPackage}`,
        author: { '@id': id('developer') },
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
      },
    );
  } else {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'AscentAI', item: abs('home', lang) },
        { '@type': 'ListItem', position: 2, name: page.h1, item: abs(page.key, lang) },
      ],
    });
  }
  if (page.article) {
    graph.push({
      '@type': 'Article', headline: page.h1, description: page.description, inLanguage: lang,
      datePublished: page.published, dateModified: page.modified, mainEntityOfPage: abs(page.key, lang),
      image: `${siteUrl}/assets/img/og.jpg`, author: developer, publisher: { '@id': id('developer') },
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

function layout(page, lang, body) {
  const t = T[lang];
  const other = lang === 'en' ? 'de' : 'en';
  const url = abs(page.key, lang);
  const navLink = (key) => `<a href="${path(key, lang)}"${key === page.key ? ' aria-current="page"' : ''}>${t[key]}</a>`;
  const verification = [
    config.googleSiteVerification && `<meta name="google-site-verification" content="${esc(config.googleSiteVerification)}">`,
    config.bingSiteVerification && `<meta name="msvalidate.01" content="${esc(config.bingSiteVerification)}">`,
  ].filter(Boolean).join('\n');
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${url}">
${LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${abs(page.key, l)}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${abs(page.key, 'en')}">
<meta property="og:type" content="${page.article ? 'article' : 'website'}">
<meta property="og:site_name" content="AscentAI">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${siteUrl}/assets/img/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(t.ogAlt)}">
<meta property="og:locale" content="${t.locale}">
<meta property="og:locale:alternate" content="${T[other].locale}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
${verification}
<link rel="preload" href="${asset('fonts/archivo-latin.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${asset('styles.css')}">
<link rel="icon" href="${basePath}/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="${basePath}/favicon-32x32.png">
<link rel="apple-touch-icon" href="${basePath}/apple-touch-icon.png">
<link rel="mask-icon" href="${basePath}/safari-pinned-tab.svg" color="#d21a4c">
<link rel="manifest" href="${basePath}/site.webmanifest">
<script type="application/ld+json">${structuredData(page, lang)}</script>
</head>
<body class="page-${page.key}">
<a class="skip" href="#content">${t.skip}</a>
<header class="site-header">
<a class="brand" href="${path('home', lang)}"${page.key === 'home' ? ' aria-current="page"' : ''}><img src="${asset('img/logo.webp')}" width="44" height="36" alt=""> AscentAI</a>
<nav aria-label="${t.nav}">
${['technique', 'metrics', 'about', 'contact'].map(navLink).join('\n')}
<a href="${path(page.key, other)}" hreflang="${other}" lang="${other}">${t.other}</a>
</nav>
<a class="button button-small" href="${esc(playUrl(lang, 'header'))}">${t.cta}</a>
</header>
<main id="content">
${body}
</main>
<footer class="site-footer">
<p><strong>AscentAI</strong><br>${t.tagline}</p>
<nav aria-label="${t.footerNav}">
${['technique', 'metrics', 'about', 'contact', 'legal', 'privacy'].map(navLink).join('\n')}
</nav>
<p class="small">© ${new Date().getUTCFullYear()} ${esc(config.legal.name)}. ${t.trademark}</p>
</footer>
${body.includes('data-line-widget') ? `<script type="module" src="${asset('line.js')}"></script>\n` : ''}</body>
</html>
`.replace(/\n{2,}/g, '\n');
}

function loadPage(key, lang) {
  const file = join(src, 'pages', lang, `${key}.html`);
  const [, meta, body] = readFileSync(file, 'utf8').match(/^<!--(\{[\s\S]*?\})-->\n([\s\S]*)$/) ?? [];
  if (!meta) throw new Error(`${file}: missing front matter`);
  return { key, ...JSON.parse(meta), body };
}

function articleMeta(page, lang) {
  const date = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'de-DE', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(page.modified));
  return `<p class="small byline">${T[lang].updated} <time datetime="${page.modified}">${date}</time> ${T[lang].by} ${esc(config.legal.name)}</p>`;
}

function write(file, content) {
  const target = join(dist, file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}

// ---------------------------------------------------------------- build
if (missing.length) {
  const text = `Missing in site.config.json > legal: ${missing.join(', ')}. The Impressum is legally required to contain them.`;
  if (strict) {
    console.error(`::error file=site.config.json::${text}`);
    process.exit(1);
  }
  console.warn(`WARNING: ${text}\nPages show highlighted gaps, and the deploy will refuse to publish until they are filled in.`);
}

rmSync(dist, { recursive: true, force: true });
cpSync(join(src, 'static'), dist, { recursive: true });
cpSync(join(src, 'assets'), join(dist, 'assets'), { recursive: true });

const urls = [];
const outputs = [];
for (const key of Object.keys(SLUGS)) {
  const pages = Object.fromEntries(LANGS.map((lang) => [lang, loadPage(key, lang)]));
  for (const lang of LANGS) {
    const page = pages[lang];
    const body = fill(page.body.replace('{{byline}}', () => articleMeta(page, lang)), lang);
    const file = `${SLUGS[key][lang]}index.html`;
    const html = layout(page, lang, body);
    write(file, html);
    outputs.push([file, html]);
    urls.push(`<url>\n<loc>${abs(key, lang)}</loc>\n<lastmod>${page.modified}</lastmod>\n${LANGS
      .map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${abs(key, l)}"/>`).join('\n')}\n<xhtml:link rel="alternate" hreflang="x-default" href="${abs(key, 'en')}"/>\n</url>`);
  }
}

const notFound = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page not found | AscentAI</title>
<meta name="robots" content="noindex">
<link rel="stylesheet" href="${asset('styles.css')}">
<link rel="icon" href="${basePath}/favicon.ico" sizes="any">
</head>
<body>
<main class="not-found">
<img src="${asset('img/logo.webp')}" width="160" height="130" alt="">
<h1>This page doesn’t exist</h1>
<p><a href="${path('home', 'en')}">Go to the AscentAI home page</a></p>
<p lang="de">Diese Seite gibt es nicht. <a href="${path('home', 'de')}">Zur Startseite</a></p>
</main>
</body>
</html>
`;
write('404.html', notFound);
outputs.push(['404.html', notFound]);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`);
write('site.webmanifest', `${JSON.stringify({
  name: 'AscentAI', short_name: 'AscentAI', start_url: `${basePath}/`, display: 'browser',
  background_color: '#ffffff', theme_color: '#ffffff',
  icons: [192, 512].map((s) => ({ src: `${basePath}/android-chrome-${s}x${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })),
}, null, 2)}\n`);

// Every internal link and asset must point at a file we just built.
const broken = [];
for (const [file, html] of outputs) {
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const refs = [...html.matchAll(/\s(?:href|src|poster)="([^"]+)"/g)].map((m) => m[1]);
  for (const m of html.matchAll(/\ssrcset="([^"]+)"/g)) refs.push(...m[1].split(',').map((s) => s.trim().split(/\s+/)[0]));
  for (const ref of refs) {
    if (ref.startsWith('#')) {
      if (!ids.has(ref.slice(1))) broken.push(`${file} -> ${ref}`);
    } else if (ref.startsWith('/') || ref.startsWith(`${siteUrl}/`)) {
      const local = decodeURI(ref.replace(siteUrl, basePath).slice(basePath.length + 1).split('#')[0]);
      if (!existsSync(join(dist, local.endsWith('/') || !local ? `${local}index.html` : local))) broken.push(`${file} -> ${ref}`);
    }
  }
}
if (broken.length) {
  console.error(`Broken internal links:\n  ${broken.join('\n  ')}`);
  process.exit(1);
}
console.log(`Built ${outputs.length} pages for ${siteUrl}/`);
