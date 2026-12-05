export function metaTags(opts: {
  title: string; description: string; url?: string; image?: string; site?: string; type?: string; robots?: string; keywords?: string; theme?: string;
}): string {
  const lines = [
    `<title>${esc(opts.title)}</title>`,
    `<meta name="description" content="${esc(opts.description)}">`,
    opts.keywords ? `<meta name="keywords" content="${esc(opts.keywords)}">` : '',
    opts.robots ? `<meta name="robots" content="${esc(opts.robots)}">` : '',
    opts.theme ? `<meta name="theme-color" content="${esc(opts.theme)}">` : '',
    opts.url ? `<link rel="canonical" href="${esc(opts.url)}">` : '',
    `<meta property="og:title" content="${esc(opts.title)}">`,
    `<meta property="og:description" content="${esc(opts.description)}">`,
    `<meta property="og:type" content="${esc(opts.type || 'website')}">`,
    opts.url ? `<meta property="og:url" content="${esc(opts.url)}">` : '',
    opts.image ? `<meta property="og:image" content="${esc(opts.image)}">` : '',
    opts.site ? `<meta property="og:site_name" content="${esc(opts.site)}">` : '',
    `<meta name="twitter:card" content="${opts.image ? 'summary_large_image' : 'summary'}">`,
    `<meta name="twitter:title" content="${esc(opts.title)}">`,
    `<meta name="twitter:description" content="${esc(opts.description)}">`,
    opts.image ? `<meta name="twitter:image" content="${esc(opts.image)}">` : '',
  ];
  return lines.filter(Boolean).join('\n');
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function robotsTxt(opts: { allow?: boolean; sitemap?: string; crawlDelay?: string; extra?: string }): string {
  const lines = ['User-agent: *', opts.allow === false ? 'Disallow: /' : 'Allow: /'];
  if (opts.crawlDelay) lines.push(`Crawl-delay: ${opts.crawlDelay}`);
  if (opts.sitemap) lines.push('', `Sitemap: ${opts.sitemap}`);
  if (opts.extra) lines.push(opts.extra);
  return lines.join('\n') + '\n';
}

export function sitemapXml(urls: { loc: string; lastmod?: string; changefreq?: string; priority?: string }[]): string {
  const rows = urls.map((u) => {
    const parts = [`  <url>`, `    <loc>${esc(u.loc)}</loc>`];
    if (u.lastmod) parts.push(`    <lastmod>${esc(u.lastmod)}</lastmod>`);
    if (u.changefreq) parts.push(`    <changefreq>${esc(u.changefreq)}</changefreq>`);
    if (u.priority) parts.push(`    <priority>${esc(u.priority)}</priority>`);
    parts.push('  </url>');
    return parts.join('\n');
  });
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...rows, '</urlset>', ''].join('\n');
}

export function utmUrl(base: string, p: { source?: string; medium?: string; campaign?: string; term?: string; content?: string }): string {
  const u = new URL(base.includes('://') ? base : `https://${base}`);
  const map: Record<string, string | undefined> = { utm_source: p.source, utm_medium: p.medium, utm_campaign: p.campaign, utm_term: p.term, utm_content: p.content };
  for (const [k, v] of Object.entries(map)) {
    if (v) u.searchParams.set(k, v);
    else u.searchParams.delete(k);
  }
  return u.toString();
}

export function keywordDensity(text: string, minLen = 3): { word: string; count: number; density: number }[] {
  const words = (text.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? []).filter((w) => w.length >= minLen);
  const total = words.length || 1;
  const map = new Map<string, number>();
  for (const w of words) map.set(w, (map.get(w) ?? 0) + 1);
  return [...map.entries()].map(([word, count]) => ({ word, count, density: count / total })).sort((a, b) => b.count - a.count);
}

export function jsonLdWebSite(opts: { name: string; url: string; description?: string }): string {
  return JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', ...opts }, null, 2);
}
