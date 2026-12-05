/**
 * Site-wide configuration. Change the brand in ONE place: BRAND.name.
 * Everything (logo text, titles, meta tags, footer, sitemap) reads from here.
 *
 * BASE_PATH is the GitHub Pages project prefix (no trailing slash).
 * Vite `base` must be `${BASE_PATH}/`. In-page links use hrefPath();
 * canonical / sitemap / OG URLs use absUrl() against BRAND.url.
 */
export const BASE_PATH = '/toolbin' as const;

export const BRAND = {
  name: 'Toolbin',
  tagline: 'Everyday file & text tools that never leave your browser',
  /** Public site URL (no trailing slash). Canonical links and sitemap.xml are built from this. */
  url: 'https://sandipdey2.github.io/toolbin',
  /** Short description used on the home page and in default meta tags. */
  description:
    'Toolbin is a free collection of private, browser-only tools for images, PDFs, data, text and developers. Files are processed on your device and never uploaded.',
} as const;

export const FEATURES = {
  /** Show clearly-labelled ad slot placeholders (no real ad code is included). */
  showAdSlots: true,
  /** Show the per-category recommendation / affiliate placeholder box. */
  showAffiliateBox: true,
  /** Register a service worker so previously visited pages work offline. */
  offlineSupport: true,
  /** Ask for consent before showing ad/affiliate placeholders. */
  requireConsent: true,
} as const;

export const MONETIZATION = {
  adSlotLabel: 'Advertisement',
  affiliateDisclosure:
    'Placeholder: partner recommendations will appear here. Sponsored links will be clearly disclosed.',
  /**
   * Leave empty until a real AdSense account is connected.
   * Do not invent a publisher ID. When set, the client script is loaded only after consent.
   */
  adsenseClient: '',
  consentStorageKey: 'toolbin-consent',
} as const;

export type ConsentChoice = 'all' | 'none';

/** Site-relative path starting with /, e.g. '/' or '/tools/json-formatter/'. */
export function sitePath(path = '/'): string {
  return path.startsWith('/') ? path : `/${path}`;
}

/** In-page href including the GitHub Pages base, e.g. '/toolbin/' or '/toolbin/tools/json-formatter/'. */
export function hrefPath(path = '/'): string {
  const p = sitePath(path);
  return p === '/' ? `${BASE_PATH}/` : `${BASE_PATH}${p}`;
}

/** Absolute public URL, e.g. 'https://sandipdey2.github.io/toolbin/tools/json-formatter/'. */
export function absUrl(path = '/'): string {
  const p = sitePath(path);
  return p === '/' ? `${BRAND.url}/` : `${BRAND.url}${p}`;
}
