import { ioTool, extras, calcTool } from './factory';
import { h } from '../lib/dom';
import {
  bmi, tip, discount, vat, simpleInterest, loanPayment, stats, parseNumberList,
  lcm, isPrime, primeFactors, quadratic, permutations, combinations, roi, salary, eanChecksum,
} from '../lib/calc';
import { gcd } from '../lib/units';

const money = (n: number, d = 2) => Number.isFinite(n) ? n.toFixed(d) : '—';
const num = (n: number, d = 4) => Number.isFinite(n) ? String(Math.round(n * 10 ** d) / 10 ** d) : '—';

export const bmiCalculator = calcTool(
  [{ name: 'kg', label: 'Weight (kg)', value: '70' }, { name: 'cm', label: 'Height (cm)', value: '175' }],
  (v) => {
    const r = bmi(Number(v.kg), Number(v.cm));
    return { stats: [['BMI', money(r.value, 1)], ['Category', r.category]] };
  },
);

export const tipCalculator = calcTool(
  [
    { name: 'bill', label: 'Bill', value: '80' },
    { name: 'pct', label: 'Tip %', value: '15' },
    { name: 'people', label: 'People', value: '2' },
  ],
  (v) => {
    const r = tip(Number(v.bill), Number(v.pct), Number(v.people) || 1);
    return { stats: [['Tip', money(r.tip)], ['Total', money(r.total)], ['Per person', money(r.perPerson)], ['Tip per person', money(r.tipPerPerson)]] };
  },
);

export const discountCalculator = calcTool(
  [{ name: 'price', label: 'Price', value: '120' }, { name: 'pct', label: 'Discount %', value: '25' }],
  (v) => {
    const r = discount(Number(v.price), Number(v.pct));
    return { stats: [['You save', money(r.off)], ['Final price', money(r.final)]] };
  },
);

export const loanCalculator = calcTool(
  [
    { name: 'principal', label: 'Principal', value: '250000' },
    { name: 'rate', label: 'Annual rate %', value: '6.5' },
    { name: 'years', label: 'Years', value: '25' },
  ],
  (v) => {
    const r = loanPayment(Number(v.principal), Number(v.rate), Number(v.years));
    return { stats: [['Monthly payment', money(r.payment)], ['Total paid', money(r.total)], ['Interest', money(r.interest)], ['Payments', String(r.months)]] };
  },
);

export const vatCalculator = calcTool(
  [
    { name: 'amount', label: 'Amount', value: '100' },
    { name: 'pct', label: 'VAT %', value: '5' },
    { name: 'mode', label: 'Mode (add or extract)', type: 'text', value: 'add' },
  ],
  (v) => {
    const mode = String(v.mode).toLowerCase().startsWith('ex') ? 'extract' : 'add';
    const r = vat(Number(v.amount), Number(v.pct), mode);
    return { stats: [['Net', money(r.net)], ['Tax', money(r.tax)], ['Gross', money(r.gross)], ['Mode', mode]] };
  },
);

export const simpleInterestTool = calcTool(
  [
    { name: 'principal', label: 'Principal', value: '10000' },
    { name: 'rate', label: 'Annual rate %', value: '8' },
    { name: 'years', label: 'Years', value: '3' },
  ],
  (v) => {
    const r = simpleInterest(Number(v.principal), Number(v.rate), Number(v.years));
    return { stats: [['Interest', money(r.interest)], ['Total', money(r.total)]] };
  },
);

export const randomNumber = calcTool(
  [
    { name: 'min', label: 'Minimum', value: '1' },
    { name: 'max', label: 'Maximum', value: '100' },
    { name: 'count', label: 'How many', value: '1' },
  ],
  (v) => {
    const min = Number(v.min), max = Number(v.max), count = Math.max(1, Math.min(100, Math.floor(Number(v.count) || 1)));
    if (!(max >= min)) throw new Error('Maximum must be at least the minimum.');
    const nums = Array.from({ length: count }, () => {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      const span = max - min + 1;
      return min + (buf[0] % span);
    });
    return { stats: [['Result', nums.join(', ')]], text: nums.join('\n') };
  },
);

export const statisticsCalculator = ioTool({
  sample: '12, 15, 15, 18, 21, 24, 30',
  filename: 'stats.txt',
  button: 'Calculate',
  run: (input) => {
    const r = stats(parseNumberList(input));
    const mode = r.modes.length ? r.modes.join(', ') : 'none';
    return [
      `count\t${r.count}`, `sum\t${num(r.sum)}`, `mean\t${num(r.mean)}`, `median\t${num(r.median)}`,
      `mode\t${mode}`, `min\t${num(r.min)}`, `max\t${num(r.max)}`, `range\t${num(r.range)}`,
      `variance\t${num(r.variance)}`, `stdev\t${num(r.stdev)}`,
    ].join('\n');
  },
});

