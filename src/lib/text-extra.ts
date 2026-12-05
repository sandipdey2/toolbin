import { parseCsv } from './data';

export function slugify(text: string, opts: { separator?: string; lower?: boolean } = {}): string {
  const sep = opts.separator ?? '-';
  let s = text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  s = s.replace(/[^A-Za-z0-9]+/g, sep).replace(new RegExp(`${escapeRe(sep)}{2,}`, 'g'), sep);
  s = s.replace(new RegExp(`^${escapeRe(sep)}|${escapeRe(sep)}$`, 'g'), '');
  return opts.lower === false ? s : s.toLowerCase();
}
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function extractEmails(text: string): string[] {
  const re = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g;
  return unique(text.match(re) ?? []);
}
export function extractUrls(text: string): string[] {
  const re = /https?:\/\/[^\s<>"'`]+/gi;
  return unique((text.match(re) ?? []).map((u) => u.replace(/[),.;!?]+$/, '')));
}
const unique = (xs: string[]) => [...new Set(xs)];

export function wordFrequency(text: string, opts: { stop?: boolean } = {}): [string, number][] {
  const stop = new Set(('the a an and or but if in on at to for of from with as is was are were be been it this that i you he she they we not').split(' '));
  const map = new Map<string, number>();
  for (const w of text.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? []) {
    if (opts.stop && stop.has(w)) continue;
    map.set(w, (map.get(w) ?? 0) + 1);
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export function reverseText(text: string, mode: 'chars' | 'words' | 'lines'): string {
  if (mode === 'lines') return text.split(/\r\n|\r|\n/).reverse().join('\n');
  if (mode === 'words') return text.split(/\n/).map((line) => line.split(/\s+/).reverse().join(' ')).join('\n');
  return [...text].reverse().join('');
}

export function addLineNumbers(text: string, start = 1, width?: number): string {
  const lines = text.split(/\r\n|\r|\n/);
  const w = width ?? String(start + lines.length - 1).length;
  return lines.map((l, i) => `${String(i + start).padStart(w, ' ')}  ${l}`).join('\n');
}

export function prefixSuffixLines(text: string, prefix = '', suffix = ''): string {
  return text.split(/\r\n|\r|\n/).map((l) => prefix + l + suffix).join('\n');
}

export function wrapText(text: string, width = 80): string {
  if (width < 8) width = 8;
  return text.split(/\n/).map((line) => {
    if (line.length <= width) return line;
    const out: string[] = [];
    let cur = '';
    for (const word of line.split(/(\s+)/)) {
      if (cur.length + word.length <= width) cur += word;
      else {
        if (cur.trim()) out.push(cur.replace(/\s+$/, ''));
        cur = word.replace(/^\s+/, '');
        while (cur.length > width) {
          out.push(cur.slice(0, width));
          cur = cur.slice(width);
        }
      }
    }
    if (cur) out.push(cur.replace(/\s+$/, ''));
    return out.join('\n');
  }).join('\n');
}

export function removeLineBreaks(text: string, paragraphs = true): string {
  if (paragraphs) return text.replace(/[ \t]*\n[ \t]*/g, (m, i, s) => {
    return text; // replaced below
  }).split(/\n{2,}/).map((p) => p.replace(/[ \t]*\n[ \t]*/g, ' ').trim()).join('\n\n');
  return text.replace(/[ \t]*\n[ \t]*/g, ' ');
}

export function rot13(text: string): string {
  return text.replace(/[A-Za-z]/g, (ch) => {
    const base = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + 13) % 26) + base);
  });
}

const MORSE: Record<string, string> = {
  a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--',
  n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...',
  ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', _: '..--.-', '"': '.-..-.', $: '...-..-', '@': '.--.-.', ' ': '/',
};
const MORSE_REV = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

export function toMorse(text: string): string {
  return [...text.toLowerCase()].map((ch) => MORSE[ch] ?? '').filter(Boolean).join(' ');
}
export function fromMorse(code: string): string {
  return code.trim().split(/\s+/).map((s) => (s === '/' || s === '|' ? ' ' : MORSE_REV[s] ?? s)).join('').replace(/ +/g, ' ');
}

