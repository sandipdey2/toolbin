import { h, button, field, select, checkbox, statusBox, textarea, outputArea, dropZone } from '../lib/dom';
import { textStats, convertCase, removeDuplicateLines, sortLines, cleanText, findReplace, type CaseKind, type SortMode } from '../lib/text';

function fileDrop(ta: HTMLTextAreaElement, accept = '.txt,.md,text/plain,text/markdown') {
  return dropZone({ accept, label: 'Drop a text file here', hint: 'Or type / paste below', onFiles: async (f) => { ta.value = await f[0].text(); ta.dispatchEvent(new Event('input')); } });
}

export function wordCounter(root: HTMLElement) {
  const input = textarea('Type or paste text…', 12);
  const stats = h('div', { class: 'stat-grid' });
  const update = () => {
    const s = textStats(input.value);
    const fmtMin = (m: number) => (m < 1 ? `${Math.max(0, Math.round(m * 60))} sec` : `${m.toFixed(1)} min`);
    const items: [string, string][] = [
      ['Words', s.words.toLocaleString()], ['Characters', s.chars.toLocaleString()], ['Characters (no spaces)', s.charsNoSpaces.toLocaleString()],
      ['Sentences', s.sentences.toLocaleString()], ['Paragraphs', s.paragraphs.toLocaleString()], ['Lines', s.lines.toLocaleString()],
      ['Reading time', fmtMin(s.readingMinutes)], ['Speaking time', fmtMin(s.speakingMinutes)],
    ];
    stats.replaceChildren(...items.map(([k, v]) => h('div', { class: 'stat' }, h('div', { class: 'stat-value' }, v), h('div', { class: 'stat-label' }, k))));
  };
  input.addEventListener('input', update);
  root.append(fileDrop(input), field('Text', input), stats);
  update();
}

export function caseConverter(root: HTMLElement) {
  const input = textarea('Type or paste text…', 9);
  const out = outputArea({ label: 'Converted', filename: 'converted.txt', rows: 9 });
  const kinds: [CaseKind, string][] = [
    ['upper', 'UPPERCASE'], ['lower', 'lowercase'], ['title', 'Title Case'], ['sentence', 'Sentence case'], ['camel', 'camelCase'],
    ['pascal', 'PascalCase'], ['snake', 'snake_case'], ['kebab', 'kebab-case'], ['constant', 'CONSTANT_CASE'], ['alternating', 'aLtErNaTiNg'], ['inverse', 'iNVERSE cASE'],
  ];
  const row = h('div', { class: 'btn-row wrap' }, ...kinds.map(([k, label]) => button(label, () => { out.ta.value = convertCase(input.value, k); })));
  root.append(fileDrop(input), h('div', { class: 'two-col' }, field('Input', input), out.el), row);
}

export function removeDuplicateLinesTool(root: HTMLElement) {
  const input = textarea('apple\nbanana\napple\ncherry', 12);
  const out = outputArea({ label: 'Result', filename: 'unique-lines.txt', rows: 12 });
  const cs = checkbox('Case-sensitive');
  const trim = checkbox('Ignore leading/trailing spaces', true);
  const st = statusBox();
  const run = button('Remove duplicates', () => {
    const r = removeDuplicateLines(input.value, { caseSensitive: cs.input.checked, trim: trim.input.checked });
    out.ta.value = r.text;
    st.set(`Removed ${r.removed} duplicate line${r.removed === 1 ? '' : 's'}.`, 'ok');
  }, 'primary');
  root.append(fileDrop(input), h('div', { class: 'two-col' }, field('Input', input), out.el), h('div', { class: 'controls' }, cs.wrap, trim.wrap), h('div', { class: 'btn-row' }, run), st.el);
}

export function sortLinesTool(root: HTMLElement) {
  const input = textarea('banana\napple\nitem10\nitem2', 12);
  const out = outputArea({ label: 'Sorted', filename: 'sorted.txt', rows: 12 });
  const mode = select([['az', 'A → Z'], ['za', 'Z → A'], ['natural', 'Natural (item2 < item10)'], ['numeric', 'Numeric (by first number)'], ['length', 'By line length'], ['reverse', 'Reverse current order'], ['shuffle', 'Shuffle randomly']], 'az');
  const cs = checkbox('Case-sensitive');
  const run = button('Sort', () => { out.ta.value = sortLines(input.value, mode.value as SortMode, { caseSensitive: cs.input.checked }); }, 'primary');
  root.append(fileDrop(input), h('div', { class: 'two-col' }, field('Input', input), out.el), h('div', { class: 'controls' }, field('Order', mode), cs.wrap), h('div', { class: 'btn-row' }, run));
}

