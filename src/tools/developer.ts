import { h, button, field, select, checkbox, statusBox, textarea, outputArea, dropZone, copyText, escapeHtml, formatBytes } from '../lib/dom';
import { diffLines } from '../lib/diff';
import {
  base64EncodeText, base64DecodeText, bytesToBase64, urlEncode, urlDecode, htmlEncode, htmlDecode,
  uuidV4, hashBytes, decodeJwt, describeDate, parseTimestamp, parseInBase, toBase,
} from '../lib/encoding';

// ---------------- Regex tester ----------------
export function regexTester(root: HTMLElement) {
  const pattern = h('input', { type: 'text', class: 'input mono', placeholder: '\\b(\\w+)@(\\w+)\\.\\w+', spellcheck: false, value: '(\\w+)@(\\w+\\.\\w+)' });
  const flagsBox = h('div', { class: 'flags' });
  const flagInputs: Record<string, HTMLInputElement> = {};
  for (const [f, label] of [['g', 'global'], ['i', 'ignore case'], ['m', 'multiline'], ['s', 'dotall'], ['u', 'unicode']]) {
    const c = checkbox(`${f} · ${label}`, f === 'g');
    flagInputs[f] = c.input;
    flagInputs[f].addEventListener('change', update);
    flagsBox.append(c.wrap);
  }
  const text = textarea('Contact ada@example.com or alan@site.org for details.', 10);
  text.value = 'Contact ada@example.com or alan@site.org for details.';
  const highlight = h('div', { class: 'highlight mono', 'aria-label': 'Highlighted matches' });
  const matches = h('div', { class: 'table-wrap' });
  const st = statusBox();

  function update() {
    const flags = Object.entries(flagInputs).filter(([, i]) => i.checked).map(([f]) => f).join('');
    if (!pattern.value) { highlight.textContent = text.value; matches.replaceChildren(); st.set('Enter a pattern.'); return; }
    let re: RegExp;
    try { re = new RegExp(pattern.value, flags.includes('g') ? flags : flags + 'g'); }
    catch (e) { st.set(`Invalid pattern: ${(e as Error).message}`, 'error'); highlight.textContent = text.value; matches.replaceChildren(); return; }
    const src = text.value;
    let html = '';
    let last = 0;
    const rows: string[][] = [];
    let count = 0;
    for (const m of src.matchAll(re)) {
      if (count++ > 5000) break;
      html += escapeHtml(src.slice(last, m.index)) + `<mark>${escapeHtml(m[0]) || '∅'}</mark>`;
      last = m.index! + m[0].length;
      if (m[0].length === 0) last = m.index! + 1, (re.lastIndex = m.index! + 1);
      rows.push([String(rows.length + 1), m[0], String(m.index), ...m.slice(1).map((g) => g ?? '')]);
      if (last > src.length) break;
    }
    html += escapeHtml(src.slice(last));
    highlight.innerHTML = html;
    const groupCount = Math.max(0, ...rows.map((r) => r.length - 3));
    const head = ['#', 'Match', 'Index', ...Array.from({ length: groupCount }, (_, i) => `Group ${i + 1}`)];
    const table = h('table', { class: 'table' }, h('thead', {}, h('tr', {}, ...head.map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', {}, ...rows.slice(0, 500).map((r) => h('tr', {}, ...head.map((_, i) => h('td', { class: 'mono' }, r[i] ?? ''))))));
    matches.replaceChildren(rows.length ? table : h('p', { class: 'muted' }, 'No matches.'));
    st.set(`${rows.length} match${rows.length === 1 ? '' : 'es'}.`, rows.length ? 'ok' : 'info');
  }
  pattern.addEventListener('input', update);
  text.addEventListener('input', update);
  root.append(h('div', { class: 'regex-line' }, h('span', { class: 'mono slash' }, '/'), pattern, h('span', { class: 'mono slash' }, '/')), field('Flags', flagsBox),
    h('div', { class: 'two-col' }, field('Test text', text), field('Highlighted', highlight)), st.el, matches);
  update();
}

// ---------------- Diff checker ----------------
export function diffChecker(root: HTMLElement) {
  const left = textarea('Original text…', 12);
  const right = textarea('Changed text…', 12);
  left.value = 'The quick brown fox\njumps over the lazy dog\nPack my box';
  right.value = 'The quick brown fox\nleaped over the lazy dog\nPack my box\nwith five dozen jugs';
  const ws = checkbox('Ignore whitespace');
  const cs = checkbox('Ignore case');
  const out = h('div', { class: 'diff mono', 'aria-label': 'Diff result' });
  const st = statusBox();
  const run = () => {
    const ops = diffLines(left.value, right.value, { ignoreWhitespace: ws.input.checked, ignoreCase: cs.input.checked });
    let ln1 = 0, ln2 = 0, adds = 0, dels = 0;
    out.replaceChildren(...ops.map((op) => {
      let a = '', b = '';
      if (op.type !== 'add') a = String(++ln1);
      if (op.type !== 'remove') b = String(++ln2);
      if (op.type === 'add') adds++;
      if (op.type === 'remove') dels++;
      const sign = op.type === 'add' ? '+' : op.type === 'remove' ? '−' : ' ';
      return h('div', { class: `diff-line diff-${op.type}` }, h('span', { class: 'ln' }, a), h('span', { class: 'ln' }, b), h('span', { class: 'sign' }, sign), h('span', { class: 'txt' }, op.text || ' '));
    }));
    st.set(`+${adds} added · −${dels} removed`, 'info');
  };
  [left, right].forEach((t) => t.addEventListener('input', run));
  [ws.input, cs.input].forEach((c) => c.addEventListener('change', run));
  root.append(h('div', { class: 'two-col' }, field('Original', left), field('Changed', right)), h('div', { class: 'controls' }, ws.wrap, cs.wrap), st.el, out);
  run();
}

// ---------------- Base64 ----------------
export function base64Tool(root: HTMLElement) {
  const input = textarea('Text or Base64…', 10);
  const out = outputArea({ label: 'Result', filename: 'base64.txt', rows: 10 });
  const urlSafe = checkbox('URL-safe alphabet (- and _)');
  const st = statusBox();
  const enc = button('Encode →', () => { out.ta.value = base64EncodeText(input.value, urlSafe.input.checked); st.set('Encoded.', 'ok'); }, 'primary');
  const dec = button('← Decode', () => {
    try { out.ta.value = base64DecodeText(input.value); st.set('Decoded.', 'ok'); }
    catch (e) { st.set((e as Error).message, 'error'); }
  });
  const zone = dropZone({ label: 'Drop any file to encode it as Base64', onFiles: async (f) => {
    const bytes = new Uint8Array(await f[0].arrayBuffer());
    input.value = '';
    out.ta.value = bytesToBase64(bytes, urlSafe.input.checked);
    st.set(`Encoded ${f[0].name} (${formatBytes(f[0].size)}).`, 'ok');
  } });
  root.append(zone, h('div', { class: 'two-col' }, field('Input', input), out.el), h('div', { class: 'controls' }, urlSafe.wrap), h('div', { class: 'btn-row' }, enc, dec), st.el);
}

// ---------------- URL encode ----------------
export function urlEncodeTool(root: HTMLElement) {
  const input = textarea('https://example.com/search?q=hello world&lang=en', 8);
  const out = outputArea({ label: 'Result', filename: 'url.txt', rows: 8 });
  const mode = select([['component', 'Component (encode everything except letters, digits, - _ . ! ~ * \' ( ))'], ['full', 'Full URL (keep : / ? & = #)']], 'component');
  const st = statusBox();
  const enc = button('Encode →', () => { out.ta.value = urlEncode(input.value, mode.value === 'component'); st.set(''); }, 'primary');
  const dec = button('← Decode', () => { try { out.ta.value = urlDecode(input.value, mode.value === 'component'); st.set(''); } catch (e) { st.set((e as Error).message, 'error'); } });
  root.append(h('div', { class: 'two-col' }, field('Input', input), out.el), h('div', { class: 'controls' }, field('Mode', mode)), h('div', { class: 'btn-row' }, enc, dec), st.el);
}

// ---------------- UUID ----------------
export function uuidGenerator(root: HTMLElement) {
  const count = h('input', { type: 'number', class: 'input', min: 1, max: 1000, value: 5 });
  const upper = checkbox('Uppercase');
  const hyphens = checkbox('Hyphens', true);
  const braces = checkbox('Braces { }');
  const out = outputArea({ label: 'UUIDs', filename: 'uuids.txt', rows: 10 });
  const gen = () => {
    const n = Math.max(1, Math.min(1000, +count.value || 1));
    out.ta.value = Array.from({ length: n }, () => uuidV4({ uppercase: upper.input.checked, hyphens: hyphens.input.checked, braces: braces.input.checked })).join('\n');
  };
  [count, upper.input, hyphens.input, braces.input].forEach((el) => el.addEventListener('input', gen));
  root.append(h('div', { class: 'controls' }, field('How many', count), upper.wrap, hyphens.wrap, braces.wrap), h('div', { class: 'btn-row' }, button('Generate', gen, 'primary')), out.el,
    h('p', { class: 'muted small' }, 'Uses crypto.randomUUID / crypto.getRandomValues from your browser.'));
  gen();
}

// ---------------- Hash ----------------
export function hashTool(root: HTMLElement) {
  const input = textarea('Text to hash…', 8);
  const algo = select([['SHA-256', 'SHA-256'], ['SHA-384', 'SHA-384'], ['SHA-512', 'SHA-512'], ['SHA-1', 'SHA-1 (legacy, not secure)']], 'SHA-256');
  const out = h('output', { class: 'hash-out mono' });
  const fileInfo = h('p', { class: 'muted' });
  const st = statusBox();
  let fileBytes: Uint8Array | null = null;
  const run = async () => {
    try {
      out.textContent = await hashBytes(fileBytes ?? input.value, algo.value as 'SHA-256');
      st.set('');
    } catch (e) { st.set((e as Error).message, 'error'); }
  };
  input.addEventListener('input', () => { fileBytes = null; fileInfo.textContent = ''; run(); });
  algo.addEventListener('change', run);
  const zone = dropZone({ label: 'Drop any file to hash it', onFiles: async (f) => {
    fileBytes = new Uint8Array(await f[0].arrayBuffer());
    fileInfo.textContent = `Hashing file: ${f[0].name} (${formatBytes(f[0].size)})`;
    run();
  } });
  const copy = button('Copy hash', () => copyText(out.textContent ?? '', copy));
  root.append(zone, field('Text', input), h('div', { class: 'controls' }, field('Algorithm', algo)), fileInfo, out, h('div', { class: 'btn-row' }, copy), st.el);
  run();
}

// ---------------- Timestamp ----------------
export function timestampConverter(root: HTMLElement) {
  const ts = h('input', { type: 'text', class: 'input mono', placeholder: 'e.g. 1764844800' });
  const dt = h('input', { type: 'datetime-local', class: 'input', step: 1 });
  const results = h('dl', { class: 'kv' });
  const st = statusBox();
  const show = (d: Date) => {
    const i = describeDate(d);
    const rows: [string, string][] = [
      ['Unix (seconds)', String(i.unixSeconds)], ['Unix (milliseconds)', String(i.unixMillis)], ['ISO 8601 (UTC)', i.iso],
      ['UTC', i.utc], [`Local (${Intl.DateTimeFormat().resolvedOptions().timeZone})`, i.local], ['Relative', i.relative],
    ];
    results.replaceChildren(...rows.flatMap(([k, v]) => {
      const dd = h('dd', { class: 'mono' }, v);
      const cp = button('Copy', () => copyText(v, cp), 'ghost');
      dd.append(' ', cp);
      return [h('dt', {}, k), dd];
    }));
  };
  const fromTs = () => { try { show(parseTimestamp(ts.value)); st.set(''); } catch (e) { st.set((e as Error).message, 'error'); } };
  const fromDt = () => { if (dt.value) { const d = new Date(dt.value); if (!isNaN(d.getTime())) { show(d); st.set(''); } } };
  ts.addEventListener('input', fromTs);
  dt.addEventListener('change', fromDt);
  const now = button('Now', () => { const d = new Date(); ts.value = String(Math.floor(d.getTime() / 1000)); show(d); }, 'primary');
  root.append(h('div', { class: 'controls' }, field('Unix timestamp or date text', ts, 'Seconds or milliseconds are detected automatically. ISO dates also work.'), field('Date & time (local)', dt)), h('div', { class: 'btn-row' }, now), st.el, results);
  now.click();
}

// ---------------- JWT ----------------
export function jwtDecoder(root: HTMLElement) {
  const input = textarea('Paste a JWT…', 5);
  const header = outputArea({ label: 'Header', filename: 'header.json', rows: 8, mime: 'application/json' });
  const payload = outputArea({ label: 'Payload', filename: 'payload.json', rows: 8, mime: 'application/json' });
  const times = h('ul', { class: 'plain-list' });
  const st = statusBox();
  const run = () => {
    if (!input.value.trim()) { header.ta.value = payload.ta.value = ''; times.replaceChildren(); st.set(''); return; }
    try {
      const d = decodeJwt(input.value);
      header.ta.value = JSON.stringify(d.header, null, 2);
      payload.ta.value = JSON.stringify(d.payload, null, 2);
      times.replaceChildren(...d.times.map((t) => h('li', {}, h('strong', {}, `${t.label}: `), h('span', { class: 'mono' }, t.value))));
      st.set('Decoded. The signature is not verified.', 'ok');
    } catch (e) { header.ta.value = payload.ta.value = ''; times.replaceChildren(); st.set((e as Error).message, 'error'); }
  };
  input.addEventListener('input', run);
  const sample = button('Load sample', () => {
    const b64 = (o: unknown) => bytesToBase64(new TextEncoder().encode(JSON.stringify(o)), true);
    input.value = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: '1234567890', name: 'Sample User', iat: 1764844800, exp: 1764931200 })}.c2lnbmF0dXJl`;
    run();
  }, 'ghost');
  root.append(field('JWT', input), h('div', { class: 'btn-row' }, sample), st.el, h('div', { class: 'two-col' }, header.el, payload.el), times,
    h('p', { class: 'muted small' }, 'Decoding only reads the token. It does not check that the signature is valid.'));
}

// ---------------- HTML entities ----------------
export function htmlEntities(root: HTMLElement) {
  const input = textarea('<p class="note">Tom & Jerry\'s "show" ©</p>', 10);
  const out = outputArea({ label: 'Result', filename: 'entities.txt', rows: 10 });
  const nonAscii = checkbox('Also encode non-ASCII characters as numeric entities');
  const enc = button('Encode →', () => { out.ta.value = htmlEncode(input.value, nonAscii.input.checked); }, 'primary');
  const dec = button('← Decode', () => { out.ta.value = htmlDecode(input.value); });
  root.append(h('div', { class: 'two-col' }, field('Input', input), out.el), h('div', { class: 'controls' }, nonAscii.wrap), h('div', { class: 'btn-row' }, enc, dec));
}

// ---------------- Number base ----------------
export function numberBaseConverter(root: HTMLElement) {
  const value = h('input', { type: 'text', class: 'input mono', value: '255', spellcheck: false });
  const from = select([['2', 'Binary (2)'], ['8', 'Octal (8)'], ['10', 'Decimal (10)'], ['16', 'Hexadecimal (16)']], '10');
  const custom = h('input', { type: 'number', class: 'input', min: 2, max: 36, value: 36 });
  const results = h('dl', { class: 'kv' });
  const st = statusBox();
  const run = () => {
    try {
      const n = parseInBase(value.value, +from.value);
      const cb = Math.max(2, Math.min(36, +custom.value || 36));
      const rows: [string, string][] = [['Binary', toBase(n, 2)], ['Octal', toBase(n, 8)], ['Decimal', toBase(n, 10)], ['Hexadecimal', toBase(n, 16).toUpperCase()], [`Base ${cb}`, toBase(n, cb)]];
      results.replaceChildren(...rows.flatMap(([k, v]) => {
        const dd = h('dd', { class: 'mono' }, v);
        const cp = button('Copy', () => copyText(v, cp), 'ghost');
        dd.append(' ', cp);
        return [h('dt', {}, k), dd];
      }));
      st.set('');
    } catch (e) { results.replaceChildren(); st.set((e as Error).message, 'error'); }
  };
  [value, from, custom].forEach((el) => el.addEventListener('input', run));
  root.append(h('div', { class: 'controls' }, field('Number', value), field('Input base', from), field('Custom output base', custom)), st.el, results);
  run();
}
