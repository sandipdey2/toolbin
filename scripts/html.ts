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
      <a href="${hrefPath("/categories/")}">Categories</a>
      <a href="${hrefPath("/privacy/")}">Privacy</a>
      <a href="${hrefPath("/terms/")}">Terms</a>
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
      <a href="${hrefPath("/categories/")}">Categories</a>
      <a href="${hrefPath("/privacy/")}">Privacy</a>
      <a href="${hrefPath("/terms/")}">Terms</a>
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
  video: { title: 'Working with video?', text: 'Video editors and stock footage libraries could be recommended here.' },
  calculators: { title: 'Planning bigger numbers?', text: 'Accounting and finance apps could be recommended here.' },
  seo: { title: 'Growing a site?', text: 'Analytics and SEO platforms could be recommended here.' },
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

interface PageOpts { title: string; description: string; path: string; body: string; page: 'home' | 'tool' | 'category' | 'legal' | 'other'; jsonLd?: object | object[]; keywords?: string }


function consentBanner() {
  if (!FEATURES.showAdSlots && !FEATURES.showAffiliateBox && !MONETIZATION.adsenseClient) return '';
  return `<div class="consent-banner" data-consent-banner hidden>
  <div class="container consent-inner">
    <p>Optional ad and partner placeholders on ${esc(BRAND.name)} are off until you choose. Your files and text never leave this device. No live ad network is connected unless you accept and a publisher ID is configured later.</p>
    <div class="btn-row">
      <button type="button" class="btn btn-primary" data-consent-choice="all">Accept recommended</button>
      <button type="button" class="btn" data-consent-choice="none">Essential only</button>
    </div>
  </div>
</div>`;
}

export function layout(o: PageOpts) {
  const canonical = absUrl(o.path);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(o.title)}</title>
  <meta name="description" content="${esc(o.description)}">
  ${o.keywords ? `<meta name="keywords" content="${esc(o.keywords)}">` : ''}
  <meta name="robots" content="index,follow">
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
    (function(){try{var t=localStorage.getItem('theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=t;}catch(e){}
    try{var k=${JSON.stringify(MONETIZATION.consentStorageKey)};var c=${FEATURES.requireConsent ? 'localStorage.getItem(k)' : '"all"'};if(c==='all'||c==='none')document.documentElement.dataset.consent=c;}catch(e){}})();
  </script>
  ${o.jsonLd ? `<script type="application/ld+json">${JSON.stringify(Array.isArray(o.jsonLd) ? { '@context': 'https://schema.org', '@graph': o.jsonLd } : o.jsonLd)}</script>` : ''}
  <script type="module" src="/src/main.ts"></script>
</head>
<body data-page="${o.page}">
${header()}
<main id="main">
${o.body}
</main>
${footer()}
${consentBanner()}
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
      ${CATEGORIES.map((c) => `<a class="cat-card" href="${hrefPath(`/categories/${c.id}/`)}" style="--hue:${c.hue}"><span class="cat-icon">${c.icon}</span><strong>${esc(c.name)}</strong><span class="muted small">${esc(c.blurb)}</span><span class="count">${toolsInCategory(c.id).length} tools</span></a>`).join('\n      ')}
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
      <div class="privacy-card"><div class="pi" aria-hidden="true">💸</div><h3>Free</h3><p class="muted">All tools are free to use, as often as you like.</p></div>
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
  const relatedAll = toolsInCategory(t.category).filter((x) => x.slug !== t.slug);
  const related = relatedAll.slice(0, 8);
  const others = TOOLS.filter((x) => x.popular && x.category !== t.category).slice(0, 4);
  const catHref = hrefPath(`/categories/${c.id}/`);
  const faq = [
    { q: `Is the ${t.name} tool free?`, a: `Yes. All ${BRAND.name} tools are free to use.` },
    { q: 'Are my files uploaded?', a: 'No. The tool runs entirely in your browser, so your files and text stay on your device.' },
    { q: `What does ${t.name} do?`, a: t.description },
  ];
  const body = `
<div class="container">
  <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="${hrefPath("/")}">Home</a><span aria-hidden="true">/</span><a href="${hrefPath(`/categories/${c.id}/`)}">${esc(c.name)}</a><span aria-hidden="true">/</span><span aria-current="page">${esc(t.name)}</span></nav>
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
      ${related.length ? `<div class="side-card"><h3 style="margin-top:0">More ${esc(c.name)} tools</h3><ul>${related.map((x) => `<li><a href="${toolUrl(x.slug)}">${esc(x.name)}</a></li>`).join('')}</ul>${relatedAll.length > related.length ? `<p class="small"><a href="${catHref}">All ${relatedAll.length + 1} ${esc(c.name)} tools</a></p>` : `<p class="small"><a href="${catHref}">All ${esc(c.name)} tools</a></p>`}</div>` : ''}
      <div class="side-card"><h3 style="margin-top:0">Popular tools</h3><ul>${others.map((x) => `<li><a href="${toolUrl(x.slug)}">${esc(x.name)}</a></li>`).join('')}</ul></div>
      ${adSlot('side')}
    </aside>
  </div>
</div>`;
  const jsonLd = [
    {
      '@type': 'WebApplication',
      name: `${t.name} — ${BRAND.name}`,
      description: t.description,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any (web browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      url: absUrl(toolPath(t.slug)),
      keywords: t.keywords.join(', '),
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: absUrl('/') },
        { '@type': 'ListItem', position: 2, name: c.name, item: absUrl(`/categories/${c.id}/`) },
        { '@type': 'ListItem', position: 3, name: t.name, item: absUrl(toolPath(t.slug)) },
      ],
    },
    {
      '@type': 'FAQPage',
      mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
    {
      '@type': 'HowTo',
      name: `How to use ${t.name}`,
      step: t.howTo.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, text: s })),
    },
  ];
  return layout({
    title: `${t.name} — Free online tool in your browser | ${BRAND.name}`,
    description: t.description,
    keywords: t.keywords.join(', '),
    path: toolPath(t.slug),
    body,
    page: 'tool',
    jsonLd,
  });
}


