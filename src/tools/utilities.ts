import { h, button, field, select, checkbox, statusBox, downloadBlob, copyText } from '../lib/dom';
import { UNIT_GROUPS, convertUnit, simplifyRatio, percentOf, whatPercent, percentChange } from '../lib/units';
import { compoundInterest } from '../lib/finance';
import { generatePassword, passwordEntropyBits, strengthLabel, generatePassphrase, passphraseEntropyBits } from '../lib/password';

// ---------------- QR code ----------------
function wifiEscape(s: string) { return s.replace(/([\\;,:"])/g, '\\$1'); }

export function qrCodeGenerator(root: HTMLElement) {
  const mode = select([['text', 'Text or URL'], ['wifi', 'Wi-Fi network'], ['email', 'Email'], ['sms', 'SMS']], 'text');
  const text = h('textarea', { class: 'input', rows: 3, value: 'https://example.com' });
  const ssid = h('input', { type: 'text', class: 'input', placeholder: 'Network name' });
  const pass = h('input', { type: 'text', class: 'input', placeholder: 'Password' });
  const auth = select([['WPA', 'WPA/WPA2'], ['WEP', 'WEP'], ['nopass', 'No password']], 'WPA');
  const hidden = checkbox('Hidden network');
  const email = h('input', { type: 'email', class: 'input', placeholder: 'name@example.com' });
  const phone = h('input', { type: 'tel', class: 'input', placeholder: '+1 555 0100' });
  const size = select([['256', '256 px'], ['512', '512 px'], ['1024', '1024 px']], '512');
  const ecl = select([['L', 'Low (7%)'], ['M', 'Medium (15%)'], ['Q', 'Quartile (25%)'], ['H', 'High (30%)']], 'M');
  const fg = h('input', { type: 'color', value: '#111827', class: 'color-input' });
  const bg = h('input', { type: 'color', value: '#ffffff', class: 'color-input' });
  const canvas = h('canvas', { class: 'qr-canvas', role: 'img', 'aria-label': 'QR code' });
  const st = statusBox();

  const textField = field('Content', text);
  const wifiFields = h('div', { class: 'controls', hidden: true }, field('Network name (SSID)', ssid), field('Password', pass), field('Security', auth), hidden.wrap);
  const emailField = field('Email address', email); emailField.hidden = true;
  const smsField = field('Phone number', phone); smsField.hidden = true;

  const payload = () => {
    switch (mode.value) {
      case 'wifi': return `WIFI:T:${auth.value};S:${wifiEscape(ssid.value)};${auth.value === 'nopass' ? '' : `P:${wifiEscape(pass.value)};`}${hidden.input.checked ? 'H:true;' : ''};`;
      case 'email': return `mailto:${email.value}`;
      case 'sms': return `SMSTO:${phone.value}:${text.value}`;
      default: return text.value;
    }
  };

  let timer = 0;
  const render = async () => {
    const QR = await import('qrcode');
    const data = payload();
    if (!data) { st.set('Enter some content.'); return; }
    try {
      await QR.toCanvas(canvas, data, { width: +size.value, margin: 2, errorCorrectionLevel: ecl.value as 'M', color: { dark: fg.value, light: bg.value } });
      canvas.style.width = '256px';
      canvas.style.height = '256px';
      st.set('');
    } catch (e) { st.set((e as Error).message, 'error'); }
  };
  const schedule = () => { clearTimeout(timer); timer = window.setTimeout(render, 100); };
  mode.addEventListener('change', () => {
    textField.hidden = !(mode.value === 'text' || mode.value === 'sms');
    wifiFields.hidden = mode.value !== 'wifi';
    emailField.hidden = mode.value !== 'email';
    smsField.hidden = mode.value !== 'sms';
    schedule();
  });
  root.addEventListener('input', schedule);
  root.addEventListener('change', schedule);

  const dlPng = button('Download PNG', () => canvas.toBlob((b) => b && downloadBlob(b, 'qrcode.png', 'image/png')), 'primary');
  const dlSvg = button('Download SVG', async () => {
    const QR = await import('qrcode');
    const svg = await QR.toString(payload(), { type: 'svg', margin: 2, errorCorrectionLevel: ecl.value as 'M', color: { dark: fg.value, light: bg.value } });
    downloadBlob(svg, 'qrcode.svg', 'image/svg+xml');
  });

  root.append(field('QR type', mode), textField, wifiFields, emailField, smsField,
    h('div', { class: 'controls' }, field('Size', size), field('Error correction', ecl), field('Foreground', fg), field('Background', bg)),
    h('div', { class: 'qr-wrap' }, canvas), st.el, h('div', { class: 'btn-row' }, dlPng, dlSvg));
  render();
}

// ---------------- Unit converter ----------------
export function unitConverter(root: HTMLElement) {
  const group = select(UNIT_GROUPS.map((g) => [g.id, g.name]), 'length');
  const value = h('input', { type: 'number', class: 'input', value: 1, step: 'any' });
  const from = h('select', { class: 'input' });
  const to = h('select', { class: 'input' });
  const result = h('output', { class: 'big-result' });
  const all = h('dl', { class: 'kv' });

  const fillUnits = () => {
    const g = UNIT_GROUPS.find((x) => x.id === group.value)!;
    from.replaceChildren(...g.units.map((u) => h('option', { value: u.id }, u.name)));
    to.replaceChildren(...g.units.map((u) => h('option', { value: u.id }, u.name)));
    from.selectedIndex = 0;
    to.selectedIndex = Math.min(1, g.units.length - 1);
  };
  const fmt = (n: number) => {
    if (!isFinite(n)) return '–';
    if (n !== 0 && (Math.abs(n) >= 1e12 || Math.abs(n) < 1e-6)) return n.toExponential(6);
    return Number(n.toPrecision(10)).toLocaleString(undefined, { maximumFractionDigits: 10 });
  };
  const run = () => {
    const g = UNIT_GROUPS.find((x) => x.id === group.value)!;
    const v = parseFloat(value.value);
    if (isNaN(v)) { result.textContent = '–'; all.replaceChildren(); return; }
    const r = convertUnit(g, v, from.value, to.value);
    const fromName = g.units.find((u) => u.id === from.value)!.name;
    const toName = g.units.find((u) => u.id === to.value)!.name;
    result.textContent = `${fmt(v)} ${fromName} = ${fmt(r)} ${toName}`;
    all.replaceChildren(...g.units.flatMap((u) => [h('dt', {}, u.name), h('dd', { class: 'mono' }, fmt(convertUnit(g, v, from.value, u.id)))]));
  };
  group.addEventListener('change', () => { fillUnits(); run(); });
  [value, from, to].forEach((el) => el.addEventListener('input', run));
  const swap = button('⇄ Swap', () => { const f = from.value; from.value = to.value; to.value = f; run(); });
  fillUnits();
  root.append(h('div', { class: 'controls' }, field('Type', group), field('Value', value), field('From', from), field('To', to), h('div', { class: 'field' }, swap)), result, h('h3', {}, 'All units'), all);
  run();
}

// ---------------- Aspect ratio ----------------
export function aspectRatioTool(root: HTMLElement) {
  // Part 1: ratio from dimensions
  const w1 = h('input', { type: 'number', class: 'input', value: 1920, min: 0 });
  const h1 = h('input', { type: 'number', class: 'input', value: 1080, min: 0 });
  const ratioOut = h('output', { class: 'big-result' });
  const calc1 = () => {
    const r = simplifyRatio(+w1.value, +h1.value);
    ratioOut.textContent = r ? `${r[0]}:${r[1]}  (decimal ${(+w1.value / +h1.value).toFixed(4)})` : '–';
  };
  [w1, h1].forEach((el) => el.addEventListener('input', calc1));

  // Part 2: missing dimension
  const rw = h('input', { type: 'number', class: 'input', value: 16, min: 0 });
  const rh = h('input', { type: 'number', class: 'input', value: 9, min: 0 });
  const w2 = h('input', { type: 'number', class: 'input', placeholder: 'Width', min: 0 });
  const h2 = h('input', { type: 'number', class: 'input', placeholder: 'Height', min: 0, value: 720 });
  const missing = h('output', { class: 'big-result' });
  const calc2 = (changed: 'w' | 'h') => {
    const a = +rw.value, b = +rh.value;
    if (!(a > 0 && b > 0)) return;
    if (changed === 'h' && +h2.value > 0) w2.value = String(Math.round(((+h2.value * a) / b) * 100) / 100);
    if (changed === 'w' && +w2.value > 0) h2.value = String(Math.round(((+w2.value * b) / a) * 100) / 100);
    missing.textContent = `${w2.value || '?'} × ${h2.value || '?'} px`;
  };
  w2.addEventListener('input', () => calc2('w'));
  h2.addEventListener('input', () => calc2('h'));
  [rw, rh].forEach((el) => el.addEventListener('input', () => calc2('h')));

  const preview = h('div', { class: 'ratio-preview', 'aria-hidden': 'true' });
  const updatePreview = () => {
    const r = +w1.value / +h1.value;
    if (r > 0 && isFinite(r)) {
      preview.style.aspectRatio = String(r);
      preview.style.width = r >= 1 ? '220px' : `${220 * r}px`;
      preview.textContent = ratioOut.textContent.split('  ')[0];
    }
  };
  [w1, h1].forEach((el) => el.addEventListener('input', updatePreview));

  root.append(
    h('section', { class: 'subtool' }, h('h2', {}, 'Find the ratio of a size'), h('div', { class: 'controls' }, field('Width', w1), field('Height', h1)), ratioOut, preview),
    h('section', { class: 'subtool' }, h('h2', {}, 'Find a missing dimension'), h('div', { class: 'controls' }, field('Ratio W', rw), field('Ratio H', rh), field('Width (px)', w2), field('Height (px)', h2)), missing),
  );
  calc1(); updatePreview(); calc2('h');
}

// ---------------- Compound interest ----------------
const money = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 2 });

export function compoundInterestTool(root: HTMLElement) {
  const p = h('input', { type: 'number', class: 'input', value: 10000, min: 0, step: 'any' });
  const r = h('input', { type: 'number', class: 'input', value: 7, step: 'any' });
  const y = h('input', { type: 'number', class: 'input', value: 10, min: 0, max: 100, step: 'any' });
  const n = select([['1', 'Annually'], ['2', 'Semi-annually'], ['4', 'Quarterly'], ['12', 'Monthly'], ['365', 'Daily']], '12');
  const c = h('input', { type: 'number', class: 'input', value: 200, min: 0, step: 'any' });
  const stats = h('div', { class: 'stat-grid' });
  const table = h('div', { class: 'table-wrap' });
  const run = () => {
    const res = compoundInterest({ principal: +p.value || 0, annualRatePct: +r.value || 0, years: Math.min(100, +y.value || 0), compoundsPerYear: +n.value, monthlyContribution: +c.value || 0 });
    stats.replaceChildren(
      h('div', { class: 'stat accent' }, h('div', { class: 'stat-value' }, money(res.finalBalance)), h('div', { class: 'stat-label' }, 'Final balance')),
      h('div', { class: 'stat' }, h('div', { class: 'stat-value' }, money(res.totalContributed)), h('div', { class: 'stat-label' }, 'Total contributed')),
      h('div', { class: 'stat' }, h('div', { class: 'stat-value' }, money(res.totalInterest)), h('div', { class: 'stat-label' }, 'Total interest')),
    );
    table.replaceChildren(h('table', { class: 'table' },
      h('thead', {}, h('tr', {}, ...['Year', 'Contributed', 'Interest', 'Balance'].map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', {}, ...res.rows.map((row) => h('tr', {}, h('td', {}, String(row.year)), h('td', { class: 'num' }, money(row.contributed)), h('td', { class: 'num' }, money(row.interest)), h('td', { class: 'num' }, money(row.balance)))))));
  };
  [p, r, y, n, c].forEach((el) => el.addEventListener('input', run));
  root.append(h('div', { class: 'controls' }, field('Starting amount', p), field('Annual interest rate (%)', r), field('Years', y), field('Compounding', n), field('Monthly contribution', c)), stats, table,
    h('p', { class: 'muted small' }, 'For illustration only; not financial advice.'));
  run();
}

// ---------------- Percentage ----------------
export function percentageCalculator(root: HTMLElement) {
  const num = (v = '') => h('input', { type: 'number', class: 'input', value: v, step: 'any' });
  const a1 = num('15'), b1 = num('200'), o1 = h('output', { class: 'big-result' });
  const a2 = num('30'), b2 = num('150'), o2 = h('output', { class: 'big-result' });
  const a3 = num('80'), b3 = num('100'), o3 = h('output', { class: 'big-result' });
  const fmt = (n: number) => (isFinite(n) ? Number(n.toPrecision(10)).toLocaleString(undefined, { maximumFractionDigits: 6 }) : '–');
  const run = () => {
    o1.textContent = `${fmt(+a1.value)}% of ${fmt(+b1.value)} = ${fmt(percentOf(+a1.value, +b1.value))}`;
    o2.textContent = `${fmt(+a2.value)} is ${fmt(whatPercent(+a2.value, +b2.value))}% of ${fmt(+b2.value)}`;
    const ch = percentChange(+a3.value, +b3.value);
    o3.textContent = `From ${fmt(+a3.value)} to ${fmt(+b3.value)} = ${ch > 0 ? '+' : ''}${fmt(ch)}% ${ch < 0 ? 'decrease' : 'increase'}`;
  };
  [a1, b1, a2, b2, a3, b3].forEach((el) => el.addEventListener('input', run));
  root.append(
    h('section', { class: 'subtool' }, h('h2', {}, 'What is X% of Y?'), h('div', { class: 'controls' }, field('X (%)', a1), field('Y', b1)), o1),
    h('section', { class: 'subtool' }, h('h2', {}, 'X is what percent of Y?'), h('div', { class: 'controls' }, field('X', a2), field('Y', b2)), o2),
    h('section', { class: 'subtool' }, h('h2', {}, 'Percentage change'), h('div', { class: 'controls' }, field('From', a3), field('To', b3)), o3),
  );
  run();
}

// ---------------- Password generator ----------------
export function passwordGenerator(root: HTMLElement) {
  const mode = select([['password', 'Random characters'], ['passphrase', 'Passphrase (words)']], 'password');
  const length = h('input', { type: 'range', min: 6, max: 64, value: 20, class: 'range' });
  const lenLabel = h('span', { class: 'muted' }, '20');
  const lower = checkbox('Lowercase (a–z)', true);
  const upper = checkbox('Uppercase (A–Z)', true);
  const digits = checkbox('Digits (0–9)', true);
  const symbols = checkbox('Symbols (!@#$…)', true);
  const ambig = checkbox('Exclude look-alike characters (I l 1 O 0)');
  const words = h('input', { type: 'range', min: 3, max: 10, value: 5, class: 'range' });
  const wordsLabel = h('span', { class: 'muted' }, '5');
  const sep = select([['-', 'Hyphen (-)'], ['.', 'Dot (.)'], ['_', 'Underscore (_)'], [' ', 'Space']], '-');
  const caps = checkbox('Capitalize words');
  const num = checkbox('Add a number', true);
  const out = h('output', { class: 'password-out mono', 'aria-live': 'polite' });
  const meter = h('div', { class: 'meter' }, h('div', { class: 'meter-fill' }));
  const strength = h('p', { class: 'muted' });
  const st = statusBox();
  const charOpts = h('div', { class: 'stack' }, h('div', { class: 'field' }, h('label', {}, 'Length ', lenLabel), length), h('div', { class: 'controls wrap' }, lower.wrap, upper.wrap, digits.wrap, symbols.wrap, ambig.wrap));
  const phraseOpts = h('div', { class: 'stack', hidden: true }, h('div', { class: 'field' }, h('label', {}, 'Words ', wordsLabel), words), h('div', { class: 'controls wrap' }, field('Separator', sep), caps.wrap, num.wrap));

  const gen = () => {
    try {
      let bits: number;
      if (mode.value === 'password') {
        const o = { length: +length.value, lower: lower.input.checked, upper: upper.input.checked, digits: digits.input.checked, symbols: symbols.input.checked, excludeAmbiguous: ambig.input.checked };
        out.textContent = generatePassword(o);
        bits = passwordEntropyBits(o);
      } else {
        out.textContent = generatePassphrase(+words.value, sep.value, caps.input.checked, num.input.checked);
        bits = passphraseEntropyBits(+words.value, num.input.checked);
      }
      const label = strengthLabel(bits);
      strength.textContent = `Estimated strength: ${label} (~${bits} bits of entropy)`;
      const fill = meter.firstElementChild as HTMLElement;
      fill.style.width = `${Math.min(100, (bits / 128) * 100)}%`;
      fill.dataset.level = label.toLowerCase().replace(' ', '-');
      st.set('');
    } catch (e) { out.textContent = ''; st.set((e as Error).message, 'error'); }
    lenLabel.textContent = length.value;
    wordsLabel.textContent = words.value;
  };
  mode.addEventListener('change', () => { charOpts.hidden = mode.value !== 'password'; phraseOpts.hidden = mode.value !== 'passphrase'; gen(); });
  root.addEventListener('input', gen);
  const copy = button('Copy', () => copyText(out.textContent ?? '', copy), 'primary');
  root.append(field('Mode', mode), out, meter, strength, charOpts, phraseOpts, h('div', { class: 'btn-row' }, button('Generate new', gen), copy), st.el,
    h('p', { class: 'muted small' }, 'Generated locally with crypto.getRandomValues. Nothing is saved or sent.'));
  gen();
}
