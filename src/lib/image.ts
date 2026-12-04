/** Browser image helpers built on canvas (no uploads). */

export type ImgFormat = 'image/png' | 'image/jpeg' | 'image/webp';
export const EXT: Record<ImgFormat, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

export async function loadImage(file: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
    } catch {
      /* fall through */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export function drawToCanvas(img: ImageBitmap | HTMLImageElement, w: number, h: number, background?: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const ctx = c.getContext('2d')!;
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, c.width, c.height);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

export function canvasToBlob(c: HTMLCanvasElement, type: ImgFormat, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error(`This browser cannot export ${type}.`))), type, quality),
  );
}

export function fitWithin(w: number, h: number, maxW?: number, maxH?: number) {
  let scale = 1;
  if (maxW && w > maxW) scale = Math.min(scale, maxW / w);
  if (maxH && h > maxH) scale = Math.min(scale, maxH / h);
  return { width: Math.round(w * scale), height: Math.round(h * scale) };
}

export async function encodeImage(file: Blob, opts: { type: ImgFormat; quality?: number; width?: number; height?: number; maxWidth?: number; maxHeight?: number; background?: string }) {
  const img = await loadImage(file);
  let w = opts.width ?? img.width;
  let h = opts.height ?? img.height;
  ({ width: w, height: h } = fitWithin(w, h, opts.maxWidth, opts.maxHeight));
  const bg = opts.type === 'image/jpeg' ? opts.background ?? '#ffffff' : opts.background;
  const canvas = drawToCanvas(img, w, h, bg);
  const blob = await canvasToBlob(canvas, opts.type, opts.type === 'image/png' ? undefined : opts.quality);
  return { blob, width: canvas.width, height: canvas.height, originalWidth: img.width, originalHeight: img.height };
}
