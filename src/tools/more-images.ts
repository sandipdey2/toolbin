import { h, dropZone, button, field, select, checkbox, statusBox, downloadBlob, formatBytes, baseName, outputArea, textarea } from '../lib/dom';
import { encodeImage, loadImage, drawToCanvas, canvasToBlob, EXT, type ImgFormat } from '../lib/image';
import { bytesToBase64 } from '../lib/encoding';

function preview(blob: Blob, alt: string) {
  const img = h('img', { alt, class: 'preview-img' });
  img.src = URL.createObjectURL(blob);
  return img;
}

async function asCanvas(file: Blob, w?: number, h?: number) {
  const img = await loadImage(file);
  return { img, canvas: drawToCanvas(img, w ?? img.width, h ?? img.height), width: img.width, height: img.height };
}

export function imageRotate(root: HTMLElement) {
  let file: File | null = null;
  const st = statusBox();
  const result = h('div', { class: 'result-grid' });
  const info = h('p', { class: 'muted' });
  const zone = dropZone({ accept: 'image/*', label: 'Drop an image', onFiles: async (f) => { file = f[0]; const i = await loadImage(file); info.textContent = `${file.name} · ${i.width}×${i.height}`; result.replaceChildren(); } });
  const apply = async (deg: number, flipX = false, flipY = false) => {
    if (!file) return st.set('Choose an image first.', 'error');
    const img = await loadImage(file);
    const rad = (deg * Math.PI) / 180;
    const swap = deg % 180 !== 0;
    const w = swap ? img.height : img.width;
    const outH = swap ? img.width : img.height;
    const c = document.createElement('canvas');
    c.width = w; c.height = outH;
    const ctx = c.getContext('2d')!;
    ctx.translate(w / 2, outH / 2);
    ctx.rotate(rad);
    ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
    const type = (file.type === 'image/png' || file.type === 'image/webp' ? file.type : 'image/jpeg') as ImgFormat;
    const blob = await canvasToBlob(c, type, 0.92);
    result.replaceChildren(h('figure', {}, preview(blob, 'Result'), h('figcaption', {}, `${w}×${outH} · ${formatBytes(blob.size)}`)), button('Download', () => downloadBlob(blob, `${baseName(file!.name)}-rotated.${EXT[type]}`), 'primary'));
    st.set('Done.', 'ok');
  };
  root.append(zone, info, h('div', { class: 'btn-row wrap' },
    button('90° CW', () => apply(90), 'primary'), button('90° CCW', () => apply(270)), button('180°', () => apply(180)),
    button('Flip H', () => apply(0, true, false)), button('Flip V', () => apply(0, false, true)),
  ), st.el, result);
}

