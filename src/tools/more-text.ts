import { ioTool, dualIoTool, extras } from './factory';
import { h, field, button, outputArea } from '../lib/dom';
import { lorem } from '../lib/lorem';
import {
  slugify, extractEmails, extractUrls, wordFrequency, reverseText, addLineNumbers,
  prefixSuffixLines, wrapText, removeLineBreaks, rot13, toMorse, fromMorse,
  textToBinary, binaryToText, toNato, removeEmojis, htmlToMarkdown, listCompare, markdownTable,
} from '../lib/text-extra';

export const loremIpsum = (root: HTMLElement) => {
  const paras = h('input', { type: 'number', class: 'input', value: '3', min: '1', max: '50' });
  const sents = h('input', { type: 'number', class: 'input', value: '5', min: '1', max: '20' });
  const out = outputArea({ label: 'Lorem text', filename: 'lorem.txt', rows: 14 });
  const run = () => { out.ta.value = lorem({ paragraphs: +paras.value || 2, sentences: +sents.value || 5, startWithLorem: true }); };
  root.append(h('div', { class: 'controls' }, field('Paragraphs', paras), field('Sentences each', sents)), h('div', { class: 'btn-row' }, button('Generate', run, 'primary')), out.el);
  run();
};

export const slugGenerator = ioTool({
  sample: 'Hello, Toolbin!  Photo Editor',
  filename: 'slug.txt',
  extra: extras([
    { kind: 'text', name: 'sep', label: 'Separator', value: '-' },
    { kind: 'check', name: 'lower', label: 'Lowercase', checked: true },
  ]),
  run: (input, extra) => slugify(input, { separator: String(extra.sep || '-'), lower: extra.lower !== false }),
});

export const extractEmailsTool = ioTool({
  sample: 'Write to ada@example.com or alan@compute.org, not to not-an-email.',
  filename: 'emails.txt',
  run: (input) => extractEmails(input).join('\n') || '(none found)',
});

export const extractUrlsTool = ioTool({
  sample: 'See https://sandipdey2.github.io/toolbin/ and http://example.com/a.',
  filename: 'urls.txt',
  run: (input) => extractUrls(input).join('\n') || '(none found)',
});

export const wordFrequencyTool = ioTool({
  sample: 'To be or not to be, that is the question. To be, to be.',
  filename: 'frequency.tsv',
  extra: extras([{ kind: 'check', name: 'stop', label: 'Skip common short words', checked: true }]),
  run: (input, extra) => {
    const rows = wordFrequency(input, { stop: !!extra.stop });
    return ['word\tcount', ...rows.map(([w, n]) => `${w}\t${n}`)].join('\n');
  },
});

export const reverseTextTool = ioTool({
  sample: 'Hello Toolbin\nSecond line',
  filename: 'reversed.txt',
  extra: extras([{ kind: 'select', name: 'mode', label: 'Reverse', options: [['chars', 'Characters'], ['words', 'Words'], ['lines', 'Lines']], value: 'chars' }]),
  run: (input, extra) => reverseText(input, (extra.mode as 'chars') || 'chars'),
});

export const lineNumbersTool = ioTool({
  sample: 'alpha\nbeta\ngamma',
  filename: 'numbered.txt',
  extra: extras([{ kind: 'number', name: 'start', label: 'Start at', value: '1' }]),
  run: (input, extra) => addLineNumbers(input, +extra.start || 1),
});

export const prefixSuffixLinesTool = ioTool({
  sample: 'one\ntwo\nthree',
  filename: 'lines.txt',
  extra: extras([
    { kind: 'text', name: 'prefix', label: 'Prefix', value: '- ' },
    { kind: 'text', name: 'suffix', label: 'Suffix', value: '' },
  ]),
  run: (input, extra) => prefixSuffixLines(input, String(extra.prefix ?? ''), String(extra.suffix ?? '')),
});

export const wrapTextTool = ioTool({
  sample: 'Toolbin is a privacy-first collection of browser tools. Nothing you paste is uploaded to a server.',
  filename: 'wrapped.txt',
  extra: extras([{ kind: 'number', name: 'width', label: 'Width', value: '60' }]),
  run: (input, extra) => wrapText(input, Math.max(8, +extra.width || 80)),
});

