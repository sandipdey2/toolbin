/** PDF helpers on top of pdf-lib (loaded on demand so other pages stay small). */

export async function loadPdfLib() {
  return import('pdf-lib');
}

export async function loadPdf(file: Blob) {
  const { PDFDocument } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  try {
    return await PDFDocument.load(bytes, { ignoreEncryption: false });
  } catch (e) {
    const msg = (e as Error).message || '';
    if (/encrypt/i.test(msg)) throw new Error('This PDF is encrypted or password-protected and cannot be processed.');
    throw new Error('Could not read this file as a PDF.');
  }
}

export async function mergePdfs(files: Blob[]): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const out = await PDFDocument.create();
  for (const f of files) {
    const src = await loadPdf(f);
    const pages = await out.copyPages(src, src.getPageIndices());
    pages.forEach((p) => out.addPage(p));
  }
  return out.save({ useObjectStreams: true });
}

/** Parse "1-3, 5, 8-10" into zero-based page indices (order preserved, duplicates removed). */
export function parsePageRanges(spec: string, pageCount: number): number[] {
  const out: number[] = [];
  const parts = spec.split(',').map((s) => s.trim()).filter(Boolean);
  if (!parts.length) throw new Error('Enter at least one page or range, e.g. 1-3, 5.');
  for (const p of parts) {
    const m = p.match(/^(\d+)?\s*-\s*(\d+)?$/);
    if (m) {
      const start = m[1] ? +m[1] : 1;
      const end = m[2] ? +m[2] : pageCount;
      if (start < 1 || end > pageCount || start > end) throw new Error(`Range "${p}" is outside 1–${pageCount}.`);
      for (let i = start; i <= end; i++) if (!out.includes(i - 1)) out.push(i - 1);
    } else if (/^\d+$/.test(p)) {
      const n = +p;
      if (n < 1 || n > pageCount) throw new Error(`Page ${n} is outside 1–${pageCount}.`);
      if (!out.includes(n - 1)) out.push(n - 1);
    } else throw new Error(`Could not understand "${p}". Use numbers and ranges like 1-3, 5.`);
  }
  return out;
}

export async function extractPages(file: Blob, indices: number[]): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const src = await loadPdf(file);
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, indices);
  pages.forEach((p) => out.addPage(p));
  return out.save({ useObjectStreams: true });
}

export async function compressPdfBasic(file: Blob): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const src = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false }).catch(() => {
    throw new Error('Could not read this PDF (it may be encrypted).');
  });
  src.setTitle('');
  src.setAuthor('');
  src.setSubject('');
  src.setKeywords([]);
  src.setProducer('');
  src.setCreator('');
  return src.save({ useObjectStreams: true, addDefaultPage: false, objectsPerTick: 200 });
}

export type PageSize = 'fit' | 'a4' | 'letter';
const SIZES: Record<Exclude<PageSize, 'fit'>, [number, number]> = { a4: [595.28, 841.89], letter: [612, 792] };

export async function imagesToPdf(images: { blob: Blob; type: string }[], opts: { pageSize: PageSize; margin: number; orientation: 'auto' | 'portrait' | 'landscape' }): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const doc = await PDFDocument.create();
  for (const im of images) {
    let bytes: ArrayBuffer = await im.blob.arrayBuffer();
    let isPng = im.type === 'image/png';
    if (!isPng && im.type !== 'image/jpeg') {
      // convert others (webp etc.) to PNG via canvas
      const { loadImage, drawToCanvas, canvasToBlob } = await import('./image');
      const img = await loadImage(im.blob);
      const png = await canvasToBlob(drawToCanvas(img, img.width, img.height), 'image/png');
      bytes = await png.arrayBuffer();
      isPng = true;
    }
    const embedded = isPng ? await doc.embedPng(bytes) : await doc.embedJpg(bytes).catch(async () => {
      // some JPEGs (CMYK) fail; re-encode via canvas
      const { loadImage, drawToCanvas, canvasToBlob } = await import('./image');
      const img = await loadImage(im.blob);
      const png = await canvasToBlob(drawToCanvas(img, img.width, img.height), 'image/png');
      return doc.embedPng(await png.arrayBuffer());
    });
    let pw: number, ph: number;
    if (opts.pageSize === 'fit') {
      pw = embedded.width + opts.margin * 2;
      ph = embedded.height + opts.margin * 2;
    } else {
      [pw, ph] = SIZES[opts.pageSize];
      const landscape = opts.orientation === 'landscape' || (opts.orientation === 'auto' && embedded.width > embedded.height);
      if (landscape) [pw, ph] = [ph, pw];
    }
    const page = doc.addPage([pw, ph]);
    const availW = pw - opts.margin * 2;
    const availH = ph - opts.margin * 2;
    const scale = Math.min(availW / embedded.width, availH / embedded.height);
    const w = embedded.width * scale;
    const h = embedded.height * scale;
    page.drawImage(embedded, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
  }
  return doc.save({ useObjectStreams: true });
}