export function imageFilters(root: HTMLElement) {
  let file: File | null = null;
  const st = statusBox();
  const result = h('div', { class: 'result-grid' });
  const zone = dropZone({ accept: 'image/*', label: 'Drop an image', onFiles: (f) => { file = f[0]; result.replaceChildren(); } });
  const filters: [string, (d: Uint8ClampedArray) => void][] = [
    ['Grayscale', (d) => { for (let i = 0; i < d.length; i += 4) { const y = 0.299*d[i]+0.587*d[i+1]+0.114*d[i+2]; d[i]=d[i+1]=d[i+2]=y; } }],
    ['Sepia', (d) => { for (let i = 0; i < d.length; i += 4) { const r=d[i],g=d[i+1],b=d[i+2]; d[i]=Math.min(255, r*0.393+g*0.769+b*0.189); d[i+1]=Math.min(255, r*0.349+g*0.686+b*0.168); d[i+2]=Math.min(255, r*0.272+g*0.534+b*0.131); } }],
    ['Invert', (d) => { for (let i = 0; i < d.length; i += 4) { d[i]=255-d[i]; d[i+1]=255-d[i+1]; d[i+2]=255-d[i+2]; } }],
    ['Saturate', (d) => { for (let i = 0; i < d.length; i += 4) { const y=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2]; d[i]=Math.min(255, y+(d[i]-y)*1.6); d[i+1]=Math.min(255, y+(d[i+1]-y)*1.6); d[i+2]=Math.min(255, y+(d[i+2]-y)*1.6); } }],
    ['Contrast', (d) => { const f=1.4; for (let i = 0; i < d.length; i += 4) { d[i]=Math.max(0,Math.min(255,(d[i]-128)*f+128)); d[i+1]=Math.max(0,Math.min(255,(d[i+1]-128)*f+128)); d[i+2]=Math.max(0,Math.min(255,(d[i+2]-128)*f+128)); } }],
  ];
  const apply = async (fn: (d: Uint8ClampedArray) => void, name: string) => {
    if (!file) return st.set('Choose an image first.', 'error');
    const img = await loadImage(file);
    const c = drawToCanvas(img, img.width, img.height);
    const ctx = c.getContext('2d')!;
    const data = ctx.getImageData(0, 0, c.width, c.height);
    fn(data.data);
    ctx.putImageData(data, 0, 0);
    const blob = await canvasToBlob(c, 'image/png');
    result.replaceChildren(h('figure', {}, preview(blob, name), h('figcaption', {}, name)), button('Download', () => downloadBlob(blob, `${baseName(file!.name)}-${name.toLowerCase()}.png`), 'primary'));
    st.set('Done.', 'ok');
  };
  root.append(zone, h('div', { class: 'btn-row wrap' }, ...filters.map(([n, fn]) => button(n, () => apply(fn, n), 'secondary'))), st.el, result);
}

export function imageWatermark(root: HTMLElement) {
  let file: File | null = null;
  const st = statusBox();
  const text = h('input', { type: 'text', class: 'input', value: 'Confidential' });
  const size = h('input', { type: 'number', class: 'input', value: 48, min: 8 });
  const color = h('input', { type: 'color', value: '#ffffff', class: 'color-input' });
  const op = h('input', { type: 'range', min: 10, max: 100, value: 40, class: 'range' });
  const result = h('div', { class: 'result-grid' });
  const zone = dropZone({ accept: 'image/*', label: 'Drop an image', onFiles: (f) => { file = f[0]; } });
  const run = button('Apply watermark', async () => {
    if (!file) return st.set('Choose an image first.', 'error');
    const img = await loadImage(file);
    const c = drawToCanvas(img, img.width, img.height);
    const ctx = c.getContext('2d')!;
    ctx.font = `bold ${+size.value || 48}px ui-sans-serif, system-ui, sans-serif`;
    ctx.fillStyle = color.value;
    ctx.globalAlpha = (+op.value || 40) / 100;
    ctx.translate(c.width / 2, c.height / 2);
    ctx.rotate(-Math.PI / 6);
    ctx.textAlign = 'center';
    ctx.fillText(text.value, 0, 0);
    const blob = await canvasToBlob(c, 'image/png');
    result.replaceChildren(h('figure', {}, preview(blob, 'Watermarked'), h('figcaption', {}, formatBytes(blob.size))), button('Download', () => downloadBlob(blob, `${baseName(file!.name)}-wm.png`), 'primary'));
    st.set('Done.', 'ok');
  }, 'primary');
  root.append(zone, h('div', { class: 'controls' }, field('Text', text), field('Size', size), field('Color', color), field('Opacity', op)), h('div', { class: 'btn-row' }, run), st.el, result);
}

export function imageToBase64(root: HTMLElement) {
  const out = outputArea({ label: 'Data URL', filename: 'image.txt', rows: 8 });
  const prev = h('div', {});
  const st = statusBox();
  const zone = dropZone({ accept: 'image/*', label: 'Drop an image to encode', onFiles: async (f) => {
    const bytes = new Uint8Array(await f[0].arrayBuffer());
    const mime = f[0].type || 'application/octet-stream';
    const url = `data:${mime};base64,${bytesToBase64(bytes)}`;
    out.ta.value = url;
    prev.replaceChildren(h('img', { src: url, class: 'preview-img', alt: 'Preview' }));
    st.set(`${f[0].name} · ${formatBytes(f[0].size)} · ${url.length.toLocaleString()} characters.`, 'ok');
  } });
  root.append(zone, prev, out.el, st.el);
}

