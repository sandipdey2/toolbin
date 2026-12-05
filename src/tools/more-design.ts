import { ioTool, extras, calcTool } from './factory';
import { h, field, button, outputArea, select } from '../lib/dom';
import { parseColor, rgbToHex } from '../lib/color';
import { harmony, tintsAndShades, simulateColorBlind, typographyScale } from '../lib/color-extra';

function mustColor(input: string) {
  const c = parseColor(input.trim() || '#5b4bff');
  if (!c) throw new Error('Enter a color as hex, rgb(), or hsl().');
  return c;
}

function swatches(map: Record<string, string> | string[], label?: (i: number, hex: string) => string) {
  const items = Array.isArray(map) ? map.map((hex, i) => [label ? label(i, hex) : hex, hex] as const) : Object.entries(map);
  return h('div', { class: 'swatch-row' }, ...items.map(([name, hex]) =>
    h('div', { class: 'swatch' },
      h('div', { class: 'swatch-chip', style: `background:${hex}`, title: hex }),
      h('div', { class: 'mono small' }, name),
      h('div', { class: 'muted mono small' }, hex),
    )));
}

export const colorHarmony = (root: HTMLElement) => {
  const input = h('input', { type: 'text', class: 'input', value: '#5b4bff' });
  const picker = h('input', { type: 'color', class: 'color-input', value: '#5b4bff' });
  const box = h('div');
  const out = outputArea({ label: 'CSS variables', filename: 'harmony.css', rows: 10 });
  const run = () => {
    try {
      const c = mustColor(input.value);
      const map = harmony(c);
      box.replaceChildren(swatches(map));
      out.ta.value = Object.entries(map).map(([k, v]) => `--${k}: ${v};`).join('\n');
    } catch (e) { box.replaceChildren(h('p', { class: 'status error' }, (e as Error).message)); }
  };
  picker.addEventListener('input', () => { input.value = picker.value; run(); });
  input.addEventListener('input', run);
  root.append(h('div', { class: 'controls' }, field('Color', input), field('Picker', picker)), box, out.el);
  run();
};

export const tintShade = (root: HTMLElement) => {
  const input = h('input', { type: 'text', class: 'input', value: '#5b4bff' });
  const steps = h('input', { type: 'number', class: 'input', value: '6', min: '2', max: '12' });
  const box = h('div');
  const out = outputArea({ label: 'Palette', filename: 'tints.txt', rows: 8 });
  const run = () => {
    try {
      const { tints, shades } = tintsAndShades(mustColor(input.value), +steps.value || 5);
      box.replaceChildren(h('h3', { class: 'h3' }, 'Tints'), swatches(tints), h('h3', { class: 'h3' }, 'Shades'), swatches(shades));
      out.ta.value = `tints: ${tints.join(', ')}\nshades: ${shades.join(', ')}`;
    } catch (e) { box.replaceChildren(h('p', { class: 'status error' }, (e as Error).message)); }
  };
  input.addEventListener('input', run);
  steps.addEventListener('input', run);
  root.append(h('div', { class: 'controls' }, field('Color', input), field('Steps', steps)), box, out.el);
  run();
};

export const boxShadowGenerator = (root: HTMLElement) => {
  const fields = [
    ['x', 'X', '0'], ['y', 'Y', '8'], ['blur', 'Blur', '24'], ['spread', 'Spread', '-4'],
  ].map(([name, label, value]) => ({ name, label, el: h('input', { type: 'number', class: 'input', value, step: '1' }) }));
  const color = h('input', { type: 'color', class: 'color-input', value: '#0f1221' });
  const alpha = h('input', { type: 'range', min: '0', max: '100', value: '28', class: 'range' });
  const inset = h('input', { type: 'checkbox' }) as HTMLInputElement;
  const preview = h('div', { class: 'shadow-preview' }, 'Preview');
  const out = outputArea({ label: 'CSS', filename: 'shadow.css', rows: 4 });
  const run = () => {
    const [x, y, blur, spread] = fields.map((f) => f.el.value || '0');
    const hex = color.value;
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    const a = (+alpha.value || 0) / 100;
    const css = `${inset.checked ? 'inset ' : ''}${x}px ${y}px ${blur}px ${spread}px rgba(${r}, ${g}, ${b}, ${a})`;
    preview.style.boxShadow = css;
    out.ta.value = `box-shadow: ${css};`;
  };
  [...fields.map((f) => f.el), color, alpha, inset].forEach((el) => el.addEventListener('input', run));
  root.append(
    h('div', { class: 'controls' }, ...fields.map((f) => field(f.label, f.el)), field('Color', color), field('Opacity', alpha), h('label', { class: 'check' }, inset, ' Inset')),
    preview, out.el,
  );
  run();
};

export const borderRadiusGenerator = (root: HTMLElement) => {
  const corners = ['tl', 'tr', 'br', 'bl'].map((n) => ({ n, el: h('input', { type: 'number', class: 'input', value: '16', min: '0' }) }));
  const preview = h('div', { class: 'radius-preview' });
  const out = outputArea({ label: 'CSS', filename: 'radius.css', rows: 3 });
  const link = h('input', { type: 'checkbox' }) as HTMLInputElement;
  link.checked = true;
  const run = () => {
    if (link.checked) corners.forEach((c) => { c.el.value = corners[0].el.value; });
    const [tl, tr, br, bl] = corners.map((c) => `${c.el.value || 0}px`);
    const css = `${tl} ${tr} ${br} ${bl}`;
    preview.style.borderRadius = css;
    out.ta.value = `border-radius: ${css};`;
  };
  corners.forEach((c) => c.el.addEventListener('input', () => { if (c.n !== 'tl') link.checked = false; run(); }));
  link.addEventListener('change', run);
  root.append(
    h('div', { class: 'controls' }, ...corners.map((c, i) => field(['Top left', 'Top right', 'Bottom right', 'Bottom left'][i], c.el)), h('label', { class: 'check' }, link, ' Same on all corners')),
    preview, out.el,
  );
  run();
};