export function categoryIndexPage() {
  const body = `
<section class="section">
  <div class="container">
    <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="${hrefPath("/")}">Home</a><span aria-hidden="true">/</span><span aria-current="page">Categories</span></nav>
    <div class="section-head"><h1>Categories</h1><p class="lead">Browse all ${TOOLS.length} ${esc(BRAND.name)} tools by type. Every tool runs in your browser.</p></div>
    <div class="cat-grid">
      ${CATEGORIES.map((c) => `<a class="cat-card" href="${hrefPath(`/categories/${c.id}/`)}" style="--hue:${c.hue}"><span class="cat-icon">${c.icon}</span><strong>${esc(c.name)}</strong><span class="muted small">${esc(c.blurb)}</span><span class="count">${toolsInCategory(c.id).length} tools</span></a>`).join('\n      ')}
    </div>
  </div>
</section>`;
  return layout({
    title: `Tool categories | ${BRAND.name}`,
    description: `Browse ${BRAND.name} by category: images, PDF, data, developer, text, design, video, calculators and more.`,
    path: '/categories/',
    page: 'category',
    body,
  });
}

export function categoryPage(c: (typeof CATEGORIES)[number]) {
  const tools = toolsInCategory(c.id);
  const body = `
<section class="section">
  <div class="container">
    <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="${hrefPath("/")}">Home</a><span aria-hidden="true">/</span><a href="${hrefPath("/categories/")}">Categories</a><span aria-hidden="true">/</span><span aria-current="page">${esc(c.name)}</span></nav>
    <div class="tool-header" style="--hue:${c.hue}">
      <span class="eyebrow">Category</span>
      <h1>${esc(c.name)} tools</h1>
      <p class="lead">${esc(c.blurb)}. ${tools.length} free browser-only tools. Nothing is uploaded.</p>
    </div>
    <div class="tool-grid">
      ${tools.map(toolCard).join('\n      ')}
    </div>
  </div>
</section>`;
  return layout({
    title: `${c.name} tools — free and private | ${BRAND.name}`,
    description: `${c.blurb}. ${tools.length} free ${c.name.toLowerCase()} tools that run in your browser on ${BRAND.name}.`,
    keywords: `${c.name.toLowerCase()} tools, online ${c.name.toLowerCase()} tools, private ${c.name.toLowerCase()} tools`,
    path: `/categories/${c.id}/`,
    page: 'category',
    body,
    jsonLd: {
      '@type': 'CollectionPage',
      name: `${c.name} tools`,
      description: c.blurb,
      url: absUrl(`/categories/${c.id}/`),
      numberOfItems: tools.length,
    },
  });
}

