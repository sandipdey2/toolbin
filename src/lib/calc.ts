export function bmi(kg: number, cm: number) {
  if (!(kg > 0 && cm > 0)) throw new Error('Enter a positive weight and height.');
  const value = kg / (cm / 100) ** 2;
  const category = value < 18.5 ? 'Underweight' : value < 25 ? 'Healthy weight' : value < 30 ? 'Overweight' : 'Obesity';
  return { value, category };
}

export function tip(bill: number, pct: number, people = 1) {
  const tipAmt = bill * (pct / 100);
  const total = bill + tipAmt;
  const n = Math.max(1, people);
  return { tip: tipAmt, total, perPerson: total / n, tipPerPerson: tipAmt / n };
}

export function discount(price: number, pct: number) {
  const off = price * (pct / 100);
  return { off, final: price - off };
}

export function vat(amount: number, pct: number, mode: 'add' | 'extract') {
  if (mode === 'add') {
    const tax = amount * (pct / 100);
    return { net: amount, tax, gross: amount + tax };
  }
  const net = amount / (1 + pct / 100);
  return { net, tax: amount - net, gross: amount };
}

export function simpleInterest(principal: number, ratePct: number, years: number) {
  const interest = principal * (ratePct / 100) * years;
  return { interest, total: principal + interest };
}

export function loanPayment(principal: number, annualRatePct: number, years: number) {
  const n = Math.round(years * 12);
  const r = annualRatePct / 100 / 12;
  const payment = r === 0 ? principal / n : (principal * r) / (1 - Math.pow(1 + r, -n));
  const total = payment * n;
  const schedule: { month: number; payment: number; interest: number; principal: number; balance: number }[] = [];
  let bal = principal;
  for (let m = 1; m <= n; m++) {
    const interest = bal * r;
    const prin = Math.min(payment - interest, bal);
    bal = Math.max(0, bal - prin);
    if (m <= 360) schedule.push({ month: m, payment, interest, principal: prin, balance: bal });
  }
  return { payment, total, interest: total - principal, months: n, schedule };
}

export function stats(numbers: number[]) {
  if (!numbers.length) throw new Error('Enter at least one number.');
  const sorted = [...numbers].sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const mid = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const counts = new Map<number, number>();
  for (const x of sorted) counts.set(x, (counts.get(x) ?? 0) + 1);
  const maxc = Math.max(...counts.values());
  const modes = [...counts.entries()].filter(([, c]) => c === maxc && maxc > 1).map(([v]) => v);
  const variance = sorted.reduce((a, x) => a + (x - mean) ** 2, 0) / n;
  const min = sorted[0], max = sorted[n - 1];
  return { count: n, sum, mean, median: mid, modes, min, max, range: max - min, variance, stdev: Math.sqrt(variance) };
}

export function parseNumberList(text: string): number[] {
  return text.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean).map((s) => {
    const n = Number(s);
    if (!isFinite(n)) throw new Error(`"${s}" is not a number.`);
    return n;
  });
}

export function lcm(a: number, b: number): number {
  if (!Number.isInteger(a) || !Number.isInteger(b)) throw new Error('LCM is defined for integers.');
  const A = Math.abs(a), B = Math.abs(b);
  if (A === 0 || B === 0) return 0;
  const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x);
  return (A / gcd(A, B)) * B;
}

export function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  if (n % 2 === 0) return n === 2;
  const lim = Math.floor(Math.sqrt(n));
  for (let i = 3; i <= lim; i += 2) if (n % i === 0) return false;
  return true;
}

export function primeFactors(n: number): number[] {
  if (!Number.isInteger(n) || Math.abs(n) < 2) throw new Error('Enter an integer whose absolute value is at least 2.');
  let x = Math.abs(n);
  const f: number[] = [];
  for (let p = 2; p * p <= x; p++) while (x % p === 0) { f.push(p); x /= p; }
  if (x > 1) f.push(x);
  return f;
}

export function quadratic(a: number, b: number, c: number) {
  if (a === 0) throw new Error('Coefficient a must not be zero.');
  const disc = b * b - 4 * a * c;
  const twoA = 2 * a;
  if (disc > 0) return { discriminant: disc, roots: [(-b + Math.sqrt(disc)) / twoA, (-b - Math.sqrt(disc)) / twoA] as [number, number], type: 'two real roots' as const };
  if (disc === 0) return { discriminant: disc, roots: [-b / twoA] as [number], type: 'one real root' as const };
  const re = -b / twoA, im = Math.sqrt(-disc) / twoA;
  return { discriminant: disc, roots: [`${re} + ${im}i`, `${re} - ${im}i`], type: 'complex roots' as const };
}

