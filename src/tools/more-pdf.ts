import { h, dropZone, button, field, select, checkbox, statusBox, downloadBlob, formatBytes, baseName, outputArea, textarea } from '../lib/dom';
import { loadPdf, rotatePdfPages, watermarkPdf, addPageNumbers, readPdfInfo, setPdfMetadata, zipStore } from '../lib/pdf';
import { extractPdfText, openPdfJs, renderPdfPage, closePdfJs } from '../lib/pdfjs';
import { canvasToBlob } from '../lib/image';

function zonePdf(onFile: (f: File, pages: number) => void, st: ReturnType<typeof statusBox>) {
  const info = h('p', { class: 'muted' });
  const zone = dropZone({
    accept: 'application/pdf,.pdf', label: 'Drop a PDF here or click to browse',
    onFiles: async (files) => {
      try {
        const doc = await loadPdf(files[0]);
        const n = doc.getPageCount();
        info.textContent = `${files[0].name} · ${n} page${n === 1 ? '' : 's'} · ${formatBytes(files[0].size)}`;
        st.set('');
        onFile(files[0], n);
      } catch (e) {
        st.set((e as Error).message, 'error');
      }
    },
  });
  return { zone, info };
}

export function pdfRotate(root: HTMLElement) {
  let file: File | null = null;
  const st = statusBox();
  const amount = select([['90', '90° clockwise'], ['180', '180°'], ['270', '90° counter-clockwise']], '90');
  const { zone, info } = zonePdf((f) => { file = f; }, st);
  const run = button('Rotate', async () => {
    if (!file) return st.set('Choose a PDF first.', 'error');
    try {
      const out = await rotatePdfPages(file, +amount.value as 90);
      downloadBlob(out, `${baseName(file.name)}-rotated.pdf`, 'application/pdf');
      st.set(`Rotated all pages (${formatBytes(out.length)}).`, 'ok');
    } catch (e) { st.set((e as Error).message, 'error'); }
  }, 'primary');
  root.append(zone, info, field('Rotation', amount), h('div', { class: 'btn-row' }, run), st.el);
}

export function pdfWatermarkTool(root: HTMLElement) {
  let file: File | null = null;
  const st = statusBox();
  const text = h('input', { type: 'text', class: 'input', value: 'DRAFT' });
  const size = h('input', { type: 'number', class: 'input', value: 64, min: 8 });
  const opacity = h('input', { type: 'range', min: 5, max: 80, value: 28, class: 'range' });
  const { zone, info } = zonePdf((f) => { file = f; }, st);
  const run = button('Stamp watermark', async () => {
    if (!file) return st.set('Choose a PDF first.', 'error');
    try {
      const out = await watermarkPdf(file, text.value || 'DRAFT', { fontSize: +size.value || 64, opacity: (+opacity.value || 28) / 100 });
      downloadBlob(out, `${baseName(file.name)}-watermarked.pdf`, 'application/pdf');
      st.set('Done.', 'ok');
    } catch (e) { st.set((e as Error).message, 'error'); }
  }, 'primary');
  root.append(zone, info, h('div', { class: 'controls' }, field('Text', text), field('Size', size), field('Opacity', opacity)), h('div', { class: 'btn-row' }, run), st.el);
}

export function pdfPageNumbersTool(root: HTMLElement) {
  let file: File | null = null;
  const st = statusBox();
  const pos = select([['bottom-center', 'Bottom centre'], ['bottom-right', 'Bottom right'], ['bottom-left', 'Bottom left'], ['top-center', 'Top centre']], 'bottom-center');
  const format = h('input', { type: 'text', class: 'input', value: 'Page {n} of {total}' });
  const { zone, info } = zonePdf((f) => { file = f; }, st);
  const run = button('Add page numbers', async () => {
    if (!file) return st.set('Choose a PDF first.', 'error');
    try {
      const out = await addPageNumbers(file, { position: pos.value as 'bottom-center', format: format.value });
      downloadBlob(out, `${baseName(file.name)}-numbered.pdf`, 'application/pdf');
      st.set('Done.', 'ok');
    } catch (e) { st.set((e as Error).message, 'error'); }
  }, 'primary');
  root.append(zone, info, h('div', { class: 'controls' }, field('Position', pos), field('Format', format, 'Use {n} and {total}.')), h('div', { class: 'btn-row' }, run), st.el);
}

