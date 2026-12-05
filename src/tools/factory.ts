import { h, button, field, textarea, outputArea, dropZone, statusBox, select, checkbox } from '../lib/dom';

export function ioTool(opts: {
  sample?: string;
  accept?: string;
  filename?: string;
  mime?: string;
  rows?: number;
  button?: string;
  extra?: () => { el: HTMLElement; values: () => Record<string, string | boolean> };
  run: (input: string, extra: Record<string, string | boolean>) => string | Promise<string>;
}) {
  return (root: HTMLElement) => {
    const input = textarea('Paste here…', opts.rows ?? 12);
    if (opts.sample) input.value = opts.sample;
    const out = outputArea({ label: 'Output', filename: opts.filename ?? 'result.txt', rows: opts.rows ?? 12, mime: opts.mime });
    const st = statusBox();
    const extra = opts.extra?.();
    const run = async () => {
      try {
        out.ta.value = await opts.run(input.value, extra?.values() ?? {});
        st.set('Done.', 'ok');
      } catch (e) {
        st.set((e as Error).message, 'error');
      }
    };
    const drop = opts.accept
      ? dropZone({ accept: opts.accept, label: 'Drop a file, or paste below', onFiles: async (f) => { input.value = await f[0].text(); } })
      : null;
    root.append(
      ...(drop ? [drop] : []),
      h('div', { class: 'two-col' }, field('Input', input), out.el),
      ...(extra ? [extra.el] : []),
      h('div', { class: 'btn-row' }, button(opts.button ?? 'Convert', run, 'primary')),
      st.el,
    );
  };
}

export function dualIoTool(opts: {
  left?: string; right?: string; sampleL?: string; sampleR?: string;
  filename?: string;
  mime?: string;
  extra?: () => { el: HTMLElement; values: () => Record<string, string | boolean> };
  run: (a: string, b: string, extra: Record<string, string | boolean>) => string | Promise<string>;
}) {
  return (root: HTMLElement) => {
    const a = textarea(opts.left ?? 'A…', 12);
    const b = textarea(opts.right ?? 'B…', 12);
    if (opts.sampleL) a.value = opts.sampleL;
    if (opts.sampleR) b.value = opts.sampleR;
    const out = outputArea({ label: 'Result', filename: opts.filename ?? 'result.txt', rows: 12, mime: opts.mime });
    const st = statusBox();
    const extra = opts.extra?.();
    const run = async () => {
      try {
        out.ta.value = await opts.run(a.value, b.value, extra?.values() ?? {});
        st.set('Done.', 'ok');
      } catch (e) {
        st.set((e as Error).message, 'error');
      }
    };
    root.append(h('div', { class: 'two-col' }, field(opts.left ?? 'A', a), field(opts.right ?? 'B', b)), ...(extra ? [extra.el] : []), h('div', { class: 'btn-row' }, button('Compare', run, 'primary')), st.el, out.el);
  };
}

export function extras(fields: { kind: 'select' | 'text' | 'number' | 'check' | 'color'; name: string; label: string; options?: [string, string][]; value?: string; checked?: boolean }[]) {
  return () => {
    const ctrls: Record<string, HTMLInputElement | HTMLSelectElement> = {};
    const nodes = fields.map((f) => {
      if (f.kind === 'select') {
        const s = select(f.options ?? [], f.value);
        ctrls[f.name] = s;
        return field(f.label, s);
      }
      if (f.kind === 'check') {
        const c = checkbox(f.label, !!f.checked);
        ctrls[f.name] = c.input;
        return c.wrap;
      }
      const i = h('input', { type: f.kind === 'color' ? 'color' : f.kind === 'number' ? 'number' : 'text', class: f.kind === 'color' ? 'color-input' : 'input', value: f.value ?? '' });
      ctrls[f.name] = i;
      return field(f.label, i);
    });
    return {
      el: h('div', { class: 'controls wrap' }, ...nodes),
      values: () => {
        const o: Record<string, string | boolean> = {};
        for (const [k, el] of Object.entries(ctrls)) {
          o[k] = el instanceof HTMLInputElement && el.type === 'checkbox' ? el.checked : el.value;
        }
        return o;
      },
    };
  };
}

export function calcTool(fields: { name: string; label: string; value?: string; type?: string; step?: string; min?: string }[], compute: (v: Record<string, number | string>) => { html?: HTMLElement; text?: string; stats?: [string, string][] }) {
  return (root: HTMLElement) => {
    const inputs: Record<string, HTMLInputElement | HTMLSelectElement> = {};
    const controls = h('div', { class: 'controls' }, ...fields.map((f) => {
      const i = h('input', { type: f.type ?? 'number', class: 'input', value: f.value ?? '', step: f.step ?? 'any', min: f.min, name: f.name });
      inputs[f.name] = i;
      return field(f.label, i);
    }));
    const out = h('div', { class: 'calc-out' });
    const st = statusBox();
    const run = () => {
      try {
        const v: Record<string, number | string> = {};
        for (const [k, el] of Object.entries(inputs)) {
          v[k] = el.type === 'number' || el.type === 'range' ? (el as HTMLInputElement).valueAsNumber : el.value;
        }
        const r = compute(v);
        const kids: HTMLElement[] = [];
        if (r.stats) kids.push(h('div', { class: 'stat-grid' }, ...r.stats.map(([l, val]) => h('div', { class: 'stat' }, h('div', { class: 'stat-value' }, val), h('div', { class: 'stat-label' }, l)))));
        if (r.html) kids.push(r.html);
        if (r.text) kids.push(h('pre', { class: 'css-out mono' }, r.text));
        out.replaceChildren(...kids);
        st.set('');
      } catch (e) {
        out.replaceChildren();
        st.set((e as Error).message, 'error');
      }
    };
    for (const el of Object.values(inputs)) el.addEventListener('input', run);
    root.append(controls, st.el, out);
    run();
  };
}
