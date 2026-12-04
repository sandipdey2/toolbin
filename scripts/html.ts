/** Build-time HTML generation: pre-rendered home + one static page per tool (good for SEO) + sitemap/robots. */
import { BRAND, FEATURES, MONETIZATION, hrefPath, absUrl } from '../src/config';
import { CATEGORIES, TOOLS, categoryById, toolsInCategory, toolUrl, toolPath, type ToolMeta, type CategoryId } from '../src/catalog';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const LOGO_SVG = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5 12 4l9 4.5v7L12 20l-9-4.5z"/><path d="M3 8.5 12 13l9-4.5M12 13v7"/></svg>`;
const SEARCH_ICON = `<svg class="search-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`;

function searchBox(id: string, hero = false) {
  return `<div class="search${hero ? ' search-hero' : ''}" data-search role="search">
    ${SEARCH_ICON}
    <input id="${id}" type="search" placeholder="Search ${TOOLS.length} tools…  (press /)" autocomplete="off" aria-label="Search tools" aria-expanded="false" aria-controls="${id}-results" role="combobox">
    <ul class="search-results" id="${id}-results" data-search-results role="listbox" hidden></ul>
  </div>`;
}

function header() {
  return `<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header">
  <div class="container header-inner">
    <a class="logo" href="${hrefPath("/")}" aria-label="${esc(BRAND.name)} home"><span class="logo-mark">${LOGO_SVG}</span>${esc(BRAND.name)}</a>
    <button class="icon-btn nav-toggle" data-nav-toggle aria-expanded="false" aria-controls="main-nav" aria-label="Menu">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
    </button>
    <nav class="main-nav" id="main-nav" aria-label="Main">
      <a href="${hrefPath("/#tools")}">All tools</a>
      <a href="${hrefPath("/#categories")}">Categories</a>
      <a href="${hrefPath("/#privacy")}">Privacy</a>
    </nav>
    <div class="header-spacer"></div>
    ${searchBox('header-search')}
    <button class="icon-btn" data-theme-toggle aria-label="Switch to dark mode" aria-pressed="false" title="Toggle theme">
      <svg class="sun" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
      <svg class="moon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
    </button>
  </div>
</header>`;
}

function footer() {
  return `<footer class="site-footer">
  <div class="container footer-grid">
    <div><strong>${esc(BRAND.name)}</strong> · ${TOOLS.length} free tools that run in your browser. No uploads, no account.</div>
    <div class="footer-links">
      <a href="${hrefPath("/#tools")}">All tools</a>
      <a href="${hrefPath("/#privacy")}">Privacy</a>
      <a href="${hrefPath("/sitemap.xml")}">Sitemap</a>
    </div>
  </div>
</footer>`;
}

function adSlot(kind: 'banner' | 'side') {
  if (!FEATURES.showAdSlots) return '';
  return `<aside class="ad-slot ${kind}" aria-label="${esc(MONETIZATION.adSlotLabel)} (placeholder)" data-placeholder="ad">
    <div><div class="ad-label">${esc(MONETIZATION.adSlotLabel)}</div><div class="small">Ad slot placeholder · no ad network connected</div></div>
  </aside>`;
}

const AFFILIATE_COPY: Record<CategoryId, { title: string; text: string }> = {
  images: { title: 'Go further with images', text: 'Photo editors and stock libraries could be recommended here.' },
  pdf: { title: 'Need advanced PDF features?', text: 'Desktop PDF editors and e-signature services could be recommended here.' },
  data: { title: 'Working with bigger data?', text: 'Spreadsheet and database tools could be recommended here.' },
  developer: { title: 'For developers', text: 'Hosting, API and developer tools could be recommended here.' },
  text: { title: 'Writing more?', text: 'Writing and grammar tools could be recommended here.' },
  design: { title: 'Design resources', text: 'Design apps and asset libraries could be recommended here.' },
  utilities: { title: 'Handy extras', text: 'Productivity apps could be recommended here.' },
  security: { title: 'Keep passwords safe', text: 'Password managers could be recommended here.' },
};

function affiliateBox(cat: CategoryId) {
  if (!FEATURES.showAffiliateBox) return '';
  const c = AFFILIATE_COPY[cat];
  return `<aside class="affiliate-box" data-placeholder="affiliate" aria-label="Recommendations (placeholder)">
    <div class="tag">Recommended · placeholder</div>
    <h3>${esc(c.title)}</h3>
    <p class="small muted">${esc(c.text)}</p>
    <p class="small muted">${esc(MONETIZATION.affiliateDisclosure)}</p>
  </aside>`;
}