export function pdfInfoTool(root: HTMLElement) {
  const st = statusBox();
  const title = h('input', { type: 'text', class: 'input' });
  const author = h('input', { type: 'text', class: 'input' });
  const subject = h('input', { type: 'text', class: 'input' });
  const table = h('div', { class: 'table-wrap' });
  let file: File | null = null;
  const { zone, info } = zonePdf(async (f) => {
    file = f;
    const meta = await readPdfInfo(f);
    title.value = meta.title; author.value = meta.author; subject.value = meta.subject;
    table.replaceChildren(h('table', { class: 'table' },
      h('thead', {}, h('tr', {}, ...['Page', 'Width (pt)', 'Height (pt)', 'Rotation'].map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', {}, ...meta.pages.map((p) => h('tr', {}, h('td', {}, String(p.page)), h('td', { class: 'num' }, String(p.width)), h('td', { class: 'num' }, String(p.height)), h('td', { class: 'num' }, String(p.rotation))))),
    ));
    info.textContent = `${f.name} · ${meta.pageCount} pages · ${formatBytes(meta.bytes)}`;
  }, st);
  const save = button('Save metadata', async () => {
    if (!file) return st.set('Choose a PDF first.', 'error');
    const out = await setPdfMetadata(file, { title: title.value, author: author.value, subject: subject.value });
    downloadBlob(out, `${baseName(file.name)}-meta.pdf`, 'application/pdf');
    st.set('Saved.', 'ok');
  }, 'primary');
  root.append(zone, info, h('div', { class: 'controls' }, field('Title', title), field('Author', author), field('Subject', subject)), h('div', { class: 'btn-row' }, save), st.el, table);
}

export function pdfToImages(root: HTMLElement) {
  let file: File | null = null;
  const st = statusBox();
  const fmt = select([['image/png', 'PNG'], ['image/jpeg', 'JPG']], 'image/png');
  const scale = select([['1', '72 DPI'], ['1.39', '100 DPI'], ['2.08', '150 DPI'], ['2.78', '200 DPI']], '2.08');
  const { zone, info } = zonePdf((f) => { file = f; }, st);
  const result = h('div', { class: 'result-grid' });
  const run = button('Export pages', async () => {
    if (!file) return st.set('Choose a PDF first.', 'error');
    const srcFile = file;
    st.set('Rendering…');
    try {
      const doc = await openPdfJs(await srcFile.arrayBuffer());
      const parts: { name: string; data: Uint8Array }[] = [];
      result.replaceChildren();
      const type = fmt.value as 'image/png' | 'image/jpeg';
      const ext = type === 'image/png' ? 'png' : 'jpg';
      for (let i = 1; i <= doc.numPages; i++) {
        const canvas = await renderPdfPage(doc, i, { scale: +scale.value });
        const blob = await canvasToBlob(canvas, type, 0.92);
        const name = `${baseName(srcFile.name)}-page-${i}.${ext}`;
        parts.push({ name, data: new Uint8Array(await blob.arrayBuffer()) });
        const url = URL.createObjectURL(blob);
        result.append(h('figure', {}, h('img', { src: url, class: 'preview-img', alt: name }), h('figcaption', {}, name), button('Download', () => downloadBlob(blob, name))));
      }
      await closePdfJs(doc);
      if (parts.length > 1) result.prepend(button('Download all as ZIP', () => downloadBlob(zipStore(parts), `${baseName(srcFile.name)}-pages.zip`, 'application/zip'), 'primary'));
      st.set(`Exported ${parts.length} page${parts.length === 1 ? '' : 's'}.`, 'ok');
    } catch (e) { st.set((e as Error).message, 'error'); }
  }, 'primary');
  root.append(zone, info, h('div', { class: 'controls' }, field('Format', fmt), field('Resolution', scale)), h('div', { class: 'btn-row' }, run), st.el, result);
}

export function pdfExtractText(root: HTMLElement) {
  const st = statusBox();
  const out = outputArea({ label: 'Extracted text', filename: 'extracted.txt', rows: 16 });
  const { zone, info } = zonePdf(async (f) => {
    info.textContent = `${f.name} · extracting…`;
    try {
      out.ta.value = await extractPdfText(await f.arrayBuffer());
      st.set(out.ta.value.trim() ? 'Done. Scanned PDFs with no text layer will look empty.' : 'No text layer found (this may be a scanned PDF).', out.ta.value.trim() ? 'ok' : 'info');
    } catch (e) { st.set((e as Error).message, 'error'); }
  }, st);
  root.append(zone, info, st.el, out.el);
}

export const mounts = {
  'pdf-rotate': pdfRotate,
  'pdf-watermark': pdfWatermarkTool,
  'pdf-to-images': pdfToImages,
  'pdf-page-numbers': pdfPageNumbersTool,
  'pdf-info': pdfInfoTool,
  'pdf-extract-text': pdfExtractText,
};
