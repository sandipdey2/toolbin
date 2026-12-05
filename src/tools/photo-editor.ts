import { h, dropZone, button, field, select, statusBox, downloadBlob, formatBytes, baseName } from '../lib/dom';
import { loadImage, canvasToBlob, EXT, type ImgFormat } from '../lib/image';

export function photoEditor(root: HTMLElement) {
  const st = statusBox();
  const canvas = h('canvas', { class: 'editor-canvas', width: 800, height: 500 });
  const wrap = h('div', { class: 'editor-canvas-wrap' }, canvas);
  const ctx = canvas.getContext('2d')!;
  let source: ImageBitmap | HTMLImageElement | null = null;
  let fileName = 'photo';
  let angle = 0;
  let flipX = false, flipY = false;
  const bright = h('input', { type: 'range', min: -100, max: 100, value: 0, class: 'range' });
  const contrast = h('input', { type: 'range', min: -100, max: 100, value: 0, class: 'range' });
  const satur = h('input', { type: 'range', min: -100, max: 100, value: 0, class: 'range' });
  const filter = select([['none', 'None'], ['grayscale', 'Grayscale'], ['sepia', 'Sepia'], ['invert', 'Invert']], 'none');
  const caption = h('input', { type: 'text', class: 'input', placeholder: 'Optional caption' });
  const fmt = select([['image/png', 'PNG'], ['image/jpeg', 'JPG'], ['image/webp', 'WebP']], 'image/jpeg');
  const bL = h('span', { class: 'muted' }, '0');
  const cL = h('span', { class: 'muted' }, '0');
  const sL = h('span', { class: 'muted' }, '0');

  const paint = () => {
    if (!source) return;
    const rad = (angle * Math.PI) / 180;
    const swap = angle % 180 !== 0;
    const w = swap ? source.height : source.width;
    const h = swap ? source.width : source.height;
    canvas.width = w;
    canvas.height = h;
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(rad);
    ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
    ctx.filter = `brightness(${100 + +bright.value}%) contrast(${100 + +contrast.value}%) saturate(${100 + +satur.value}%)`;
    ctx.drawImage(source, -source.width / 2, -source.height / 2);
    ctx.restore();
    if (filter.value !== 'none') {
      const img = ctx.getImageData(0, 0, w, h);
      const d = img.data;
      if (filter.value === 'grayscale') for (let i = 0; i < d.length; i += 4) { const y = 0.299*d[i]+0.587*d[i+1]+0.114*d[i+2]; d[i]=d[i+1]=d[i+2]=y; }
      if (filter.value === 'sepia') for (let i = 0; i < d.length; i += 4) { const r=d[i],g=d[i+1],b=d[i+2]; d[i]=Math.min(255,r*0.393+g*0.769+b*0.189); d[i+1]=Math.min(255,r*0.349+g*0.686+b*0.168); d[i+2]=Math.min(255,r*0.272+g*0.534+b*0.131); }
      if (filter.value === 'invert') for (let i = 0; i < d.length; i += 4) { d[i]=255-d[i]; d[i+1]=255-d[i+1]; d[i+2]=255-d[i+2]; }
      ctx.putImageData(img, 0, 0);
    }
    if (caption.value.trim()) {
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.fillRect(0, h - 56, w, 56);
      ctx.fillStyle = '#fff';
      ctx.font = '600 22px ui-sans-serif, system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(caption.value, w / 2, h - 22);
    }
    bL.textContent = bright.value;
    cL.textContent = contrast.value;
    sL.textContent = satur.value;
  };

  // simple crop: click-drag on canvas
  let drag: { x: number; y: number; w: number; h: number } | null = null;
  let start: { x: number; y: number } | null = null;
  const scale = (ev: MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((ev.clientX - r.left) / r.width) * canvas.width, y: ((ev.clientY - r.top) / r.height) * canvas.height };
  };
  canvas.addEventListener('mousedown', (ev) => { if (!source) return; start = scale(ev); drag = null; });
  canvas.addEventListener('mousemove', (ev) => {
    if (!start || !source) return;
    const p = scale(ev);
    drag = { x: Math.min(start.x, p.x), y: Math.min(start.y, p.y), w: Math.abs(p.x - start.x), h: Math.abs(p.y - start.y) };
    paint();
    if (drag && drag.w > 4 && drag.h > 4) {
      ctx.save();
      ctx.strokeStyle = '#5b4bff';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(drag.x, drag.y, drag.w, drag.h);
      ctx.restore();
    }
  });
  window.addEventListener('mouseup', () => { start = null; });

  const applyCrop = button('Apply crop', () => {
    if (!drag || drag.w < 4 || drag.h < 4) return st.set('Drag on the image to choose a crop, then apply.', 'error');
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(drag.w));
    c.height = Math.max(1, Math.round(drag.h));
    c.getContext('2d')!.drawImage(canvas, drag.x, drag.y, drag.w, drag.h, 0, 0, c.width, c.height);
    const img = new Image();
    img.onload = () => { source = img; angle = 0; flipX = flipY = false; drag = null; paint(); st.set('Cropped.', 'ok'); };
    img.src = c.toDataURL('image/png');
  });

  const zone = dropZone({
    accept: 'image/*', label: 'Drop a photo to edit',
    onFiles: async (f) => {
      source = await loadImage(f[0]);
      fileName = baseName(f[0].name);
      angle = 0; flipX = flipY = false;
      bright.value = contrast.value = satur.value = '0';
      filter.value = 'none'; caption.value = '';
      drag = null;
      paint();
      st.set(`${f[0].name} · ${source.width}×${source.height} · ${formatBytes(f[0].size)}`);
    },
  });

  const download = button('Download', async () => {
    if (!source) return st.set('Open a photo first.', 'error');
    paint();
    const type = fmt.value as ImgFormat;
    const blob = await canvasToBlob(canvas, type, 0.92);
    downloadBlob(blob, `${fileName}-edited.${EXT[type]}`);
  }, 'primary');

  [bright, contrast, satur, filter, caption].forEach((el) => el.addEventListener('input', paint));

  root.append(
    zone,
    wrap,
    h('div', { class: 'controls wrap' },
      h('div', { class: 'btn-row' }, button('90°', () => { angle = (angle + 90) % 360; paint(); }), button('Flip H', () => { flipX = !flipX; paint(); }), button('Flip V', () => { flipY = !flipY; paint(); }), applyCrop),
    ),
    h('div', { class: 'controls' },
      h('div', { class: 'field' }, h('label', {}, 'Brightness ', bL), bright),
      h('div', { class: 'field' }, h('label', {}, 'Contrast ', cL), contrast),
      h('div', { class: 'field' }, h('label', {}, 'Saturation ', sL), satur),
      field('Filter', filter), field('Caption', caption), field('Download as', fmt),
    ),
    h('div', { class: 'btn-row' }, download, button('Reset sliders', () => { bright.value = contrast.value = satur.value = '0'; filter.value = 'none'; paint(); }, 'ghost')),
    st.el,
    h('p', { class: 'muted small' }, 'Drag on the picture to select a crop, then click Apply crop. All editing stays in this tab.'),
  );
}

export const mounts = { 'photo-editor': photoEditor };