interface PageOpts { title: string; description: string; path: string; body: string; page: 'home' | 'tool' | 'other'; jsonLd?: object }

export function layout(o: PageOpts) {
  const canonical = absUrl(o.path);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(o.title)}</title>
  <meta name="description" content="${esc(o.description)}">
  <link rel="canonical" href="${esc(canonical)}">
  <meta property="og:title" content="${esc(o.title)}">
  <meta property="og:description" content="${esc(o.description)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:site_name" content="${esc(BRAND.name)}">
  <meta name="twitter:card" content="summary">
  <meta name="theme-color" content="#5b4bff">
  <link rel="icon" href="${hrefPath("/favicon.svg")}" type="image/svg+xml">
  <script>
    (function(){try{var t=localStorage.getItem('theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=t;}catch(e){}})();
  </script>
  ${o.jsonLd ? `<script type="application/ld+json">${JSON.stringify(o.jsonLd)}</script>` : ''}
  <script type="module" src="/src/main.ts"></script>
</head>
<body data-page="${o.page}">
${header()}
<main id="main">
${o.body}
</main>
${footer()}
</body>
</html>
`;
}

function toolCard(t: ToolMeta) {
  const c = categoryById(t.category);
  return `<a class="tool-card" href="${toolUrl(t.slug)}" style="--hue:${c.hue}"><span class="tool-cat">${esc(c.name)}</span><strong>${esc(t.name)}</strong><span class="desc">${esc(t.summary)}</span></a>`;
}

export function homePage() {
  const popular = TOOLS.filter((t) => t.popular);
  const body = `
<section class="hero">
  <div class="container">
    <span class="eyebrow">🔒 Private by design · runs on your device</span>
    <h1>Every small tool you need, <span>in one box</span>.</h1>
    <p class="lead">${esc(BRAND.tagline)}. ${TOOLS.length} free tools for images, PDFs, data, text and code. No uploads, no sign-up.</p>
    <div class="any-drop" data-any-drop role="button" tabindex="0" aria-label="Drop any file to see matching tools">
      <div class="drop-icon"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4"/><path d="m7.5 8.5 4.5-4.5 4.5 4.5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg></div>
      <strong>Drop any file here</strong>
      <span class="muted">We'll detect the type and suggest tools that can handle it · or click to choose</span>
      <input type="file" multiple class="sr-only" tabindex="-1" aria-hidden="true">
    </div>
    <div class="detect-panel" data-detect-panel aria-live="polite" hidden></div>
    ${searchBox('hero-search', true)}
  </div>
</section>

<section class="section" id="categories">
  <div class="container">
    <div class="section-head"><h2>Browse by category</h2></div>
    <div class="cat-grid">
      ${CATEGORIES.map((c) => `<a class="cat-card" href="${hrefPath(`/#cat-${c.id}`)}" style="--hue:${c.hue}"><span class="cat-icon">${c.icon}</span><strong>${esc(c.name)}</strong><span class="muted small">${esc(c.blurb)}</span><span class="count">${toolsInCategory(c.id).length} tools</span></a>`).join('\n      ')}
    </div>
  </div>
</section>

<section class="section" id="popular">
  <div class="container">
    <div class="section-head"><h2>Most used</h2></div>
    <div class="tool-grid">
      ${popular.map(toolCard).join('\n      ')}
    </div>
  </div>
</section>

${FEATURES.showAdSlots ? `<div class="container">${adSlot('banner')}</div>` : ''}

<section class="section" id="tools">
  <div class="container">
    <div class="section-head"><h2>All tools</h2><span class="muted">${TOOLS.length} tools</span></div>
    ${CATEGORIES.map((c) => `<div class="category-block" id="cat-${c.id}" style="--hue:${c.hue}">
      <h2><span class="cat-icon">${c.icon}</span>${esc(c.name)}</h2>
      <div class="tool-grid">${toolsInCategory(c.id).map(toolCard).join('')}</div>
    </div>`).join('\n    ')}
  </div>
</section>

<section class="section" id="privacy">
  <div class="container">
    <div class="section-head"><h2>Your files stay yours</h2></div>
    <div class="privacy">
      <div class="privacy-card"><div class="pi" aria-hidden="true">🚫☁️</div><h3>No uploads</h3><p class="muted">Every tool runs in your browser. Files are processed on your device and never sent to a server.</p></div>
      <div class="privacy-card"><div class="pi" aria-hidden="true">🙅</div><h3>No account</h3><p class="muted">Open a tool and start. No sign-up, no email, no tracking of your content.</p></div>
      <div class="privacy-card"><div class="pi" aria-hidden="true">📴</div><h3>Works offline</h3><p class="muted">After a page loads once, it is cached so you can use it again without a connection.</p></div>
      <div class="privacy-card"><div class="pi" aria-hidden="true">💸</div><h3>Free</h3><p class="muted">All launch tools are free to use, as often as you like.</p></div>
    </div>
  </div>
</section>`;
  return layout({
    title: `${BRAND.name} — Free private online tools for images, PDF, data & text`,
    description: BRAND.description,
    path: '/',
    body,
    page: 'home',
    jsonLd: { '@context': 'https://schema.org', '@type': 'WebSite', name: BRAND.name, url: absUrl('/') },
  });
}

export function toolPage(t: ToolMeta) {
  const c = categoryById(t.category);
  const related = toolsInCategory(t.category).filter((x) => x.slug !== t.slug);
  const others = TOOLS.filter((x) => x.popular && x.category !== t.category).slice(0, 4);
  const faq = [
    { q: `Is the ${t.name} tool free?`, a: `Yes. All ${BRAND.name} tools are free to use.` },
    { q: 'Are my files uploaded?', a: 'No. The tool runs entirely in your browser, so your files and text stay on your device.' },
  ];
  const body = `
<div class="container">
  <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="${hrefPath("/")}">Home</a><span aria-hidden="true">/</span><a href="${hrefPath(`/#cat-${c.id}`)}">${esc(c.name)}</a><span aria-hidden="true">/</span><span aria-current="page">${esc(t.name)}</span></nav>
  <div class="tool-header" style="--hue:${c.hue}">
    <span class="eyebrow">${esc(c.name)}</span>
    <h1>${esc(t.name)}</h1>
    <p class="lead">${esc(t.description)}</p>
  </div>
  <div class="tool-layout">
    <div>
      <section class="tool-panel" aria-label="${esc(t.name)} tool">
        <div data-tool="${t.slug}"><p class="tool-loading">Loading tool…</p></div>
      </section>
      <section class="howto" aria-labelledby="howto-title">
        <h2 id="howto-title">How to use ${esc(t.name)}</h2>
        <ol>${t.howTo.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
        <div class="faq">
          ${faq.map((f) => `<details><summary>${esc(f.q)}</summary><p class="muted">${esc(f.a)}</p></details>`).join('')}
        </div>
      </section>
      ${adSlot('banner')}
    </div>
    <aside class="side" aria-label="Related">
      ${affiliateBox(t.category)}
      ${related.length ? `<div class="side-card"><h3 style="margin-top:0">More ${esc(c.name)} tools</h3><ul>${related.map((x) => `<li><a href="${toolUrl(x.slug)}">${esc(x.name)}</a></li>`).join('')}</ul></div>` : ''}
      <div class="side-card"><h3 style="margin-top:0">Popular tools</h3><ul>${others.map((x) => `<li><a href="${toolUrl(x.slug)}">${esc(x.name)}</a></li>`).join('')}</ul></div>
      ${adSlot('side')}
    </aside>
  </div>
</div>`;
  return layout({
    title: `${t.name} — Free & Private | ${BRAND.name}`,
    description: t.description,
    path: toolPath(t.slug),
    body,
    page: 'tool',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: `${t.name} — ${BRAND.name}`,
      description: t.description,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any (web browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      url: absUrl(toolPath(t.slug)),
    },
  });
}

export function notFoundPage() {
  return layout({
    title: `Page not found | ${BRAND.name}`,
    description: 'The page you were looking for does not exist.',
    path: '/404.html',
    page: 'other',
    body: `<div class="container section" style="text-align:center"><h1>Page not found</h1><p class="lead">That page doesn't exist. <a href="${hrefPath("/")}">Go back to all tools</a>.</p></div>`,
  });
}

export function sitemap() {
  const today = new Date().toISOString().slice(0, 10);
  const urls = ['/', ...TOOLS.map((t) => toolPath(t.slug))];
  const rows = urls.map((u) => `  <url><loc>${absUrl(u)}</loc><lastmod>${today}</lastmod></url>`).join('\n');
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', rows, '</urlset>', ''].join('\n');
}

export function robots() {
  return `User-agent: *
Allow: /

Sitemap: ${absUrl("/sitemap.xml")}
`;
}
