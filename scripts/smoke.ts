/** Headless smoke test: every route renders, tool UI mounts without console errors, plus functional checks on key tools. */
import { chromium, type Page } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PDFDocument } from 'pdf-lib';
import { TOOLS } from '../src/catalog';
import { BASE_PATH } from '../src/config';

const SHOTS = resolve('screenshots-preview');
const FIX = resolve('.smoke-fixtures');
mkdirSync(SHOTS, { recursive: true });
mkdirSync(FIX, { recursive: true });

const results: { name: string; ok: boolean; detail?: string }[] = [];
const check = (name: string, ok: boolean, detail = '') => { results.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

async function makeFixtures() {
  const doc = await PDFDocument.create();
  doc.addPage([300, 400]).drawText('Page 1');
  doc.addPage([300, 400]).drawText('Page 2');
  doc.addPage([300, 400]).drawText('Page 3');
  writeFileSync(resolve(FIX, 'a.pdf'), await doc.save());
  const doc2 = await PDFDocument.create();
  doc2.addPage([300, 400]).drawText('B1');
  writeFileSync(resolve(FIX, 'b.pdf'), await doc2.save());
}

function watch(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('response', (r) => { if (r.status() >= 400 && new URL(r.url()).pathname.startsWith(BASE_PATH) && !r.url().endsWith('/missing-page')) errors.push(`http ${r.status()}: ${r.url()}`); });
  return errors;
}

const server = await preview({ preview: { port: 4179, strictPort: true }, logLevel: 'silent' });
const origin = 'http://localhost:4179';
const base = origin + BASE_PATH;
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
try {
  await makeFixtures();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = watch(page);

  // Home
  let r = await page.goto(base + '/', { waitUntil: 'networkidle' });
  check('home renders', r!.status() === 200 && (await page.locator('h1').innerText()).includes('in one box'));
  check('home lists all tools', (await page.locator('#tools .tool-card').count()) === TOOLS.length, `${await page.locator('#tools .tool-card').count()} cards`);
  await page.screenshot({ path: resolve(SHOTS, '01-home-desktop.png'), fullPage: false });

  // Search
  await page.fill('#hero-search', 'qr');
  const firstResult = await page.locator('#hero-search-results a').first().innerText();
  check('home search finds QR tool', /QR Code/.test(firstResult), firstResult.replace(/\n/g, ' '));

  // Drop-anything detection
  await page.setInputFiles('[data-any-drop] input[type=file]', resolve(FIX, 'a.pdf'));
  await page.waitForSelector('.detect-file');
  const chips = await page.locator('.detect-tools .chip').allInnerTexts();
  check('drop-anything detects PDF and suggests PDF tools', chips.includes('Merge PDF') && chips.includes('Split PDF'), chips.join(', '));

  // Dark mode toggle
  await page.click('[data-theme-toggle]');
  const theme = await page.evaluate(() => document.documentElement.dataset.theme);
  check('theme toggle switches to dark', theme === 'dark', String(theme));
  await page.screenshot({ path: resolve(SHOTS, '04-home-dark.png') });
  await page.click('[data-theme-toggle]');

  // Every tool route (domcontentloaded is enough; wait for the tool mount)
  let routesOk = 0;
  for (const t of TOOLS) {
    errors.length = 0;
    const resp = await page.goto(`${base}/tools/${t.slug}/`, { waitUntil: 'domcontentloaded' });
    const mounted = await page.waitForSelector(`[data-tool="${t.slug}"][data-ready="true"]`, { timeout: 15000 }).then(() => true).catch(() => false);
    const title = await page.title();
    const desc = await page.locator('meta[name="description"]').getAttribute('content');
    const howto = await page.locator('.howto li').count();
    const controls = await page.locator(`[data-tool="${t.slug}"] input, [data-tool="${t.slug}"] textarea, [data-tool="${t.slug}"] button, [data-tool="${t.slug}"] select, [data-tool="${t.slug}"] .dropzone, [data-tool="${t.slug}"] canvas`).count();
    const ok = resp!.status() === 200 && mounted && title.includes(t.name) && !!desc && howto >= 2 && controls > 0 && errors.length === 0;
    if (ok) routesOk++;
    else check(`tool route ${t.slug}`, false, `status=${resp!.status()} mounted=${mounted} controls=${controls} howto=${howto} title=${title} ${errors.join(' | ')}`);
  }
  check(`all ${TOOLS.length} tool routes render & mount without errors`, routesOk === TOOLS.length, `${routesOk}/${TOOLS.length}`);

  // sitemap / robots
  const sm = await (await page.request.get(base + '/sitemap.xml')).text();
  const { CATEGORIES } = await import('../src/catalog');
  const expectedUrls = 1 + 1 + CATEGORIES.length + 2 + TOOLS.length; // home + categories index + each category + privacy + terms + tools
  check('sitemap.xml lists home, categories, legal pages and all tools', (sm.match(/<loc>/g) ?? []).length === expectedUrls, `${(sm.match(/<loc>/g) ?? []).length} vs ${expectedUrls}`);
  check('sitemap.xml uses the GitHub Pages origin', sm.includes('https://sandipdey2.github.io/toolbin/tools/') && sm.includes('/toolbin/privacy/') && sm.includes('/toolbin/categories/pdf/'));
  const rb = await (await page.request.get(base + '/robots.txt')).text();
  check('robots.txt references sitemap', rb.includes('Sitemap: https://sandipdey2.github.io/toolbin/sitemap.xml'));
  const assetOk = await page.evaluate((prefix) => {
    const nodes = [...document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[src], link[rel="stylesheet"]')];
    return nodes.length > 0 && nodes.every((n) => ((n as HTMLScriptElement).src || (n as HTMLLinkElement).href).includes(prefix));
  }, BASE_PATH);
  check('CSS/JS assets are served under the /toolbin/ base', assetOk);

  // Legal + category pages
  for (const path of ['/privacy/', '/terms/', '/categories/', '/categories/pdf/']) {
    const resp = await page.request.get(base + path);
    check(`${path} returns 200`, resp.status() === 200, String(resp.status()));
  }
  await page.goto(base + '/privacy/', { waitUntil: 'domcontentloaded' });
  check('privacy page explains no uploads', /never sent to a server|stay on your device|stay in your browser/i.test(await page.locator('main').innerText()));
  await page.goto(base + '/categories/pdf/', { waitUntil: 'domcontentloaded' });
  check('PDF category lists compress-pdf', (await page.locator('a.tool-card').allTextContents()).some((x) => /compress pdf/i.test(x)));

  // Consent banner hides placeholders until a choice is made
  await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => { try { localStorage.removeItem('toolbin-consent'); } catch {} });
  await page.reload({ waitUntil: 'domcontentloaded' });
  const bannerVisible = await page.locator('[data-consent-banner]').isVisible();
  const adsBefore = await page.evaluate(() => {
    const el = document.querySelector('[data-placeholder]');
    if (!el) return 'missing';
    return getComputedStyle(el).display;
  });
  check('consent banner is visible before a choice', bannerVisible);
  check('ad placeholders are hidden before consent', adsBefore === 'none' || adsBefore === 'missing', adsBefore);
  await page.locator('[data-consent-choice="none"]').click();
  const adsEssential = await page.evaluate(() => {
    const el = document.querySelector('[data-placeholder]');
    return el ? getComputedStyle(el).display : 'missing';
  });
  const bannerAfterNone = await page.locator('[data-consent-banner]').isVisible();
  check('essential-only keeps ad placeholders hidden', adsEssential === 'none' || adsEssential === 'missing', adsEssential);
  check('consent banner hides after a choice', !bannerAfterNone);
  await page.evaluate(() => { localStorage.setItem('toolbin-consent', 'all'); });
  await page.reload({ waitUntil: 'domcontentloaded' });
  const adsAll = await page.evaluate(() => {
    const el = document.querySelector('[data-placeholder]');
    return el ? getComputedStyle(el).display : 'missing';
  });
  check('accept recommended reveals ad placeholders', adsAll !== 'none' && adsAll !== 'missing', adsAll);


  // ---- Functional checks ----
  // JSON formatter
  await page.goto(base + '/tools/json-formatter/', { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-ready="true"]');
  await page.locator('[data-tool] textarea').first().fill('{"b":2,"a":1}');
  await page.getByRole('button', { name: 'Format', exact: true }).click();
  const jsonOut = await page.locator('[data-tool] textarea[readonly]').first().inputValue();
  check('JSON formatter pretty-prints', jsonOut === '{\n  "b": 2,\n  "a": 1\n}', JSON.stringify(jsonOut));
  await page.screenshot({ path: resolve(SHOTS, '02-tool-json-formatter.png') });

  // Image compress
  const png = await page.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 800; c.height = 600;
    const x = c.getContext('2d')!;
    for (let i = 0; i < 200; i++) { x.fillStyle = `hsl(${i * 7},80%,${30 + (i % 50)}%)`; x.fillRect((i * 37) % 800, (i * 53) % 600, 120, 90); }
    const b: Blob = await new Promise((res) => c.toBlob((bb) => res(bb!), 'image/png'));
    return Array.from(new Uint8Array(await b.arrayBuffer()));
  });
  writeFileSync(resolve(FIX, 'photo.png'), Buffer.from(png));
  await page.goto(base + '/tools/image-compress/', { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-ready="true"]');
  await page.setInputFiles('[data-tool] input[type=file]', resolve(FIX, 'photo.png'));
  await page.getByRole('button', { name: 'Compress', exact: true }).click();
  await page.waitForSelector('.result-grid img');
  const caps = await page.locator('.result-grid figcaption').allInnerTexts();
  check('Image compress produces output', caps.length === 2, caps.join(' | '));

  // Merge PDF
  await page.goto(base + '/tools/merge-pdf/', { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-ready="true"]');
  await page.setInputFiles('[data-tool] input[type=file]', [resolve(FIX, 'a.pdf'), resolve(FIX, 'b.pdf')]);
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Merge PDFs' }).click();
  const d = await dl;
  const merged = await PDFDocument.load(readFileSync((await d.path())!));
  check('Merge PDF: 3 pages + 1 page = 4 pages', merged.getPageCount() === 4, `${merged.getPageCount()} pages`);

  // QR
  await page.goto(base + '/tools/qr-code-generator/', { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-ready="true"]');
  await page.waitForTimeout(400);
  const qrNonBlank = await page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('canvas.qr-canvas')!;
    const data = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let dark = 0; for (let i = 0; i < data.length; i += 4) if (data[i] < 100) dark++;
    return dark;
  });
  check('QR code canvas has content', qrNonBlank > 100, `${qrNonBlank} dark pixels`);

  // Markdown sanitizing
  await page.goto(base + '/tools/markdown-preview/', { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-ready="true"]');
  await page.locator('[data-tool] textarea').first().fill('# Title\n\n<img src=x onerror="window.__pwned=1">\n\n<script>window.__pwned=1</script>');
  await page.waitForTimeout(400);
  const md = await page.locator('.md-preview').innerHTML();
  const pwned = await page.evaluate(() => (window as any).__pwned);
  check('Markdown preview renders & sanitizes scripts', md.includes('<h1>') && !/onerror|<script/i.test(md) && !pwned, md.slice(0, 120));

  // BMI calculator (new)
  await page.goto(base + '/tools/bmi-calculator/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-ready="true"]');
  const bmiVal = await page.locator('.stat-value').first().innerText();
  check('BMI calculator shows a value', /\d/.test(bmiVal), bmiVal);

  // JSON studio
  await page.goto(base + '/tools/json-studio/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-ready="true"]');
  check('JSON studio mounts a tree', await page.locator('.json-tree').count() > 0);

  // Photo editor dropzone
  await page.goto(base + '/tools/photo-editor/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-ready="true"]');
  check('Photo editor has a drop zone', await page.locator('[data-tool] .dropzone, [data-tool] input[type=file]').count() > 0);

  // Password
  await page.goto(base + '/tools/password-generator/', { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-ready="true"]');
  const pw = await page.locator('.password-out').innerText();
  check('Password generator outputs 20 chars by default', pw.length === 20, pw.replace(/./g, '•'));

  // Mobile screenshots
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const mp = await mctx.newPage();
  await mp.goto(base + '/', { waitUntil: 'networkidle' });
  await mp.screenshot({ path: resolve(SHOTS, '03-home-mobile.png') });
  await mp.goto(base + '/tools/image-compress/', { waitUntil: 'networkidle' });
  await mp.waitForSelector('[data-ready="true"]');
  await mp.screenshot({ path: resolve(SHOTS, '05-tool-mobile.png') });
  const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check('mobile layout has no horizontal overflow', overflow <= 0, `overflow=${overflow}px`);
} finally {
  await browser.close();
  await server.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
