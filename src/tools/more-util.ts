import { ioTool, extras, calcTool } from './factory';
import { h, field, button, outputArea, select, textarea, statusBox } from '../lib/dom';
import { daysBetween, addToDate, ageOn, isoWeek, TZ_LIST, formatInZone } from '../lib/dates';
import { toRoman, fromRoman, numberToWords } from '../lib/calc';
import { convertUnit, UNIT_GROUPS } from '../lib/units';
import { parseUrlParts } from '../lib/text-extra';

const money = (n: number, d = 2) => (Number.isFinite(n) ? n.toFixed(d) : '—');

export const timezoneConverter = (root: HTMLElement) => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const local = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const when = h('input', { type: 'datetime-local', class: 'input', value: local });
  const from = select(TZ_LIST.map((z) => [z, z] as [string, string]), 'Asia/Dubai');
  const box = h('div', { class: 'table-wrap' });
  const run = () => {
    const d = when.value ? new Date(when.value) : new Date();
    if (Number.isNaN(d.getTime())) return;
    // Treat the datetime-local as a wall time in the "from" zone by formatting all zones relative to the instant.
    // datetime-local is interpreted as local browser time; show that instant in every zone.
    const rows = TZ_LIST.map((z) => h('tr', {}, h('td', {}, z), h('td', { class: 'mono' }, formatInZone(d, z))));
    box.replaceChildren(h('table', { class: 'table' }, h('thead', {}, h('tr', {}, h('th', {}, 'Zone'), h('th', {}, 'Local time'))), h('tbody', {}, ...rows)));
  };
  when.addEventListener('input', run);
  from.addEventListener('change', run);
  root.append(h('div', { class: 'controls' }, field('Date and time', when), field('Your zone (for reference)', from)), box,
    h('p', { class: 'muted small' }, 'The time you enter is read as this browser’s local time, then shown in each zone.'));
  run();
};

export const dateDifference = calcTool(
  [
    { name: 'a', label: 'From', type: 'date', value: '2026-01-01' },
    { name: 'b', label: 'To', type: 'date', value: '2026-12-05' },
  ],
  (v) => {
    const a = new Date(String(v.a));
    const b = new Date(String(v.b));
    if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) throw new Error('Pick two valid dates.');
    const days = daysBetween(a, b);
    return { stats: [['Days', String(days)], ['Weeks', money(Math.abs(days) / 7, 1)], ['Months (approx.)', money(Math.abs(days) / 30.437, 1)]] };
  },
);

export const dateCalculator = calcTool(
  [
    { name: 'date', label: 'Start date', type: 'date', value: '2026-12-05' },
    { name: 'years', label: 'Years', value: '0' },
    { name: 'months', label: 'Months', value: '1' },
    { name: 'days', label: 'Days', value: '0' },
  ],
  (v) => {
    const d = new Date(String(v.date));
    if (Number.isNaN(d.getTime())) throw new Error('Pick a valid date.');
    const out = addToDate(d, { years: Number(v.years) || 0, months: Number(v.months) || 0, days: Number(v.days) || 0 });
    const iso = out.toISOString().slice(0, 10);
    return { stats: [['Result', iso], ['Weekday', out.toLocaleDateString('en-GB', { weekday: 'long' })]] };
  },
);

export const ageCalculator = calcTool(
  [
    { name: 'birth', label: 'Birth date', type: 'date', value: '1990-06-15' },
    { name: 'on', label: 'On this date', type: 'date', value: '2026-12-05' },
  ],
  (v) => {
    const birth = new Date(String(v.birth));
    const on = new Date(String(v.on));
    if (Number.isNaN(birth.getTime()) || Number.isNaN(on.getTime())) throw new Error('Pick two valid dates.');
    const a = ageOn(birth, on);
    return { stats: [['Years', String(a.years)], ['Months', String(a.months)], ['Days', String(a.days)]] };
  },
);

export const weekNumber = calcTool(
  [{ name: 'date', label: 'Date', type: 'date', value: '2026-12-05' }],
  (v) => {
    const d = new Date(String(v.date));
    if (Number.isNaN(d.getTime())) throw new Error('Pick a valid date.');
    const w = isoWeek(d);
    return { stats: [['ISO week', String(w.week)], ['ISO week-year', String(w.year)], ['Weekday', d.toLocaleDateString('en-GB', { weekday: 'long' })]] };
  },
);

