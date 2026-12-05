import { h, dropZone, button, field, select, statusBox, downloadBlob, textarea } from '../lib/dom';
import { parseCsv, rowsToCsv, csvToJson } from '../lib/data';

export function csvStudio(root: HTMLElement) {
  let rows: string[][] = [['Name', 'Amount'], ['Ada', '12'], ['Alan', '9']];
  const st = statusBox();
  const delim = select([[',', 'Comma'], [';', 'Semicolon'], ['\t', 'Tab']], ',');
  const wrap = h('div', { class: 'table-wrap sheet' });
  const raw = textarea('', 8);

  const render = () => {
    const table = h('table', { class: 'table sheet-table' });
    const head = h('tr', {}, h('th', {}, '#'), ...rows[0].map((_, c) => {
      const th = h('th', {});
      th.append(button('Sort', () => {
        const body = rows.slice(1).sort((a, b) => (a[c] ?? '').localeCompare(b[c] ?? '', undefined, { numeric: true, sensitivity: 'base' }));
        rows = [rows[0], ...body];
        render();
      }, 'ghost'), ' ', button('Del col', () => {
        if (rows[0].length <= 1) return;
        rows = rows.map((r) => r.filter((_, i) => i !== c));
        render();
      }, 'ghost'));
      return th;
    }));
    table.append(h('thead', {}, head));
    const body = h('tbody', {});
    rows.forEach((r, ri) => {
      const tr = h('tr', {}, h('th', { scope: 'row' }, String(ri + 1)));
      const cols = Math.max(rows[0].length, r.length);
      for (let c = 0; c < cols; c++) {
        const cell = h('input', { class: 'sheet-cell', value: r[c] ?? '', 'aria-label': `Row ${ri + 1} column ${c + 1}` });
        cell.addEventListener('input', () => {
          while (rows[ri].length <= c) rows[ri].push('');
          rows[ri][c] = cell.value;
        });
        tr.append(h('td', {}, cell));
      }
      tr.append(h('td', {}, button('Del', () => { if (rows.length <= 1) return; rows.splice(ri, 1); render(); }, 'ghost')));
      body.append(tr);
    });
    table.append(body);
    wrap.replaceChildren(table);
    raw.value = rowsToCsv(rows, delim.value);
  };

  const zone = dropZone({
    accept: '.csv,text/csv,.tsv', label: 'Drop a CSV file, or edit the grid',
    onFiles: async (f) => {
      const text = await f[0].text();
      const parsed = parseCsv(text, f[0].name.endsWith('.tsv') ? '\t' : delim.value);
      if (parsed.length) rows = parsed;
      render();
      st.set(`Loaded ${rows.length} rows.`, 'ok');
    },
  });

  delim.addEventListener('change', () => render());
  root.append(
    zone,
    h('div', { class: 'controls' }, field('Delimiter', delim)),
    wrap,
    h('div', { class: 'btn-row wrap' },
      button('Add row', () => { rows.push(Array(rows[0]?.length || 1).fill('')); render(); }),
      button('Add column', () => { rows = rows.map((r, i) => [...r, i === 0 ? `Column ${r.length + 1}` : '']); render(); }),
      button('Load from text', () => { const p = parseCsv(raw.value, delim.value); if (p.length) { rows = p; render(); } }),
      button('Download CSV', () => downloadBlob(rowsToCsv(rows, delim.value), 'data.csv', 'text/csv'), 'primary'),
      button('Download JSON', () => downloadBlob(csvToJson(rowsToCsv(rows, delim.value), { delimiter: delim.value, header: true }), 'data.json', 'application/json')),
    ),
    field('Raw CSV', raw),
    st.el,
  );
  render();
}

export const mounts = { 'csv-studio': csvStudio };