export function roundedCorners(root: HTMLElement) {
  let file: File | null = null;
  const r = h('input', { type: 'range', min: 0, max: 50, value: 15, class: 'range' });
  const label = h('span', { class: 'muted' }, '15%');
  r.addEventListener('input', () => (label.textContent = `${r.value}%`));
  const st = statusBox();
  const result = h('div', { class: 'result-grid' });
  const zone = dropZone({ accept: 'image/*', label: 'Drop an image', onFiles: (f) => { file = f[0]; } });
  const run = button('Apply', async () => {
    if (!file) return st.set('Choose an image first.', 'error');
    const img = await loadImage(file);
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const ctx = c.getContext('2d')!;
    const rad = Math.min(img.width, img.height) * (+r.value / 100);
    ctx.beginPath();
    (ctx as CanvasRenderingContext2D).roundRect(0, 0, img.width, img.height, rad);
    ctx.clip();
    ctx.drawImage(img, 0, 0);
    const blob = await canvasToBlob(c, 'image/png');
    result.replaceChildren(h('figure', {}, preview(blob, 'Rounded'), h('figcaption', {}, formatBytes(blob.size))), button('Download PNG', () => downloadBlob(blob, `${baseName(file!.name)}-round.png`), 'primary'));
    st.set('Done.', 'ok');
  }, 'primary');
  root.append(zone, h('div', { class: 'field' }, h('label', {}, 'Radius ', label), r), h('div', { class: 'btn-row' }, run), st.el, result);
}

