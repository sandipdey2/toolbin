import { ioTool, extras } from './factory';
import { h, field, button, outputArea, checkbox } from '../lib/dom';
import { metaTags, robotsTxt, sitemapXml, utmUrl, keywordDensity, jsonLdWebSite } from '../lib/seo';

export const metaTagGenerator = (root: HTMLElement) => {
  const title = h('input', { type: 'text', class: 'input', value: 'Toolbin — browser tools' });
  const desc = h('textarea', { class: 'input', rows: '3' }, 'Fast, private tools that run in your browser.');
  const url = h('input', { type: 'url', class: 'input', value: 'https://sandipdey2.github.io/toolbin/' });
  const image = h('input', { type: 'url', class: 'input', value: '' });
  const site = h('input', { type: 'text', class: 'input', value: 'Toolbin' });
  const keywords = h('input', { type: 'text', class: 'input', value: 'online tools, pdf, image' });
  const out = outputArea({ label: 'HTML', filename: 'meta.html', rows: 16, mime: 'text/html' });
  const run = () => {
    out.ta.value = metaTags({
      title: title.value, description: desc.value, url: url.value || undefined, image: image.value || undefined,
      site: site.value || undefined, keywords: keywords.value || undefined, type: 'website', robots: 'index,follow',
    });
  };
  [title, desc, url, image, site, keywords].forEach((el) => el.addEventListener('input', run));
  root.append(
    h('div', { class: 'controls' }, field('Title', title), field('Description', desc), field('Canonical URL', url), field('Image URL', image), field('Site name', site), field('Keywords', keywords)),
    h('div', { class: 'btn-row' }, button('Generate', run, 'primary')), out.el,
  );
  run();
};

export const openGraphGenerator = metaTagGenerator; // same fields; description in the catalog distinguishes the page

export const robotsTxtGenerator = (root: HTMLElement) => {
  const allow = checkbox('Allow all crawling', true);
  const sitemap = h('input', { type: 'url', class: 'input', value: 'https://sandipdey2.github.io/toolbin/sitemap.xml' });
  const delay = h('input', { type: 'text', class: 'input', value: '' });
  const extra = h('textarea', { class: 'input', rows: '3', placeholder: 'Optional extra rules' });
  const out = outputArea({ label: 'robots.txt', filename: 'robots.txt', rows: 10 });
  const run = () => {
    out.ta.value = robotsTxt({ allow: allow.input.checked, sitemap: sitemap.value || undefined, crawlDelay: delay.value || undefined, extra: extra.value || undefined });
  };
  [allow.input, sitemap, delay, extra].forEach((el) => el.addEventListener('input', run));
  allow.input.addEventListener('change', run);
  root.append(h('div', { class: 'controls' }, allow.wrap, field('Sitemap URL', sitemap), field('Crawl delay (optional)', delay), field('Extra rules', extra)), out.el);
  run();
};

export const sitemapGenerator = ioTool({
  sample: 'https://example.com/\nhttps://example.com/about\nhttps://example.com/tools',
  filename: 'sitemap.xml',
  mime: 'application/xml',
  extra: extras([
    { kind: 'text', name: 'changefreq', label: 'changefreq (optional)', value: 'weekly' },
    { kind: 'text', name: 'priority', label: 'priority (optional)', value: '0.8' },
  ]),
  run: (input, extra) => {
    const urls = input.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).map((loc) => ({
      loc, changefreq: String(extra.changefreq || '') || undefined, priority: String(extra.priority || '') || undefined,
    }));
    if (!urls.length) throw new Error('Paste one URL per line.');
    return sitemapXml(urls);
  },
});

export const keywordDensityTool = ioTool({
  sample: 'Toolbin runs PDF, image, and text tools in your browser. Browser tools stay private.',
  filename: 'keywords.tsv',
  extra: extras([{ kind: 'number', name: 'min', label: 'Minimum word length', value: '3' }]),
  run: (input, extra) => {
    const rows = keywordDensity(input, Math.max(1, +extra.min || 3));
    return ['word\tcount\tdensity %', ...rows.slice(0, 80).map((r) => `${r.word}\t${r.count}\t${(r.density * 100).toFixed(2)}`)].join('\n');
  },
});