export const lcmGcd = calcTool(
  [{ name: 'a', label: 'A', value: '24' }, { name: 'b', label: 'B', value: '36' }],
  (v) => {
    const a = Math.trunc(Number(v.a)), b = Math.trunc(Number(v.b));
    if (![a, b].every(Number.isFinite)) throw new Error('Enter two integers.');
    return { stats: [['GCD', String(gcd(a, b))], ['LCM', String(lcm(a, b))]] };
  },
);

export const primeChecker = calcTool(
  [{ name: 'n', label: 'Number', value: '97' }],
  (v) => {
    const n = Math.trunc(Number(v.n));
    if (!Number.isFinite(n) || n < 0) throw new Error('Enter a non-negative integer.');
    const prime = isPrime(n);
    const factors = n >= 2 ? primeFactors(n).join(' × ') : '—';
    return { stats: [['Prime?', prime ? 'Yes' : 'No'], ['Prime factors', factors]] };
  },
);

export const quadraticCalculator = calcTool(
  [{ name: 'a', label: 'a', value: '1' }, { name: 'b', label: 'b', value: '-3' }, { name: 'c', label: 'c', value: '2' }],
  (v) => {
    const r = quadratic(Number(v.a), Number(v.b), Number(v.c));
    return { stats: [['Type', r.type], ['Discriminant', num(r.discriminant)], ['Roots', r.roots.map(String).join(', ')]] };
  },
);

export const permutationCombination = calcTool(
  [{ name: 'n', label: 'n', value: '10' }, { name: 'r', label: 'r', value: '3' }],
  (v) => {
    const n = Math.trunc(Number(v.n)), r = Math.trunc(Number(v.r));
    return { stats: [['P(n, r)', String(permutations(n, r))], ['C(n, r)', String(combinations(n, r))]] };
  },
);

export const salaryCalculator = calcTool(
  [
    { name: 'amount', label: 'Amount', value: '80000' },
    { name: 'from', label: 'This amount is per (hour, day, week, month, year)', type: 'text', value: 'year' },
    { name: 'hours', label: 'Hours per week', value: '40' },
    { name: 'days', label: 'Days per week', value: '5' },
  ],
  (v) => {
    const from = String(v.from).toLowerCase();
    const allowed = ['hour', 'day', 'week', 'month', 'year'] as const;
    if (!allowed.includes(from as any)) throw new Error('Use hour, day, week, month, or year.');
    const r = salary(Number(v.amount), from as typeof allowed[number], Number(v.hours) || 40, Number(v.days) || 5);
    return { stats: [['Hourly', money(r.hour)], ['Daily', money(r.day)], ['Weekly', money(r.week)], ['Monthly', money(r.month)], ['Yearly', money(r.year)]] };
  },
);

export const roiCalculator = calcTool(
  [{ name: 'gain', label: 'Current / returned value', value: '12500' }, { name: 'cost', label: 'Cost / invested', value: '10000' }],
  (v) => {
    const r = roi(Number(v.gain), Number(v.cost));
    return { stats: [['Profit', money(r.profit)], ['ROI', money(r.roiPct, 2) + '%']] };
  },
);

export const eanChecksumTool = ioTool({
  sample: '590123412345',
  filename: 'ean.txt',
  button: 'Check / complete',
  run: (input) => {
    const r = eanChecksum(input);
    if (r.full && r.checksum && r.valid == null) return `Check digit: ${r.checksum}\nFull code: ${r.full}`;
    if (r.valid != null) return r.valid ? `Valid. Check digit ${r.checksum}.` : `Not valid. Expected check digit ${r.checksum}.`;
    throw new Error('Enter 7, 11, or 12 digits to complete, or 8, 12, or 13 digits to validate.');
  },
});

export const mounts: Record<string, (root: HTMLElement) => void> = {
  'bmi-calculator': bmiCalculator,
  'tip-calculator': tipCalculator,
  'discount-calculator': discountCalculator,
  'loan-calculator': loanCalculator,
  'vat-calculator': vatCalculator,
  'simple-interest': simpleInterestTool,
  'random-number': randomNumber,
  'statistics-calculator': statisticsCalculator,
  'lcm-gcd': lcmGcd,
  'prime-checker': primeChecker,
  'quadratic-calculator': quadraticCalculator,
  'permutation-combination': permutationCombination,
  'salary-calculator': salaryCalculator,
  'roi-calculator': roiCalculator,
  'ean-checksum': eanChecksumTool,
};

void extras;
void h;
