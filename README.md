# Toolbin — private, browser-only online tools

Toolbin is a static website of free online tools (images, PDF, data, developer, text, design, utilities, security, video, calculators, SEO).
Every tool runs **locally in the browser**: no uploads, no account, no server-side processing.

> **Brand:** the name lives in one place, `BRAND.name` in [`src/config.ts`](src/config.ts). Change it there and rebuild;
> the logo text, page titles, meta tags, footer and sitemap all read from it.
>
> The site is published at [https://sandipdey2.github.io/toolbin/](https://sandipdey2.github.io/toolbin/).
> `BRAND.url` and `BASE_PATH` (`/toolbin`) must stay in sync with the Vite `base` option so asset paths, the sitemap and the service worker work under that subpath.

## Stack

- [Vite](https://vitejs.dev/) + vanilla TypeScript (no UI framework)
- Static multi-page output: the home page and every tool page are pre-rendered HTML (title, meta description, how-to, JSON-LD), so they are crawlable without JavaScript
- Client-side libraries: `pdf-lib` (PDF write), `pdfjs-dist` (PDF render / text), `qrcode`, `marked` + `dompurify`, `gifenc` (video to GIF), `js-yaml`
- Canvas API for images, Web Crypto for hashes / HMAC / AES-GCM / UUIDs / passwords / TOTP

## Run locally

```bash
npm install
npm run dev        # generates pages, starts dev server (http://localhost:5173/toolbin/)
npm run build      # generates pages, type-checks, builds to dist/
npm run preview    # serve dist/ locally
npm test           # unit tests (vitest) for the pure functions
npm run smoke      # headless Chrome check: every route renders + functional checks + screenshots
```

## Project layout

```
src/
  config.ts          brand + feature flags (ads / affiliate placeholders, offline)
  catalog.ts         launch tool metadata + re-exports TOOLS
  catalog-more.ts    additional tool metadata for the full-build set
  main.ts            shared client code: theme, search, home "drop anything", tool mounting, service worker
  search.ts          search ranking + file-type → tool suggestions
  lib/               pure logic (text, data, encoding, diff, color, units, finance, password) + DOM/image/PDF helpers
  tools/             tool UIs, one module per category, lazy-loaded per page
  styles/main.css    design tokens, light/dark themes, responsive layout
scripts/
  html.ts            HTML templates for home, tool, category, privacy, terms, 404, sitemap, robots
  generate-pages.ts  writes the generated HTML (git-ignored) before dev/build
  smoke.ts           headless smoke test
tests/lib.test.ts    unit tests
public/              favicon, service worker (offline cache), generated sitemap.xml + robots.txt
```

## Adding a tool

1. Add an entry to `TOOLS` in `src/catalog.ts` (slug, name, category, summary, description, keywords, accepts, howTo).
2. Write `export function myTool(root: HTMLElement) { ... }` in the matching category file under `src/tools/`.
3. Register it in `TOOL_LOADERS` in `src/tools/index.ts`.
4. `npm run build && npm test && npm run smoke`.

## Monetization placeholders

`FEATURES.showAdSlots` and `FEATURES.showAffiliateBox` in `src/config.ts` turn the clearly labelled placeholder
ad slots and the per-category recommendation box on or off. `FEATURES.requireConsent` shows a banner first;
placeholders stay hidden until the visitor chooses **Accept recommended**. `MONETIZATION.adsenseClient` is empty
on purpose — do not invent a publisher ID. A real AdSense script would load only after consent and only if that
value is later set.

## Tools (this build)

This pass ships **148** client-side tools (launch 35 + 113). Pages: home, per-tool SEO pages, category index and
per-category pages, privacy, terms, sitemap and robots.

**Heavier tools:** Photo Editor, PDF Editor, CSV Studio, JSON Studio, Video to GIF, Video Thumbnail.
**PDF compression:** Auto mode tries a structural rewrite and a raster (JPEG pages) rebuild, then keeps the smaller file.
Raster mode makes text unselectable; the UI says so. Structural-only is still available and often saves little (~3%)
on already-compressed PDFs.

### Inventory by category

See `src/catalog.ts` and `src/catalog-more.ts` for the full list. Categories: Images, PDF, Data, Developer, Text,
Design, Utilities, Security, Video, Calculators, SEO.

### Still planned (500+ phase)

- More specialist tools (audio, fonts, batch zip, OCR, code playgrounds, additional converters) to grow past 150 toward 500+.
- Deeper photo/PDF editors (layers, annotations, form fill, digital signatures) still in the browser if feasible.
- Real AdSense / affiliate IDs only when Sandip provides them (keep them in `src/config.ts`).
- Optional better raster PDF compression experiments (custom JPEG/WebP pipelines) if auto/raster savings need another jump.
- Broader translations and more per-tool FAQs.
