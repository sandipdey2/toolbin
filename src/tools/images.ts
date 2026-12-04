import { h, dropZone, button, field, select, checkbox, statusBox, downloadBlob, formatBytes, baseName } from '../lib/dom';
import { encodeImage, loadImage, EXT, type ImgFormat } from '../lib/image';

const FORMAT_OPTS: [string, string][] = [['image/jpeg', 'JPG'], ['image/png', 'PNG'], ['image/webp', 'WebP']];

function preview(blob: Blob, alt: string) {
  const img = h('img', { alt, class: 'preview-img' });
  img.src = URL.createObjectURL(blob);
  return img;
}

export function compressImage(root: HTMLElement) {
  let file: File | null = null;
  const st = statusBox();
  const fmt = select(FORMAT_OPTS, 'image/jpeg');
  const quality = h('input', { type: 'range', min: 10, max: 100, value: 75, class: 'range' });
  const qLabel = h('span', { class: 'muted' }, '75%');
  quality.addEventListener('input', () => (qLabel.textContent = `${quality.value}%`));
  const maxW = h('input', { type: 'number', class: 'input', min: 1, placeholder: 'e.g. 1920' });
  const maxH = h('input', { type: 'number', class: 'input', min: 1, placeholder: 'e.g. 1080' });
  const result = h('div', { class: 'result-grid' });
  const info = h('p', { class: 'muted' });

  const zone = dropZone({
    accept: 'image/*',
    label: 'Drop an image here or click to browse',
    hint: 'JPG, PNG, WebP',
    onFiles: async (files) => {
      file = files[0];
      const img = await loadImage(file);
      info.textContent = `${file.name} · ${img.width} × ${img.height} px · ${formatBytes(file.size)}`;
      st.set('');
      result.replaceChildren();
    },
  });

  const run = button('Compress', async () => {
    if (!file) return st.set('Please choose an image first.', 'error');
    st.set('Compressing…');
    try {
      const type = fmt.value as ImgFormat;
      const { blob, width, height } = await encodeImage(file, { type, quality: +quality.value / 100, maxWidth: +maxW.value || undefined, maxHeight: +maxH.value || undefined });
      const diff = file.size ? Math.round((1 - blob.size / file.size) * 100) : 0;
      result.replaceChildren(
        h('figure', {}, preview(file, 'Original image'), h('figcaption', {}, `Original · ${formatBytes(file.size)}`)),
        h('figure', {}, preview(blob, 'Compressed image'), h('figcaption', {}, `Compressed · ${width} × ${height} px · ${formatBytes(blob.size)} (${diff >= 0 ? `${diff}% smaller` : `${-diff}% larger`})`)),
        h('div', { class: 'btn-row' }, button('Download', () => downloadBlob(blob, `${baseName(file!.name)}-compressed.${EXT[type]}`), 'primary')),
      );
      st.set(diff > 0 ? `Saved ${formatBytes(file.size - blob.size)}.` : 'The result is not smaller. Try a lower quality or smaller dimensions.', diff > 0 ? 'ok' : 'info');
    } catch (e) {
      st.set((e as Error).message, 'error');
    }
  }, 'primary');

  root.append(
    zone,
    info,
    h('div', { class: 'controls' }, field('Output format', fmt), h('div', { class: 'field' }, h('label', {}, 'Quality ', qLabel), quality), field('Max width (px)', maxW), field('Max height (px)', maxH)),
    h('div', { class: 'btn-row' }, run),
    st.el,
    result,
  );
}