export const romanNumerals = ioTool({
  sample: '2026',
  filename: 'roman.txt',
  extra: extras([{ kind: 'select', name: 'dir', label: 'Direction', options: [['to', 'Number → Roman'], ['from', 'Roman → Number']], value: 'to' }]),
  run: (input, extra) => {
    const s = input.trim();
    if (extra.dir === 'from') return String(fromRoman(s));
    const n = Number(s.replace(/,/g, ''));
    if (!Number.isInteger(n) || n <= 0 || n >= 4000) throw new Error('Enter an integer from 1 to 3999.');
    return toRoman(n);
  },
});

export const numberToWordsTool = ioTool({
  sample: '2026',
  filename: 'words.txt',
  run: (input) => {
    const n = Number(input.trim().replace(/,/g, ''));
    if (!Number.isFinite(n) || !Number.isInteger(n)) throw new Error('Enter a whole number.');
    return numberToWords(n);
  },
});

export const pxRemConverter = calcTool(
  [
    { name: 'base', label: 'Root font size (px)', value: '16' },
    { name: 'px', label: 'Pixels', value: '24' },
  ],
  (v) => {
    const base = Number(v.base) || 16;
    const px = Number(v.px);
    if (!(base > 0)) throw new Error('Root size must be positive.');
    return { stats: [['rem', money(px / base, 4)], ['em (same base)', money(px / base, 4)], ['px', money(px, 2)]] };
  },
);

export const cookingConverter = (root: HTMLElement) => {
  const group = UNIT_GROUPS.find((g) => g.id === 'volume');
  const weight = UNIT_GROUPS.find((g) => g.id === 'mass' || g.id === 'weight');
  const units = [...(group?.units ?? []), ...(weight?.units ?? [])];
  const amount = h('input', { type: 'number', class: 'input', value: '1', step: 'any' });
  const from = select(units.map((u) => [u.id, u.name] as [string, string]), 'cup');
  const box = h('div', { class: 'table-wrap' });
  const st = statusBox();
  const run = () => {
    try {
      const n = +amount.value;
      if (!Number.isFinite(n)) throw new Error('Enter an amount.');
      const srcGroup = UNIT_GROUPS.find((g) => g.units.some((u) => u.id === from.value));
      if (!srcGroup) throw new Error('Unknown unit.');
      const rows = srcGroup.units.map((u) => {
        const val = convertUnit(srcGroup, n, from.value, u.id);
        return h('tr', {}, h('td', {}, u.name), h('td', { class: 'mono' }, val == null ? '—' : money(val, 4)));
      });
      box.replaceChildren(h('table', { class: 'table' }, h('thead', {}, h('tr', {}, h('th', {}, 'Unit'), h('th', {}, 'Amount'))), h('tbody', {}, ...rows)));
      st.set('');
    } catch (e) { st.set((e as Error).message, 'error'); }
  };
  amount.addEventListener('input', run);
  from.addEventListener('change', run);
  root.append(h('div', { class: 'controls' }, field('Amount', amount), field('From', from)), st.el, box,
    h('p', { class: 'muted small' }, 'Volume and weight are converted within their own groups (US kitchen measures).'));
  run();
};

export const urlParser = ioTool({
  sample: 'https://example.com:443/path/to/page?q=tools&ref=home#section',
  filename: 'url.json',
  mime: 'application/json',
  run: (input) => JSON.stringify(parseUrlParts(input.trim()), null, 2),
});

export const mounts: Record<string, (root: HTMLElement) => void> = {
  'timezone-converter': timezoneConverter,
  'date-difference': dateDifference,
  'date-calculator': dateCalculator,
  'age-calculator': ageCalculator,
  'week-number': weekNumber,
  'roman-numerals': romanNumerals,
  'number-to-words': numberToWordsTool,
  'px-rem-converter': pxRemConverter,
  'cooking-converter': cookingConverter,
  'url-parser': urlParser,
};

void extras;
void button;
void outputArea;
void textarea;