export const utmBuilder = (root: HTMLElement) => {
  const base = h('input', { type: 'url', class: 'input', value: 'https://example.com/landing' });
  const source = h('input', { type: 'text', class: 'input', value: 'newsletter' });
  const medium = h('input', { type: 'text', class: 'input', value: 'email' });
  const campaign = h('input', { type: 'text', class: 'input', value: 'spring' });
  const term = h('input', { type: 'text', class: 'input', value: '' });
  const content = h('input', { type: 'text', class: 'input', value: '' });
  const out = outputArea({ label: 'URL', filename: 'utm.txt', rows: 3 });
  const run = () => {
    try { out.ta.value = utmUrl(base.value, { source: source.value, medium: medium.value, campaign: campaign.value, term: term.value, content: content.value }); }
    catch (e) { out.ta.value = (e as Error).message; }
  };
  [base, source, medium, campaign, term, content].forEach((el) => el.addEventListener('input', run));
  root.append(h('div', { class: 'controls' }, field('Base URL', base), field('utm_source', source), field('utm_medium', medium), field('utm_campaign', campaign), field('utm_term', term), field('utm_content', content)), out.el);
  run();
};

export const jsonLdGenerator = (root: HTMLElement) => {
  const name = h('input', { type: 'text', class: 'input', value: 'Toolbin' });
  const url = h('input', { type: 'url', class: 'input', value: 'https://sandipdey2.github.io/toolbin/' });
  const desc = h('textarea', { class: 'input', rows: '3' }, 'Privacy-first browser tools.');
  const out = outputArea({ label: 'JSON-LD', filename: 'schema.json', rows: 12, mime: 'application/ld+json' });
  const run = () => { out.ta.value = jsonLdWebSite({ name: name.value, url: url.value, description: desc.value }); };
  [name, url, desc].forEach((el) => el.addEventListener('input', run));
  root.append(h('div', { class: 'controls' }, field('Name', name), field('URL', url), field('Description', desc)), out.el);
  run();
};

export const iframeEmbed = (root: HTMLElement) => {
  const url = h('input', { type: 'url', class: 'input', value: 'https://example.com' });
  const w = h('input', { type: 'number', class: 'input', value: '640' });
  const ht = h('input', { type: 'number', class: 'input', value: '360' });
  const title = h('input', { type: 'text', class: 'input', value: 'Embedded page' });
  const sandbox = checkbox('Add sandbox="allow-scripts allow-same-origin"', true);
  const out = outputArea({ label: 'HTML', filename: 'embed.html', rows: 6, mime: 'text/html' });
  const run = () => {
    const sb = sandbox.input.checked ? ' sandbox="allow-scripts allow-same-origin"' : '';
    out.ta.value = `<iframe src="${url.value.replace(/"/g, '&quot;')}" width="${w.value || 640}" height="${ht.value || 360}" title="${title.value.replace(/"/g, '&quot;')}" loading="lazy" referrerpolicy="no-referrer"${sb}></iframe>`;
  };
  [url, w, ht, title, sandbox.input].forEach((el) => el.addEventListener('input', run));
  sandbox.input.addEventListener('change', run);
  root.append(h('div', { class: 'controls' }, field('URL', url), field('Width', w), field('Height', ht), field('Title', title), sandbox.wrap), out.el);
  run();
};

export const mounts: Record<string, (root: HTMLElement) => void> = {
  'meta-tag-generator': metaTagGenerator,
  'open-graph-generator': openGraphGenerator,
  'robots-txt-generator': robotsTxtGenerator,
  'sitemap-generator': sitemapGenerator,
  'keyword-density': keywordDensityTool,
  'utm-builder': utmBuilder,
  'json-ld-generator': jsonLdGenerator,
  'iframe-embed': iframeEmbed,
};
