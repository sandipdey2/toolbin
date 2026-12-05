import { h, dropZone, button, field, select, checkbox, statusBox, downloadBlob, formatBytes, baseName, clear } from '../lib/dom';
import { mergePdfs, loadPdf, parsePageRanges, extractPages, compressPdfBasic, compressPdfRaster, compressPdfAuto, imagesToPdf, zipStore, type PageSize } from '../lib/pdf';

interface Item { file: File }

function reorderList(items: Item[], onChange: () => void, describe?: (it: Item) => string) {
  const list = h('ol', { class: 'file-list numbered' });
  const render = () => {
    clear(list);
    items.forEach((it, i) => {
      const up = button('↑', () => { if (i > 0) { [items[i - 1], items[i]] = [items[i], items[i - 1]]; render(); onChange(); } }, 'ghost');
      up.setAttribute('aria-label', `Move ${it.file.name} up`);
      const down = button('↓', () => { if (i < items.length - 1) { [items[i + 1], items[i]] = [items[i], items[i + 1]]; render(); onChange(); } }, 'ghost');
      down.setAttribute('aria-label', `Move ${it.file.name} down`);
      const rm = button('Remove', () => { items.splice(i, 1); render(); onChange(); }, 'ghost');
      list.append(h('li', {}, h('span', { class: 'file-name' }, describe ? describe(it) : `${it.file.name} · ${formatBytes(it.file.size)}`), h('div', { class: 'btn-row' }, up, down, rm)));
    });
  };
  render();
  return { list, render };
}

export function mergePdf(root: HTMLElement) {
  const items: Item[] = [];
  const st = statusBox();
  const rl = reorderList(items, () => {});
  const zone = dropZone({ accept: 'application/pdf,.pdf', multiple: true, label: 'Drop PDF files here or click to browse', hint: 'Add two or more PDFs', onFiles: (f) => { items.push(...f.filter((x) => /\.pdf$/i.test(x.name) || x.type === 'application/pdf').map((file) => ({ file }))); rl.render(); st.set(''); } });
  const run = button('Merge PDFs', async () => {
    if (items.length < 2) return st.set('Add at least two PDF files.', 'error');
    st.set('Merging…');
    try {
      const out = await mergePdfs(items.map((i) => i.file));
      downloadBlob(out, 'merged.pdf', 'application/pdf');
      st.set(`Merged ${items.length} files (${formatBytes(out.length)}). Download started.`, 'ok');
    } catch (e) {
      st.set((e as Error).message, 'error');
    }
  }, 'primary');
  root.append(zone, rl.list, h('div', { class: 'btn-row' }, run), st.el);
}

export function splitPdf(root: HTMLElement) {
  let file: File | null = null;
  let pages = 0;
  const st = statusBox();
  const info = h('p', { class: 'muted' });
  const ranges = h('input', { type: 'text', class: 'input', placeholder: 'e.g. 1-3, 5, 8-10' });
  const zone = dropZone({
    accept: 'application/pdf,.pdf', label: 'Drop a PDF here or click to browse',
    onFiles: async (f) => {
      try {
        const doc = await loadPdf(f[0]);
        file = f[0];
        pages = doc.getPageCount();
        info.textContent = `${file.name} · ${pages} page${pages === 1 ? '' : 's'} · ${formatBytes(file.size)}`;
        st.set('');
      } catch (e) {
        st.set((e as Error).message, 'error');
      }
    },
  });
  const extract = button('Extract pages', async () => {
    if (!file) return st.set('Please choose a PDF first.', 'error');
    try {
      const idx = parsePageRanges(ranges.value, pages);
      const out = await extractPages(file, idx);
      downloadBlob(out, `${baseName(file.name)}-pages.pdf`, 'application/pdf');
      st.set(`Extracted ${idx.length} page${idx.length === 1 ? '' : 's'} (${formatBytes(out.length)}).`, 'ok');
    } catch (e) {
      st.set((e as Error).message, 'error');
    }
  }, 'primary');
  const splitAll = button('Split into single pages (ZIP)', async () => {
    if (!file) return st.set('Please choose a PDF first.', 'error');
    st.set('Splitting…');
    try {
      const parts: { name: string; data: Uint8Array }[] = [];
      for (let i = 0; i < pages; i++) parts.push({ name: `${baseName(file.name)}-page-${i + 1}.pdf`, data: await extractPages(file, [i]) });
      const zip = zipStore(parts);
      downloadBlob(zip, `${baseName(file.name)}-split.zip`, 'application/zip');
      st.set(`Created a ZIP with ${pages} single-page PDFs.`, 'ok');
    } catch (e) {
      st.set((e as Error).message, 'error');
    }
  });
  root.append(zone, info, field('Pages to extract', ranges, 'Separate with commas. Leave open-ended like "3-" for page 3 to the end.'), h('div', { class: 'btn-row' }, extract, splitAll), st.el);
}