export const removeLineBreaksTool = ioTool({
  sample: 'First paragraph\nstill the first.\n\nSecond paragraph.',
  filename: 'flow.txt',
  extra: extras([{ kind: 'check', name: 'paragraphs', label: 'Keep paragraph breaks', checked: true }]),
  run: (input, extra) => removeLineBreaks(input, extra.paragraphs !== false),
});

export const rot13Tool = ioTool({
  sample: 'uryyb',
  filename: 'rot13.txt',
  run: (input) => rot13(input),
});

export const morseCode = ioTool({
  sample: 'HELLO TOOLBIN',
  filename: 'morse.txt',
  extra: extras([{ kind: 'select', name: 'dir', label: 'Direction', options: [['to', 'Text → Morse'], ['from', 'Morse → Text']], value: 'to' }]),
  run: (input, extra) => extra.dir === 'from' ? fromMorse(input) : toMorse(input),
});

export const textToBinaryTool = ioTool({
  sample: 'Hi',
  filename: 'binary.txt',
  extra: extras([{ kind: 'select', name: 'dir', label: 'Direction', options: [['to', 'Text → Binary'], ['from', 'Binary → Text']], value: 'to' }]),
  run: (input, extra) => extra.dir === 'from' ? binaryToText(input) : textToBinary(input),
});

export const natoPhonetic = ioTool({
  sample: 'Toolbin',
  filename: 'nato.txt',
  run: (input) => toNato(input),
});

export const removeEmojisTool = ioTool({
  sample: 'Hello 👋 from Toolbin 🧰',
  filename: 'plain.txt',
  run: (input) => removeEmojis(input),
});

export const markdownTableGenerator = ioTool({
  sample: 'Name,Role\nAda,Engineer\nAlan,Mathematician',
  filename: 'table.md',
  extra: extras([{ kind: 'select', name: 'delim', label: 'Delimiter', options: [[',', 'Comma'], [';', 'Semicolon'], ['\t', 'Tab']], value: ',' }]),
  run: (input, extra) => markdownTable(input, String(extra.delim || ',')),
});

export const htmlToMarkdownTool = ioTool({
  sample: '<h1>Hello</h1><p>A <strong>useful</strong> <a href="https://example.com">link</a>.</p><ul><li>One</li><li>Two</li></ul>',
  accept: '.html,text/html',
  filename: 'page.md',
  run: (input) => htmlToMarkdown(input),
});

export const listCompareTool = dualIoTool({
  left: 'List A', right: 'List B',
  sampleL: 'ada\nalan\ngrace',
  sampleR: 'alan\ngrace\nedsger',
  filename: 'compare.txt',
  extra: extras([{ kind: 'check', name: 'case', label: 'Case sensitive', checked: false }]),
  run: (a, b, extra) => {
    const r = listCompare(a, b, { caseSensitive: !!extra.case });
    const block = (title: string, items: string[]) => `## ${title} (${items.length})\n` + (items.join('\n') || '(none)');
    return [block('Only in A', r.onlyA), block('Only in B', r.onlyB), block('In both', r.both)].join('\n\n');
  },
});

export const mounts: Record<string, (root: HTMLElement) => void> = {
  'lorem-ipsum': loremIpsum,
  'slug-generator': slugGenerator,
  'extract-emails': extractEmailsTool,
  'extract-urls': extractUrlsTool,
  'word-frequency': wordFrequencyTool,
  'reverse-text': reverseTextTool,
  'line-numbers': lineNumbersTool,
  'prefix-suffix-lines': prefixSuffixLinesTool,
  'wrap-text': wrapTextTool,
  'remove-line-breaks': removeLineBreaksTool,
  rot13: rot13Tool,
  'morse-code': morseCode,
  'text-to-binary': textToBinaryTool,
  'nato-phonetic': natoPhonetic,
  'remove-emojis': removeEmojisTool,
  'markdown-table-generator': markdownTableGenerator,
  'html-to-markdown': htmlToMarkdownTool,
  'list-compare': listCompareTool,
};