export function placeholderImage(root: HTMLElement) {
  const w = h('input', { type: 'number', class: 'input', value: 800, min: 16 });
  const ht = h('input', { type: 'number', class: 'input', value: 450, min: 16 });
  const bg = h('input', { type: 'color', value: '#5b4bff', class: 'color-input' });
  const fg = h('input', { type: 'color', value: '#ffffff', class: 'color-input' });
  const text = h('input', { type: 'text', class: 'input', value: '800 × 450' });
  const result = h('div', { class: 'result-grid' });
  const run = async () => {
    const width = Math.max(16, Math.min(4000, +w.value || 800));
    const height = Math.max(16, Math.min(4000, +ht.value || 450));
    const c = document.createElement('canvas');
    c.width = width; c.height = height;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = bg.value;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = fg.value;
    ctx.font = `600 ${Math.max(16, Math.min(width, height) / 8)}px ui-sans-serif, system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.value || `${width} × ${height}`, width / 2, height / 2);
    const blob = await canvasToBlob(c, 'image/png');
    result.replaceChildren(h('figure', {}, preview(blob, 'Placeholder'), h('figcaption', {}, `${width}×${height} · ${formatBytes(blob.size)}`)), button('Download PNG', () => downloadBlob(blob, `placeholder-${width}x${height}.png`), 'primary'));
  };
  [w, ht, bg, fg, text].forEach((el) => el.addEventListener('input', () => { text.placeholder = `${w.value} × ${ht.value}`; }));
  root.append(h('div', { class: 'controls' }, field('Width', w), field('Height', ht), field('Background', bg), field('Text color', fg), field('Label', text)), h('div', { class: 'btn-row' }, button('Generate', run, 'primary')), result);
  run();
}

export function faviconGenerator(root: HTMLElement) {
  let file: File | null = null;
  const letter = h('input', { type: 'text', class: 'input', value: 'T', maxlength: 2 });
  const bg = h('input', { type: 'color', value: '#5b4bff', class: 'color-input' });
  const fg = h('input', { type: 'color', value: '#ffffff', class: 'color-input' });
  const result = h('div', { class: 'result-grid' });
  const st = statusBox();
  const zone = dropZone({ accept: 'image/*', label: 'Optional: drop an image to downscale', onFiles: (f) => { file = f[0]; st.set(`Using ${f[0].name}`); } });
  const run = button('Generate 32×32 and 180×180', async () => {
    const make = async (size: number) => {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const ctx = c.getContext('2d')!;
      const rad = size * 0.22;
      ctx.beginPath();
      (ctx as CanvasRenderingContext2D).roundRect(0, 0, size, size, rad);
      ctx.fillStyle = bg.value;
      ctx.fill();
      if (file) {
        const img = await loadImage(file);
        ctx.save();
        ctx.clip();
        const scale = Math.max(size / img.width, size / img.height);
        ctx.drawImage(img, (size - img.width * scale) / 2, (size - img.height * scale) / 2, img.width * scale, img.height * scale);
        ctx.restore();
      } else {
        ctx.fillStyle = fg.value;
        ctx.font = `700 ${size * 0.52}px ui-sans-serif, system-ui`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText((letter.value || 'T').slice(0, 2), size / 2, size / 2 + size * 0.03);
      }
      return canvasToBlob(c, 'image/png');
    };
    const a = await make(32);
    const b = await make(180);
    result.replaceChildren(
      h('figure', {}, preview(a, '32'), h('figcaption', {}, '32×32'), button('Download', () => downloadBlob(a, 'favicon-32.png'))),
      h('figure', {}, preview(b, '180'), h('figcaption', {}, '180×180 Apple touch'), button('Download', () => downloadBlob(b, 'apple-touch-icon.png'))),
    );
  }, 'primary');
  root.append(zone, h('div', { class: 'controls' }, field('Letter (if no image)', letter), field('Background', bg), field('Letter color', fg)), h('div', { class: 'btn-row' }, run), st.el, result);
}

export function stripExif(root: HTMLElement) {
  let file: File | null = null;
  const st = statusBox();
  const result = h('div', { class: 'result-grid' });
  const zone = dropZone({ accept: 'image/*', label: 'Drop a photo', onFiles: (f) => { file = f[0]; st.set(`${f[0].name} · ${formatBytes(f[0].size)}`); } });
  const run = button('Strip metadata', async () => {
    if (!file) return st.set('Choose an image first.', 'error');
    const type = (file.type === 'image/png' || file.type === 'image/webp' ? file.type : 'image/jpeg') as ImgFormat;
    const { blob, width, height } = await encodeImage(file, { type, quality: 0.92 });
    result.replaceChildren(h('p', {}, `Original ${formatBytes(file.size)} → Re-encoded ${formatBytes(blob.size)} (${width}×${height}). EXIF and other metadata are not copied.`), button('Download', () => downloadBlob(blob, `${baseName(file!.name)}-clean.${EXT[type]}`), 'primary'));
    st.set('Done. Re-encoding redraws the pixels and drops metadata.', 'ok');
  }, 'primary');
  root.append(zone, h('div', { class: 'btn-row' }, run), st.el, result);
}

export function imageCrop(root: HTMLElement) {
  let file: File | null = null;
  let ow = 0, oh = 0;
  const st = statusBox();
  const x = h('input', { type: 'number', class: 'input', value: 0, min: 0 });
  const y = h('input', { type: 'number', class: 'input', value: 0, min: 0 });
  const w = h('input', { type: 'number', class: 'input', min: 1 });
  const ht = h('input', { type: 'number', class: 'input', min: 1 });
  const ratio = select([['free', 'Free'], ['1', '1:1'], ['1.777', '16:9'], ['1.333', '4:3'], ['1.5', '3:2']], 'free');
  const result = h('div', { class: 'result-grid' });
  const zone = dropZone({ accept: 'image/*', label: 'Drop an image', onFiles: async (f) => {
    file = f[0];
    const img = await loadImage(file);
    ow = img.width; oh = img.height;
    x.value = '0'; y.value = '0'; w.value = String(ow); ht.value = String(oh);
    st.set(`${file.name} · ${ow}×${oh}`);
  } });
  ratio.addEventListener('change', () => {
    if (ratio.value === 'free' || !+w.value) return;
    ht.value = String(Math.round(+w.value / +ratio.value));
  });
  const run = button('Crop', async () => {
    if (!file) return st.set('Choose an image first.', 'error');
    const sx = Math.max(0, +x.value || 0), sy = Math.max(0, +y.value || 0);
    const sw = Math.max(1, +w.value || ow), sh = Math.max(1, +ht.value || oh);
    const img = await loadImage(file);
    const c = document.createElement('canvas');
    c.width = sw; c.height = sh;
    c.getContext('2d')!.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    const blob = await canvasToBlob(c, 'image/png');
    result.replaceChildren(h('figure', {}, preview(blob, 'Cropped'), h('figcaption', {}, `${sw}×${sh} · ${formatBytes(blob.size)}`)), button('Download', () => downloadBlob(blob, `${baseName(file!.name)}-crop.png`), 'primary'));
    st.set('Done.', 'ok');
  }, 'primary');
  root.append(zone, h('div', { class: 'controls' }, field('X', x), field('Y', y), field('Width', w), field('Height', ht), field('Ratio', ratio)), h('div', { class: 'btn-row' }, run), st.el, result);
}

export function paletteFromImage(root: HTMLElement) {
  const st = statusBox();
  const pal = h('div', { class: 'result-grid' });
  const zone = dropZone({ accept: 'image/*', label: 'Drop a photo', onFiles: async (f) => {
    const img = await loadImage(f[0]);
    const c = drawToCanvas(img, 80, Math.max(1, Math.round((80 * img.height) / img.width)));
    const data = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    const buckets = new Map<string, number>();
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 80) continue;
      const key = [data[i], data[i + 1], data[i + 2]].map((v) => Math.round(v / 24) * 24).join(',');
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
    const top = [...buckets.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    pal.replaceChildren(...top.map(([k]) => {
      const [r, g, b] = k.split(',').map(Number);
      const hex = '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
      return h('figure', {}, h('div', { class: 'swatch', style: `background:${hex};width:80px;height:80px;border-radius:10px;border:1px solid var(--border)` }), h('figcaption', { class: 'mono' }, hex));
    }));
    st.set(`Found ${top.length} dominant colours.`, 'ok');
  } });
  root.append(zone, st.el, pal);
}

export function svgToPng(root: HTMLElement) {
  const ta = textarea('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><circle cx="100" cy="100" r="80" fill="#5b4bff"/></svg>', 10);
  const w = h('input', { type: 'number', class: 'input', value: 512, min: 16 });
  const st = statusBox();
  const result = h('div', { class: 'result-grid' });
  const run = button('Convert', async () => {
    try {
      const svg = ta.value.trim();
      if (!svg.includes('<svg')) throw new Error('Paste an SVG document.');
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const img = await loadImage(blob);
      const width = +w.value || img.width;
      const height = Math.round((width * img.height) / img.width);
      const png = await canvasToBlob(drawToCanvas(img, width, height), 'image/png');
      result.replaceChildren(h('figure', {}, preview(png, 'PNG'), h('figcaption', {}, `${width}×${height} · ${formatBytes(png.size)}`)), button('Download PNG', () => downloadBlob(png, 'image.png'), 'primary'));
      st.set('Done.', 'ok');
    } catch (e) {
      st.set((e as Error).message, 'error');
    }
  }, 'primary');
  const zone = dropZone({ accept: '.svg,image/svg+xml', label: 'Drop an .svg file', onFiles: async (f) => { ta.value = await f[0].text(); } });
  root.append(zone, field('SVG markup', ta), field('Output width (px)', w), h('div', { class: 'btn-row' }, run), st.el, result);
}

export const mounts = {
  'image-crop': imageCrop,
  'image-rotate': imageRotate,
  'image-filters': imageFilters,
  'image-watermark': imageWatermark,
  'image-to-base64': imageToBase64,
  'rounded-corners': roundedCorners,
  'placeholder-image': placeholderImage,
  'favicon-generator': faviconGenerator,
  'strip-exif': stripExif,
  'palette-from-image': paletteFromImage,
  'svg-to-png': svgToPng,
};
