import { describe, it, expect } from 'vitest';
import { textStats, convertCase, removeDuplicateLines, sortLines, cleanText, findReplace } from '../src/lib/text';
import { formatJson, parseJson, csvToJson, jsonToCsv, parseCsv } from '../src/lib/data';
import { base64EncodeText, base64DecodeText, urlEncode, htmlEncode, htmlDecode, uuidV4, hashBytes, decodeJwt, parseTimestamp, parseInBase, toBase } from '../src/lib/encoding';
import { diffLines } from '../src/lib/diff';
import { parseHex, rgbToHex, rgbToHsl, hslToRgb, contrastRatio, gradientCss } from '../src/lib/color';
import { UNIT_GROUPS, convertUnit, simplifyRatio, percentChange } from '../src/lib/units';
import { compoundInterest } from '../src/lib/finance';
import { generatePassword, generatePassphrase } from '../src/lib/password';
import { parsePageRanges, zipStore } from '../src/lib/pdf';
import { searchTools, suggestToolsForFile } from '../src/search';
import { TOOLS, toolUrl, toolPath } from '../src/catalog';
import { BASE_PATH, hrefPath, absUrl } from '../src/config';
import { TOOL_LOADERS } from '../src/tools';

describe('catalog', () => {
  it('has 35 tools, each with a loader, unique slugs and how-to steps', () => {
    expect(TOOLS.length).toBe(35);
    expect(new Set(TOOLS.map((t) => t.slug)).size).toBe(35);
    for (const t of TOOLS) {
      expect(TOOL_LOADERS[t.slug], t.slug).toBeTypeOf('function');
      expect(t.howTo.length).toBeGreaterThan(1);
    }
  });
  it('builds GitHub Pages subpath hrefs and absolute URLs', () => {
    expect(BASE_PATH).toBe('/toolbin');
    expect(toolPath('json-formatter')).toBe('/tools/json-formatter/');
    expect(toolUrl('json-formatter')).toBe('/toolbin/tools/json-formatter/');
    expect(hrefPath('/')).toBe('/toolbin/');
    expect(hrefPath('/#tools')).toBe('/toolbin/#tools');
    expect(absUrl('/')).toBe('https://sandipdey2.github.io/toolbin/');
    expect(absUrl(toolPath('json-formatter'))).toBe('https://sandipdey2.github.io/toolbin/tools/json-formatter/');
  });
});

describe('text', () => {
  it('counts words', () => {
    const s = textStats('Hello world. This is a test!\n\nNew paragraph');
    expect(s.words).toBe(8);
    expect(s.sentences).toBe(3);
    expect(s.paragraphs).toBe(2);
  });
  it('converts cases', () => {
    expect(convertCase('hello world', 'title')).toBe('Hello World');
    expect(convertCase('hello world foo', 'camel')).toBe('helloWorldFoo');
    expect(convertCase('Hello World', 'snake')).toBe('hello_world');
    expect(convertCase('hello world', 'kebab')).toBe('hello-world');
    expect(convertCase('hello. world', 'sentence')).toBe('Hello. World');
  });
  it('removes duplicate lines', () => {
    expect(removeDuplicateLines('a\nb\nA\nb', { caseSensitive: false })).toEqual({ text: 'a\nb', removed: 2 });
  });
  it('sorts lines naturally', () => {
    expect(sortLines('item10\nitem2\nitem1', 'natural')).toBe('item1\nitem2\nitem10');
  });
  it('cleans text', () => {
    expect(cleanText('  a   b  \n\n<p>c</p>', { trimLines: true, collapseSpaces: true, removeBlankLines: true, stripHtml: true })).toBe('a b\nc');
  });
  it('find and replace', () => {
    expect(findReplace('Cat cat category', 'cat', 'dog', { wholeWord: true })).toEqual({ text: 'dog dog category', count: 2 });
    expect(findReplace('a1 b22', '(\\w)(\\d+)', '$2$1', { regex: true })).toEqual({ text: '1a 22b', count: 2 });
  });
});

describe('data', () => {
  it('formats and reports JSON errors with line numbers', () => {
    expect(formatJson('{"b":1,"a":[1,2]}', 2, true)).toBe('{\n  "a": [\n    1,\n    2\n  ],\n  "b": 1\n}');
    const r = parseJson('{\n"a": 1,\n}');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.line).toBe(3);
  });
  it('csv <-> json round trip with quotes', () => {
    const csv = 'name,note\n"Lovelace, Ada","said ""hi"""\nAlan,ok';
    expect(parseCsv(csv)[1]).toEqual(['Lovelace, Ada', 'said "hi"']);
    const json = csvToJson(csv);
    expect(JSON.parse(json)[0]).toEqual({ name: 'Lovelace, Ada', note: 'said "hi"' });
    expect(jsonToCsv(json)).toBe(csv);
  });
});