export function compressPdf(root: HTMLElement) {
  let file: File | null = null;
  const st = statusBox();
  const info = h('p', { class: 'muted' });
  const result = h('div', {});
  const mode = select([['auto', 'Auto (pick the smaller result)'], ['raster', 'Recompress pages as JPEG (best for scans)'], ['structural', 'Structural rewrite only']], 'auto');
  const quality = h('input', { type: 'range', min: 30, max: 92, value: 62, class: 'range' });
  const qLabel = h('span', { class: 'muted' }, '62%');
  quality.addEventListener('input', () => (qLabel.textContent = `${quality.value}%`));
  const scale = select([['1', '72 DPI (small)'], ['1.39', '100 DPI'], ['1.67', '120 DPI'], ['2.08', '150 DPI'], ['2.78', '200 DPI']], '1.67');
  const gray = checkbox('Grayscale');
  const zone = dropZone({
    accept: 'application/pdf,.pdf', label: 'Drop a PDF here or click to browse',
    onFiles: async (f) => {
      try {
        await loadPdf(f[0]);
        file = f[0];
        info.textContent = `${file.name} · ${formatBytes(file.size)}`;
        result.replaceChildren();
        st.set('');
      } catch (e) {
        st.set((e as Error).message, 'error');
      }
    },
  });
  const run = button('Compress', async () => {
    if (!file) return st.set('Please choose a PDF first.', 'error');
    st.set('Compressing…');
    try {
      const opts = { quality: +quality.value / 100, scale: +scale.value, grayscale: gray.input.checked };
      let out: Uint8Array;
      let note = '';
      if (mode.value === 'structural') {
        out = await compressPdfBasic(file);
        note = 'Structural rewrite (metadata stripped, object streams compressed).';
      } else if (mode.value === 'raster') {
        out = await compressPdfRaster(file, opts, (d, t) => st.set(`Rendering page ${d} of ${t}…`));
        note = 'Pages were redrawn as JPEG. Text is no longer selectable.';
      } else {
        const auto = await compressPdfAuto(file, opts, (m) => st.set(m));
        out = auto.bytes;
        note = auto.method === 'raster' ? 'Auto chose JPEG recompression (smaller than a structural rewrite). Text is no longer selectable.' : 'Auto kept the structural rewrite because it was smaller.';
      }
      const smaller = out.length < file.size;
      const pct = Math.round((1 - out.length / file.size) * 100);
      result.replaceChildren(
        h('p', {}, `Original: ${formatBytes(file.size)} → Result: ${formatBytes(out.length)} ${smaller ? `(${pct}% smaller)` : '(no reduction)'}`),
        h('p', { class: 'muted small' }, note),
        button('Download PDF', () => downloadBlob(out, `${baseName(file!.name)}-compressed.pdf`, 'application/pdf'), 'primary'),
      );
      st.set(smaller ? 'Done.' : 'The file could not be reduced with these settings. Try a lower JPEG quality or a lower DPI.', smaller ? 'ok' : 'info');
    } catch (e) {
      st.set((e as Error).message, 'error');
    }
  }, 'primary');
  root.append(
    zone, info,
    h('div', { class: 'controls' }, field('Mode', mode), h('div', { class: 'field' }, h('label', {}, 'JPEG quality ', qLabel), quality), field('Resolution', scale), h('div', { class: 'field' }, gray.wrap)),
    h('div', { class: 'btn-row' }, run), st.el, result,
    h('p', { class: 'muted small' }, 'Structural mode only rewrites the file. For scanned or photo-heavy PDFs, choose "Recompress pages as JPEG" or Auto — this redraws each page as an image and can shrink files much more, at the cost of selectable text.'),
  );
}

export function imagesToPdfTool(root: HTMLElement) {
  const items: Item[] = [];
  const st = statusBox();
  const rl = reorderList(items, () => {});
  const size = select([['fit', 'Fit page to image'], ['a4', 'A4'], ['letter', 'US Letter']], 'a4');
  const orient = select([['auto', 'Auto (follow image)'], ['portrait', 'Portrait'], ['landscape', 'Landscape']], 'auto');
  const margin = h('input', { type: 'number', class: 'input', min: 0, value: 24 });
  const zone = dropZone({ accept: 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp', multiple: true, label: 'Drop images here or click to browse', hint: 'JPG, PNG or WebP · one image per page', onFiles: (f) => { items.push(...f.map((file) => ({ file }))); rl.render(); } });
  const run = button('Create PDF', async () => {
    if (!items.length) return st.set('Add at least one image.', 'error');
    st.set('Building PDF…');
    try {
      const out = await imagesToPdf(items.map((i) => ({ blob: i.file, type: i.file.type || (/\.png$/i.test(i.file.name) ? 'image/png' : 'image/jpeg') })), { pageSize: size.value as PageSize, margin: Math.max(0, +margin.value || 0), orientation: orient.value as 'auto' | 'portrait' | 'landscape' });
      downloadBlob(out, 'images.pdf', 'application/pdf');
      st.set(`Created a ${items.length}-page PDF (${formatBytes(out.length)}).`, 'ok');
    } catch (e) {
      st.set((e as Error).message, 'error');
    }
  }, 'primary');
  root.append(zone, rl.list, h('div', { class: 'controls' }, field('Page size', size), field('Orientation', orient), field('Margin (pt)', margin)), h('div', { class: 'btn-row' }, run), st.el);
}
