import { h, dropZone, button, field, statusBox, downloadBlob, formatBytes, baseName, clear } from '../lib/dom';
import { loadPdf, extractPages, rotatePdfPages, watermarkPdf } from '../lib/pdf';
import { openPdfJs, renderPdfPage, closePdfJs } from '../lib/pdfjs';

interface Page { index: number; thumb: string; rotation: number }

export function pdfEditor(root: HTMLElement) {
  let file: File | null = null;
  let pages: Page[] = [];
  const st = statusBox();
  const list = h('div', { class: 'pdf-thumbs', role: 'list' });
  const watermark = h('input', { type: 'text', class: 'input', placeholder: 'Optional watermark' });
  const info = h('p', { class: 'muted' });

  const renderList = () => {
    clear(list);
    pages.forEach((p, i) => {
      const up = button('↑', () => { if (i) { [pages[i - 1], pages[i]] = [pages[i], pages[i - 1]]; renderList(); } }, 'ghost');
      const down = button('↓', () => { if (i < pages.length - 1) { [pages[i + 1], pages[i]] = [pages[i], pages[i + 1]]; renderList(); } }, 'ghost');
      const rot = button('90°', () => { p.rotation = (p.rotation + 90) % 360; renderList(); }, 'ghost');
      const del = button('Remove', () => { if (pages.length === 1) return st.set('Keep at least one page.', 'error'); pages.splice(i, 1); renderList(); }, 'ghost');
      list.append(h('div', { class: 'pdf-thumb', role: 'listitem' },
        h('img', { src: p.thumb, alt: `Page ${p.index + 1}`, style: `transform:rotate(${p.rotation}deg)` }),
        h('div', { class: 'muted small' }, `Page ${p.index + 1}${p.rotation ? ` · ${p.rotation}°` : ''}`),
        h('div', { class: 'btn-row' }, up, down, rot, del),
      ));
    });
  };

  const zone = dropZone({
    accept: 'application/pdf,.pdf', label: 'Drop a PDF to edit',
    onFiles: async (files) => {
      try {
        st.set('Building previews…');
        const src = await loadPdf(files[0]);
        file = files[0];
        const js = await openPdfJs(await files[0].arrayBuffer());
        pages = [];
        for (let i = 1; i <= js.numPages; i++) {
          const canvas = await renderPdfPage(js, i, { scale: 0.35 });
          pages.push({ index: i - 1, thumb: canvas.toDataURL('image/jpeg', 0.6), rotation: src.getPages()[i - 1].getRotation().angle });
        }
        await closePdfJs(js);
        info.textContent = `${files[0].name} · ${pages.length} pages · ${formatBytes(files[0].size)}`;
        renderList();
        st.set('Edit pages, then click Save PDF.', 'ok');
      } catch (e) { st.set((e as Error).message, 'error'); }
    },
  });

  const save = button('Save PDF', async () => {
    if (!file || !pages.length) return st.set('Open a PDF first.', 'error');
    st.set('Building PDF…');
    try {
      // First extract in the new order, then apply any extra rotation (relative to original).
      let bytes = await extractPages(file, pages.map((p) => p.index));
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
      for (let i = 0; i < pages.length; i++) {
        const original = (await loadPdf(file)).getPages()[pages[i].index].getRotation().angle;
        const delta = ((pages[i].rotation - original) % 360 + 360) % 360;
        if (delta === 90 || delta === 180 || delta === 270) {
          bytes = await rotatePdfPages(new Blob([bytes as BlobPart], { type: 'application/pdf' }), delta as 90, [i]);
        }
      }
      if (watermark.value.trim()) bytes = await watermarkPdf(new Blob([bytes as BlobPart], { type: 'application/pdf' }), watermark.value.trim());
      downloadBlob(bytes, `${baseName(file.name)}-edited.pdf`, 'application/pdf');
      st.set('Download started.', 'ok');
      void blob;
    } catch (e) { st.set((e as Error).message, 'error'); }
  }, 'primary');

  root.append(zone, info, list, field('Watermark (optional)', watermark), h('div', { class: 'btn-row' }, save), st.el,
    h('p', { class: 'muted small' }, 'Reorder with the arrows, rotate individual pages, or remove them. Saving stays in this browser.'));
}

export const mounts = { 'pdf-editor': pdfEditor };
