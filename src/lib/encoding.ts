/** Encoding, hashing, JWT, timestamps, number bases (pure, unit-tested). */

export function bytesToBase64(bytes: Uint8Array, urlSafe = false): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  let b64 = btoa(bin);
  if (urlSafe) b64 = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return b64;
}

export function base64ToBytes(b64: string): Uint8Array {
  let s = b64.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) throw new Error('Invalid Base64 input.');
  while (s.length % 4) s += '=';
  let bin: string;
  try {
    bin = atob(s);
  } catch {
    throw new Error('Invalid Base64 input.');
  }
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export const base64EncodeText = (t: string, urlSafe = false) => bytesToBase64(new TextEncoder().encode(t), urlSafe);
export const base64DecodeText = (b: string) => new TextDecoder('utf-8', { fatal: false }).decode(base64ToBytes(b));

export function urlEncode(t: string, component = true) {
  return component ? encodeURIComponent(t) : encodeURI(t);
}
export function urlDecode(t: string, component = true) {
  try {
    return component ? decodeURIComponent(t.replace(/\+/g, '%20')) : decodeURI(t);
  } catch {
    throw new Error('Invalid percent-encoded input.');
  }
}

export function htmlEncode(t: string, nonAscii = false) {
  let s = t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  if (nonAscii) s = s.replace(/[^\x00-\x7F]/gu, (ch) => `&#${ch.codePointAt(0)};`);
  return s;
}

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', copy: '©', reg: '®', trade: '™', hellip: '…', mdash: '—', ndash: '–', euro: '€', pound: '£', yen: '¥', cent: '¢' };

export function htmlDecode(t: string) {
  return t.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (m, ent: string) => {
    if (ent[0] === '#') {
      const cp = ent[1] === 'x' || ent[1] === 'X' ? parseInt(ent.slice(2), 16) : parseInt(ent.slice(1), 10);
      try {
        return String.fromCodePoint(cp);
      } catch {
        return m;
      }
    }
    return NAMED[ent.toLowerCase()] ?? m;
  });
}

export function uuidV4(opts: { uppercase?: boolean; hyphens?: boolean; braces?: boolean } = {}, rnd: (n: number) => Uint8Array = randomBytes): string {
  const b = rnd(16);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = [...b].map((x) => x.toString(16).padStart(2, '0'));
  let s = opts.hyphens === false
    ? hex.join('')
    : `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10).join('')}`;
  if (opts.uppercase) s = s.toUpperCase();
  if (opts.braces) s = `{${s}}`;
  return s;
}

export function randomBytes(n: number): Uint8Array {
  const a = new Uint8Array(n);
  globalThis.crypto.getRandomValues(a);
  return a;
}

export async function hashBytes(data: Uint8Array | string, algo: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512' = 'SHA-256') {
  const buf = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  const digest = await globalThis.crypto.subtle.digest(algo, buf as BufferSource);
  return [...new Uint8Array(digest)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export interface JwtDecoded {
  header: unknown;
  payload: unknown;
  signature: string;
  times: { label: string; value: string }[];
}

export function decodeJwt(token: string): JwtDecoded {
  const parts = token.trim().replace(/^Bearer\s+/i, '').split('.');
  if (parts.length < 2) throw new Error('A JWT has three parts separated by dots.');
  const dec = (p: string) => {
    const txt = base64DecodeText(p);
    try {
      return JSON.parse(txt);
    } catch {
      throw new Error('Token part is not valid JSON.');
    }
  };
  const header = dec(parts[0]);
  const payload = dec(parts[1]);
  const times: { label: string; value: string }[] = [];
  if (payload && typeof payload === 'object') {
    for (const [k, label] of [['iat', 'Issued at'], ['nbf', 'Not before'], ['exp', 'Expires']] as const) {
      const v = (payload as Record<string, unknown>)[k];
      if (typeof v === 'number') {
        const d = new Date(v * 1000);
        let extra = '';
        if (k === 'exp') extra = d.getTime() < Date.now() ? ' (expired)' : ' (valid)';
        times.push({ label, value: `${d.toISOString()}${extra}` });
      }
    }
  }
  return { header, payload, signature: parts[2] ?? '', times };
}

export interface TimestampInfo {
  unixSeconds: number;
  unixMillis: number;
  utc: string;
  iso: string;
  local: string;
  relative: string;
}

export function describeDate(d: Date): TimestampInfo {
  const ms = d.getTime();
  if (Number.isNaN(ms)) throw new Error('Invalid date.');
  return {
    unixSeconds: Math.floor(ms / 1000),
    unixMillis: ms,
    utc: d.toUTCString(),
    iso: d.toISOString(),
    local: d.toString(),
    relative: relativeTime(ms - Date.now()),
  };
}

export function parseTimestamp(input: string): Date {
  const t = input.trim();
  if (/^-?\d+(\.\d+)?$/.test(t)) {
    const n = Number(t);
    // >= 1e12 -> milliseconds (year ~2001+ in ms; year 33658 in seconds)
    return new Date(Math.abs(n) >= 1e12 ? n : n * 1000);
  }
  const d = new Date(t);
  if (Number.isNaN(d.getTime())) throw new Error('Could not read that as a timestamp or date.');
  return d;
}

export function relativeTime(diffMs: number): string {
  const s = Math.round(diffMs / 1000);
  const abs = Math.abs(s);
  const units: [number, string][] = [[31536000, 'year'], [2592000, 'month'], [86400, 'day'], [3600, 'hour'], [60, 'minute'], [1, 'second']];
  for (const [sec, name] of units) {
    if (abs >= sec) {
      const n = Math.round(abs / sec);
      return `${n} ${name}${n === 1 ? '' : 's'} ${s < 0 ? 'ago' : 'from now'}`;
    }
  }
  return 'now';
}

const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';

export function parseInBase(value: string, base: number): bigint {
  const v = value.trim().toLowerCase().replace(/[\s_]/g, '');
  if (base < 2 || base > 36) throw new Error('Base must be between 2 and 36.');
  let neg = false;
  let s = v;
  if (s.startsWith('-')) {
    neg = true;
    s = s.slice(1);
  }
  s = s.replace(/^0x(?=.)/, base === 16 ? '' : '0x').replace(/^0b(?=.)/, base === 2 ? '' : '0b');
  if (!s) throw new Error('Enter a number.');
  let n = 0n;
  const B = BigInt(base);
  for (const ch of s) {
    const d = DIGITS.indexOf(ch);
    if (d < 0 || d >= base) throw new Error(`"${ch}" is not a valid digit in base ${base}.`);
    n = n * B + BigInt(d);
  }
  return neg ? -n : n;
}

export function toBase(n: bigint, base: number): string {
  if (base < 2 || base > 36) throw new Error('Base must be between 2 and 36.');
  if (n === 0n) return '0';
  const neg = n < 0n;
  let x = neg ? -n : n;
  const B = BigInt(base);
  let out = '';
  while (x > 0n) {
    out = DIGITS[Number(x % B)] + out;
    x /= B;
  }
  return (neg ? '-' : '') + out;
}
