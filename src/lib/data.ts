/** JSON / CSV pure functions (unit-tested). */

export type JsonResult = { ok: true; value: unknown } | { ok: false; error: string; line?: number; column?: number };

export function parseJson(text: string): JsonResult {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (e) {
    const msg = (e as Error).message;
    let line: number | undefined;
    let column: number | undefined;
    const lc = msg.match(/line (\d+) column (\d+)/);
    if (lc) {
      line = +lc[1];
      column = +lc[2];
    } else {
      const pos = msg.match(/position (\d+)/);
      if (pos) {
        const p = +pos[1];
        const before = text.slice(0, p);
        line = before.split('\n').length;
        column = p - before.lastIndexOf('\n');
      }
    }
    return { ok: false, error: msg, line, column };
  }
}

export function formatJson(text: string, indent: number | '\t' = 2, sortKeys = false): string {
  const r = parseJson(text);
  if (!r.ok) throw new Error(describeJsonError(r));
  const v = sortKeys ? sortObjectKeys(r.value) : r.value;
  return JSON.stringify(v, null, indent);
}

export function minifyJson(text: string): string {
  const r = parseJson(text);
  if (!r.ok) throw new Error(describeJsonError(r));
  return JSON.stringify(r.value);
}

export function describeJsonError(r: Extract<JsonResult, { ok: false }>): string {
  return r.line ? `${r.error} (line ${r.line}, column ${r.column})` : r.error;
}

function sortObjectKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortObjectKeys);
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return Object.keys(o).sort().reduce<Record<string, unknown>>((acc, k) => {
      acc[k] = sortObjectKeys(o[k]);
      return acc;
    }, {});
  }
  return v;
}

/** RFC 4180-style CSV parser. */
export function parseCsv(text: string, delimiter = ','): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else inQuotes = false;
      } else cell += c;
    } else if (c === '"') inQuotes = true;
    else if (c === delimiter) {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0] === ''));
}

function coerce(v: string, typed: boolean): unknown {
  if (!typed) return v;
  if (v === '') return '';
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(v)) return Number(v);
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (v === 'null') return null;
  return v;
}

export function csvToJson(text: string, opts: { delimiter?: string; header?: boolean; typed?: boolean } = {}): string {
  const rows = parseCsv(text, opts.delimiter ?? ',');
  if (!rows.length) return '[]';
  if (opts.header === false) return JSON.stringify(rows.map((r) => r.map((c) => coerce(c, !!opts.typed))), null, 2);
  const [head, ...body] = rows;
  const keys = head.map((k, i) => k.trim() || `column_${i + 1}`);
  const objs = body.map((r) => {
    const o: Record<string, unknown> = {};
    keys.forEach((k, i) => (o[k] = coerce(r[i] ?? '', !!opts.typed)));
    return o;
  });
  return JSON.stringify(objs, null, 2);
}

export function flattenObject(obj: Record<string, unknown>, prefix = '', out: Record<string, unknown> = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flattenObject(v as Record<string, unknown>, key, out);
    else out[key] = Array.isArray(v) ? JSON.stringify(v) : v;
  }
  return out;
}

function csvCell(v: unknown, d: string): string {
  if (v === null || v === undefined) return '';
  const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
  return s.includes(d) || /["\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function jsonToCsv(text: string, delimiter = ','): string {
  const r = parseJson(text);
  if (!r.ok) throw new Error(describeJsonError(r));
  let v = r.value;
  if (v && !Array.isArray(v) && typeof v === 'object') v = [v];
  if (!Array.isArray(v)) throw new Error('JSON must be an array of objects (or a single object).');
  const rows: Record<string, unknown>[] = v.map((item) =>
    item && typeof item === 'object' && !Array.isArray(item) ? flattenObject(item as Record<string, unknown>) : { value: item },
  );
  const cols: string[] = [];
  for (const row of rows) for (const k of Object.keys(row)) if (!cols.includes(k)) cols.push(k);
  const lines = [cols.map((c) => csvCell(c, delimiter)).join(delimiter)];
  for (const row of rows) lines.push(cols.map((c) => csvCell(row[c], delimiter)).join(delimiter));
  return lines.join('\n');
}

export function rowsToCsv(rows: string[][], delimiter = ','): string {
  return rows.map((r) => r.map((c) => csvCell(c, delimiter)).join(delimiter)).join('\n');
}

export function unflattenObject(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    const parts = k.split('.');
    let cur: Record<string, unknown> = out;
    for (let i = 0; i < parts.length - 1; i++) {
      const p = parts[i];
      if (!(p in cur) || typeof cur[p] !== 'object' || !cur[p]) cur[p] = {};
      cur = cur[p] as Record<string, unknown>;
    }
    cur[parts[parts.length - 1]] = v;
  }
  return out;
}

export function transposeRows(rows: string[][]): string[][] {
  const w = Math.max(0, ...rows.map((r) => r.length));
  return Array.from({ length: w }, (_, c) => rows.map((r) => r[c] ?? ''));
}

export function mergeJson(a: unknown, b: unknown): unknown {
  if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b];
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const out: Record<string, unknown> = { ...(a as Record<string, unknown>) };
    for (const [k, v] of Object.entries(b as Record<string, unknown>)) {
      out[k] = k in out ? mergeJson(out[k], v) : v;
    }
    return out;
  }
  return b;
}
