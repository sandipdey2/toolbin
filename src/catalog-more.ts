import { BRAND } from './config';
import type { CategoryId, ToolMeta } from './catalog';

function def(
  slug: string,
  name: string,
  category: CategoryId,
  summary: string,
  opts: Partial<Pick<ToolMeta, 'description' | 'keywords' | 'accepts' | 'howTo' | 'popular'>> = {},
): ToolMeta {
  const description =
    opts.description ??
    `${summary} in your browser with ${BRAND.name}. Everything stays on your device — nothing is uploaded.`;
  return {
    slug,
    name,
    category,
    summary,
    description,
    keywords: opts.keywords ?? [name.toLowerCase(), summary.toLowerCase()],
    accepts: opts.accepts ?? [],
    popular: opts.popular,
    howTo: opts.howTo ?? [
      'Open the tool and paste text, or drop a file if the tool accepts one.',
      'Adjust any options you need.',
      'Copy or download the result. Nothing is uploaded.',
    ],
  };
}

const img = ['.jpg', '.jpeg', '.png', '.webp', 'image/'] as const;
const pdf = ['.pdf', 'application/pdf'] as const;
const txt = ['.txt', 'text/'] as const;

export const MORE_TOOLS: ToolMeta[] = [
  // Images
  def('photo-editor', 'Photo Editor', 'images', 'Crop, adjust, filter and annotate photos', {
    popular: true,
    accepts: [...img],
    keywords: ['photo editor', 'online image editor', 'crop photo', 'adjust brightness'],
    howTo: ['Drop a photo onto the canvas.', 'Crop, rotate or flip, then use the sliders to adjust light and colour.', 'Apply a filter or add a short caption.', 'Download the result as PNG, JPG or WebP.'],
    description: `Edit photos in your browser with ${BRAND.name}: crop, rotate, flip, adjust brightness, contrast and saturation, apply filters and add a caption. No upload.`,
  }),
  def('image-crop', 'Crop Image', 'images', 'Crop a photo to a free or fixed ratio', { accepts: [...img], keywords: ['crop image', 'crop photo', 'aspect crop'], howTo: ['Drop an image.', 'Drag to select a crop, or pick a ratio such as 1:1 or 16:9.', 'Download the cropped image.'] }),
  def('image-rotate', 'Rotate & Flip Image', 'images', 'Rotate 90° or flip a photo', { accepts: [...img], keywords: ['rotate image', 'flip image', 'rotate photo'] }),
  def('image-filters', 'Image Filters', 'images', 'Grayscale, sepia, invert and more', { accepts: [...img], keywords: ['image filters', 'grayscale photo', 'sepia filter'] }),
  def('image-watermark', 'Watermark Image', 'images', 'Add a text watermark to a photo', { accepts: [...img], keywords: ['watermark image', 'add watermark'] }),
  def('image-to-base64', 'Image to Base64', 'images', 'Encode a picture as a data URL', { accepts: [...img], keywords: ['image to base64', 'data url', 'base64 image'] }),
  def('rounded-corners', 'Rounded Corners', 'images', 'Round the corners of an image', { accepts: [...img], keywords: ['rounded corners', 'round image'] }),
  def('placeholder-image', 'Placeholder Image', 'images', 'Generate a solid or patterned placeholder', { keywords: ['placeholder image', 'dummy image', 'lorem picsum alternative'] }),
  def('favicon-generator', 'Favicon Generator', 'images', 'Make a PNG favicon from an image or letter', { accepts: [...img], keywords: ['favicon generator', 'ico maker'] }),
  def('strip-exif', 'Strip Image Metadata', 'images', 'Re-encode a photo without EXIF data', { accepts: [...img], keywords: ['strip exif', 'remove metadata', 'privacy photo'] }),

  // PDF
  def('pdf-editor', 'PDF Editor', 'pdf', 'Reorder, rotate, delete pages and add a watermark', {
    popular: true, accepts: [...pdf],
    keywords: ['pdf editor', 'edit pdf online', 'rotate pdf pages', 'delete pdf pages'],
    howTo: ['Drop a PDF. Thumbnails of every page appear.', 'Reorder, rotate or delete pages.', 'Optionally add a text watermark.', 'Download the edited PDF. Nothing is uploaded.'],
    description: `Edit PDF files in your browser with ${BRAND.name}. Reorder, rotate and delete pages, then add a watermark if you need one. Files never leave your device.`,
  }),
  def('pdf-rotate', 'Rotate PDF', 'pdf', 'Rotate every page (or a range) by 90°', { accepts: [...pdf], keywords: ['rotate pdf', 'rotate pdf pages'] }),
  def('pdf-watermark', 'PDF Watermark', 'pdf', 'Stamp a text watermark on every page', { accepts: [...pdf], keywords: ['pdf watermark', 'stamp pdf'] }),
  def('pdf-to-images', 'PDF to Images', 'pdf', 'Export each page as PNG or JPG', { accepts: [...pdf], keywords: ['pdf to images', 'pdf to png', 'pdf to jpg'] }),
  def('pdf-page-numbers', 'PDF Page Numbers', 'pdf', 'Add page numbers to a PDF', { accepts: [...pdf], keywords: ['pdf page numbers', 'paginate pdf'] }),
  def('pdf-info', 'PDF Info & Metadata', 'pdf', 'See page sizes and edit title/author', { accepts: [...pdf], keywords: ['pdf metadata', 'pdf info', 'pdf properties'] }),
  def('pdf-extract-text', 'Extract Text from PDF', 'pdf', 'Copy the text layer out of a PDF', { accepts: [...pdf], keywords: ['extract text from pdf', 'pdf to text'] }),

  // Data
  def('csv-studio', 'CSV Studio', 'data', 'Edit a spreadsheet of CSV data in the browser', {
    popular: true, accepts: ['.csv', 'text/csv'],
    keywords: ['csv editor', 'csv studio', 'edit csv online'],
    howTo: ['Drop a CSV file or paste table text.', 'Edit cells, add or remove rows and columns, and sort.', 'Export as CSV or JSON. All editing stays on your device.'],
    description: `Open and edit CSV files as a spreadsheet in your browser with ${BRAND.name}'s CSV Studio. Sort, add rows, and export. No upload.`,
  }),
  def('json-studio', 'JSON Studio', 'data', 'Explore and edit JSON as a tree or as text', {
    popular: true, accepts: ['.json', 'application/json'],
    keywords: ['json editor', 'json studio', 'json tree view'],
    howTo: ['Paste JSON or drop a .json file.', 'Switch between the tree and the raw editor.', 'Add, edit or remove keys, then copy or download the result.'],
    description: `Inspect and edit JSON in a tree or as text with ${BRAND.name}'s JSON Studio. Runs entirely in your browser.`,
  }),
  def('yaml-json', 'YAML ↔ JSON', 'data', 'Convert YAML to JSON and back', { accepts: ['.yaml', '.yml', '.json'], keywords: ['yaml to json', 'json to yaml'] }),
  def('xml-json', 'XML ↔ JSON', 'data', 'Convert XML to JSON and back', { accepts: ['.xml', '.json', 'application/xml'], keywords: ['xml to json', 'json to xml'] }),
  def('json-diff', 'JSON Diff', 'data', 'Compare two JSON documents', { accepts: ['.json'], keywords: ['json diff', 'compare json'] }),
  def('json-flatten', 'Flatten / Unflatten JSON', 'data', 'Turn nested JSON into dotted keys', { accepts: ['.json'], keywords: ['flatten json', 'unflatten json'] }),
  def('json-merge', 'Merge JSON', 'data', 'Deep-merge two JSON values', { accepts: ['.json'], keywords: ['merge json', 'combine json'] }),
  def('csv-to-markdown', 'CSV to Markdown Table', 'data', 'Turn a CSV into a Markdown table', { accepts: ['.csv'], keywords: ['csv to markdown', 'markdown table'] }),
  def('csv-to-html', 'CSV to HTML Table', 'data', 'Turn a CSV into an HTML table', { accepts: ['.csv'], keywords: ['csv to html', 'html table'] }),
  def('csv-transpose', 'Transpose CSV', 'data', 'Swap rows and columns of a table', { accepts: ['.csv'], keywords: ['transpose csv', 'pivot rows columns'] }),
  def('query-string', 'Query String ↔ JSON', 'data', 'Parse or build URL query strings', { keywords: ['query string', 'qs to json', 'url params'] }),

  // Developer
  def('hmac-generator', 'HMAC Generator', 'developer', 'HMAC-SHA-1/256/384/512 in the browser', { keywords: ['hmac', 'hmac sha256', 'message authentication'] }),
  def('md5-hash', 'MD5 Hash', 'developer', 'Legacy MD5 checksums (not for security)', { accepts: ['*'], keywords: ['md5', 'md5 hash', 'md5 checksum'] }),
  def('aes-encrypt', 'AES Encrypt / Decrypt', 'developer', 'AES-GCM with a password, via Web Crypto', { keywords: ['aes encrypt', 'aes-gcm', 'encrypt text'] }),
  def('jwt-encoder', 'JWT Encoder', 'developer', 'Build an unsigned or HS256 JWT', { keywords: ['jwt encoder', 'create jwt', 'sign jwt'] }),
  def('nanoid-generator', 'Nanoid Generator', 'developer', 'Generate compact random IDs', { keywords: ['nanoid', 'id generator'] }),
  def('cron-explainer', 'Cron Explainer', 'developer', 'Translate a cron expression into English', { keywords: ['cron explainer', 'cron parser', 'crontab'] }),
  def('mime-lookup', 'MIME Type Lookup', 'developer', 'Look up MIME types by extension', { keywords: ['mime type', 'content-type lookup'] }),
  def('http-status-codes', 'HTTP Status Codes', 'developer', 'Look up what a status code means', { keywords: ['http status codes', '404 meaning'] }),
  def('css-minifier', 'CSS Minifier', 'developer', 'Minify a CSS stylesheet', { accepts: ['.css', 'text/css'], keywords: ['css minifier', 'minify css'] }),
  def('html-minifier', 'HTML Minifier & Beautifier', 'developer', 'Minify or pretty-print HTML', { accepts: ['.html', 'text/html'], keywords: ['html minifier', 'beautify html'] }),
  def('sql-formatter', 'SQL Formatter', 'developer', 'Pretty-print a SQL query', { accepts: ['.sql'], keywords: ['sql formatter', 'format sql'] }),
  def('crc32-hash', 'CRC-32 Checksum', 'developer', 'CRC-32 of text or a file', { accepts: ['*'], keywords: ['crc32', 'crc-32 checksum'] }),
  def('unicode-inspector', 'Unicode Inspector', 'developer', 'Code points, names and escapes', { keywords: ['unicode inspector', 'code point', 'utf-8'] }),
  def('punycode-converter', 'Punycode Converter', 'developer', 'IDN domain ↔ Punycode', { keywords: ['punycode', 'idn', 'xn--'] }),
  def('gitignore-generator', 'Gitignore Generator', 'developer', 'A starter .gitignore for common stacks', { keywords: ['.gitignore generator', 'gitignore'] }),
  def('license-generator', 'License Generator', 'developer', 'MIT, Apache 2.0, ISC or Unlicense text', { keywords: ['mit license generator', 'apache license'] }),
  def('env-parser', 'ENV File Parser', 'developer', 'Parse .env files to JSON', { accepts: ['.env', 'text/plain'], keywords: ['env parser', 'dotenv to json'] }),
  def('json-to-types', 'JSON to TypeScript', 'developer', 'Infer TypeScript interfaces from JSON', { accepts: ['.json'], keywords: ['json to typescript', 'ts interface from json'] }),

  // Text
  def('lorem-ipsum', 'Lorem Ipsum Generator', 'text', 'Placeholder paragraphs for layouts', { keywords: ['lorem ipsum', 'dummy text', 'placeholder text'] }),
  def('slug-generator', 'Slug Generator', 'text', 'Turn a title into a URL slug', { keywords: ['slug generator', 'slugify', 'url slug'] }),
  def('extract-emails', 'Extract Emails', 'text', 'Pull email addresses out of text', { accepts: [...txt], keywords: ['extract emails', 'find email addresses'] }),
  def('extract-urls', 'Extract URLs', 'text', 'Pull http(s) links out of text', { accepts: [...txt], keywords: ['extract urls', 'find links'] }),
  def('word-frequency', 'Word Frequency', 'text', 'Count how often each word appears', { accepts: [...txt], keywords: ['word frequency', 'word counter frequency'] }),
  def('reverse-text', 'Reverse Text', 'text', 'Reverse characters, words or lines', { keywords: ['reverse text', 'backwards text'] }),
  def('line-numbers', 'Add Line Numbers', 'text', 'Number every line of a document', { accepts: [...txt], keywords: ['add line numbers', 'number lines'] }),
  def('prefix-suffix-lines', 'Prefix / Suffix Lines', 'text', 'Add text at the start or end of each line', { accepts: [...txt], keywords: ['prefix lines', 'suffix lines'] }),
  def('wrap-text', 'Wrap Text', 'text', 'Hard-wrap lines to a given width', { accepts: [...txt], keywords: ['wrap text', 'word wrap'] }),
  def('remove-line-breaks', 'Remove Line Breaks', 'text', 'Join wrapped lines back into paragraphs', { accepts: [...txt], keywords: ['remove line breaks', 'join lines'] }),
  def('rot13', 'ROT13', 'text', 'Encode or decode ROT13 cipher text', { keywords: ['rot13', 'caesar cipher'] }),
  def('morse-code', 'Morse Code', 'text', 'Text ↔ Morse code', { keywords: ['morse code', 'morse translator'] }),
  def('text-to-binary', 'Text ↔ Binary', 'text', 'UTF-8 text to 8-bit binary and back', { keywords: ['text to binary', 'binary to text'] }),
  def('nato-phonetic', 'NATO Phonetic Alphabet', 'text', 'Spell text with Alfa, Bravo, Charlie…', { keywords: ['nato phonetic alphabet', 'alpha bravo'] }),
  def('remove-emojis', 'Remove Emojis', 'text', 'Strip emoji characters from text', { accepts: [...txt], keywords: ['remove emojis', 'strip emoji'] }),
  def('markdown-table-generator', 'Markdown Table Generator', 'text', 'Build a Markdown table from CSV or cells', { accepts: ['.csv'], keywords: ['markdown table generator'] }),
  def('html-to-markdown', 'HTML to Markdown', 'text', 'Convert simple HTML to Markdown', { accepts: ['.html'], keywords: ['html to markdown', 'html2md'] }),
  def('list-compare', 'Compare Lists', 'text', 'Find items only in A, only in B, or in both', { accepts: [...txt], keywords: ['compare lists', 'list diff', 'intersection'] }),

  // Design
  def('color-harmony', 'Color Harmony', 'design', 'Complementary, triadic and analogous colours', { keywords: ['color harmony', 'complementary colors', 'color scheme'] }),
  def('palette-from-image', 'Palette from Image', 'design', 'Pick the main colours out of a photo', { accepts: [...img], keywords: ['palette from image', 'extract colors', 'color palette'] }),
  def('tint-shade', 'Tints & Shades', 'design', 'Lighter and darker steps of a colour', { keywords: ['tints and shades', 'color tints'] }),
  def('box-shadow-generator', 'Box Shadow Generator', 'design', 'Build a CSS box-shadow visually', { keywords: ['box shadow generator', 'css box-shadow'] }),
  def('border-radius-generator', 'Border Radius Generator', 'design', 'Preview and copy CSS border-radius', { keywords: ['border radius generator', 'css rounded corners'] }),
  def('css-filter-generator', 'CSS Filter Generator', 'design', 'Preview CSS filter() values', { keywords: ['css filter generator', 'css filters'] }),
  def('typography-scale', 'Typography Scale', 'design', 'Modular type sizes in px and rem', { keywords: ['typography scale', 'modular scale', 'type scale'] }),
  def('color-blindness', 'Color Blindness Simulator', 'design', 'See a colour as protanopia, deuteranopia or tritanopia', { keywords: ['color blindness simulator', 'protanopia'] }),
  def('svg-to-png', 'SVG to PNG', 'design', 'Rasterize an SVG in the browser', { accepts: ['.svg', 'image/svg+xml'], keywords: ['svg to png', 'convert svg'] }),
  def('random-color', 'Random Color', 'design', 'Generate random hex colours', { keywords: ['random color', 'random hex color'] }),

  // Utilities
  def('timezone-converter', 'Time Zone Converter', 'utilities', 'Convert a time across world time zones', { keywords: ['timezone converter', 'world clock', 'convert time zone'] }),
  def('date-difference', 'Date Difference', 'utilities', 'Count days between two dates', { keywords: ['date difference', 'days between dates'] }),
  def('date-calculator', 'Date Calculator', 'utilities', 'Add or subtract years, months and days', { keywords: ['date calculator', 'add days to date'] }),
  def('age-calculator', 'Age Calculator', 'utilities', 'Exact age in years, months and days', { keywords: ['age calculator', 'exact age'] }),
  def('week-number', 'Week Number', 'utilities', 'ISO week number of a date', { keywords: ['week number', 'iso week'] }),
  def('roman-numerals', 'Roman Numerals', 'utilities', 'Arabic numbers ↔ Roman numerals', { keywords: ['roman numerals', 'convert roman'] }),
  def('number-to-words', 'Number to Words', 'utilities', 'Spell out a number in English', { keywords: ['number to words', 'numbers to text'] }),
  def('px-rem-converter', 'px ↔ rem Converter', 'utilities', 'Convert CSS px and rem values', { keywords: ['px to rem', 'rem converter'] }),
  def('cooking-converter', 'Cooking Converter', 'utilities', 'Cups, tablespoons, grams and more', { keywords: ['cooking converter', 'cup to gram'] }),
  def('url-parser', 'URL Parser', 'utilities', 'Split a URL into its parts', { keywords: ['url parser', 'parse url'] }),

  // Calculators
  def('bmi-calculator', 'BMI Calculator', 'calculators', 'Body mass index from height and weight', { keywords: ['bmi calculator', 'body mass index'] }),
  def('tip-calculator', 'Tip Calculator', 'calculators', 'Tip and split a bill', { keywords: ['tip calculator', 'split bill'] }),
  def('discount-calculator', 'Discount Calculator', 'calculators', 'Sale price after a percentage off', { keywords: ['discount calculator', 'sale price'] }),
  def('loan-calculator', 'Loan Calculator', 'calculators', 'Monthly payments and interest', { keywords: ['loan calculator', 'amortization', 'monthly payment'] }),
  def('vat-calculator', 'VAT / Tax Calculator', 'calculators', 'Add or extract a tax percentage', { keywords: ['vat calculator', 'tax calculator', 'gst'] }),
  def('simple-interest', 'Simple Interest Calculator', 'calculators', 'Interest without compounding', { keywords: ['simple interest calculator'] }),
  def('random-number', 'Random Number Generator', 'calculators', 'Random integers in a range', { keywords: ['random number generator', 'rng'] }),
  def('statistics-calculator', 'Statistics Calculator', 'calculators', 'Mean, median, mode and standard deviation', { keywords: ['statistics calculator', 'mean median mode', 'standard deviation'] }),
  def('lcm-gcd', 'LCM & GCD Calculator', 'calculators', 'Least common multiple and greatest common divisor', { keywords: ['lcm calculator', 'gcd calculator', 'hcf'] }),
  def('prime-checker', 'Prime Checker & Factors', 'calculators', 'Test primality and list prime factors', { keywords: ['prime checker', 'prime factors'] }),
  def('quadratic-calculator', 'Quadratic Equation Solver', 'calculators', 'Roots of ax² + bx + c = 0', { keywords: ['quadratic formula', 'quadratic equation solver'] }),
  def('permutation-combination', 'Permutation & Combination', 'calculators', 'nPr and nCr', { keywords: ['permutation calculator', 'combination calculator', 'ncr npr'] }),
  def('salary-calculator', 'Salary Calculator', 'calculators', 'Hourly, monthly and yearly pay', { keywords: ['salary calculator', 'hourly to yearly'] }),
  def('roi-calculator', 'ROI Calculator', 'calculators', 'Return on investment as a percentage', { keywords: ['roi calculator', 'return on investment'] }),
  def('ean-checksum', 'Barcode Check Digit', 'calculators', 'EAN-8, UPC-A and EAN-13 check digits', { keywords: ['ean checksum', 'upc check digit', 'barcode check digit'] }),

  // Security
  def('password-strength', 'Password Strength Checker', 'security', 'Estimate entropy without sending the password', { keywords: ['password strength', 'password checker'] }),
  def('totp-generator', 'TOTP Generator', 'security', '6-digit codes from a Base32 secret', { keywords: ['totp generator', 'authenticator code', '2fa'] }),
  def('backup-codes', 'Backup Code Generator', 'security', 'One-time style recovery codes', { keywords: ['backup codes', 'recovery codes', '2fa backup'] }),
  def('random-bytes', 'Random Bytes / Hex', 'security', 'Cryptographic random hex strings', { keywords: ['random bytes', 'random hex'] }),

  // Video
  def('video-to-gif', 'Video to GIF', 'video', 'Turn a local video clip into an animated GIF', {
    popular: true, accepts: ['.mp4', '.webm', '.mov', 'video/'],
    keywords: ['video to gif', 'mp4 to gif', 'convert video to gif'],
    howTo: ['Drop a video file. It is never uploaded.', 'Set the start and end time, frame rate and width.', 'Click Convert and download the GIF.'],
    description: `Convert a video to an animated GIF in your browser with ${BRAND.name}. Trim the clip, choose the size and frame rate, and download. No upload.`,
  }),
  def('video-thumbnail', 'Video Thumbnail', 'video', 'Capture a still frame from a video', { accepts: ['.mp4', '.webm', '.mov', 'video/'], keywords: ['video thumbnail', 'capture frame', 'video screenshot'] }),

  // SEO
  def('meta-tag-generator', 'Meta Tag Generator', 'seo', 'Title, description and Open Graph tags', { keywords: ['meta tag generator', 'og tags', 'open graph generator'] }),
  def('open-graph-generator', 'Open Graph Preview', 'seo', 'Preview how a link may look when shared', { keywords: ['open graph preview', 'og preview', 'social preview'] }),
  def('robots-txt-generator', 'Robots.txt Generator', 'seo', 'Build a robots.txt file', { keywords: ['robots.txt generator'] }),
  def('sitemap-generator', 'Sitemap.xml Generator', 'seo', 'Build a sitemap from a list of URLs', { keywords: ['sitemap generator', 'xml sitemap'] }),
  def('keyword-density', 'Keyword Density', 'seo', 'Word frequency as a percentage of the text', { accepts: [...txt, '.md'], keywords: ['keyword density', 'keyword frequency'] }),
  def('utm-builder', 'UTM Builder', 'seo', 'Add UTM parameters to a campaign URL', { keywords: ['utm builder', 'utm generator', 'campaign url'] }),
  def('json-ld-generator', 'JSON-LD Generator', 'seo', 'A basic WebSite structured-data snippet', { keywords: ['json-ld generator', 'schema.org generator'] }),
  def('iframe-embed', 'Embed Code Generator', 'seo', 'Safe-ish iframe embed markup', { keywords: ['iframe generator', 'embed code'] }),
];
