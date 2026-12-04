/**
 * Site-wide configuration. Change the brand in ONE place: BRAND.name.
 * Everything (logo text, titles, meta tags, footer, sitemap) reads from here.
 */
export const BRAND = {
  name: 'Kitbox',
  tagline: 'Everyday file & text tools that never leave your browser',
  /** Public site URL, used for canonical links and sitemap.xml. Update once a domain is chosen. */
  url: 'https://kitbox.example',
  /** Short description used on the home page and in default meta tags. */
  description:
    'Kitbox is a free collection of private, browser-only tools for images, PDFs, data, text and developers. Files are processed on your device and never uploaded.',
} as const;

export const FEATURES = {
  /** Show clearly-labelled ad slot placeholders (no real ad code is included). */
  showAdSlots: true,
  /** Show the per-category recommendation / affiliate placeholder box. */
  showAffiliateBox: true,
  /** Register a service worker so previously visited pages work offline. */
  offlineSupport: true,
} as const;

export const MONETIZATION = {
  adSlotLabel: 'Advertisement',
  affiliateDisclosure:
    'Placeholder: partner recommendations will appear here. Sponsored links will be clearly disclosed.',
} as const;