/** Minimal ZIP (store, no compression) writer for bundling split pages. */
export function zipStore(files: { name: string; data: Uint8Array }[]): Blob {
  const enc = new TextEncoder();
  const crcTable = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  const crc32 = (buf: Uint8Array) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const u16 = (n: number) => [n & 0xff, (n >>> 8) & 0xff];
  const u32 = (n: number) => [n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff];
  for (const f of files) {
    const name = enc.encode(f.name);
    const crc = crc32(f.data);
    const local = new Uint8Array([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(f.data.length), ...u32(f.data.length), ...u16(name.length), ...u16(0)]);
    parts.push(local, name, f.data);
    central.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(f.data.length), ...u32(f.data.length), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset)]), name);
    offset += local.length + name.length + f.data.length;
  }
  const cdSize = central.reduce((s, p) => s + p.length, 0);
  const end = new Uint8Array([0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cdSize), ...u32(offset), ...u16(0)]);
  return new Blob([...parts, ...central, end] as BlobPart[], { type: 'application/zip' });
}


function normRotation(n: number): 0 | 90 | 180 | 270 {
  const a = ((Math.round(n / 90) * 90) % 360 + 360) % 360;
  return (a === 90 || a === 180 || a === 270 ? a : 0) as 0 | 90 | 180 | 270;
}

export async function rotatePdfPages(file: Blob, amount: 90 | 180 | 270, indices?: number[]): Promise<Uint8Array> {
  const { degrees: deg } = await loadPdfLib();
  const src = await loadPdf(file);
  const pages = src.getPages();
  const set = indices ? new Set(indices) : null;
  for (let i = 0; i < pages.length; i++) {
    if (set && !set.has(i)) continue;
    const current = pages[i].getRotation().angle;
    pages[i].setRotation(deg(normRotation(current + amount)));
  }
  return src.save({ useObjectStreams: true });
}

export async function deletePdfPages(file: Blob, indices: number[]): Promise<Uint8Array> {
  const src = await loadPdf(file);
  const keep = src.getPageIndices().filter((i) => !indices.includes(i));
  if (!keep.length) throw new Error('A PDF must keep at least one page.');
  return extractPages(file, keep);
}

export async function reorderPdfPages(file: Blob, order: number[]): Promise<Uint8Array> {
  return extractPages(file, order);
}

export async function watermarkPdf(
  file: Blob,
  text: string,
  opts: { opacity?: number; fontSize?: number; rotate?: number; color?: [number, number, number] } = {},
): Promise<Uint8Array> {
  const { rgb, StandardFonts, degrees: deg } = await loadPdfLib();
  const src = await loadPdf(file);
  const font = await src.embedFont(StandardFonts.HelveticaBold);
  const color = rgb(...(opts.color ?? [0.6, 0.6, 0.6]));
  const angle = opts.rotate ?? -35;
  const opacity = opts.opacity ?? 0.28;
  for (const page of src.getPages()) {
    const { width, height } = page.getSize();
    const fontSize = opts.fontSize ?? Math.max(24, Math.min(width, height) / 8);
    const tw = font.widthOfTextAtSize(text, fontSize);
    page.drawText(text, {
      x: (width - tw) / 2,
      y: height / 2,
      size: fontSize,
      font,
      color,
      opacity,
      rotate: deg(angle),
    });
  }
  return src.save({ useObjectStreams: true });
}