export function convertImage(root: HTMLElement) {
  let files: File[] = [];
  const st = statusBox();
  const fmt = select(FORMAT_OPTS, 'image/png');
  const quality = h('input', { type: 'range', min: 10, max: 100, value: 90, class: 'range' });
  const bg = h('input', { type: 'color', value: '#ffffff', class: 'color-input' });
  const list = h('ul', { class: 'file-list' });
  const zone = dropZone({
    accept: 'image/*', multiple: true,
    label: 'Drop images here or click to browse', hint: 'PNG, JPG, WebP, GIF, BMP, AVIF',
    onFiles: (f) => { files = files.concat(f); renderList(); },
  });
  function renderList() {
    list.replaceChildren(...files.map((f, i) => h('li', {}, h('span', {}, `${f.name} · ${formatBytes(f.size)}`), button('Remove', () => { files.splice(i, 1); renderList(); }, 'ghost'))));
  }
  const outputs: { name: string; blob: Blob }[] = [];
  const results = h('div', { class: 'result-grid' });
  const run = button('Convert', async () => {
    if (!files.length) return st.set('Please add at least one image.', 'error');
    st.set('Converting…');
    outputs.length = 0;
    results.replaceChildren();
    const type = fmt.value as ImgFormat;
    try {
      for (const f of files) {
        const { blob } = await encodeImage(f, { type, quality: +quality.value / 100, background: bg.value });
        const name = `${baseName(f.name)}.${EXT[type]}`;
        outputs.push({ name, blob });
        results.append(h('figure', {}, preview(blob, name), h('figcaption', {}, `${name} · ${formatBytes(blob.size)}`), button('Download', () => downloadBlob(blob, name))));
      }
      st.set(`Converted ${outputs.length} image${outputs.length === 1 ? '' : 's'}.`, 'ok');
    } catch (e) {
      st.set((e as Error).message, 'error');
    }
  }, 'primary');

  root.append(zone, list, h('div', { class: 'controls' }, field('Convert to', fmt), field('Quality (JPG/WebP)', quality), field('JPG background', bg, 'Used where the image is transparent')), h('div', { class: 'btn-row' }, run), st.el, results);
}

export function resizeImage(root: HTMLElement) {
  let file: File | null = null;
  let ow = 0, oh = 0;
  const st = statusBox();
  const info = h('p', { class: 'muted' });
  const w = h('input', { type: 'number', class: 'input', min: 1 });
  const hgt = h('input', { type: 'number', class: 'input', min: 1 });
  const pct = h('input', { type: 'number', class: 'input', min: 1, placeholder: 'e.g. 50' });
  const lock = checkbox('Lock aspect ratio', true);
  const fmt = select([['keep', 'Same as original'], ...FORMAT_OPTS] as [string, string][], 'keep');
  const result = h('div', { class: 'result-grid' });

  w.addEventListener('input', () => { if (lock.input.checked && ow && +w.value) hgt.value = String(Math.round((+w.value * oh) / ow)); });
  hgt.addEventListener('input', () => { if (lock.input.checked && oh && +hgt.value) w.value = String(Math.round((+hgt.value * ow) / oh)); });
  pct.addEventListener('input', () => {
    const p = +pct.value;
    if (p > 0 && ow) { w.value = String(Math.round((ow * p) / 100)); hgt.value = String(Math.round((oh * p) / 100)); }
  });

  const zone = dropZone({
    accept: 'image/*', label: 'Drop an image here or click to browse',
    onFiles: async (files) => {
      file = files[0];
      const img = await loadImage(file);
      ow = img.width; oh = img.height;
      w.value = String(ow); hgt.value = String(oh);
      info.textContent = `${file.name} · original ${ow} × ${oh} px · ${formatBytes(file.size)}`;
      result.replaceChildren();
      st.set('');
    },
  });

  const run = button('Resize', async () => {
    if (!file) return st.set('Please choose an image first.', 'error');
    const tw = +w.value, th = +hgt.value;
    if (!(tw > 0 && th > 0)) return st.set('Enter a valid width and height.', 'error');
    try {
      const type = (fmt.value === 'keep' ? (['image/png', 'image/webp'].includes(file.type) ? file.type : 'image/jpeg') : fmt.value) as ImgFormat;
      const { blob } = await encodeImage(file, { type, width: tw, height: th, quality: 0.92 });
      result.replaceChildren(
        h('figure', {}, preview(blob, 'Resized image'), h('figcaption', {}, `${tw} × ${th} px · ${formatBytes(blob.size)}`)),
        h('div', { class: 'btn-row' }, button('Download', () => downloadBlob(blob, `${baseName(file!.name)}-${tw}x${th}.${EXT[type]}`), 'primary')),
      );
      st.set('Resized.', 'ok');
    } catch (e) {
      st.set((e as Error).message, 'error');
    }
  }, 'primary');

  root.append(zone, info, h('div', { class: 'controls' }, field('Width (px)', w), field('Height (px)', hgt), field('Or scale (%)', pct), field('Output format', fmt), h('div', { class: 'field' }, lock.wrap)), h('div', { class: 'btn-row' }, run), st.el, result);
}
