import { ioTool, extras, calcTool } from './factory';
import { h, field, textarea, button, statusBox, outputArea, select, dropZone } from '../lib/dom';
import { hmacHex, aesEncrypt, aesDecrypt, nanoid, crc32, randomHex } from '../lib/crypto-extra';
import { md5 } from '../lib/md5';
import { minifyCss, minifyHtml, prettifyHtml, formatSql, jsonToTypes } from '../lib/minify';
import { HTTP_STATUS, MIME, mimeFor, cronExplain, LICENSES, gitignoreFor } from '../lib/lookups';
import { parseEnv } from '../lib/text-extra';
import { parseJson } from '../lib/data';
import { bytesToBase64 } from '../lib/encoding';

const b64url = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

export const hmacGenerator = ioTool({
  sample: 'message to sign',
  filename: 'hmac.txt',
  extra: extras([
    { kind: 'text', name: 'secret', label: 'Secret', value: 'change-me' },
    { kind: 'select', name: 'algo', label: 'Algorithm', options: [['SHA-256', 'SHA-256'], ['SHA-1', 'SHA-1'], ['SHA-384', 'SHA-384'], ['SHA-512', 'SHA-512']], value: 'SHA-256' },
  ]),
  run: (input, extra) => hmacHex(input, String(extra.secret || ''), (extra.algo as 'SHA-256') || 'SHA-256'),
});

export const md5Hash = ioTool({
  sample: 'hello',
  accept: '.txt,text/plain',
  filename: 'md5.txt',
  run: (input) => md5(input),
});

export const aesEncryptTool = ioTool({
  sample: 'secret note',
  filename: 'aes.txt',
  extra: extras([
    { kind: 'text', name: 'password', label: 'Password', value: '' },
    { kind: 'select', name: 'dir', label: 'Direction', options: [['enc', 'Encrypt'], ['dec', 'Decrypt']], value: 'enc' },
  ]),
  run: async (input, extra) => {
    const pw = String(extra.password || '');
    if (!pw) throw new Error('Enter a password. It never leaves this tab, but you will need it to decrypt.');
    return extra.dir === 'dec' ? aesDecrypt(input.trim(), pw) : aesEncrypt(input, pw);
  },
});

export const jwtEncoder = ioTool({
  sample: '{\n  "sub": "ada",\n  "name": "Ada Lovelace"\n}',
  filename: 'token.jwt',
  extra: extras([
    { kind: 'text', name: 'secret', label: 'HMAC secret (optional — leave blank for an unsigned token)', value: '' },
    { kind: 'text', name: 'alg', label: 'Header alg', value: 'HS256' },
    { kind: 'number', name: 'expMin', label: 'Expires in minutes (0 = omit exp)', value: '60' },
  ]),
  run: async (input, extra) => {
    const r = parseJson(input);
    if (!r.ok) throw new Error(r.error);
    if (!r.value || typeof r.value !== 'object' || Array.isArray(r.value)) throw new Error('Payload must be a JSON object.');
    const payload: Record<string, unknown> = { ...(r.value as object) };
    const mins = Number(extra.expMin || 0);
    if (mins > 0) {
      const iat = Math.floor(Date.now() / 1000);
      payload.iat = iat;
      payload.exp = iat + Math.round(mins * 60);
    }
    const secret = String(extra.secret || '');
    const alg = secret ? String(extra.alg || 'HS256') : 'none';
    const header = { alg, typ: 'JWT' };
    const unsigned = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
    if (!secret) return unsigned + '.';
    if (alg !== 'HS256') throw new Error('This encoder only signs HS256 in the browser. Leave the secret blank for an unsigned token.');
    const sigHex = await hmacHex(unsigned, secret, 'SHA-256');
    const bytes = new Uint8Array(sigHex.match(/.{2}/g)!.map((x) => parseInt(x, 16)));
    const sig = bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return `${unsigned}.${sig}`;
  },
});

