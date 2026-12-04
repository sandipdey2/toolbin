import { h, button, field, select, statusBox, copyText } from '../lib/dom';
import { parseColor, rgbToHex, rgbToHsl, hslToRgb, contrastRatio, gradientCss, type RGB, type GradientStop } from '../lib/color';

export function colorConverter(root: HTMLElement) {
  const picker = h('input', { type: 'color', value: '#3b6cff', class: 'color-input big' });
  const hex = h('input', { type: 'text', class: 'input mono', value: '#3b6cff' });
  const rgb = h('input', { type: 'text', class: 'input mono' });
  const hsl = h('input', { type: 'text', class: 'input mono' });
  const swatch = h('div', { class: 'swatch big-swatch', 'aria-hidden': 'true' });
  const contrast = h('div', { class: 'stat-grid' });
  const st = statusBox();

  const set = (c: RGB, source?: HTMLElement) => {
    const hx = rgbToHex(c);
    const l = rgbToHsl(c);
    picker.value = hx;
    if (source !== hex) hex.value = hx;
    if (source !== rgb) rgb.value = `rgb(${c.r}, ${c.g}, ${c.b})`;
    if (source !== hsl) hsl.value = `hsl(${l.h}, ${l.s}%, ${l.l}%)`;
    swatch.style.background = hx;
    const cw = contrastRatio(c, { r: 255, g: 255, b: 255 });
    const cb = contrastRatio(c, { r: 0, g: 0, b: 0 });
    const grade = (r: number) => (r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'AA large' : 'Fail');
    contrast.replaceChildren(
      h('div', { class: 'stat', style: `background:#fff;color:${hx}` }, h('div', { class: 'stat-value' }, `${cw.toFixed(2)}:1`), h('div', { class: 'stat-label' }, `On white · ${grade(cw)}`)),
      h('div', { class: 'stat', style: `background:#000;color:${hx}` }, h('div', { class: 'stat-value' }, `${cb.toFixed(2)}:1`), h('div', { class: 'stat-label' }, `On black · ${grade(cb)}`)),
    );
    st.set('');
  };
  picker.addEventListener('input', () => set(parseColor(picker.value)!));
  for (const el of [hex, rgb, hsl]) {
    el.addEventListener('input', () => {
      const c = parseColor(el.value);
      if (c) set(c, el);
      else st.set('Could not read that color. Try #3b6cff, rgb(59, 108, 255) or hsl(224, 100%, 62%).', 'error');
    });
  }
  const copyBtn = (el: HTMLInputElement) => button('Copy', (e) => copyText(el.value, e.currentTarget as HTMLElement), 'ghost');
  const withCopy = (label: string, el: HTMLInputElement) => {
    const f = field(label, el);
    f.append(copyBtn(el));
    return f;
  };
  root.append(h('div', { class: 'color-layout' }, h('div', { class: 'color-preview' }, swatch, field('Picker', picker)),
    h('div', { class: 'stack' }, withCopy('HEX', hex), withCopy('RGB', rgb), withCopy('HSL', hsl))), st.el, h('h3', {}, 'Contrast'), contrast);
  set(parseColor(hex.value)!);
}

export function gradientGenerator(root: HTMLElement) {
  const type = select([['linear', 'Linear'], ['radial', 'Radial']], 'linear');
  const angle = h('input', { type: 'range', min: 0, max: 360, value: 135, class: 'range' });
  const angleLabel = h('span', { class: 'muted' }, '135°');
  const preview = h('div', { class: 'gradient-preview', role: 'img', 'aria-label': 'Gradient preview' });
  const stopsBox = h('div', { class: 'stops' });
  const css = h('code', { class: 'css-out mono' });
  let stops: GradientStop[] = [{ color: '#6d5dfc', pos: 0 }, { color: '#ff7ab6', pos: 50 }, { color: '#ffc46b', pos: 100 }];

  const update = () => {
    const g = gradientCss(type.value as 'linear' | 'radial', +angle.value, stops);
    preview.style.background = g;
    css.textContent = `background: ${g};`;
    angleLabel.textContent = `${angle.value}°`;
  };
  const renderStops = () => {
    stopsBox.replaceChildren(...stops.map((s, i) => {
      const c = h('input', { type: 'color', value: s.color, class: 'color-input', 'aria-label': `Stop ${i + 1} color` });
      const p = h('input', { type: 'range', min: 0, max: 100, value: s.pos, class: 'range', 'aria-label': `Stop ${i + 1} position` });
      const pl = h('span', { class: 'muted small' }, `${s.pos}%`);
      c.addEventListener('input', () => { s.color = c.value; update(); });
      p.addEventListener('input', () => { s.pos = +p.value; pl.textContent = `${p.value}%`; update(); });
      const rm = button('Remove', () => { if (stops.length > 2) { stops.splice(i, 1); renderStops(); update(); } }, 'ghost');
      rm.disabled = stops.length <= 2;
      return h('div', { class: 'stop' }, c, p, pl, rm);
    }));
  };
  type.addEventListener('change', update);
  angle.addEventListener('input', update);
  const add = button('Add color stop', () => { stops.push({ color: '#ffffff', pos: 75 }); renderStops(); update(); });
  const rnd = button('Random', () => {
    const rc = () => '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0');
    stops = stops.map((s) => ({ ...s, color: rc() }));
    angle.value = String(Math.floor(Math.random() * 360));
    renderStops(); update();
  });
  const copy = button('Copy CSS', () => copyText(css.textContent ?? '', copy), 'primary');
  root.append(preview, h('div', { class: 'controls' }, field('Type', type), h('div', { class: 'field' }, h('label', {}, 'Angle ', angleLabel), angle)),
    stopsBox, h('div', { class: 'btn-row' }, add, rnd), css, h('div', { class: 'btn-row' }, copy));
  renderStops();
  update();
}
