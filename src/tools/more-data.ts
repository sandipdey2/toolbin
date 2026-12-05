import { ioTool, dualIoTool, extras } from './factory';
import { parseJson, formatJson, flattenObject, unflattenObject, transposeRows, parseCsv, rowsToCsv, mergeJson } from '../lib/data';
import { yamlToJson, jsonToYaml, xmlToJson, jsonToXml } from '../lib/yaml-xml';
import { markdownTable, parseUrlParts } from '../lib/text-extra';
import { h } from '../lib/dom';

function mustJson(text: string): unknown {
  const r = parseJson(text);
  if (!r.ok) throw new Error(r.error + (r.line ? ` (line ${r.line})` : ''));
  return r.value;
}

function jsonDiff(a: unknown, b: unknown, path = '$'): string[] {
  const lines: string[] = [];
  const same = Object.is(a, b) || JSON.stringify(a) === JSON.stringify(b);
  if (same) return lines;
  const ta = a === null ? 'null' : Array.isArray(a) ? 'array' : typeof a;
  const tb = b === null ? 'null' : Array.isArray(b) ? 'array' : typeof b;
  if (ta !== tb || ta !== 'object' && ta !== 'array') {
    lines.push(`${path}: ${JSON.stringify(a)} → ${JSON.stringify(b)}`);
    return lines;
  }
  const keys = new Set([...Object.keys(a as object), ...Object.keys(b as object)]);
  for (const k of [...keys].sort()) {
    const hasA = Object.prototype.hasOwnProperty.call(a, k);
    const hasB = Object.prototype.hasOwnProperty.call(b, k);
    const next = Array.isArray(a) || Array.isArray(b) ? `${path}[${k}]` : `${path}.${k}`;
    if (!hasA) lines.push(`${next}: missing on the left, right is ${JSON.stringify((b as any)[k])}`);
    else if (!hasB) lines.push(`${next}: missing on the right, left is ${JSON.stringify((a as any)[k])}`);
    else lines.push(...jsonDiff((a as any)[k], (b as any)[k], next));
  }
  return lines;
}

export const yamlJson = ioTool({
  sample: 'name: Ada\nlanguages:\n  - TypeScript\n  - Python\n',
  accept: '.yaml,.yml,.json,text/yaml,application/json',
  filename: 'converted.txt',
  extra: extras([{ kind: 'select', name: 'dir', label: 'Direction', options: [['yaml-json', 'YAML → JSON'], ['json-yaml', 'JSON → YAML']], value: 'yaml-json' }]),
  run: (input, extra) => extra.dir === 'json-yaml' ? jsonToYaml(input) : yamlToJson(input),
});

export const xmlJson = ioTool({
  sample: '<note><to>Ada</to><from>Alan</from></note>',
  accept: '.xml,.json,application/xml,application/json',
  filename: 'converted.txt',
  extra: extras([
    { kind: 'select', name: 'dir', label: 'Direction', options: [['xml-json', 'XML → JSON'], ['json-xml', 'JSON → XML']], value: 'xml-json' },
    { kind: 'text', name: 'root', label: 'XML root name', value: 'root' },
  ]),
  run: (input, extra) => extra.dir === 'json-xml' ? jsonToXml(input, String(extra.root || 'root')) : xmlToJson(input),
});

export const jsonDiffTool = dualIoTool({
  left: 'JSON A', right: 'JSON B',
  sampleL: '{\n  "name": "Ada",\n  "n": 1\n}',
  sampleR: '{\n  "name": "Ada",\n  "n": 2,\n  "ok": true\n}',
  filename: 'diff.txt',
  run: (a, b) => {
    const lines = jsonDiff(mustJson(a), mustJson(b));
    return lines.length ? lines.join('\n') : 'No differences.';
  },
});

export const jsonFlatten = ioTool({
  sample: '{\n  "user": { "name": "Ada", "tags": ["dev", "math"] }\n}',
  accept: '.json,application/json',
  filename: 'flat.json',
  extra: extras([{ kind: 'select', name: 'dir', label: 'Direction', options: [['flat', 'Flatten'], ['unflat', 'Unflatten']], value: 'flat' }]),
  run: (input, extra) => {
    const v = mustJson(input);
    if (extra.dir === 'unflat') {
      if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Unflatten expects a flat object of dotted keys.');
      return JSON.stringify(unflattenObject(v as Record<string, unknown>), null, 2);
    }
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Flatten expects a JSON object.');
    return JSON.stringify(flattenObject(v as Record<string, unknown>), null, 2);
  },
});

