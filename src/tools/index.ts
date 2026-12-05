/** Maps tool slugs to lazily-loaded UI modules, so each page only downloads the code it needs. */
export type ToolMount = (root: HTMLElement) => void;
type Loader = () => Promise<ToolMount>;

const images = () => import('./images');
const moreImages = () => import('./more-images');
const photo = () => import('./photo-editor');
const pdf = () => import('./pdf');
const morePdf = () => import('./more-pdf');
const pdfEdit = () => import('./pdf-editor');
const data = () => import('./data');
const moreData = () => import('./more-data');
const csvStudio = () => import('./csv-studio');
const jsonStudio = () => import('./json-studio');
const dev = () => import('./developer');
const moreDev = () => import('./more-dev');
const text = () => import('./text');
const moreText = () => import('./more-text');
const design = () => import('./design');
const moreDesign = () => import('./more-design');
const util = () => import('./utilities');
const moreUtil = () => import('./more-util');
const calc = () => import('./more-calc');
const security = () => import('./more-security');
const video = () => import('./video');
const seo = () => import('./more-seo');

function fromMounts(load: () => Promise<{ mounts: Record<string, ToolMount> }>, slug: string): Loader {
  return async () => {
    const mod = await load();
    const fn = mod.mounts[slug];
    if (!fn) throw new Error(`Missing mount for ${slug}`);
    return fn;
  };
}