export function privacyPage() {
  const body = `
<section class="section legal">
  <div class="container prose">
    <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="${hrefPath("/")}">Home</a><span aria-hidden="true">/</span><span aria-current="page">Privacy</span></nav>
    <h1>Privacy</h1>
    <p class="lead">Your files and the text you paste stay on your device. ${esc(BRAND.name)} is built so tools can work without uploading your content to a server.</p>
    <h2>What stays in your browser</h2>
    <p>Image, PDF, video, spreadsheet and text tools process data locally with JavaScript. Files you drop are read in this tab so the tool can work; they are not sent to ${esc(BRAND.name)} or to a processing API we operate.</p>
    <h2>What this site stores</h2>
    <ul>
      <li>Theme preference (light or dark) in local storage.</li>
      <li>Your ad-placeholder consent choice, if you make one, in local storage under a key on this origin.</li>
      <li>If you allow offline use, a service worker may cache the site’s own pages and scripts so previously visited tools work without a network.</li>
    </ul>
    <p>We do not create an account for you. We do not run a membership database for these tools.</p>
    <h2>Analytics, ads and affiliates</h2>
    <p>Ad and affiliate units on the site are placeholders unless a real publisher ID is later configured in the site config. Those placeholders stay hidden until you accept recommended consent. No live ad script is loaded while the publisher ID is empty. If that changes in the future, the script would load only after you accept.</p>
    <h2>Contact</h2>
    <p>This site is published at <a href="${esc(BRAND.url)}/">${esc(BRAND.url)}</a>.</p>
  </div>
</section>`;
  return layout({
    title: `Privacy | ${BRAND.name}`,
    description: `How ${BRAND.name} handles files, local storage, consent and ads. Tools run in your browser; your content is not uploaded.`,
    path: '/privacy/',
    page: 'legal',
    body,
  });
}

export function termsPage() {
  const body = `
<section class="section legal">
  <div class="container prose">
    <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="${hrefPath("/")}">Home</a><span aria-hidden="true">/</span><span aria-current="page">Terms</span></nav>
    <h1>Terms of use</h1>
    <p class="lead">These tools are free, provided as-is, and meant for you to run in your own browser.</p>
    <h2>Using the tools</h2>
    <p>${esc(BRAND.name)} is offered without a charge and without a required account. You are responsible for the files and text you process and for keeping copies of anything important. Results (including compression, conversion and generated codes) should be checked before you rely on them.</p>
    <h2>No warranty</h2>
    <p>The site is provided “as is”, without warranties of any kind, including fitness for a particular purpose or that a tool is error-free. We are not liable for lost files, incorrect output, or other damages arising from use of the tools, to the extent permitted by law.</p>
    <h2>Acceptable use</h2>
    <p>Do not misuse the site, attempt to disrupt it, or use it to break the law. Because processing happens on your device, you remain responsible for what you open in a tool.</p>
    <h2>Ads and placeholders</h2>
    <p>Some pages reserve space for advertisements or partner recommendations. Those slots are clearly labelled. They can be hidden with the “Essential only” consent choice. No live ad network is connected until a publisher ID is configured.</p>
  </div>
</section>`;
  return layout({
    title: `Terms of use | ${BRAND.name}`,
    description: `Terms for using ${BRAND.name}’s free browser tools, including the “as is” disclaimer and notes on ads.`,
    path: '/terms/',
    page: 'legal',
    body,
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
  const urls = [
    '/',
    '/categories/',
    ...CATEGORIES.map((c) => `/categories/${c.id}/`),
    '/privacy/',
    '/terms/',
    ...TOOLS.map((t) => toolPath(t.slug)),
  ];
  const rows = urls.map((u) => `  <url><loc>${absUrl(u)}</loc><lastmod>${today}</lastmod></url>`).join('\n');
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', rows, '</urlset>', ''].join('\n');
}

export function robots() {
  return `User-agent: *
Allow: /

Sitemap: ${absUrl("/sitemap.xml")}
`;
}