describe('encoding', () => {
  it('base64 utf-8', () => {
    const e = base64EncodeText('héllo 🌍');
    expect(base64DecodeText(e)).toBe('héllo 🌍');
  });
  it('url & html entities', () => {
    expect(urlEncode('a b&c')).toBe('a%20b%26c');
    expect(htmlEncode('<a href="x">&</a>')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
    expect(htmlDecode('&lt;&#65;&#x42;&amp;')).toBe('<AB&');
  });
  it('uuid v4 format', () => {
    expect(uuidV4()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
  it('sha-256', async () => {
    expect(await hashBytes('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
  it('jwt decode', () => {
    const b = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const d = decodeJwt(`${b({ alg: 'HS256' })}.${b({ sub: '1', exp: 1000 })}.sig`);
    expect(d.payload).toEqual({ sub: '1', exp: 1000 });
    expect(d.times[0].value).toContain('expired');
  });
  it('timestamps and bases', () => {
    expect(parseTimestamp('0').toISOString()).toBe('1970-01-01T00:00:00.000Z');
    expect(parseTimestamp('1600000000000').getTime()).toBe(1600000000000);
    expect(toBase(parseInBase('ff', 16), 2)).toBe('11111111');
    expect(toBase(parseInBase('z', 36), 10)).toBe('35');
  });
});

describe('diff', () => {
  it('detects added and removed lines', () => {
    const ops = diffLines('a\nb\nc', 'a\nx\nc');
    expect(ops.map((o) => o.type)).toEqual(['equal', 'remove', 'add', 'equal']);
  });
});

describe('color/units/finance/password', () => {
  it('color conversions', () => {
    expect(parseHex('#f00')).toEqual({ r: 255, g: 0, b: 0 });
    expect(rgbToHex({ r: 59, g: 108, b: 255 })).toBe('#3b6cff');
    const hsl = rgbToHsl({ r: 59, g: 108, b: 255 });
    expect(hslToRgb(hsl)).toEqual({ r: 59, g: 108, b: 255 });
    expect(contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 })).toBeCloseTo(21, 1);
    expect(gradientCss('linear', 90, [{ color: '#000', pos: 0 }, { color: '#fff', pos: 100 }])).toBe('linear-gradient(90deg, #000 0%, #fff 100%)');
  });
  it('unit conversion', () => {
    const len = UNIT_GROUPS.find((g) => g.id === 'length')!;
    expect(convertUnit(len, 1, 'mi', 'km')).toBeCloseTo(1.609344, 6);
    const temp = UNIT_GROUPS.find((g) => g.id === 'temperature')!;
    expect(convertUnit(temp, 212, 'f', 'c')).toBeCloseTo(100, 6);
  });
  it('aspect ratio & percentage', () => {
    expect(simplifyRatio(1920, 1080)).toEqual([16, 9]);
    expect(percentChange(80, 100)).toBeCloseTo(25);
  });
  it('compound interest', () => {
    const r = compoundInterest({ principal: 1000, annualRatePct: 10, years: 1, compoundsPerYear: 1, monthlyContribution: 0 });
    expect(r.finalBalance).toBeCloseTo(1100, 6);
  });
  it('passwords', () => {
    const p = generatePassword({ length: 24, lower: true, upper: true, digits: true, symbols: true });
    expect(p).toHaveLength(24);
    expect(p).toMatch(/[a-z]/); expect(p).toMatch(/[A-Z]/); expect(p).toMatch(/\d/);
    expect(generatePassphrase(4, '-').split('-')).toHaveLength(4);
  });
});

describe('pdf helpers & search', () => {
  it('parses page ranges', () => {
    expect(parsePageRanges('1-3, 5', 10)).toEqual([0, 1, 2, 4]);
    expect(parsePageRanges('8-', 10)).toEqual([7, 8, 9]);
    expect(() => parsePageRanges('12', 10)).toThrow();
  });
  it('zip store has signature', async () => {
    const z = new Uint8Array(await zipStore([{ name: 'a.txt', data: new TextEncoder().encode('hi') }]).arrayBuffer());
    expect([...z.slice(0, 4)]).toEqual([0x50, 0x4b, 3, 4]);
  });
  it('search and file detection', () => {
    expect(searchTools('json')[0].slug).toBe('json-formatter');
    const s = suggestToolsForFile('photo.png', 'image/png').map((t) => t.slug);
    expect(s).toContain('image-compress');
    expect(s[s.length - 1]).toBe('hash-sha256');
  });
});