export const TOOL_LOADERS: Record<string, Loader> = {
  // Launch images
  'image-compress': async () => (await images()).compressImage,
  'image-convert': async () => (await images()).convertImage,
  'image-resize': async () => (await images()).resizeImage,
  'photo-editor': async () => (await photo()).photoEditor,
  // More images
  'image-crop': fromMounts(moreImages, 'image-crop'),
  'image-rotate': fromMounts(moreImages, 'image-rotate'),
  'image-filters': fromMounts(moreImages, 'image-filters'),
  'image-watermark': fromMounts(moreImages, 'image-watermark'),
  'image-to-base64': fromMounts(moreImages, 'image-to-base64'),
  'rounded-corners': fromMounts(moreImages, 'rounded-corners'),
  'placeholder-image': fromMounts(moreImages, 'placeholder-image'),
  'favicon-generator': fromMounts(moreImages, 'favicon-generator'),
  'strip-exif': fromMounts(moreImages, 'strip-exif'),
  'palette-from-image': fromMounts(moreImages, 'palette-from-image'),
  'svg-to-png': fromMounts(moreImages, 'svg-to-png'),
  // Launch PDF
  'merge-pdf': async () => (await pdf()).mergePdf,
  'split-pdf': async () => (await pdf()).splitPdf,
  'compress-pdf': async () => (await pdf()).compressPdf,
  'images-to-pdf': async () => (await pdf()).imagesToPdfTool,
  'pdf-editor': async () => (await pdfEdit()).pdfEditor,
  // More PDF
  'pdf-rotate': fromMounts(morePdf, 'pdf-rotate'),
  'pdf-watermark': fromMounts(morePdf, 'pdf-watermark'),
  'pdf-to-images': fromMounts(morePdf, 'pdf-to-images'),
  'pdf-page-numbers': fromMounts(morePdf, 'pdf-page-numbers'),
  'pdf-info': fromMounts(morePdf, 'pdf-info'),
  'pdf-extract-text': fromMounts(morePdf, 'pdf-extract-text'),
  // Launch data
  'json-formatter': async () => (await data()).jsonFormatter,
  'csv-to-json': async () => (await data()).csvToJsonTool,
  'json-to-csv': async () => (await data()).jsonToCsvTool,
  'csv-studio': async () => (await csvStudio()).csvStudio,
  'json-studio': async () => (await jsonStudio()).jsonStudio,
  // More data
  'yaml-json': fromMounts(moreData, 'yaml-json'),
  'xml-json': fromMounts(moreData, 'xml-json'),
  'json-diff': fromMounts(moreData, 'json-diff'),
  'json-flatten': fromMounts(moreData, 'json-flatten'),
  'json-merge': fromMounts(moreData, 'json-merge'),
  'csv-to-markdown': fromMounts(moreData, 'csv-to-markdown'),
  'csv-to-html': fromMounts(moreData, 'csv-to-html'),
  'csv-transpose': fromMounts(moreData, 'csv-transpose'),
  'query-string': fromMounts(moreData, 'query-string'),
  // Launch developer
  'regex-tester': async () => (await dev()).regexTester,
  'diff-checker': async () => (await dev()).diffChecker,
  base64: async () => (await dev()).base64Tool,
  'url-encode': async () => (await dev()).urlEncodeTool,
  'uuid-generator': async () => (await dev()).uuidGenerator,
  'hash-sha256': async () => (await dev()).hashTool,
  'timestamp-converter': async () => (await dev()).timestampConverter,
  'jwt-decoder': async () => (await dev()).jwtDecoder,
  'html-entities': async () => (await dev()).htmlEntities,
  'number-base-converter': async () => (await dev()).numberBaseConverter,
  // More developer
  'hmac-generator': fromMounts(moreDev, 'hmac-generator'),
  'md5-hash': fromMounts(moreDev, 'md5-hash'),
  'aes-encrypt': fromMounts(moreDev, 'aes-encrypt'),
  'jwt-encoder': fromMounts(moreDev, 'jwt-encoder'),
  'nanoid-generator': fromMounts(moreDev, 'nanoid-generator'),
  'cron-explainer': fromMounts(moreDev, 'cron-explainer'),
  'mime-lookup': fromMounts(moreDev, 'mime-lookup'),
  'http-status-codes': fromMounts(moreDev, 'http-status-codes'),
  'css-minifier': fromMounts(moreDev, 'css-minifier'),
  'html-minifier': fromMounts(moreDev, 'html-minifier'),
  'sql-formatter': fromMounts(moreDev, 'sql-formatter'),
  'crc32-hash': fromMounts(moreDev, 'crc32-hash'),
  'unicode-inspector': fromMounts(moreDev, 'unicode-inspector'),
  'punycode-converter': fromMounts(moreDev, 'punycode-converter'),
  'gitignore-generator': fromMounts(moreDev, 'gitignore-generator'),
  'license-generator': fromMounts(moreDev, 'license-generator'),
  'env-parser': fromMounts(moreDev, 'env-parser'),
  'json-to-types': fromMounts(moreDev, 'json-to-types'),
  // Launch text
  'word-counter': async () => (await text()).wordCounter,
  'case-converter': async () => (await text()).caseConverter,
  'remove-duplicate-lines': async () => (await text()).removeDuplicateLinesTool,
  'sort-lines': async () => (await text()).sortLinesTool,
  'text-cleaner': async () => (await text()).textCleaner,
  'find-replace': async () => (await text()).findReplaceTool,
  'markdown-preview': async () => (await text()).markdownPreview,
  // More text
  'lorem-ipsum': fromMounts(moreText, 'lorem-ipsum'),
  'slug-generator': fromMounts(moreText, 'slug-generator'),
  'extract-emails': fromMounts(moreText, 'extract-emails'),
  'extract-urls': fromMounts(moreText, 'extract-urls'),
  'word-frequency': fromMounts(moreText, 'word-frequency'),
  'reverse-text': fromMounts(moreText, 'reverse-text'),
  'line-numbers': fromMounts(moreText, 'line-numbers'),
  'prefix-suffix-lines': fromMounts(moreText, 'prefix-suffix-lines'),
  'wrap-text': fromMounts(moreText, 'wrap-text'),
  'remove-line-breaks': fromMounts(moreText, 'remove-line-breaks'),
  rot13: fromMounts(moreText, 'rot13'),
  'morse-code': fromMounts(moreText, 'morse-code'),
  'text-to-binary': fromMounts(moreText, 'text-to-binary'),
  'nato-phonetic': fromMounts(moreText, 'nato-phonetic'),
  'remove-emojis': fromMounts(moreText, 'remove-emojis'),
  'markdown-table-generator': fromMounts(moreText, 'markdown-table-generator'),
  'html-to-markdown': fromMounts(moreText, 'html-to-markdown'),
  'list-compare': fromMounts(moreText, 'list-compare'),
  // Launch design
  'color-converter': async () => (await design()).colorConverter,
  'gradient-generator': async () => (await design()).gradientGenerator,
  // More design
  'color-harmony': fromMounts(moreDesign, 'color-harmony'),
  'tint-shade': fromMounts(moreDesign, 'tint-shade'),
  'box-shadow-generator': fromMounts(moreDesign, 'box-shadow-generator'),
  'border-radius-generator': fromMounts(moreDesign, 'border-radius-generator'),
  'css-filter-generator': fromMounts(moreDesign, 'css-filter-generator'),
  'typography-scale': fromMounts(moreDesign, 'typography-scale'),
  'color-blindness': fromMounts(moreDesign, 'color-blindness'),
  'random-color': fromMounts(moreDesign, 'random-color'),
  // Launch utilities
  'qr-code-generator': async () => (await util()).qrCodeGenerator,
  'unit-converter': async () => (await util()).unitConverter,
  'aspect-ratio': async () => (await util()).aspectRatioTool,
  'compound-interest': async () => (await util()).compoundInterestTool,
  'percentage-calculator': async () => (await util()).percentageCalculator,
  'password-generator': async () => (await util()).passwordGenerator,
  // More utilities
  'timezone-converter': fromMounts(moreUtil, 'timezone-converter'),
  'date-difference': fromMounts(moreUtil, 'date-difference'),
  'date-calculator': fromMounts(moreUtil, 'date-calculator'),
  'age-calculator': fromMounts(moreUtil, 'age-calculator'),
  'week-number': fromMounts(moreUtil, 'week-number'),
  'roman-numerals': fromMounts(moreUtil, 'roman-numerals'),
  'number-to-words': fromMounts(moreUtil, 'number-to-words'),
  'px-rem-converter': fromMounts(moreUtil, 'px-rem-converter'),
  'cooking-converter': fromMounts(moreUtil, 'cooking-converter'),
  'url-parser': fromMounts(moreUtil, 'url-parser'),
  // Calculators
  'bmi-calculator': fromMounts(calc, 'bmi-calculator'),
  'tip-calculator': fromMounts(calc, 'tip-calculator'),
  'discount-calculator': fromMounts(calc, 'discount-calculator'),
  'loan-calculator': fromMounts(calc, 'loan-calculator'),
  'vat-calculator': fromMounts(calc, 'vat-calculator'),
  'simple-interest': fromMounts(calc, 'simple-interest'),
  'random-number': fromMounts(calc, 'random-number'),
  'statistics-calculator': fromMounts(calc, 'statistics-calculator'),
  'lcm-gcd': fromMounts(calc, 'lcm-gcd'),
  'prime-checker': fromMounts(calc, 'prime-checker'),
  'quadratic-calculator': fromMounts(calc, 'quadratic-calculator'),
  'permutation-combination': fromMounts(calc, 'permutation-combination'),
  'salary-calculator': fromMounts(calc, 'salary-calculator'),
  'roi-calculator': fromMounts(calc, 'roi-calculator'),
  'ean-checksum': fromMounts(calc, 'ean-checksum'),
  // Security
  'password-strength': fromMounts(security, 'password-strength'),
  'totp-generator': fromMounts(security, 'totp-generator'),
  'backup-codes': fromMounts(security, 'backup-codes'),
  'random-bytes': fromMounts(security, 'random-bytes'),
  // Video
  'video-to-gif': async () => (await video()).videoToGif,
  'video-thumbnail': async () => (await video()).videoThumbnail,
  // SEO
  'meta-tag-generator': fromMounts(seo, 'meta-tag-generator'),
  'open-graph-generator': fromMounts(seo, 'open-graph-generator'),
  'robots-txt-generator': fromMounts(seo, 'robots-txt-generator'),
  'sitemap-generator': fromMounts(seo, 'sitemap-generator'),
  'keyword-density': fromMounts(seo, 'keyword-density'),
  'utm-builder': fromMounts(seo, 'utm-builder'),
  'json-ld-generator': fromMounts(seo, 'json-ld-generator'),
  'iframe-embed': fromMounts(seo, 'iframe-embed'),
};
