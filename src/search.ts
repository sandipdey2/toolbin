import { TOOLS, CATEGORIES, toolUrl, categoryById, type ToolMeta } from './catalog';

export function searchTools(query: string, tools: ToolMeta[] = TOOLS): ToolMeta[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const terms = q.split(/\s+/);
  const scored = tools.map((t) => {
    const name = t.name.toLowerCase();
    const cat = categoryById(t.category).name.toLowerCase();
    const hay = [name, cat, t.summary.toLowerCase(), t.keywords.join(' ').toLowerCase()].join(' | ');
    let score = 0;
    for (const term of terms) {
      if (name.startsWith(term)) score += 5;
      else if (name.includes(term)) score += 3;
      else if (t.keywords.some((k) => k.toLowerCase().includes(term))) score += 2;
      else if (hay.includes(term)) score += 1;
    }
    return { t, score };
  });
  const allMatched = scored.filter((s) => s.score >= terms.length);
  return allMatched.sort((a, b) => b.score - a.score).map((s) => s.t);
}

/** Suggest tools for a dropped file based on extension / MIME type. */
export function suggestToolsForFile(fileName: string, mime: string): ToolMeta[] {
  const ext = '.' + (fileName.split('.').pop() ?? '').toLowerCase();
  const m = mime.toLowerCase();
  const matches = (t: ToolMeta) => t.accepts.some((a) => a === ext || (a.endsWith('/') && m.startsWith(a)) || (a.includes('/') && a === m));
  const specific = TOOLS.filter((t) => matches(t) && !t.accepts.includes('*'));
  // hash works on any file; put it last
  const generic = TOOLS.filter((t) => t.accepts.includes('*') && !specific.includes(t));
  return [...specific, ...generic];
}

export { CATEGORIES, toolUrl };
