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
