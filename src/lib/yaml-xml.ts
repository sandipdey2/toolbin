import { load as parseYaml, dump as dumpYaml } from 'js-yaml';
import { parseJson, describeJsonError } from './data';

export function yamlToJson(text: string, indent = 2): string {
  const value = parseYaml(text, { schema: undefined });
  return JSON.stringify(value, null, indent);
}

export function jsonToYaml(text: string): string {
  const r = parseJson(text);
  if (!r.ok) throw new Error(describeJsonError(r));
  return dumpYaml(r.value, { lineWidth: 80, noRefs: true });
}

export function xmlToJson(xml: string): string {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const err = doc.querySelector('parsererror');
  if (err) throw new Error(err.textContent?.trim() || 'Invalid XML.');
  return JSON.stringify(nodeToJson(doc.documentElement), null, 2);
}

function nodeToJson(node: Element): unknown {
  const obj: Record<string, unknown> = {};
  for (const a of Array.from(node.attributes)) obj[`@${a.name}`] = a.value;
  const children = Array.from(node.children);
  if (!children.length) {
    const text = node.textContent?.trim() ?? '';
    if (!Object.keys(obj).length) return coerce(text);
    if (text) obj['#text'] = coerce(text);
    return obj;
  }
  const groups = new Map<string, unknown[]>();
  for (const c of children) {
    const list = groups.get(c.tagName) ?? [];
    list.push(nodeToJson(c));
    groups.set(c.tagName, list);
  }
  for (const [k, v] of groups) obj[k] = v.length === 1 ? v[0] : v;
  return obj;
}
function coerce(s: string) {
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s === '') return '';
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  return s;
}

export function jsonToXml(text: string, root = 'root'): string {
  const r = parseJson(text);
  if (!r.ok) throw new Error(describeJsonError(r));
  return `<?xml version="1.0" encoding="UTF-8"?>\n${toXml(root, r.value, 0)}\n`;
}

function toXml(name: string, value: unknown, depth: number): string {
  const pad = '  '.repeat(depth);
  if (value === null || value === undefined) return `${pad}<${name}/>`;
  if (Array.isArray(value)) return value.map((v) => toXml(name, v, depth)).join('\n');
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    const attrs = entries.filter(([k]) => k.startsWith('@'));
    const rest = entries.filter(([k]) => !k.startsWith('@'));
    const attr = attrs.map(([k, v]) => `${k.slice(1)}="${escapeXml(String(v))}"`).join(' ');
    const open = attr ? `<${name} ${attr}>` : `<${name}>`;
    if (!rest.length) return `${pad}${open.replace(/>$/, '/>')}`;
    if (rest.length === 1 && rest[0][0] === '#text') return `${pad}${open}${escapeXml(String(rest[0][1]))}</${name}>`;
    const inner = rest.map(([k, v]) => toXml(k, v, depth + 1)).join('\n');
    return `${pad}${open}\n${inner}\n${pad}</${name}>`;
  }
  return `${pad}<${name}>${escapeXml(String(value))}</${name}>`;
}
const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
