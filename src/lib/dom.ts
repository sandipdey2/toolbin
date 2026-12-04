/** Tiny DOM helpers shared by the shell and all tools. */

type Child = Node | string | number | null | undefined | false;
type Props = Record<string, unknown> & {
  class?: string;
  html?: string;
  dataset?: Record<string, string>;
  on?: Record<string, (ev: any) => void>;
};

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props?: Props | null,
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = String(v);
      else if (k === 'html') el.innerHTML = String(v);
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k === 'on') {
        for (const [ev, fn] of Object.entries(v as Record<string, (e: any) => void>)) el.addEventListener(ev, fn);
      } else if (k in el && !k.startsWith('aria-') && k !== 'list' && k !== 'role') {
        try {
          (el as any)[k] = v;
        } catch {
          el.setAttribute(k, String(v));
        }
      } else el.setAttribute(k, String(v));
    }
  }
  append(el, children);
  return el;
}

export function append(el: Element, children: Child[]) {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

export function clear(el: Element) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

let idSeq = 0;
export const uid = (p = 'id') => `${p}-${++idSeq}`;

export function field(label: string, control: HTMLElement, hint?: string): HTMLElement {
  if (!control.id) control.id = uid('f');
  return h('div', { class: 'field' }, h('label', { for: control.id }, label), control, hint ? h('small', { class: 'hint' }, hint) : null);
}

export function button(label: string, onClick: (e: MouseEvent) => void, kind: 'primary' | 'secondary' | 'ghost' | 'danger' = 'secondary'): HTMLButtonElement {
  return h('button', { type: 'button', class: `btn btn-${kind}`, on: { click: onClick } }, label);
}

export function select(options: [string, string][], value?: string): HTMLSelectElement {
  const s = h('select', { class: 'input' });
  for (const [v, l] of options) s.append(h('option', { value: v }, l));
  if (value !== undefined) s.value = value;
  return s;
}

export function checkbox(label: string, checked = false): { wrap: HTMLElement; input: HTMLInputElement } {
  const input = h('input', { type: 'checkbox', checked });
  const wrap = h('label', { class: 'check' }, input, h('span', {}, label));
  return { wrap, input };
}

export function textarea(placeholder = '', rows = 10): HTMLTextAreaElement {
  return h('textarea', { class: 'input mono', placeholder, rows, spellcheck: false });
}

/** Status / error message area. */
export function statusBox(): { el: HTMLElement; set: (msg: string, kind?: 'info' | 'ok' | 'error') => void } {
  const el = h('div', { class: 'status', role: 'status', 'aria-live': 'polite' });
  return {
    el,
    set(msg, kind = 'info') {
      el.textContent = msg;
      el.dataset.kind = kind;
      el.hidden = !msg;
    },
  };
}

export async function copyText(text: string, btn?: HTMLElement) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = h('textarea', { value: text });
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  if (btn) {
    const old = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => (btn.textContent = old), 1200);
  }
}

export function downloadBlob(data: Blob | Uint8Array | string, filename: string, type = 'application/octet-stream') {
  const blob = data instanceof Blob ? data : new Blob([data as BlobPart], { type });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function formatBytes(n: number): string {
  if (!isFinite(n)) return '–';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

export interface DropZoneOpts {
  accept?: string;
  multiple?: boolean;
  label?: string;
  hint?: string;
  onFiles: (files: File[]) => void;
}

/** Reusable file drop area that also works as a click-to-browse button (keyboard accessible). */
export function dropZone(o: DropZoneOpts): HTMLElement {
  const input = h('input', { type: 'file', accept: o.accept ?? '', multiple: !!o.multiple, class: 'sr-only', tabindex: -1 });
  const zone = h(
    'div',
    { class: 'dropzone', role: 'button', tabindex: 0, 'aria-label': o.label ?? 'Choose or drop files' },
    h('div', { class: 'dropzone-icon', html: '<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>' }),
    h('strong', {}, o.label ?? 'Drop a file here or click to browse'),
    o.hint ? h('span', { class: 'muted' }, o.hint) : null,
    input,
  );
  const pick = () => input.click();
  zone.addEventListener('click', pick);
  zone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      pick();
    }
  });
  input.addEventListener('change', () => {
    if (input.files?.length) o.onFiles(Array.from(input.files));
    input.value = '';
  });
  for (const ev of ['dragenter', 'dragover']) {
    zone.addEventListener(ev, (e) => {
      e.preventDefault();
      zone.classList.add('is-over');
    });
  }
  for (const ev of ['dragleave', 'drop']) {
    zone.addEventListener(ev, (e) => {
      e.preventDefault();
      zone.classList.remove('is-over');
    });
  }
  zone.addEventListener('drop', (e) => {
    const files = Array.from((e as DragEvent).dataTransfer?.files ?? []);
    if (files.length) o.onFiles(o.multiple ? files : files.slice(0, 1));
  });
  return zone;
}

export function readAsText(f: Blob): Promise<string> {
  return f.text();
}
export function readAsArrayBuffer(f: Blob): Promise<ArrayBuffer> {
  return f.arrayBuffer();
}

export function baseName(name: string): string {
  const i = name.lastIndexOf('.');
  return i > 0 ? name.slice(0, i) : name;
}

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Output panel with copy/download buttons. */
export function outputArea(opts: { label?: string; filename?: string; rows?: number; mime?: string } = {}) {
  const ta = h('textarea', { class: 'input mono', rows: opts.rows ?? 10, readonly: true, spellcheck: false, 'aria-label': opts.label ?? 'Output' });
  const copy = button('Copy', () => copyText(ta.value, copy), 'secondary');
  const dl = button('Download', () => downloadBlob(ta.value, opts.filename ?? 'output.txt', opts.mime ?? 'text/plain'), 'secondary');
  const el = h('div', { class: 'output' }, h('div', { class: 'output-head' }, h('span', { class: 'label' }, opts.label ?? 'Output'), h('div', { class: 'btn-row' }, copy, dl)), ta);
  return { el, ta, copy, dl };
}