export async function addPageNumbers(
  file: Blob,
  opts: { format?: string; fontSize?: number; position?: 'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' } = {},
): Promise<Uint8Array> {
  const { StandardFonts, rgb } = await loadPdfLib();
  const src = await loadPdf(file);
  const font = await src.embedFont(StandardFonts.Helvetica);
  const total = src.getPageCount();
  const fontSize = opts.fontSize ?? 10;
  const position = opts.position ?? 'bottom-center';
  const format = opts.format ?? 'Page {n} of {total}';
  src.getPages().forEach((page, i) => {
    const label = format.replace(/\{n\}/g, String(i + 1)).replace(/\{total\}/g, String(total));
    const { width, height } = page.getSize();
    const tw = font.widthOfTextAtSize(label, fontSize);
    const margin = 24;
    let x = (width - tw) / 2;
    let y = margin;
    if (position === 'bottom-right') x = width - tw - margin;
    if (position === 'bottom-left') x = margin;
    if (position === 'top-center') y = height - margin - fontSize;
    page.drawText(label, { x, y, size: fontSize, font, color: rgb(0.2, 0.2, 0.2) });
  });
  return src.save({ useObjectStreams: true });
}

export async function readPdfInfo(file: Blob) {
  const src = await loadPdf(file);
  const pages = src.getPages().map((p, i) => {
    const { width, height } = p.getSize();
    return { page: i + 1, width: Math.round(width * 10) / 10, height: Math.round(height * 10) / 10, rotation: p.getRotation().angle };
  });
  return {
    pageCount: src.getPageCount(),
    title: src.getTitle() || '',
    author: src.getAuthor() || '',
    subject: src.getSubject() || '',
    creator: src.getCreator() || '',
    producer: src.getProducer() || '',
    pages,
    bytes: file.size,
  };
}

export async function setPdfMetadata(file: Blob, meta: { title?: string; author?: string; subject?: string }) {
  const src = await loadPdf(file);
  if (meta.title !== undefined) src.setTitle(meta.title);
  if (meta.author !== undefined) src.setAuthor(meta.author);
  if (meta.subject !== undefined) src.setSubject(meta.subject);
  return src.save({ useObjectStreams: true });
}

export type RasterOpts = { quality: number; scale: number; grayscale?: boolean };

/** Rebuild the PDF by rendering each page to JPEG. Effective on scanned / image-heavy PDFs. */
export async function compressPdfRaster(file: Blob, opts: RasterOpts, onProgress?: (done: number, total: number) => void): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const { openPdfJs, renderPdfPage, closePdfJs } = await import('./pdfjs');
  const data = new Uint8Array(await file.arrayBuffer());
  const src = await openPdfJs(data);
  const out = await PDFDocument.create();
  const total = src.numPages;
  for (let i = 1; i <= total; i++) {
    const canvas = await renderPdfPage(src, i, { scale: opts.scale, grayscale: opts.grayscale });
    const blob: Blob = await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode a page as JPEG.'))), 'image/jpeg', opts.quality),
    );
    const img = await out.embedJpg(await blob.arrayBuffer());
    // Keep visual size in PDF points: canvas is CSS pixels at 72 DPI * scale, so page size = canvas / scale.
    const pw = canvas.width / opts.scale;
    const ph = canvas.height / opts.scale;
    const page = out.addPage([pw, ph]);
    page.drawImage(img, { x: 0, y: 0, width: pw, height: ph });
    onProgress?.(i, total);
  }
  await closePdfJs(src);
  return out.save({ useObjectStreams: true });
}

export async function compressPdfAuto(
  file: Blob,
  opts: RasterOpts,
  onProgress?: (msg: string) => void,
): Promise<{ bytes: Uint8Array; method: 'structural' | 'raster'; original: number }> {
  onProgress?.('Rewriting structure…');
  const structural = await compressPdfBasic(file);
  onProgress?.('Recompressing pages as images…');
  const raster = await compressPdfRaster(file, opts, (d, t) => onProgress?.(`Rendering page ${d} of ${t}…`));
  const method = raster.length < structural.length ? 'raster' : 'structural';
  const bytes = method === 'raster' ? raster : structural;
  return { bytes, method, original: file.size };
}
