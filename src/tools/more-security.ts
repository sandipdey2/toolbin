import { ioTool, extras } from './factory';
import { h, field, button, outputArea, statusBox } from '../lib/dom';
import { strengthLabel } from '../lib/password';
import { totp, base32Encode, backupCodes, randomHex, nanoid } from '../lib/crypto-extra';

function entropyOf(pw: string) {
  let size = 0;
  if (/[a-z]/.test(pw)) size += 26;
  if (/[A-Z]/.test(pw)) size += 26;
  if (/\d/.test(pw)) size += 10;
  if (/[^A-Za-z0-9]/.test(pw)) size += 33;
  const bits = pw.length && size ? pw.length * Math.log2(size) : 0;
  return { bits, size, label: strengthLabel(bits) };
}

export const passwordStrength = (root: HTMLElement) => {
  const input = h('input', { type: 'password', class: 'input', autocomplete: 'off', placeholder: 'Type a password — it stays in this tab' });
  const bar = h('div', { class: 'strength-bar' }, h('div', { class: 'strength-fill' }));
  const stats = h('div', { class: 'stat-grid' });
  const run = () => {
    const r = entropyOf(input.value);
    const fill = bar.firstElementChild as HTMLElement;
    const pct = Math.max(0, Math.min(100, (r.bits / 100) * 100));
    fill.style.width = pct + '%';
    fill.dataset.level = r.label.toLowerCase().replace(/\s+/g, '-');
    stats.replaceChildren(
      h('div', { class: 'stat' }, h('div', { class: 'stat-value' }, r.label), h('div', { class: 'stat-label' }, 'Strength')),
      h('div', { class: 'stat' }, h('div', { class: 'stat-value' }, r.bits.toFixed(1)), h('div', { class: 'stat-label' }, 'Estimated bits')),
      h('div', { class: 'stat' }, h('div', { class: 'stat-value' }, String(input.value.length)), h('div', { class: 'stat-label' }, 'Length')),
    );
  };
  input.addEventListener('input', run);
  root.append(field('Password', input), bar, stats, h('p', { class: 'muted small' }, 'Estimate based on character classes and length. It is not a substitute for a breach check, and the password never leaves this tab.'));
  run();
};

export const totpGenerator = (root: HTMLElement) => {
  const secret = h('input', { type: 'text', class: 'input', placeholder: 'Base32 secret, or generate one' });
  const out = h('div', { class: 'stat-grid' });
  const st = statusBox();
  let timer: number | undefined;
  const tick = async () => {
    const sec = secret.value.replace(/\s+/g, '');
    if (!sec) { out.replaceChildren(); return; }
    try {
      const r = await totp(sec);
      const code = typeof r === 'object' && r && 'code' in r ? String((r as any).code) : String(r);
      const remain = typeof r === 'object' && r && 'remaining' in r ? Number((r as any).remaining) : 30 - (Math.floor(Date.now() / 1000) % 30);
      out.replaceChildren(
        h('div', { class: 'stat' }, h('div', { class: 'stat-value mono' }, code), h('div', { class: 'stat-label' }, 'Current code')),
        h('div', { class: 'stat' }, h('div', { class: 'stat-value' }, String(remain)), h('div', { class: 'stat-label' }, 'Seconds left')),
      );
      st.set('');
    } catch (e) { st.set((e as Error).message, 'error'); }
  };
  const start = () => { if (timer) clearInterval(timer); tick(); timer = window.setInterval(tick, 1000); };
  secret.addEventListener('input', start);
  root.append(
    field('Shared secret (Base32)', secret),
    h('div', { class: 'btn-row' }, button('Generate a new secret', () => {
      const bytes = crypto.getRandomValues(new Uint8Array(20));
      secret.value = base32Encode(bytes);
      start();
    })),
    out, st.el,
    h('p', { class: 'muted small' }, 'Works like an authenticator app. The secret stays in this tab. Do not use a real account secret on a shared computer.'),
  );
};

export const backupCodesTool = (root: HTMLElement) => {
  const count = h('input', { type: 'number', class: 'input', value: '10', min: '4', max: '30' });
  const out = outputArea({ label: 'Codes', filename: 'backup-codes.txt', rows: 12 });
  const run = () => { out.ta.value = backupCodes(Math.max(4, Math.min(30, +count.value || 10))).join('\n'); };
  root.append(h('div', { class: 'controls' }, field('How many', count)), h('div', { class: 'btn-row' }, button('Generate', run, 'primary')), out.el,
    h('p', { class: 'muted small' }, 'Store these somewhere safe. They are random one-time-style codes, generated locally.'));
  run();
};

export const randomBytesTool = ioTool({
  sample: '16',
  filename: 'random.txt',
  extra: extras([
    { kind: 'select', name: 'fmt', label: 'Format', options: [['hex', 'Hex'], ['b64', 'Base64']], value: 'hex' },
  ]),
  button: 'Generate',
  run: (input, extra) => {
    const n = Math.max(1, Math.min(1024, parseInt(input.trim(), 10) || 16));
    if (extra.fmt === 'b64') {
      const bytes = crypto.getRandomValues(new Uint8Array(n));
      let bin = '';
      bytes.forEach((b) => { bin += String.fromCharCode(b); });
      return btoa(bin);
    }
    return randomHex(n);
  },
});

export const mounts: Record<string, (root: HTMLElement) => void> = {
  'password-strength': passwordStrength,
  'totp-generator': totpGenerator,
  'backup-codes': backupCodesTool,
  'random-bytes': randomBytesTool,
};

void nanoid;