export function permutations(n: number, r: number): number {
  if (![n, r].every(Number.isInteger) || n < 0 || r < 0 || r > n) throw new Error('Need integers with 0 ≤ r ≤ n.');
  let p = 1;
  for (let i = 0; i < r; i++) p *= n - i;
  return p;
}
export function combinations(n: number, r: number): number {
  if (r > n - r) r = n - r;
  return permutations(n, r) / permutations(r, r);
}

export function roi(gain: number, cost: number) {
  if (cost === 0) throw new Error('Cost cannot be zero.');
  const profit = gain - cost;
  return { profit, roiPct: (profit / cost) * 100 };
}

export function salary(amount: number, from: 'hour' | 'day' | 'week' | 'month' | 'year', hoursPerWeek = 40, daysPerWeek = 5) {
  const hoursPerYear = hoursPerWeek * 52;
  const daysPerYear = daysPerWeek * 52;
  const yearly =
    from === 'year' ? amount :
    from === 'month' ? amount * 12 :
    from === 'week' ? amount * 52 :
    from === 'day' ? amount * daysPerYear :
    amount * hoursPerYear;
  return {
    hour: yearly / hoursPerYear,
    day: yearly / daysPerYear,
    week: yearly / 52,
    month: yearly / 12,
    year: yearly,
  };
}

export const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
export const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

export function numberToWords(n: number): string {
  if (!Number.isFinite(n)) throw new Error('Enter a finite number.');
  if (n === 0) return 'zero';
  const neg = n < 0;
  let x = Math.abs(Math.trunc(n));
  if (x > 1e15) throw new Error('That number is too large for this tool.');
  const chunk = (num: number): string => {
    if (num < 20) return ONES[num];
    if (num < 100) return TENS[Math.floor(num / 10)] + (num % 10 ? '-' + ONES[num % 10] : '');
    return ONES[Math.floor(num / 100)] + ' hundred' + (num % 100 ? ' ' + chunk(num % 100) : '');
  };
  const scales = ['', 'thousand', 'million', 'billion', 'trillion'];
  const parts: string[] = [];
  let s = 0;
  while (x > 0) {
    const c = x % 1000;
    if (c) parts.unshift(chunk(c) + (scales[s] ? ' ' + scales[s] : ''));
    x = Math.floor(x / 1000);
    s++;
  }
  return (neg ? 'minus ' : '') + parts.join(' ');
}

export const ROMAN: [number, string][] = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
export function toRoman(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 3999) throw new Error('Roman numerals here cover 1–3999.');
  let s = '';
  for (const [v, sy] of ROMAN) while (n >= v) { s += sy; n -= v; }
  return s;
}
export function fromRoman(s: string): number {
  const map: Record<string, number> = { I:1, V:5, X:10, L:50, C:100, D:500, M:1000 };
  const t = s.toUpperCase().replace(/\s+/g, '');
  if (!/^[IVXLCDM]+$/.test(t)) throw new Error('Use only I, V, X, L, C, D and M.');
  let n = 0;
  for (let i = 0; i < t.length; i++) {
    const cur = map[t[i]], next = map[t[i + 1]] ?? 0;
    n += cur < next ? -cur : cur;
  }
  if (toRoman(n) !== t) throw new Error('That is not a standard Roman numeral.');
  return n;
}

export function eanChecksum(digits: string): { valid?: boolean; checksum?: string; full?: string } {
  const d = digits.replace(/\D/g, '');
  if (d.length === 7 || d.length === 11 || d.length === 12) {
    // compute check digit for EAN-8 (7+1), UPC-A (11+1), EAN-13 (12+1)
    const body = d;
    const evenStart = body.length % 2; // so that the last body digit gets weight 3
    let sum = 0;
    for (let i = 0; i < body.length; i++) {
      const weight = (i % 2 === evenStart) ? 1 : 3;
      sum += Number(body[i]) * weight;
    }
    const check = (10 - (sum % 10)) % 10;
    return { checksum: String(check), full: body + check };
  }
  if (d.length === 8 || d.length === 12 || d.length === 13) {
    const body = d.slice(0, -1);
    const got = d.slice(-1);
    const { checksum } = eanChecksum(body);
    return { valid: checksum === got, checksum, full: d };
  }
  throw new Error('Enter 7, 8, 11, 12 or 13 digits (EAN-8, UPC-A or EAN-13).');
}
