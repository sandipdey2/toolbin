/** Lazy pdf.js loader with a module worker, used for previews, text extraction and raster compression. */
import type { PDFDocumentProxy } from 'pdfjs-dist';

let ready: Promise<typeof import('pdfjs-dist')> | null = null;

export function loadPdfJs() {
  if (!ready) {
    ready = import('pdfjs-dist').then((pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
      return pdfjs;
    });
  }
  return ready;
}

export async function openPdfJs(data: ArrayBuffer | Uint8Array): Promise<PDFDocumentProxy> {
  const pdfjs = await loadPdfJs();
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  // Copy: pdf.js detaches the buffer in some builds.
  const copy = bytes.slice();
  return pdfjs.getDocument({ data: copy, verbosity: 0 }).promise;
}

export async function renderPdfPage(
  doc: PDFDocumentProxy,
  pageNumber: number,
  opts: { scale?: number; grayscale?: boolean } = {},
): Promise<HTMLCanvasElement> {
  const page = await doc.getPage(pageNumber);
  const scale = opts.scale ?? 1;
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  await page.render({ canvasContext: ctx, viewport, canvas }).promise;
  if (opts.grayscale) {
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const y = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0;
      d[i] = d[i + 1] = d[i + 2] = y;
    }
    ctx.putImageData(img, 0, 0);
  }
  return canvas;
}

export async function extractPdfText(data: ArrayBuffer | Uint8Array): Promise<string> {
  const doc = await openPdfJs(data);
  const parts: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const tc = await page.getTextContent();
    const line = tc.items
      .map((it) => ('str' in it ? it.str : ''))
      .join(' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/[ \t]{2,}/g, ' ');
    parts.push(line.trim());
  }
  await closePdfJs(doc);
  return parts.join('\n\n');
}

export async function closePdfJs(doc: PDFDocumentProxy) {
  const d = doc as unknown as { destroy?: () => Promise<void>; cleanup?: () => unknown };
  if (typeof d.destroy === 'function') await d.destroy();
  else d.cleanup?.();
}
