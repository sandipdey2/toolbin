/** Pure text functions (unit-tested). */

export interface TextStats {
  words: number;
  chars: number;
  charsNoSpaces: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  readingMinutes: number;
  speakingMinutes: number;
}

export function textStats(text: string): TextStats {
  const chars = [...text].length;
  const charsNoSpaces = [...text.replace(/\s/g, '')].length;
  const words = (text.match(/[\p{L}\p{N}]+(?:['’\-.][\p{L}\p{N}]+)*/gu) ?? []).length;
  const sentences = (text.match(/[^.!?…]+[.!?…]+(?=\s|$)|[^.!?…]+$/g) ?? []).filter((s) => s.trim()).length;
  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim()).length;
  const lines = text === '' ? 0 : text.split(/\r\n|\r|\n/).length;
  return {
    words,
    chars,
    charsNoSpaces,
    sentences: text.trim() ? sentences : 0,
    paragraphs,
    lines,
    readingMinutes: words / 238,
    speakingMinutes: words / 150,
  };
}

const words = (s: string) => s.match(/[\p{L}\p{N}]+/gu) ?? [];
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

export type CaseKind =
  | 'upper' | 'lower' | 'title' | 'sentence' | 'camel' | 'pascal' | 'snake' | 'kebab' | 'constant' | 'alternating' | 'inverse';

export function convertCase(text: string, kind: CaseKind): string {
  switch (kind) {
    case 'upper': return text.toUpperCase();
    case 'lower': return text.toLowerCase();
    case 'title':
      return text.replace(/[\p{L}\p{N}][\p{L}\p{N}'’]*/gu, (w) => cap(w));
    case 'sentence': {
      const lower = text.toLowerCase();
      return lower.replace(/(^\s*|[.!?…]\s+|\n\s*)(\p{L})/gu, (_m, pre, ch) => pre + ch.toUpperCase());
    }
    case 'camel': {
      const w = words(text);
      return w.map((x, i) => (i === 0 ? x.toLowerCase() : cap(x))).join('');
    }
    case 'pascal': return words(text).map(cap).join('');
    case 'snake': return words(text).map((x) => x.toLowerCase()).join('_');
    case 'kebab': return words(text).map((x) => x.toLowerCase()).join('-');
    case 'constant': return words(text).map((x) => x.toUpperCase()).join('_');
    case 'alternating': {
      let i = 0;
      return [...text].map((ch) => {
        if (!/\p{L}/u.test(ch)) return ch;
        return i++ % 2 === 0 ? ch.toLowerCase() : ch.toUpperCase();
      }).join('');
    }
    case 'inverse':
      return [...text].map((ch) => (ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase())).join('');
  }
}

export function removeDuplicateLines(text: string, opts: { caseSensitive?: boolean; trim?: boolean } = {}) {
  const lines = text.split(/\r\n|\r|\n/);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of lines) {
    let key = opts.trim ? line.trim() : line;
    if (!opts.caseSensitive) key = key.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(line);
  }
  return { text: out.join('\n'), removed: lines.length - out.length };
}

export type SortMode = 'az' | 'za' | 'natural' | 'numeric' | 'reverse' | 'shuffle' | 'length';

export function sortLines(text: string, mode: SortMode, opts: { caseSensitive?: boolean; random?: () => number } = {}): string {
  const lines = text.split(/\r\n|\r|\n/);
  const sens = opts.caseSensitive ? undefined : ('base' as const);
  switch (mode) {
    case 'az': return lines.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: sens })).join('\n');
    case 'za': return lines.sort((a, b) => b.localeCompare(a, undefined, { sensitivity: sens })).join('\n');
    case 'natural': return lines.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: sens })).join('\n');
    case 'numeric': {
      const num = (s: string) => {
        const m = s.match(/-?\d+(?:\.\d+)?/);
        return m ? parseFloat(m[0]) : Number.POSITIVE_INFINITY;
      };
      return lines.sort((a, b) => num(a) - num(b)).join('\n');
    }
    case 'length': return lines.sort((a, b) => a.length - b.length).join('\n');
    case 'reverse': return lines.reverse().join('\n');
    case 'shuffle': {
      const rnd = opts.random ?? Math.random;
      for (let i = lines.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [lines[i], lines[j]] = [lines[j], lines[i]];
      }
      return lines.join('\n');
    }
  }
}

export interface CleanOptions {
  trimLines?: boolean;
  collapseSpaces?: boolean;
  removeBlankLines?: boolean;
  stripHtml?: boolean;
  normalizeQuotes?: boolean;
  removeTabs?: boolean;
  normalizeLineEndings?: boolean;
}

export function cleanText(text: string, o: CleanOptions): string {
  let t = text;
  if (o.normalizeLineEndings !== false) t = t.replace(/\r\n?/g, '\n');
  if (o.stripHtml) t = t.replace(/<[^>]*>/g, '');
  if (o.normalizeQuotes) t = t.replace(/[“”„‟]/g, '"').replace(/[‘’‚‛]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...');
  if (o.removeTabs) t = t.replace(/\t/g, ' ');
  if (o.collapseSpaces) t = t.replace(/[^\S\n]{2,}/g, ' ');
  if (o.trimLines) t = t.split('\n').map((l) => l.trim()).join('\n');
  if (o.removeBlankLines) t = t.split('\n').filter((l) => l.trim() !== '').join('\n');
  return t;
}

export function findReplace(
  text: string,
  find: string,
  replace: string,
  opts: { regex?: boolean; caseSensitive?: boolean; wholeWord?: boolean } = {},
): { text: string; count: number } {
  if (find === '') return { text, count: 0 };
  let src = opts.regex ? find : find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (opts.wholeWord) src = `\\b(?:${src})\\b`;
  const re = new RegExp(src, 'g' + (opts.caseSensitive ? '' : 'i'));
  let count = 0;
  const out = text.replace(re, (...args) => {
    count++;
    if (opts.regex) {
      // emulate $-substitution: rebuild using String.replace on the matched slice
      const match = args[0] as string;
      const offset = args[args.length - 2] as number;
      const whole = args[args.length - 1] as string;
      return whole.slice(offset, offset + match.length).replace(new RegExp(src, opts.caseSensitive ? '' : 'i'), replace);
    }
    return replace;
  });
  return { text: out, count };
}