export const cssFilterGenerator = (root: HTMLElement) => {
  const sliders = (
    [
      ['blur', 'Blur', 0, 20, 0, 'px'],
      ['brightness', 'Brightness', 0, 200, 100, '%'],
      ['contrast', 'Contrast', 0, 200, 100, '%'],
      ['saturate', 'Saturate', 0, 200, 100, '%'],
      ['grayscale', 'Grayscale', 0, 100, 0, '%'],
      ['sepia', 'Sepia', 0, 100, 0, '%'],
      ['hue-rotate', 'Hue rotate', 0, 360, 0, 'deg'],
    ] as [string, string, number, number, number, string][]
  ).map(([name, label, min, max, value, unit]) => ({
    name, label, unit, el: h('input', { type: 'range', class: 'range', min: String(min), max: String(max), value: String(value) }),
  }));
  const preview = h('div', { class: 'filter-preview' }, 'Aa');
  const out = outputArea({ label: 'CSS', filename: 'filter.css', rows: 3 });
  const run = () => {
    const parts = sliders.map((s) => `${s.name}(${s.el.value}${s.unit})`);
    const css = parts.join(' ');
    preview.style.filter = css;
    out.ta.value = `filter: ${css};`;
  };
  sliders.forEach((s) => s.el.addEventListener('input', run));
  root.append(h('div', { class: 'controls' }, ...sliders.map((s) => field(s.label, s.el))), preview, out.el);
  run();
};

export const typographyScaleTool = (root: HTMLElement) => {
  const base = h('input', { type: 'number', class: 'input', value: '16', step: '1' });
  const ratio = select([['1.125', 'Major second 1.125'], ['1.2', 'Minor third 1.2'], ['1.25', 'Major third 1.25'], ['1.333', 'Perfect fourth 1.333'], ['1.414', 'Augmented fourth'], ['1.5', 'Perfect fifth 1.5'], ['1.618', 'Golden 1.618']], '1.25');
  const steps = h('input', { type: 'number', class: 'input', value: '8', min: '3', max: '12' });
  const box = h('div');
  const out = outputArea({ label: 'CSS', filename: 'type.css', rows: 10 });
  const run = () => {
    const scale = typographyScale(+base.value || 16, +ratio.value || 1.25, +steps.value || 8);
    box.replaceChildren(h('div', { class: 'type-scale' }, ...scale.map((s) => h('div', { class: 'type-row' }, h('span', { class: 'muted mono' }, `${s.name} ${s.px}px / ${s.rem}rem`), h('span', { style: `font-size:${s.px}px` }, 'The quick brown fox')))));
    out.ta.value = ':root {\n' + scale.map((s) => `  --text-${s.name}: ${s.rem}rem;`).join('\n') + '\n}';
  };
  [base, ratio, steps].forEach((el) => el.addEventListener('input', run));
  root.append(h('div', { class: 'controls' }, field('Base px', base), field('Ratio', ratio), field('Steps', steps)), box, out.el);
  run();
};

export const colorBlindness = (root: HTMLElement) => {
  const input = h('input', { type: 'text', class: 'input', value: '#5b4bff' });
  const box = h('div');
  const run = () => {
    try {
      const c = mustColor(input.value);
      const types = ['protanopia', 'deuteranopia', 'tritanopia'] as const;
      const map: Record<string, string> = { original: rgbToHex(c) };
      for (const t of types) map[t] = rgbToHex(simulateColorBlind(c, t));
      box.replaceChildren(swatches(map));
    } catch (e) { box.replaceChildren(h('p', { class: 'status error' }, (e as Error).message)); }
  };
  input.addEventListener('input', run);
  root.append(field('Color', input), box, h('p', { class: 'muted small' }, 'Approximate simulations of three common forms of color vision deficiency.'));
  run();
};

export const randomColor = (root: HTMLElement) => {
  const count = h('input', { type: 'number', class: 'input', value: '6', min: '1', max: '24' });
  const box = h('div');
  const out = outputArea({ label: 'Hex list', filename: 'colors.txt', rows: 6 });
  const run = () => {
    const n = Math.max(1, Math.min(24, +count.value || 6));
    const colors = Array.from({ length: n }, () => '#' + [...crypto.getRandomValues(new Uint8Array(3))].map((b) => b.toString(16).padStart(2, '0')).join(''));
    box.replaceChildren(swatches(colors));
    out.ta.value = colors.join('\n');
  };
  root.append(h('div', { class: 'controls' }, field('How many', count)), h('div', { class: 'btn-row' }, button('Generate', run, 'primary')), box, out.el);
  run();
};

export const mounts: Record<string, (root: HTMLElement) => void> = {
  'color-harmony': colorHarmony,
  'tint-shade': tintShade,
  'box-shadow-generator': boxShadowGenerator,
  'border-radius-generator': borderRadiusGenerator,
  'css-filter-generator': cssFilterGenerator,
  'typography-scale': typographyScaleTool,
  'color-blindness': colorBlindness,
  'random-color': randomColor,
};

void ioTool;
void extras;
void calcTool;