export const nanoidGenerator = (root: HTMLElement) => {
  const len = h('input', { type: 'number', class: 'input', value: '21', min: '4', max: '128' });
  const count = h('input', { type: 'number', class: 'input', value: '10', min: '1', max: '100' });
  const alphabet = h('input', { type: 'text', class: 'input', value: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-' });
  const out = outputArea({ label: 'IDs', filename: 'ids.txt', rows: 12 });
  const run = () => {
    const n = Math.max(1, Math.min(100, +count.value || 1));
    const L = Math.max(4, Math.min(128, +len.value || 21));
    const ids = Array.from({ length: n }, () => nanoid(L, alphabet.value || undefined));
    out.ta.value = ids.join('\n');
  };
  root.append(h('div', { class: 'controls' }, field('Length', len), field('How many', count), field('Alphabet', alphabet)), h('div', { class: 'btn-row' }, button('Generate', run, 'primary')), out.el);
  run();
};

export const cronExplainer = ioTool({
  sample: '0 9 * * 1-5',
  filename: 'cron.txt',
  button: 'Explain',
  run: (input) => cronExplain(input.trim()),
});

export const mimeLookup = ioTool({
  sample: 'photo.jpg\nnotes.md\narchive.tar.gz\napp.wasm',
  filename: 'mime.txt',
  button: 'Look up',
  run: (input) => input.split(/\r?\n/).filter(Boolean).map((line) => `${line}\t${mimeFor(line) ?? 'unknown'}`).join('\n'),
});

export const httpStatusCodes = (root: HTMLElement) => {
  const q = h('input', { type: 'search', class: 'input', placeholder: 'Filter by code or phrase' });
  const box = h('div', { class: 'table-wrap' });
  const render = () => {
    const s = q.value.trim().toLowerCase();
    const rows = Object.entries(HTTP_STATUS).filter(([code, name]) => !s || code.includes(s) || name.toLowerCase().includes(s));
    const table = h('table', { class: 'table' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Code'), h('th', {}, 'Meaning'))),
      h('tbody', {}, ...rows.map(([code, name]) => h('tr', {}, h('td', { class: 'mono' }, code), h('td', {}, name)))),
    );
    box.replaceChildren(table);
  };
  q.addEventListener('input', render);
  root.append(field('Search', q), box, h('p', { class: 'muted small' }, `${Object.keys(HTTP_STATUS).length} common status codes.`));
  render();
};

export const cssMinifier = ioTool({
  sample: '/* comment */\n.card {\n  color: #111;\n  padding: 16px;\n}\n',
  accept: '.css,text/css',
  filename: 'min.css',
  mime: 'text/css',
  extra: extras([{ kind: 'select', name: 'mode', label: 'Mode', options: [['min', 'Minify'], ['pretty', 'Keep as-is (trim only)']], value: 'min' }]),
  run: (input, extra) => extra.mode === 'min' ? minifyCss(input) : input.trim() + '\n',
});

export const htmlMinifier = ioTool({
  sample: '<!doctype html>\n<html>\n  <body>\n    <h1>Hello</h1>\n  </body>\n</html>\n',
  accept: '.html,text/html',
  filename: 'min.html',
  mime: 'text/html',
  extra: extras([{ kind: 'select', name: 'mode', label: 'Mode', options: [['min', 'Minify'], ['pretty', 'Prettify']], value: 'min' }]),
  run: (input, extra) => extra.mode === 'pretty' ? prettifyHtml(input) : minifyHtml(input),
});

export const sqlFormatter = ioTool({
  sample: 'select id, name from users where active = 1 order by name;',
  accept: '.sql,text/plain',
  filename: 'query.sql',
  run: (input) => formatSql(input),
});

export const crc32Hash = ioTool({
  sample: 'hello',
  filename: 'crc32.txt',
  run: (input) => crc32(input),
});

export const unicodeInspector = ioTool({
  sample: 'Toolbin ✓ 🚀',
  filename: 'unicode.txt',
  button: 'Inspect',
  run: (input) => {
    const lines = ['char\tcp\thex\tUTF-8'];
    for (const ch of input) {
      const cp = ch.codePointAt(0)!;
      const bytes = [...new TextEncoder().encode(ch)].map((b) => b.toString(16).padStart(2, '0')).join(' ');
      lines.push(`${ch === ' ' ? '␠' : ch === '\n' ? '⏎' : ch === '\t' ? '⇥' : ch}\tU+${cp.toString(16).toUpperCase().padStart(4, '0')}\t${cp}\t${bytes}`);
    }
    return lines.join('\n');
  },
});

function punyToAscii(domain: string): string {
  return new URL('http://' + domain.trim()).hostname;
}
function punyToUnicode(domain: string): string {
  // Use the URL parser plus a native conversion when available.
  const ascii = domain.trim();
  const anyUrl = URL as unknown as { canParse?: unknown; parse?: unknown } & { domainToUnicode?: (s: string) => string };
  if (typeof (URL as any).domainToUnicode === 'function') return (URL as any).domainToUnicode(ascii);
  // Fallback: decode xn-- labels (RFC 3492, basic decoder).
  return ascii.split('.').map((label) => label.toLowerCase().startsWith('xn--') ? decodePuny(label.slice(4)) : label).join('.');
}
function decodePuny(input: string): string {
  const base = 36, tmin = 1, tmax = 26, skew = 38, damp = 700, initialBias = 72, initialN = 128;
  let n = initialN, i = 0, bias = initialBias;
  const parts = input.split('-');
  const out: number[] = parts.length > 1 ? [...parts.slice(0, -1).join('-')].map((c) => c.codePointAt(0)!) : [];
  const ext = parts.length > 1 ? parts[parts.length - 1] : input;
  let idx = 0;
  const adapt = (delta: number, num: number, first: boolean) => {
    let d = first ? Math.floor(delta / damp) : Math.floor(delta / 2);
    d += Math.floor(d / num);
    let k = 0;
    while (d > Math.floor(((base - tmin) * tmax) / 2)) { d = Math.floor(d / (base - tmin)); k += base; }
    return k + Math.floor(((base - tmin + 1) * d) / (d + skew));
  };
  const digit = (c: string) => {
    const code = c.charCodeAt(0);
    if (code >= 48 && code <= 57) return code - 22;
    if (code >= 97 && code <= 122) return code - 97;
    if (code >= 65 && code <= 90) return code - 65;
    throw new Error('Invalid punycode');
  };
  while (idx < ext.length) {
    const oldi = i;
    let w = 1, k = base;
    while (true) {
      if (idx >= ext.length) throw new Error('Invalid punycode');
      const d = digit(ext[idx++]);
      i += d * w;
      const t = k <= bias ? tmin : k >= bias + tmax ? tmax : k - bias;
      if (d < t) break;
      w *= base - t;
      k += base;
    }
    bias = adapt(i - oldi, out.length + 1, oldi === 0);
    n += Math.floor(i / (out.length + 1));
    i %= out.length + 1;
    out.splice(i++, 0, n);
  }
  return String.fromCodePoint(...out);
}

export const punycodeConverter = ioTool({
  sample: 'münchen.de',
  filename: 'domain.txt',
  extra: extras([{ kind: 'select', name: 'dir', label: 'Direction', options: [['ascii', 'Unicode → ASCII (xn--)'], ['uni', 'ASCII → Unicode']], value: 'ascii' }]),
  run: (input, extra) => {
    const d = input.trim().replace(/^https?:\/\//, '').split('/')[0];
    if (!d) throw new Error('Enter a domain name.');
    return extra.dir === 'uni' ? punyToUnicode(d) : punyToAscii(d);
  },
});

export const gitignoreGenerator = (root: HTMLElement) => {
  const stacks = ['node', 'python', 'go', 'rust', 'dart'];
  const boxes = stacks.map((s) => {
    const c = h('input', { type: 'checkbox', id: 'gi-' + s }) as HTMLInputElement;
    if (s === 'node') c.checked = true;
    const lab = h('label', { class: 'check', for: 'gi-' + s });
    lab.append(c, ' ', s);
    return { c, lab, s };
  });
  const out = outputArea({ label: '.gitignore', filename: '.gitignore', rows: 16 });
  const run = () => { out.ta.value = gitignoreFor(boxes.filter((b) => b.c.checked).map((b) => b.s)); };
  boxes.forEach((b) => b.c.addEventListener('change', run));
  root.append(h('div', { class: 'controls wrap' }, ...boxes.map((b) => b.lab)), h('div', { class: 'btn-row' }, button('Generate', run, 'primary')), out.el);
  run();
};

export const licenseGenerator = (root: HTMLElement) => {
  const year = h('input', { type: 'text', class: 'input', value: String(new Date().getFullYear()) });
  const name = h('input', { type: 'text', class: 'input', value: '' });
  name.placeholder = 'Copyright holder';
  const kind = select(Object.keys(LICENSES).map((k) => [k, k] as [string, string]), 'MIT');
  const out = outputArea({ label: 'License', filename: 'LICENSE', rows: 18 });
  const run = () => {
    const fn = LICENSES[kind.value];
    if (!fn) throw new Error('Unknown license.');
    out.ta.value = fn(year.value || String(new Date().getFullYear()), name.value || 'Copyright Holder');
  };
  kind.addEventListener('change', run);
  year.addEventListener('input', run);
  name.addEventListener('input', run);
  root.append(h('div', { class: 'controls' }, field('License', kind), field('Year', year), field('Name', name)), out.el);
  run();
};

export const envParser = ioTool({
  sample: 'API_URL=https://example.com\n# comment\nDEBUG=true\nNAME="Ada Lovelace"\n',
  accept: '.env,text/plain',
  filename: 'env.json',
  mime: 'application/json',
  run: (input) => JSON.stringify(parseEnv(input), null, 2),
});

export const jsonToTypesTool = ioTool({
  sample: '{\n  "id": 1,\n  "name": "Ada",\n  "tags": ["math"],\n  "meta": { "ok": true }\n}',
  accept: '.json,application/json',
  filename: 'types.ts',
  extra: extras([{ kind: 'text', name: 'name', label: 'Root type name', value: 'Root' }]),
  run: (input, extra) => {
    const r = parseJson(input);
    if (!r.ok) throw new Error(r.error);
    return jsonToTypes(String(extra.name || 'Root'), r.value);
  },
});

export const mounts: Record<string, (root: HTMLElement) => void> = {
  'hmac-generator': hmacGenerator,
  'md5-hash': md5Hash,
  'aes-encrypt': aesEncryptTool,
  'jwt-encoder': jwtEncoder,
  'nanoid-generator': nanoidGenerator,
  'cron-explainer': cronExplainer,
  'mime-lookup': mimeLookup,
  'http-status-codes': httpStatusCodes,
  'css-minifier': cssMinifier,
  'html-minifier': htmlMinifier,
  'sql-formatter': sqlFormatter,
  'crc32-hash': crc32Hash,
  'unicode-inspector': unicodeInspector,
  'punycode-converter': punycodeConverter,
  'gitignore-generator': gitignoreGenerator,
  'license-generator': licenseGenerator,
  'env-parser': envParser,
  'json-to-types': jsonToTypesTool,
};

void calcTool;
void dropZone;
void statusBox;
void MIME;
void randomHex;
void punyToAscii;
