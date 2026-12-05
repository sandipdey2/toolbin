import { h, dropZone, button, field, statusBox, outputArea, textarea, checkbox } from '../lib/dom';
import { parseJson, formatJson, minifyJson, describeJsonError } from '../lib/data';

function tree(value: unknown, path: string, onChange: (path: string, v: unknown) => void): HTMLElement {
  if (value === null || typeof value !== 'object') {
    const input = h('input', { class: 'input', value: value === null ? 'null' : String(value) });
    input.addEventListener('change', () => {
      const raw = input.value;
      let next: unknown = raw;
      if (raw === 'null') next = null;
      else if (raw === 'true') next = true;
      else if (raw === 'false') next = false;
      else if (/^-?\d+(\.\d+)?$/.test(raw)) next = Number(raw);
      onChange(path, next);
    });
    return h('div', { class: 'json-leaf' }, h('span', { class: 'muted mono small' }, path || '$'), input);
  }
  const entries = Array.isArray(value) ? value.map((v, i) => [String(i), v] as const) : Object.entries(value as Record<string, unknown>);
  const details = h('details', { open: true, class: 'json-node' }, h('summary', {}, h('span', { class: 'mono' }, path || (Array.isArray(value) ? `array(${entries.length})` : 'object'))));
  for (const [k, v] of entries) details.append(tree(v, path ? `${path}.${k}` : k, onChange));
  return details;
}

export function jsonStudio(root: HTMLElement) {
  const input = textarea('{"hello":"world","n":1,"ok":true,"tags":["a","b"]}', 14);
  input.value = '{\n  "hello": "world",\n  "n": 1,\n  "ok": true,\n  "tags": ["a", "b"]\n}';
  const treeBox = h('div', { class: 'json-tree' });
  const st = statusBox();
  const pretty = checkbox('Pretty print', true);
  let current: unknown = { hello: 'world', n: 1, ok: true, tags: ['a', 'b'] };

  const setFromValue = (v: unknown) => {
    current = v;
    input.value = pretty.input.checked ? JSON.stringify(v, null, 2) : JSON.stringify(v);
    const setAt = (obj: unknown, path: string, next: unknown): unknown => {
      if (!path) return next;
      const parts = path.split('.');
      const clone: any = Array.isArray(obj) ? [...obj] : { ...(obj as object) };
      const [head, ...rest] = parts;
      clone[head] = rest.length ? setAt(clone[head], rest.join('.'), next) : next;
      return clone;
    };
    treeBox.replaceChildren(tree(v, '', (path, next) => setFromValue(setAt(current, path, next))));
  };

  const parse = () => {
    const r = parseJson(input.value);
    if (!r.ok) { st.set(describeJsonError(r), 'error'); return; }
    setFromValue(r.value);
    st.set('Valid JSON.', 'ok');
  };

  const zone = dropZone({ accept: '.json,application/json', label: 'Drop a .json file', onFiles: async (f) => { input.value = await f[0].text(); parse(); } });
  pretty.input.addEventListener('change', parse);
  root.append(
    zone,
    h('div', { class: 'two-col' }, field('Raw JSON', input), field('Tree', treeBox)),
    h('div', { class: 'controls' }, pretty.wrap),
    h('div', { class: 'btn-row' },
      button('Parse / refresh tree', parse, 'primary'),
      button('Format', () => { try { input.value = formatJson(input.value, 2); parse(); } catch (e) { st.set((e as Error).message, 'error'); } }),
      button('Minify', () => { try { input.value = minifyJson(input.value); parse(); } catch (e) { st.set((e as Error).message, 'error'); } }),
    ),
    st.el,
  );
  parse();
}

export const mounts = { 'json-studio': jsonStudio };