export function textToBinary(text: string): string {
  return [...new TextEncoder().encode(text)].map((b) => b.toString(2).padStart(8, '0')).join(' ');
}
export function binaryToText(bin: string): string {
  const bits = bin.replace(/[^01]/g, '');
  if (bits.length % 8) throw new Error('Binary length must be a multiple of 8 bits.');
  const bytes = new Uint8Array(bits.length / 8);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
  return new TextDecoder().decode(bytes);
}

const NATO: Record<string, string> = {
  a: 'Alfa', b: 'Bravo', c: 'Charlie', d: 'Delta', e: 'Echo', f: 'Foxtrot', g: 'Golf', h: 'Hotel', i: 'India', j: 'Juliett',
  k: 'Kilo', l: 'Lima', m: 'Mike', n: 'November', o: 'Oscar', p: 'Papa', q: 'Quebec', r: 'Romeo', s: 'Sierra', t: 'Tango',
  u: 'Uniform', v: 'Victor', w: 'Whiskey', x: 'X-ray', y: 'Yankee', z: 'Zulu',
  '0': 'Zero', '1': 'One', '2': 'Two', '3': 'Three', '4': 'Four', '5': 'Five', '6': 'Six', '7': 'Seven', '8': 'Eight', '9': 'Nine',
};
export function toNato(text: string): string {
  return [...text].map((ch) => NATO[ch.toLowerCase()] ?? (ch === ' ' ? '/' : ch)).join(' ');
}

export function removeEmojis(text: string): string {
  return text.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '');
}

export function markdownTable(csv: string, delimiter = ','): string {
  const rows = parseCsv(csv, delimiter);
  if (!rows.length) return '';
  const width = Math.max(...rows.map((r) => r.length));
  const norm = rows.map((r) => Array.from({ length: width }, (_, i) => (r[i] ?? '').replace(/\|/g, '\\|')));
  const head = `| ${norm[0].join(' | ')} |`;
  const sep = `| ${norm[0].map(() => '---').join(' | ')} |`;
  const body = norm.slice(1).map((r) => `| ${r.join(' | ')} |`);
  return [head, sep, ...body].join('\n');
}
export function listCompare(a: string, b: string, opts: { trim?: boolean; caseSensitive?: boolean } = {}) {
  const norm = (s: string) => {
    let x = opts.trim === false ? s : s.trim();
    if (!opts.caseSensitive) x = x.toLowerCase();
    return x;
  };
  const A = a.split(/\r\n|\r|\n/).map(norm).filter((s) => s !== '');
  const B = b.split(/\r\n|\r|\n/).map(norm).filter((s) => s !== '');
  const setA = new Set(A), setB = new Set(B);
  return {
    onlyA: A.filter((x) => !setB.has(x)),
    onlyB: B.filter((x) => !setA.has(x)),
    both: A.filter((x) => setB.has(x)),
  };
}

export function htmlToMarkdown(html: string): string {
  let s = html;
  s = s.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
  s = s.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, n, t) => `${'#'.repeat(+n)} ${strip(t)}\n\n`);
  s = s.replace(/<strong[^>]*>([\s\S]*?)<\/strong>/gi, '**$1**').replace(/<b[^>]*>([\s\S]*?)<\/b>/gi, '**$1**');
  s = s.replace(/<em[^>]*>([\s\S]*?)<\/em>/gi, '*$1*').replace(/<i[^>]*>([\s\S]*?)<\/i>/gi, '*$1*');
  s = s.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`');
  s = s.replace(/<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)');
  s = s.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n');
  s = s.replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n').replace(/<\/div>/gi, '\n');
  s = s.replace(/<[^>]+>/g, '');
  return decode(s).replace(/\n{3,}/g, '\n\n').trim();
}
const strip = (t: string) => t.replace(/<[^>]+>/g, '');
const decode = (t: string) => t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');

export function parseEnv(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const raw of text.split(/\r\n|\r|\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    out[m[1]] = v;
  }
  return out;
}

export function parseUrlParts(url: string) {
  const u = new URL(url.includes('://') ? url : `https://${url}`);
  const params: Record<string, string> = {};
  u.searchParams.forEach((v, k) => (params[k] = v));
  return {
    href: u.href,
    protocol: u.protocol,
    host: u.host,
    hostname: u.hostname,
    port: u.port,
    pathname: u.pathname,
    search: u.search,
    hash: u.hash,
    origin: u.origin,
    params,
  };
}
