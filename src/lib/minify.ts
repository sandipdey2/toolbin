export function minifyCss(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>~+])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

export function minifyHtml(html: string): string {
  return html
    .replace(/<!--(?!\[if)[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function prettifyHtml(html: string): string {
  const tokens = html.replace(/></g, '>\n<').split('\n');
  let indent = 0;
  const out: string[] = [];
  for (let raw of tokens) {
    const line = raw.trim();
    if (!line) continue;
    if (/^<\//.test(line)) indent = Math.max(0, indent - 1);
    out.push('  '.repeat(indent) + line);
    if (/^<([a-zA-Z][^>\s]*)\b[^>]*>(?!.*<\/\1>)/.test(line) && !/\/>$/.test(line) && !/^<(br|hr|img|input|meta|link|source|area|base|col|embed|wbr)\b/i.test(line)) {
      indent++;
    }
  }
  return out.join('\n');
}

/** Very small SQL pretty-printer: newlines before major keywords. */
export function formatSql(sql: string): string {
  const keywords = ['SELECT','FROM','WHERE','AND','OR','JOIN','LEFT JOIN','RIGHT JOIN','INNER JOIN','OUTER JOIN','GROUP BY','ORDER BY','HAVING','LIMIT','OFFSET','UNION','INSERT INTO','VALUES','UPDATE','SET','DELETE FROM','CREATE TABLE','ALTER TABLE','DROP TABLE','ON','AS'];
  let s = sql.replace(/\s+/g, ' ').trim();
  for (const k of keywords.sort((a, b) => b.length - a.length)) {
    const re = new RegExp(`\\b${k.replace(/ /g, '\\s+')}\\b`, 'gi');
    s = s.replace(re, `\n${k} `);
  }
  return s.replace(/^\n/, '').replace(/\s+\n/g, '\n').trim();
}

export function jsonToTypes(name: string, value: unknown): string {
  const seen = new Map<string, string>();
  const ident = (s: string) => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(s) ? s : `['${s.replace(/'/g, "\\'")}']`);
  const iface = (n: string) => n.replace(/(^\w|[-_\s]+\w)/g, (m) => m.replace(/[-_\s]+/g, '').toUpperCase());
  const walk = (val: unknown, n: string): string => {
    if (val === null) return 'null';
    if (Array.isArray(val)) return val.length ? `${walk(val[0], n.replace(/s$/, '') + 'Item')}[]` : 'unknown[]';
    if (typeof val !== 'object') return typeof val;
    const key = n;
    const fields = Object.entries(val as Record<string, unknown>).map(([k, v]) => `  ${ident(k)}: ${walk(v, iface(k))};`);
    const body = `interface ${iface(key)} {\n${fields.join('\n')}\n}`;
    seen.set(iface(key), body);
    return iface(key);
  };
  const root = walk(value, name || 'Root');
  const types = [...seen.values()];
  if (!types.length) return `type ${iface(name || 'Root')} = ${root};`;
  return types.reverse().join('\n\n');
}
