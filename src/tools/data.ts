import { h, button, field, select, checkbox, statusBox, textarea, outputArea, dropZone } from '../lib/dom';
import { parseJson, formatJson, minifyJson, describeJsonError, csvToJson, jsonToCsv } from '../lib/data';

function attachFileDrop(ta: HTMLTextAreaElement, accept: string, label: string) {
  return dropZone({ accept, label, hint: 'Or paste into the box below', onFiles: async (f) => { ta.value = await f[0].text(); ta.dispatchEvent(new Event('input')); } });
}

const SAMPLE_JSON = '{"name":"Toolbin","private":true,"tools":["pdf","image","json"],"meta":{"version":1,"offline":true}}';

export function jsonFormatter(root: HTMLElement) {
  const input = textarea('Paste JSON here…', 14);
  const out = outputArea({ label: 'Output', filename: 'formatted.json', rows: 14, mime: 'application/json' });
  const indent = select([['2', '2 spaces'], ['4', '4 spaces'], ['tab', 'Tab']], '2');
  const sort = checkbox('Sort keys alphabetically');
  const st = statusBox();
  const ind = () => (indent.value === 'tab' ? '\t' : +indent.value);
  const format = button('Format', () => {
    try { out.ta.value = formatJson(input.value, ind(), sort.input.checked); st.set('Valid JSON · formatted.', 'ok'); }
    catch (e) { out.ta.value = ''; st.set(`Invalid JSON: ${(e as Error).message}`, 'error'); }
  }, 'primary');
  const minify = button('Minify', () => {
    try { out.ta.value = minifyJson(input.value); st.set('Valid JSON · minified.', 'ok'); }
    catch (e) { st.set(`Invalid JSON: ${(e as Error).message}`, 'error'); }
  });
  const validate = button('Validate', () => {
    const r = parseJson(input.value);
    if (r.ok) {
      const v = r.value;
      const kind = Array.isArray(v) ? `array of ${v.length}` : v === null ? 'null' : typeof v;
      st.set(`✓ Valid JSON (${kind}).`, 'ok');
    } else st.set(`✗ Invalid JSON: ${describeJsonError(r)}`, 'error');
  });
  const sample = button('Load sample', () => { input.value = SAMPLE_JSON; }, 'ghost');
  root.append(attachFileDrop(input, '.json,application/json', 'Drop a .json file'), h('div', { class: 'two-col' }, field('Input', input), out.el),
    h('div', { class: 'controls' }, field('Indentation', indent), h('div', { class: 'field' }, sort.wrap)),
    h('div', { class: 'btn-row' }, format, minify, validate, sample), st.el);
}

export function csvToJsonTool(root: HTMLElement) {
  const input = textarea('name,age\nAda,36\n"Lovelace, A.",37', 12);
  const out = outputArea({ label: 'JSON output', filename: 'converted.json', rows: 12, mime: 'application/json' });
  const delim = select([[',', 'Comma (,)'], [';', 'Semicolon (;)'], ['\t', 'Tab'], ['|', 'Pipe (|)']], ',');
  const header = checkbox('First row is a header', true);
  const typed = checkbox('Detect numbers / booleans');
  const st = statusBox();
  const run = button('Convert', () => {
    try {
      out.ta.value = csvToJson(input.value, { delimiter: delim.value, header: header.input.checked, typed: typed.input.checked });
      st.set('Converted.', 'ok');
    } catch (e) { st.set((e as Error).message, 'error'); }
  }, 'primary');
  root.append(attachFileDrop(input, '.csv,text/csv', 'Drop a .csv file'), h('div', { class: 'two-col' }, field('CSV input', input), out.el),
    h('div', { class: 'controls' }, field('Delimiter', delim), h('div', { class: 'field' }, header.wrap), h('div', { class: 'field' }, typed.wrap)),
    h('div', { class: 'btn-row' }, run), st.el);
}

export function jsonToCsvTool(root: HTMLElement) {
  const input = textarea('[{"name":"Ada","age":36},{"name":"Alan","age":41}]', 12);
  const out = outputArea({ label: 'CSV output', filename: 'converted.csv', rows: 12, mime: 'text/csv' });
  const delim = select([[',', 'Comma (,)'], [';', 'Semicolon (;)'], ['\t', 'Tab']], ',');
  const st = statusBox();
  const run = button('Convert', () => {
    try { out.ta.value = jsonToCsv(input.value, delim.value); st.set('Converted.', 'ok'); }
    catch (e) { st.set((e as Error).message, 'error'); }
  }, 'primary');
  root.append(attachFileDrop(input, '.json,application/json', 'Drop a .json file'), h('div', { class: 'two-col' }, field('JSON input', input), out.el),
    h('div', { class: 'controls' }, field('Delimiter', delim)), h('div', { class: 'btn-row' }, run), st.el);
}
