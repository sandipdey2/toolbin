import { bytesToBase64, base64ToBytes } from './encoding';

export async function hmacHex(message: string, secret: string, algo: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512' = 'SHA-256'): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: algo }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function aesEncrypt(plaintext: string, password: string): Promise<string> {
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await derive(password, salt);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plaintext)));
  const packed = new Uint8Array(salt.length + iv.length + ct.length);
  packed.set(salt, 0); packed.set(iv, 16); packed.set(ct, 28);
  return bytesToBase64(packed);
}

export async function aesDecrypt(payload: string, password: string): Promise<string> {
  const packed = base64ToBytes(payload.trim());
  if (packed.length < 29) throw new Error('That does not look like a Toolbin AES payload.');
  const salt = packed.slice(0, 16);
  const iv = packed.slice(16, 28);
  const ct = packed.slice(28);
  const key = await derive(password, salt);
  try {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
    return new TextDecoder().decode(pt);
  } catch {
    throw new Error('Could not decrypt. Check the password and that you pasted the full payload.');
  }
}

async function derive(password: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt as BufferSource, iterations: 100000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

/** RFC 6238 TOTP (SHA-1, 30s, 6 digits) as used by most authenticator apps. */
export async function totp(secretBase32: string, at = Date.now(), step = 30, digits = 6): Promise<{ code: string; remaining: number }> {
  const key = base32Decode(secretBase32);
  const counter = Math.floor(at / 1000 / step);
  const remaining = step - (Math.floor(at / 1000) % step);
  const buf = new ArrayBuffer(8);
  new DataView(buf).setUint32(4, counter);
  const cryptoKey = await crypto.subtle.importKey('raw', key as BufferSource, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, buf));
  const offset = sig[sig.length - 1] & 0xf;
  const bin = ((sig[offset] & 0x7f) << 24) | (sig[offset + 1] << 16) | (sig[offset + 2] << 8) | sig[offset + 3];
  const code = (bin % 10 ** digits).toString().padStart(digits, '0');
  return { code, remaining };
}

export function base32Decode(input: string): Uint8Array {
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const s = input.toUpperCase().replace(/=+$/g, '').replace(/[\s-]/g, '');
  let bits = 0, value = 0;
  const out: number[] = [];
  for (const ch of s) {
    const idx = abc.indexOf(ch);
    if (idx < 0) throw new Error(`Invalid Base32 character "${ch}".`);
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      out.push((value >>> bits) & 0xff);
    }
  }
  return new Uint8Array(out);
}

export function base32Encode(bytes: Uint8Array): string {
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = 0, value = 0, out = '';
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      out += abc[(value >>> bits) & 31];
    }
  }
  if (bits) out += abc[(value << (5 - bits)) & 31];
  return out;
}

export function nanoid(length = 21, alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-'): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let id = '';
  for (let i = 0; i < length; i++) id += alphabet[bytes[i] % alphabet.length];
  return id;
}

export function randomHex(bytes = 16): string {
  return [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function backupCodes(count = 10, groups = 2, groupLen = 4): string[] {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: count }, () => {
    const parts: string[] = [];
    for (let g = 0; g < groups; g++) {
      const bytes = crypto.getRandomValues(new Uint8Array(groupLen));
      parts.push([...bytes].map((b) => alphabet[b % alphabet.length]).join(''));
    }
    return parts.join('-');
  });
}

export function crc32(data: string | Uint8Array): string {
  const buf = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  const table = crcTable();
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return ((c ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
}

let _crc: Uint32Array | null = null;
function crcTable() {
  if (_crc) return _crc;
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  _crc = t;
  return t;
}
