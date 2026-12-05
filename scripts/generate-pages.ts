/** Writes the static HTML pages + sitemap + robots into the project root / public before dev & build. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, TOOLS } from '../src/catalog';
import { homePage, toolPage, notFoundPage, sitemap, robots, categoryIndexPage, categoryPage, privacyPage, termsPage } from './html';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const write = (p: string, c: string) => {
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, c);
};

write(resolve(root, 'index.html'), homePage());
write(resolve(root, '404.html'), notFoundPage());
write(resolve(root, 'privacy', 'index.html'), privacyPage());
write(resolve(root, 'terms', 'index.html'), termsPage());
write(resolve(root, 'categories', 'index.html'), categoryIndexPage());
for (const c of CATEGORIES) write(resolve(root, 'categories', c.id, 'index.html'), categoryPage(c));
for (const t of TOOLS) write(resolve(root, 'tools', t.slug, 'index.html'), toolPage(t));
write(resolve(root, 'public', 'sitemap.xml'), sitemap());
write(resolve(root, 'public', 'robots.txt'), robots());
console.log(`Generated home, legal, ${CATEGORIES.length} category pages and ${TOOLS.length} tool pages.`);
