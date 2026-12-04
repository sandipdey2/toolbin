import { h, dropZone, button, field, select, statusBox, downloadBlob, formatBytes, baseName, clear } from '../lib/dom';
import { mergePdfs, loadPdf, parsePageRanges, extractPages, compressPdfBasic, imagesToPdf, zipStore, type PageSize } from '../lib/pdf';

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
      const out = await compressPdfBasic(file);
      const smaller = out.length < file.size;
      const chosen = smaller ? out : new Uint8Array(await file.arrayBuffer());
      const pct = Math.round((1 - out.length / file.size) * 100);
      result.replaceChildren(
        h('p', {}, `Original: ${formatBytes(file.size)} → Rewritten: ${formatBytes(out.length)} ${smaller ? `(${pct}% smaller)` : '(no reduction)'}`),
        button('Download PDF', () => downloadBlob(chosen, `${baseName(file!.name)}-compressed.pdf`, 'application/pdf'), 'primary'),
      );
      st.set(smaller ? 'Done.' : 'This PDF could not be reduced with the basic method, so the original is kept.', smaller ? 'ok' : 'info');
    } catch (e) {
      st.set((e as Error).message, 'error');
    }
  }, 'primary');
  root.append(zone, info, h('div', { class: 'btn-row' }, run), st.el, result,
    h('p', { class: 'muted small' }, 'Basic compression rewrites the PDF structure with compressed object streams and removes metadata. PDFs that are mostly scanned images will not shrink much.'));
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