export function textCleaner(root: HTMLElement) {
  const input = textarea('Paste messy text…', 11);
  const out = outputArea({ label: 'Cleaned', filename: 'cleaned.txt', rows: 11 });
  const opts = {
    trimLines: checkbox('Trim spaces at start/end of each line', true),
    collapseSpaces: checkbox('Collapse repeated spaces', true),
    removeBlankLines: checkbox('Remove blank lines'),
    removeTabs: checkbox('Replace tabs with spaces'),
    stripHtml: checkbox('Strip HTML tags'),
    normalizeQuotes: checkbox('Straighten curly quotes and dashes'),
    normalizeLineEndings: checkbox('Normalize line endings', true),
  };
  const run = button('Clean', () => {
    out.ta.value = cleanText(input.value, Object.fromEntries(Object.entries(opts).map(([k, v]) => [k, v.input.checked])));
  }, 'primary');
  root.append(fileDrop(input), h('div', { class: 'two-col' }, field('Input', input), out.el), h('div', { class: 'controls wrap' }, ...Object.values(opts).map((o) => o.wrap)), h('div', { class: 'btn-row' }, run));
}

export function findReplaceTool(root: HTMLElement) {
  const input = textarea('Text…', 10);
  const out = outputArea({ label: 'Result', filename: 'replaced.txt', rows: 10 });
  const find = h('input', { type: 'text', class: 'input mono', placeholder: 'Find' });
  const repl = h('input', { type: 'text', class: 'input mono', placeholder: 'Replace with ($1 groups allowed in regex mode)' });
  const regex = checkbox('Regular expression');
  const cs = checkbox('Match case');
  const ww = checkbox('Whole words only');
  const st = statusBox();
  const run = button('Replace all', () => {
    try {
      const r = findReplace(input.value, find.value, repl.value, { regex: regex.input.checked, caseSensitive: cs.input.checked, wholeWord: ww.input.checked });
      out.ta.value = r.text;
      st.set(`${r.count} replacement${r.count === 1 ? '' : 's'}.`, 'ok');
    } catch (e) { st.set(`Invalid pattern: ${(e as Error).message}`, 'error'); }
  }, 'primary');
  root.append(fileDrop(input), field('Text', input), h('div', { class: 'controls' }, field('Find', find), field('Replace with', repl)),
    h('div', { class: 'controls' }, regex.wrap, cs.wrap, ww.wrap), h('div', { class: 'btn-row' }, run), st.el, out.el);
}

export function markdownPreview(root: HTMLElement) {
  const input = textarea('# Hello\n\nWrite **Markdown** here.', 16);
  input.value = '# Markdown preview\n\nType on the left and see the result here.\n\n- Lists\n- **Bold** and *italic*\n- [Links](https://example.com)\n\n> Quotes\n\n```js\nconsole.log("code");\n```\n\n| Tool | Private |\n|---|---|\n| PDF | Yes |';
  const preview = h('div', { class: 'md-preview', 'aria-label': 'Preview' });
  const out = outputArea({ label: 'Generated HTML', filename: 'preview.html', rows: 6, mime: 'text/html' });
  let timer = 0;
  const render = async () => {
    const [{ marked }, { default: DOMPurify }] = await Promise.all([import('marked'), import('dompurify')]);
    const raw = await marked.parse(input.value, { gfm: true, breaks: false });
    const clean = DOMPurify.sanitize(raw, { USE_PROFILES: { html: true } });
    preview.innerHTML = clean;
    out.ta.value = clean;
  };
  input.addEventListener('input', () => { clearTimeout(timer); timer = window.setTimeout(render, 120); });
  root.append(fileDrop(input, '.md,.markdown,text/markdown'), h('div', { class: 'two-col' }, field('Markdown', input), field('Preview', preview)),
    h('details', { class: 'details' }, h('summary', {}, 'Show generated HTML'), out.el));
  render();
}
