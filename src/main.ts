import './styles/main.css';
import { BRAND, FEATURES, MONETIZATION, type ConsentChoice } from './config';
import { h, clear, formatBytes } from './lib/dom';
import { searchTools, suggestToolsForFile } from './search';
import { toolUrl, categoryById } from './catalog';
import { TOOL_LOADERS } from './tools';

// ---------- Theme ----------
type Theme = 'light' | 'dark';
function applyTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  const btn = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
  if (btn) {
    btn.setAttribute('aria-pressed', String(t === 'dark'));
    btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }
}
document.querySelector('[data-theme-toggle]')?.addEventListener('click', () => {
  const next: Theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', next); } catch { /* ignore */ }
  applyTheme(next);
});
applyTheme((document.documentElement.dataset.theme as Theme) || 'light');

// ---------- Mobile nav ----------
const navToggle = document.querySelector<HTMLButtonElement>('[data-nav-toggle]');
navToggle?.addEventListener('click', () => {
  const open = document.body.classList.toggle('nav-open');
  navToggle.setAttribute('aria-expanded', String(open));
});

// ---------- Search (header + home) ----------
function wireSearch(input: HTMLInputElement, results: HTMLElement) {
  const render = () => {
    const q = input.value;
    clear(results);
    if (!q.trim()) { results.hidden = true; input.setAttribute('aria-expanded', 'false'); return; }
    const found = searchTools(q).slice(0, 8);
    results.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    if (!found.length) {
      results.append(h('li', { class: 'search-empty' }, `No tools match “${q}”`));
      return;
    }
    for (const t of found) {
      results.append(h('li', { role: 'option' }, h('a', { href: toolUrl(t.slug) }, h('span', { class: 'sr-name' }, t.name), h('span', { class: 'sr-cat' }, categoryById(t.category).name))));
    }
  };
  input.addEventListener('input', render);
  input.addEventListener('focus', render);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { input.value = ''; render(); }
    if (e.key === 'Enter') {
      const first = results.querySelector<HTMLAnchorElement>('a');
      if (first) location.href = first.href;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      results.querySelector<HTMLAnchorElement>('a')?.focus();
    }
  });
  results.addEventListener('keydown', (e) => {
    const links = Array.from(results.querySelectorAll<HTMLAnchorElement>('a'));
    const i = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === 'ArrowDown' && i < links.length - 1) { e.preventDefault(); links[i + 1].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); i > 0 ? links[i - 1].focus() : input.focus(); }
    if (e.key === 'Escape') { input.focus(); input.value = ''; render(); }
  });
  document.addEventListener('click', (e) => {
    if (!results.contains(e.target as Node) && e.target !== input) { results.hidden = true; }
  });
}
document.querySelectorAll<HTMLElement>('[data-search]').forEach((box) => {
  const input = box.querySelector<HTMLInputElement>('input');
  const results = box.querySelector<HTMLElement>('[data-search-results]');
  if (input && results) wireSearch(input, results);
});
// "/" focuses search
document.addEventListener('keydown', (e) => {
  const tag = (document.activeElement as HTMLElement)?.tagName;
  if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
    const input = document.querySelector<HTMLInputElement>('[data-search] input');
    if (input) { e.preventDefault(); input.focus(); }
  }
});

// ---------- Home "drop anything" ----------
const drop = document.querySelector<HTMLElement>('[data-any-drop]');
if (drop) {
  const input = drop.querySelector<HTMLInputElement>('input[type=file]')!;
  const panel = document.querySelector<HTMLElement>('[data-detect-panel]')!;
  const handle = (files: File[]) => {
    if (!files.length) return;
    clear(panel);
    for (const f of files.slice(0, 5)) {
      const tools = suggestToolsForFile(f.name, f.type);
      const ext = (f.name.split('.').pop() ?? '').toUpperCase();
      panel.append(
        h('div', { class: 'detect-file' },
          h('div', { class: 'detect-head' }, h('span', { class: 'file-badge' }, ext || 'FILE'), h('div', {}, h('strong', {}, f.name), h('div', { class: 'muted small' }, `${f.type || 'unknown type'} · ${formatBytes(f.size)}`))),
          tools.length
            ? h('div', { class: 'detect-tools' }, h('span', { class: 'muted small' }, 'Try:'), ...tools.map((t) => h('a', { class: 'chip', href: toolUrl(t.slug) }, t.name)))
            : h('p', { class: 'muted' }, 'No matching tool yet for this file type. More are coming soon.'),
        ),
      );
    }
    panel.append(h('p', { class: 'muted small' }, 'Your file was only read by this page to detect its type. Nothing was uploaded. Open a tool and drop the file there to work on it.'));
    panel.hidden = false;
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  drop.addEventListener('click', () => input.click());
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  input.addEventListener('change', () => { handle(Array.from(input.files ?? [])); input.value = ''; });
  for (const ev of ['dragenter', 'dragover']) drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('is-over'); });
  for (const ev of ['dragleave', 'drop']) drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('is-over'); });
  drop.addEventListener('drop', (e) => handle(Array.from((e as DragEvent).dataTransfer?.files ?? [])));
  // Dropping anywhere on the home page
  if (document.body.dataset.page === 'home') {
    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('drop', (e) => {
      if (drop.contains(e.target as Node)) return;
      e.preventDefault();
      handle(Array.from(e.dataTransfer?.files ?? []));
    });
  }
}

// ---------- Tool page mount ----------
const toolRoot = document.querySelector<HTMLElement>('[data-tool]');
if (toolRoot) {
  const slug = toolRoot.dataset.tool!;
  const loader = TOOL_LOADERS[slug];
  if (loader) {
    loader()
      .then((mount) => { clear(toolRoot); mount(toolRoot); toolRoot.dataset.ready = 'true'; })
      .catch((e) => { clear(toolRoot); toolRoot.append(h('p', { class: 'status', dataset: { kind: 'error' } }, `Could not load this tool: ${(e as Error).message}`)); });
  }
}

// ---------- Offline support ----------
if (FEATURES.offlineSupport && 'serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => { /* offline support is optional */ });
  });
}
void BRAND;

// ---------- Consent for ad / affiliate placeholders ----------
function applyConsent(choice: ConsentChoice | null) {
  if (choice === 'all' || choice === 'none') document.documentElement.dataset.consent = choice;
  else delete document.documentElement.dataset.consent;
  const banner = document.querySelector<HTMLElement>('[data-consent-banner]');
  if (banner) banner.hidden = !!choice || !FEATURES.requireConsent;
  if (choice === 'all' && MONETIZATION.adsenseClient) {
    const src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(MONETIZATION.adsenseClient)}`;
    if (!document.querySelector(`script[src="${src}"]`)) {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.crossOrigin = 'anonymous';
      document.head.append(s);
    }
  }
}

try {
  const stored = FEATURES.requireConsent ? (localStorage.getItem(MONETIZATION.consentStorageKey) as ConsentChoice | null) : 'all';
  applyConsent(stored === 'all' || stored === 'none' ? stored : null);
} catch {
  applyConsent(FEATURES.requireConsent ? null : 'all');
}

document.querySelectorAll<HTMLButtonElement>('[data-consent-choice]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const choice = btn.dataset.consentChoice as ConsentChoice;
    if (choice !== 'all' && choice !== 'none') return;
    try { localStorage.setItem(MONETIZATION.consentStorageKey, choice); } catch { /* ignore */ }
    applyConsent(choice);
  });
});
