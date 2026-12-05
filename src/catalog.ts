/** Tool & category metadata (no DOM code here, so Node scripts can import it). */
import { BRAND, hrefPath } from './config';
import { MORE_TOOLS } from './catalog-more';

export type CategoryId =
  | 'images'
  | 'pdf'
  | 'data'
  | 'developer'
  | 'text'
  | 'design'
  | 'utilities'
  | 'security'
  | 'video'
  | 'calculators'
  | 'seo';

export interface Category {
  id: CategoryId;
  name: string;
  blurb: string;
  /** Accent colour for the category chip/icon. */
  hue: number;
  icon: string; // inline SVG path content
}

export interface ToolMeta {
  slug: string;
  name: string;
  category: CategoryId;
  /** One-line summary shown on cards. */
  summary: string;
  /** Meta description for the tool page. */
  description: string;
  keywords: string[];
  /** File extensions (lowercase, with dot) or MIME prefixes this tool accepts, for the home drop zone. */
  accepts: string[];
  popular?: boolean;
  howTo: string[];
}

const svg = (d: string) =>
  `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

export const CATEGORIES: Category[] = [
  { id: 'images', name: 'Images', blurb: 'Edit, compress, convert and resize photos', hue: 200, icon: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-8 8"/>') },
  { id: 'pdf', name: 'PDF', blurb: 'Edit, compress, merge and convert PDFs', hue: 5, icon: svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>') },
  { id: 'data', name: 'Data', blurb: 'JSON, CSV, YAML and spreadsheet studios', hue: 150, icon: svg('<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>') },
  { id: 'developer', name: 'Developer', blurb: 'Regex, hashes, encoders and formatters', hue: 265, icon: svg('<path d="m8 8-4 4 4 4"/><path d="m16 8 4 4-4 4"/><path d="m14 5-4 14"/>') },
  { id: 'text', name: 'Text', blurb: 'Count, clean, generate and transform text', hue: 35, icon: svg('<path d="M4 6h16M4 12h10M4 18h13"/>') },
  { id: 'design', name: 'Design', blurb: 'Colors, palettes and CSS generators', hue: 320, icon: svg('<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"/>') },
  { id: 'utilities', name: 'Utilities', blurb: 'QR codes, units, dates and converters', hue: 180, icon: svg('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v3M14 20h7"/>') },
  { id: 'security', name: 'Security', blurb: 'Passwords, TOTP and encryption helpers', hue: 110, icon: svg('<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>') },
  { id: 'video', name: 'Video', blurb: 'Turn clips into GIFs and stills', hue: 345, icon: svg('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="m10 9 6 3-6 3z"/>') },
  { id: 'calculators', name: 'Calculators', blurb: 'Finance, health, math and stats', hue: 85, icon: svg('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 12h2m4 0h2M8 16h2m4 0h2"/>') },
  { id: 'seo', name: 'SEO', blurb: 'Meta tags, sitemaps and link builders', hue: 220, icon: svg('<circle cx="11" cy="11" r="6"/><path d="m20 20-3.5-3.5"/><path d="M8 11h6M11 8v6"/>') },
];

const LAUNCH_TOOLS: ToolMeta[] = [
  // ---------------- Images ----------------
  {
    slug: 'image-compress', name: 'Compress Image', category: 'images',
    summary: 'Shrink JPG, PNG and WebP file sizes', popular: true,
    description: `Compress JPG, PNG and WebP images in your browser with ${BRAND.name}. Adjust quality and max dimensions, compare before and after sizes, and download. No upload needed.`,
    keywords: ['compress image', 'reduce image size', 'jpg compressor', 'png compressor', 'webp'],
    accepts: ['.jpg', '.jpeg', '.png', '.webp', 'image/'],
    howTo: [
      'Drop an image onto the box, or click to choose a JPG, PNG or WebP file.',
      'Pick the output format and move the quality slider. Lower quality means a smaller file.',
      'Optionally limit the maximum width or height to shrink large photos further.',
      'Compare the original and compressed sizes, then click Download.',
    ],
  },
  {
    slug: 'image-convert', name: 'Convert Image', category: 'images',
    summary: 'PNG ↔ JPG ↔ WebP conversion',
    description: `Convert images between PNG, JPG and WebP locally in your browser with ${BRAND.name}. Batch-friendly, private, and free.`,
    keywords: ['convert image', 'png to jpg', 'jpg to png', 'webp to png', 'png to webp'],
    accepts: ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.avif', 'image/'],
    howTo: [
      'Choose one or more images.',
      'Select the target format: PNG, JPG or WebP. Set a background color for transparent images converted to JPG.',
      'Click Convert, then download each result or all of them.',
    ],
  },
  {
    slug: 'image-resize', name: 'Resize Image', category: 'images',
    summary: 'Resize by pixels or percentage',
    description: `Resize images to exact pixel dimensions or a percentage in your browser with ${BRAND.name}. Keep the aspect ratio locked. Nothing is uploaded.`,
    keywords: ['resize image', 'change image dimensions', 'scale image'],
    accepts: ['.jpg', '.jpeg', '.png', '.webp', 'image/'],
    howTo: [
      'Load an image. Its original size is shown.',
      'Enter a new width or height in pixels, or choose a percentage.',
      'Keep "Lock aspect ratio" on to avoid stretching.',
      'Click Resize and download the result.',
    ],
  },
  // ---------------- PDF ----------------
  {
    slug: 'merge-pdf', name: 'Merge PDF', category: 'pdf',
    summary: 'Combine several PDFs into one', popular: true,
    description: `Merge multiple PDF files into one document in your browser with ${BRAND.name}. Reorder files before merging. Files never leave your device.`,
    keywords: ['merge pdf', 'combine pdf', 'join pdf files'],
    accepts: ['.pdf', 'application/pdf'],
    howTo: [
      'Add two or more PDF files.',
      'Use the up and down arrows to set the order.',
      'Click Merge and download the combined PDF.',
    ],
  },
  {
    slug: 'split-pdf', name: 'Split PDF', category: 'pdf',
    summary: 'Extract pages or split into single pages',
    description: `Split a PDF or extract selected pages in your browser with ${BRAND.name}. Enter page ranges like 1-3, 5. Private and free.`,
    keywords: ['split pdf', 'extract pdf pages', 'separate pdf'],
    accepts: ['.pdf', 'application/pdf'],
    howTo: [
      'Choose a PDF file. The page count is shown.',
      'To extract pages, enter ranges such as 1-3, 5, 8-10 and click Extract.',
      'To split every page into its own PDF, click "Split into single pages" (downloaded as a ZIP).',
    ],
  },
  {
    slug: 'compress-pdf', name: 'Compress PDF', category: 'pdf',
    summary: 'Basic rewrite to reduce PDF size',
    description: `Reduce PDF file size with a basic structural rewrite in your browser using ${BRAND.name}. Strips metadata and uses compressed object streams. No uploads.`,
    keywords: ['compress pdf', 'reduce pdf size', 'shrink pdf'],
    accepts: ['.pdf', 'application/pdf'],
    howTo: [
      'Choose a PDF file.',
      'Click Compress. The tool rewrites the file with compressed object streams and removes metadata.',
      'Compare sizes and download. PDFs made mostly of large images may not shrink much with this basic method.',
    ],
  },
  {
    slug: 'images-to-pdf', name: 'Images to PDF', category: 'pdf',
    summary: 'Turn JPG/PNG images into a PDF',
    description: `Convert JPG and PNG images into a single PDF in your browser with ${BRAND.name}. Choose page size and margins. Private, no upload.`,
    keywords: ['images to pdf', 'jpg to pdf', 'png to pdf', 'photo to pdf'],
    accepts: ['.jpg', '.jpeg', '.png', 'image/jpeg', 'image/png'],
    howTo: [
      'Add one or more JPG or PNG images and arrange their order.',
      'Choose a page size (fit to image, A4 or Letter) and margins.',
      'Click Create PDF and download.',
    ],
  },
  // ---------------- Data ----------------
  {
    slug: 'json-formatter', name: 'JSON Formatter & Validator', category: 'data',
    summary: 'Pretty-print, minify and validate JSON', popular: true,
    description: `Format, pretty-print, minify and validate JSON online in your browser with ${BRAND.name}. See the exact line and column of syntax errors.`,
    keywords: ['json formatter', 'json validator', 'pretty print json', 'minify json'],
    accepts: ['.json', 'application/json'],
    howTo: [
      'Paste JSON into the input box or drop a .json file.',
      'Choose the indentation (2 spaces, 4 spaces or tab) and click Format.',
      'Use Minify to remove whitespace, or Validate to only check for errors.',
      'If the JSON is invalid, the error message includes the line and column.',
    ],
  },
  {
    slug: 'csv-to-json', name: 'CSV to JSON', category: 'data',
    summary: 'Convert CSV tables to JSON arrays',
    description: `Convert CSV to JSON in your browser with ${BRAND.name}. Handles quoted fields, custom delimiters and header rows.`,
    keywords: ['csv to json', 'convert csv to json'],
    accepts: ['.csv', 'text/csv'],
    howTo: [
      'Paste CSV text or drop a .csv file.',
      'Choose the delimiter and whether the first row is a header.',
      'Click Convert and copy or download the JSON.',
    ],
  },
  {
    slug: 'json-to-csv', name: 'JSON to CSV', category: 'data',
    summary: 'Convert JSON arrays to CSV',
    description: `Convert a JSON array of objects to CSV in your browser with ${BRAND.name}. Nested objects are flattened. Private and free.`,
    keywords: ['json to csv', 'convert json to csv'],
    accepts: ['.json', 'application/json'],
    howTo: [
      'Paste a JSON array of objects or drop a .json file.',
      'Choose a delimiter (comma, semicolon or tab).',
      'Click Convert and copy or download the CSV.',
    ],
  },
  // ---------------- Developer ----------------
  {
    slug: 'regex-tester', name: 'Regex Tester', category: 'developer',
    summary: 'Test regular expressions with live highlighting', popular: true,
    description: `Test JavaScript regular expressions online with ${BRAND.name}. See matches highlighted live, with capture groups and match positions.`,
    keywords: ['regex tester', 'regular expression tester', 'regex online'],
    accepts: [],
    howTo: [
      'Type a regular expression pattern and choose flags such as g, i, m or s.',
      'Paste the text to test.',
      'Matches are highlighted in the text and listed with their groups and positions.',
    ],
  },
  {
    slug: 'diff-checker', name: 'Diff Checker', category: 'developer',
    summary: 'Compare two texts line by line',
    description: `Compare two texts and see added and removed lines highlighted with ${BRAND.name}'s browser-based diff checker.`,
    keywords: ['diff checker', 'compare text', 'text difference'],
    accepts: ['.txt', '.md', '.json', '.csv', 'text/'],
    howTo: [
      'Paste the original text on the left and the changed text on the right.',
      'Optionally ignore whitespace or letter case.',
      'Differences are highlighted: green lines were added, red lines were removed.',
    ],
  },
  {
    slug: 'base64', name: 'Base64 Encode / Decode', category: 'developer',
    summary: 'Encode or decode Base64 text and files',
    description: `Encode text or files to Base64 and decode Base64 back, locally in your browser with ${BRAND.name}. Supports UTF-8 and URL-safe Base64.`,
    keywords: ['base64 encode', 'base64 decode', 'base64 converter'],
    accepts: ['.txt', '.b64', 'text/'],
    howTo: [
      'Paste text, or drop a file to encode it.',
      'Choose Encode or Decode. Tick URL-safe if you need the - and _ alphabet.',
      'Copy the result or download it.',
    ],
  },
  {
    slug: 'url-encode', name: 'URL Encode / Decode', category: 'developer',
    summary: 'Percent-encode and decode URLs',
    description: `Encode and decode URL components or full URLs with percent-encoding in your browser using ${BRAND.name}.`,
    keywords: ['url encode', 'url decode', 'percent encoding'],
    accepts: [],
    howTo: [
      'Paste a URL or text.',
      'Choose Encode or Decode, and whether to encode a single component or a full URL.',
      'Copy the result.',
    ],
  },
  {
    slug: 'uuid-generator', name: 'UUID Generator', category: 'developer',
    summary: 'Generate random UUID v4 values',
    description: `Generate cryptographically random UUID version 4 identifiers in bulk in your browser with ${BRAND.name}.`,
    keywords: ['uuid generator', 'guid generator', 'uuid v4'],
    accepts: [],
    howTo: [
      'Choose how many UUIDs to generate.',
      'Pick formatting options: uppercase, hyphens, braces.',
      'Click Generate and copy the list.',
    ],
  },
  {
    slug: 'hash-sha256', name: 'SHA-256 Hash', category: 'developer',
    summary: 'Hash text or files with SHA-1/256/384/512',
    description: `Compute SHA-256, SHA-384, SHA-512 and SHA-1 hashes of text or files in your browser with ${BRAND.name}. Uses the built-in Web Crypto API.`,
    keywords: ['sha256', 'sha-256 hash', 'file hash', 'checksum'],
    accepts: ['*'],
    howTo: [
      'Paste text or drop any file.',
      'Choose the algorithm (SHA-256 by default).',
      'The hex digest appears instantly. Copy it to compare with a published checksum.',
    ],
  },
  {
    slug: 'timestamp-converter', name: 'Timestamp Converter', category: 'developer',
    summary: 'Unix time ↔ human-readable dates',
    description: `Convert Unix timestamps to readable dates and dates to Unix time in your browser with ${BRAND.name}. Seconds or milliseconds, UTC and local time.`,
    keywords: ['unix timestamp converter', 'epoch converter', 'timestamp to date'],
    accepts: [],
    howTo: [
      'Enter a Unix timestamp (seconds or milliseconds are detected automatically), or pick a date and time.',
      'See the result in UTC, your local time zone and ISO 8601.',
      'Use "Now" to get the current timestamp.',
    ],
  },
  {
    slug: 'jwt-decoder', name: 'JWT Decoder', category: 'developer',
    summary: 'Decode JWT header and payload',
    description: `Decode JSON Web Tokens (JWT) in your browser with ${BRAND.name}. View header, payload and expiry times. Tokens are never sent anywhere.`,
    keywords: ['jwt decoder', 'decode jwt', 'json web token'],
    accepts: [],
    howTo: [
      'Paste a JWT (three Base64URL parts separated by dots).',
      'The header and payload are shown as formatted JSON.',
      'Expiry (exp) and issued-at (iat) times are shown in readable form. The signature is not verified.',
    ],
  },
  {
    slug: 'html-entities', name: 'HTML Entity Encode / Decode', category: 'developer',
    summary: 'Escape and unescape HTML entities',
    description: `Escape HTML special characters to entities and decode entities back to text in your browser with ${BRAND.name}.`,
    keywords: ['html entities', 'html escape', 'html encode', 'html decode'],
    accepts: [],
    howTo: [
      'Paste HTML or text.',
      'Click Encode to turn <, >, &, quotes into entities, or Decode to reverse it.',
      'Copy the result.',
    ],
  },
  {
    slug: 'number-base-converter', name: 'Number Base Converter', category: 'developer',
    summary: 'Binary, octal, decimal, hex and custom bases',
    description: `Convert numbers between binary, octal, decimal, hexadecimal and any base from 2 to 36 in your browser with ${BRAND.name}. Supports very large integers.`,
    keywords: ['binary to decimal', 'hex to decimal', 'number base converter', 'base converter'],
    accepts: [],
    howTo: [
      'Enter a number and choose the base it is written in.',
      'See the same value in binary, octal, decimal and hex.',
      'Pick any custom base from 2 to 36 for the output.',
    ],
  },
  // ---------------- Text ----------------
  {
    slug: 'word-counter', name: 'Word Counter', category: 'text',
    summary: 'Words, characters, sentences, reading time', popular: true,
    description: `Count words, characters, sentences, paragraphs and estimated reading time live as you type with ${BRAND.name}'s free word counter.`,
    keywords: ['word counter', 'character count', 'word count online'],
    accepts: ['.txt', '.md', 'text/'],
    howTo: [
      'Type or paste text, or drop a text file.',
      'Counts update live: words, characters with and without spaces, sentences, paragraphs and lines.',
      'Reading and speaking time estimates are shown below.',
    ],
  },
  {
    slug: 'case-converter', name: 'Case Converter', category: 'text',
    summary: 'UPPER, lower, Title, camelCase, snake_case…',
    description: `Convert text between uppercase, lowercase, Title Case, Sentence case, camelCase, snake_case, kebab-case and more with ${BRAND.name}.`,
    keywords: ['case converter', 'uppercase converter', 'camelcase', 'snake case'],
    accepts: ['.txt', 'text/'],
    howTo: [
      'Paste your text.',
      'Click the case you want: UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case, kebab-case or CONSTANT_CASE.',
      'Copy the converted text.',
    ],
  },
  {
    slug: 'remove-duplicate-lines', name: 'Remove Duplicate Lines', category: 'text',
    summary: 'Deduplicate lists line by line',
    description: `Remove duplicate lines from a list or text in your browser with ${BRAND.name}. Keep the first occurrence and preserve order.`,
    keywords: ['remove duplicate lines', 'dedupe list', 'unique lines'],
    accepts: ['.txt', '.csv', 'text/'],
    howTo: [
      'Paste your list, one item per line.',
      'Choose options: case-sensitive matching and trimming spaces.',
      'Click Remove duplicates. The number of removed lines is shown.',
    ],
  },
  {
    slug: 'sort-lines', name: 'Sort Lines', category: 'text',
    summary: 'Sort alphabetically, numerically, reverse, shuffle',
    description: `Sort lines of text alphabetically, naturally, numerically, in reverse or shuffle them randomly in your browser with ${BRAND.name}.`,
    keywords: ['sort lines', 'alphabetize list', 'sort text'],
    accepts: ['.txt', '.csv', 'text/'],
    howTo: [
      'Paste your lines.',
      'Choose a sort order: A → Z, Z → A, natural, numeric, reverse current order or shuffle.',
      'Click Sort and copy the result.',
    ],
  },
  {
    slug: 'text-cleaner', name: 'Text Cleaner', category: 'text',
    summary: 'Trim, collapse spaces, remove blank lines',
    description: `Clean messy text in your browser with ${BRAND.name}: trim lines, collapse extra spaces, remove blank lines, strip HTML tags and normalize quotes.`,
    keywords: ['text cleaner', 'remove extra spaces', 'remove blank lines', 'strip html'],
    accepts: ['.txt', 'text/'],
    howTo: [
      'Paste your text.',
      'Tick the clean-up steps you want to apply.',
      'Click Clean and copy the result.',
    ],
  },
  {
    slug: 'markdown-preview', name: 'Markdown Preview', category: 'text',
    summary: 'Write Markdown and see a safe live preview',
    description: `Write or paste Markdown and preview the rendered HTML live in your browser with ${BRAND.name}. Output is sanitized to remove unsafe scripts.`,
    keywords: ['markdown preview', 'markdown editor', 'md to html'],
    accepts: ['.md', '.markdown', 'text/markdown'],
    howTo: [
      'Type or paste Markdown in the editor, or drop a .md file.',
      'The preview updates live. Rendered HTML is sanitized.',
      'Copy the generated HTML if you need it.',
    ],
  },
  {
    slug: 'find-replace', name: 'Find and Replace', category: 'text',
    summary: 'Replace text literally or with regex',
    description: `Find and replace text in your browser with ${BRAND.name}. Supports plain text or regular expressions, case sensitivity and whole-word matching.`,
    keywords: ['find and replace', 'replace text', 'regex replace'],
    accepts: ['.txt', '.md', 'text/'],
    howTo: [
      'Paste your text.',
      'Enter what to find and what to replace it with.',
      'Choose options such as regular expressions, match case or whole words.',
      'Click Replace all. The number of replacements is shown.',
    ],
  },
  // ---------------- Design ----------------
  {
    slug: 'color-converter', name: 'Color Picker & Converter', category: 'design',
    summary: 'HEX ↔ RGB ↔ HSL with contrast check',
    description: `Pick a color and convert it between HEX, RGB and HSL in your browser with ${BRAND.name}. Includes WCAG contrast ratios against white and black.`,
    keywords: ['color picker', 'hex to rgb', 'rgb to hsl', 'color converter'],
    accepts: [],
    howTo: [
      'Use the color picker, or type a value in HEX, RGB or HSL.',
      'All formats update together. Click a value to copy it.',
      'Check the contrast ratio against white and black for accessibility.',
    ],
  },
  {
    slug: 'gradient-generator', name: 'Gradient Generator', category: 'design',
    summary: 'Build CSS linear and radial gradients',
    description: `Create CSS linear and radial gradients visually in your browser with ${BRAND.name}. Add color stops, set the angle and copy the CSS.`,
    keywords: ['gradient generator', 'css gradient', 'linear gradient'],
    accepts: [],
    howTo: [
      'Choose linear or radial and set the angle for linear gradients.',
      'Add, recolor or remove color stops.',
      'Copy the generated CSS background rule.',
    ],
  },
  // ---------------- Utilities ----------------
  {
    slug: 'qr-code-generator', name: 'QR Code Generator', category: 'utilities',
    summary: 'Create QR codes for links, text and Wi-Fi', popular: true,
    description: `Generate QR codes for URLs, text, email and Wi-Fi in your browser with ${BRAND.name}. Download as PNG or SVG. Nothing is uploaded.`,
    keywords: ['qr code generator', 'qr code maker', 'wifi qr code'],
    accepts: [],
    howTo: [
      'Type text or a URL, or fill in the Wi-Fi fields.',
      'Choose size, error correction and colors.',
      'Download the QR code as PNG or SVG.',
    ],
  },
  {
    slug: 'unit-converter', name: 'Unit Converter', category: 'utilities',
    summary: 'Length, weight, temperature, data, area, speed',
    description: `Convert units of length, mass, temperature, digital storage, area, volume and speed in your browser with ${BRAND.name}.`,
    keywords: ['unit converter', 'metric converter', 'temperature converter'],
    accepts: [],
    howTo: [
      'Choose a measurement type, such as length or temperature.',
      'Enter a value and pick the from and to units.',
      'The converted value updates instantly.',
    ],
  },
  {
    slug: 'aspect-ratio', name: 'Aspect Ratio Calculator', category: 'utilities',
    summary: 'Find ratios and missing dimensions',
    description: `Calculate aspect ratios and missing width or height values in your browser with ${BRAND.name}. Useful for images, video and screens.`,
    keywords: ['aspect ratio calculator', '16:9 calculator', 'image ratio'],
    accepts: [],
    howTo: [
      'Enter a width and height to see the simplified ratio.',
      'Or enter a ratio and one dimension to calculate the other.',
    ],
  },
  {
    slug: 'compound-interest', name: 'Compound Interest Calculator', category: 'utilities',
    summary: 'Growth with regular contributions',
    description: `Calculate compound interest with optional monthly contributions in your browser using ${BRAND.name}. See a yearly breakdown.`,
    keywords: ['compound interest calculator', 'investment growth', 'savings calculator'],
    accepts: [],
    howTo: [
      'Enter the starting amount, annual interest rate and number of years.',
      'Choose how often interest compounds and add an optional monthly contribution.',
      'See the final balance, total contributions and interest, plus a yearly table.',
    ],
  },
  {
    slug: 'percentage-calculator', name: 'Percentage Calculator', category: 'utilities',
    summary: 'Percent of, what percent, increase/decrease',
    description: `Calculate percentages in your browser with ${BRAND.name}: X% of Y, X is what percent of Y, and percentage increase or decrease.`,
    keywords: ['percentage calculator', 'percent of', 'percentage increase'],
    accepts: [],
    howTo: [
      'Pick the calculation you need.',
      'Enter the two numbers.',
      'The result updates instantly.',
    ],
  },
  // ---------------- Security ----------------
  {
    slug: 'password-generator', name: 'Password Generator', category: 'security',
    summary: 'Strong random passwords & passphrases', popular: true,
    description: `Generate strong random passwords or passphrases in your browser with ${BRAND.name}. Uses the secure Web Crypto API; nothing is stored or sent.`,
    keywords: ['password generator', 'strong password', 'random password', 'passphrase'],
    accepts: [],
    howTo: [
      'Choose the length and which character types to include.',
      'Or switch to passphrase mode for random word combinations.',
      'Click Generate and copy. Passwords are created locally with a cryptographic random generator.',
    ],
  },
];


export const TOOLS: ToolMeta[] = [...LAUNCH_TOOLS, ...MORE_TOOLS];

export function toolBySlug(slug: string): ToolMeta | undefined {
  return TOOLS.find((t) => t.slug === slug);
}

export function categoryById(id: CategoryId): Category {
  return CATEGORIES.find((c) => c.id === id)!;
}

export function toolsInCategory(id: CategoryId): ToolMeta[] {
  return TOOLS.filter((t) => t.category === id);
}

/** Site path without the Pages prefix, used for canonical URLs and the sitemap. */
export function toolPath(slug: string): string {
  return `/tools/${slug}/`;
}

/** In-page href, including the GitHub Pages base path. */
export function toolUrl(slug: string): string {
  return hrefPath(toolPath(slug));
}
