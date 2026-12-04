/** Maps tool slugs to lazily-loaded UI modules, so each page only downloads the code it needs. */
export type ToolMount = (root: HTMLElement) => void;
type Loader = () => Promise<ToolMount>;

const images = () => import('./images');
const pdf = () => import('./pdf');
const data = () => import('./data');
const dev = () => import('./developer');
const text = () => import('./text');
const design = () => import('./design');
const util = () => import('./utilities');

export const TOOL_LOADERS: Record<string, Loader> = {
  'image-compress': async () => (await images()).compressImage,
  'image-convert': async () => (await images()).convertImage,
  'image-resize': async () => (await images()).resizeImage,
  'merge-pdf': async () => (await pdf()).mergePdf,
  'split-pdf': async () => (await pdf()).splitPdf,
  'compress-pdf': async () => (await pdf()).compressPdf,
  'images-to-pdf': async () => (await pdf()).imagesToPdfTool,
  'json-formatter': async () => (await data()).jsonFormatter,
  'csv-to-json': async () => (await data()).csvToJsonTool,
  'json-to-csv': async () => (await data()).jsonToCsvTool,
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
  'word-counter': async () => (await text()).wordCounter,
  'case-converter': async () => (await text()).caseConverter,
  'remove-duplicate-lines': async () => (await text()).removeDuplicateLinesTool,
  'sort-lines': async () => (await text()).sortLinesTool,
  'text-cleaner': async () => (await text()).textCleaner,
  'find-replace': async () => (await text()).findReplaceTool,
  'markdown-preview': async () => (await text()).markdownPreview,
  'color-converter': async () => (await design()).colorConverter,
  'gradient-generator': async () => (await design()).gradientGenerator,
  'qr-code-generator': async () => (await util()).qrCodeGenerator,
  'unit-converter': async () => (await util()).unitConverter,
  'aspect-ratio': async () => (await util()).aspectRatioTool,
  'compound-interest': async () => (await util()).compoundInterestTool,
  'percentage-calculator': async () => (await util()).percentageCalculator,
  'password-generator': async () => (await util()).passwordGenerator,
};
