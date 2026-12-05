import { type RGB, type HSL, rgbToHsl, hslToRgb, rgbToHex, parseColor } from './color';

export function harmony(base: RGB): Record<string, string> {
  const { h, s, l } = rgbToHsl(base);
  const hex = (hh: number) => rgbToHex(hslToRgb({ h: (hh + 360) % 360, s, l }));
  return {
    base: rgbToHex(base),
    complementary: hex(h + 180),
    analogous1: hex(h - 30),
    analogous2: hex(h + 30),
    triadic1: hex(h + 120),
    triadic2: hex(h + 240),
    split1: hex(h + 150),
    split2: hex(h + 210),
    tetradic1: hex(h + 90),
    tetradic2: hex(h + 180),
    tetradic3: hex(h + 270),
  };
}

export function tintsAndShades(base: RGB, steps = 5): { tints: string[]; shades: string[] } {
  const { h, s, l } = rgbToHsl(base);
  const tints: string[] = [];
  const shades: string[] = [];
  for (let i = 1; i <= steps; i++) {
    const t = l + ((100 - l) * i) / (steps + 1);
    const sh = l * (1 - i / (steps + 1));
    tints.push(rgbToHex(hslToRgb({ h, s, l: t })));
    shades.push(rgbToHex(hslToRgb({ h, s, l: sh })));
  }
  return { tints, shades };
}

export function simulateColorBlind(rgb: RGB, type: 'protanopia' | 'deuteranopia' | 'tritanopia'): RGB {
  // Simple Brettel-like linear approximations.
  const r = rgb.r / 255, g = rgb.g / 255, b = rgb.b / 255;
  let nr = r, ng = g, nb = b;
  if (type === 'protanopia') { nr = 0.567 * r + 0.433 * g; ng = 0.558 * r + 0.442 * g; nb = 0.242 * g + 0.758 * b; }
  else if (type === 'deuteranopia') { nr = 0.625 * r + 0.375 * g; ng = 0.7 * r + 0.3 * g; nb = 0.3 * g + 0.7 * b; }
  else { nr = 0.95 * r + 0.05 * g; ng = 0.433 * g + 0.567 * b; nb = 0.475 * g + 0.525 * b; }
  return { r: clamp(nr * 255), g: clamp(ng * 255), b: clamp(nb * 255) };
}
const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));

export function typographyScale(base = 16, ratio = 1.25, steps = 8): { name: string; px: number; rem: number }[] {
  const names = ['xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl'];
  const out = [];
  for (let i = 0; i < steps; i++) {
    const px = Math.round(base * Math.pow(ratio, i - 2) * 100) / 100;
    out.push({ name: names[i] ?? `step-${i}`, px, rem: Math.round((px / 16) * 1000) / 1000 });
  }
  return out;
}

export { parseColor };