export const jsonMerge = dualIoTool({
  left: 'JSON A', right: 'JSON B',
  sampleL: '{\n  "a": 1,\n  "keep": { "x": 1 }\n}',
  sampleR: '{\n  "b": 2,\n  "keep": { "y": 2 }\n}',
  filename: 'merged.json',
  mime: 'application/json',
  run: (a, b) => formatJson(JSON.stringify(mergeJson(mustJson(a), mustJson(b)))),
});

export const csvToMarkdown = ioTool({
  sample: 'Name,Role\nAda,Engineer\nAlan,Mathematician',
  accept: '.csv,text/csv',
  filename: 'table.md',
  extra: extras([{ kind: 'select', name: 'delim', label: 'Delimiter', options: [[',', 'Comma'], [';', 'Semicolon'], ['\t', 'Tab']], value: ',' }]),
  run: (input, extra) => markdownTable(input, String(extra.delim || ',')),
});

export const csvToHtml = ioTool({
  sample: 'Name,Role\nAda,Engineer\nAlan,Mathematician',
  accept: '.csv,text/csv',
  filename: 'table.html',
  mime: 'text/html',
  extra: extras([{ kind: 'select', name: 'delim', label: 'Delimiter', options: [[',', 'Comma'], [';', 'Semicolon'], ['\t', 'Tab']], value: ',' }]),
  run: (input, extra) => {
    const rows = parseCsv(input, String(extra.delim || ','));
    if (!rows.length) return '<table></table>';
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const head = rows[0].map((c) => `<th>${esc(c)}</th>`).join('');
    const body = rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('\n');
    return `<table>\n<thead><tr>${head}</tr></thead>\n<tbody>\n${body}\n</tbody>\n</table>`;
  },
});

export const csvTranspose = ioTool({
  sample: 'A,B,C\n1,2,3\n4,5,6',
  accept: '.csv,text/csv',
  filename: 'transposed.csv',
  mime: 'text/csv',
  extra: extras([{ kind: 'select', name: 'delim', label: 'Delimiter', options: [[',', 'Comma'], [';', 'Semicolon'], ['\t', 'Tab']], value: ',' }]),
  run: (input, extra) => {
    const d = String(extra.delim || ',');
    return rowsToCsv(transposeRows(parseCsv(input, d)), d);
  },
});

export const queryString = ioTool({
  sample: 'https://example.com/search?q=tools&page=2&tag=pdf&tag=image',
  filename: 'query.json',
  mime: 'application/json',
  extra: extras([
    { kind: 'select', name: 'mode', label: 'Mode', options: [['parse', 'Parse URL or query'], ['build', 'Build query from JSON object']], value: 'parse' },
  ]),
  run: (input, extra) => {
    if (extra.mode === 'build') {
      const v = mustJson(input);
      if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Provide a JSON object of keys and values.');
      const p = new URLSearchParams();
      for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
        if (Array.isArray(val)) val.forEach((x) => p.append(k, String(x)));
        else if (val != null) p.set(k, String(val));
      }
      return p.toString();
    }
    const text = input.trim();
    if (!text) throw new Error('Paste a URL or query string.');
    if (text.includes('://') || text.startsWith('/') || text.includes('?')) {
      const parts = parseUrlParts(text.includes('://') || text.startsWith('/') ? text : `https://example.com/${text}`);
      return JSON.stringify({ ...parts, params: parts.params }, null, 2);
    }
    const p = new URLSearchParams(text.startsWith('?') ? text.slice(1) : text);
    const obj: Record<string, string | string[]> = {};
    p.forEach((v, k) => {
      if (k in obj) {
        const cur = obj[k];
        obj[k] = Array.isArray(cur) ? [...cur, v] : [cur, v];
      } else obj[k] = v;
    });
    return JSON.stringify(obj, null, 2);
  },
});

export const mounts: Record<string, (root: HTMLElement) => void> = {
  'yaml-json': yamlJson,
  'xml-json': xmlJson,
  'json-diff': jsonDiffTool,
  'json-flatten': jsonFlatten,
  'json-merge': jsonMerge,
  'csv-to-markdown': csvToMarkdown,
  'csv-to-html': csvToHtml,
  'csv-transpose': csvTranspose,
  'query-string': queryString,
};

void h;
