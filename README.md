# Toolbin — private, browser-only online tools

Toolbin is a static website of free online tools (images, PDF, data, developer, text, design, utilities, security).
Every tool runs **locally in the browser**: no uploads, no account, no server-side processing.

> **Brand:** the name lives in one place, `BRAND.name` in [`src/config.ts`](src/config.ts). Change it there and rebuild;
> the logo text, page titles, meta tags, footer and sitemap all read from it.
>
> The site is published at [https://sandipdey2.github.io/toolbin/](https://sandipdey2.github.io/toolbin/).
> `BRAND.url` and `BASE_PATH` (`/toolbin`) must stay in sync with the Vite `base` option so asset paths, the sitemap and the service worker work under that subpath.

## Stack

- [Vite](https://vitejs.dev/) + vanilla TypeScript (no UI framework)
- Static multi-page output: the home page and every tool page are pre-rendered HTML (title, meta description, how-to, JSON-LD), so they are crawlable without JavaScript
- Client-side libraries: `pdf-lib` (PDF), `qrcode` (QR codes), `marked` + `dompurify` (Markdown preview with sanitizing)
- Canvas API for images, Web Crypto for hashes / UUIDs / passwords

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
  catalog.ts         tool & category metadata (names, SEO text, how-to, accepted file types)
  main.ts            shared client code: theme, search, home "drop anything", tool mounting, service worker
  search.ts          search ranking + file-type → tool suggestions
  lib/               pure logic (text, data, encoding, diff, color, units, finance, password) + DOM/image/PDF helpers
  tools/             tool UIs, one module per category, lazy-loaded per page
  styles/main.css    design tokens, light/dark themes, responsive layout
scripts/
  html.ts            HTML templates for home, tool pages, 404, sitemap, robots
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
ad slots and the per-category recommendation box on or off. No real ad or affiliate code is included.

## Tools (launch)

35 tools across 8 categories: Images (compress, convert, resize), PDF (merge, split, compress-basic, images to PDF),
Data (JSON formatter/validator, CSV→JSON, JSON→CSV), Developer (regex tester, diff checker, Base64, URL encode/decode,
UUID, SHA hash, timestamp converter, JWT decoder, HTML entities, number base converter), Text (word counter, case converter,
remove duplicate lines, sort lines, text cleaner, find & replace, Markdown preview), Design (color picker/converter,
gradient generator), Utilities (QR code, unit converter, aspect ratio, compound interest, percentage), Security (password generator).
