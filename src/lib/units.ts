/** Unit conversion, aspect ratio, percentage maths (pure, unit-tested). */

export interface UnitDef { id: string; name: string; factor: number }
export interface UnitGroup {
  id: string;
  name: string;
  units: UnitDef[];
  toBase?: (v: number, unit: string) => number;
  fromBase?: (v: number, unit: string) => number;
}

const u = (id: string, name: string, factor: number): UnitDef => ({ id, name, factor });

export const UNIT_GROUPS: UnitGroup[] = [
  { id: 'length', name: 'Length', units: [u('mm', 'Millimeters', 0.001), u('cm', 'Centimeters', 0.01), u('m', 'Meters', 1), u('km', 'Kilometers', 1000), u('in', 'Inches', 0.0254), u('ft', 'Feet', 0.3048), u('yd', 'Yards', 0.9144), u('mi', 'Miles', 1609.344), u('nmi', 'Nautical miles', 1852)] },
  { id: 'mass', name: 'Weight / Mass', units: [u('mg', 'Milligrams', 1e-6), u('g', 'Grams', 0.001), u('kg', 'Kilograms', 1), u('t', 'Metric tons', 1000), u('oz', 'Ounces', 0.028349523125), u('lb', 'Pounds', 0.45359237), u('st', 'Stones', 6.35029318)] },
  {
    id: 'temperature', name: 'Temperature',
    units: [u('c', 'Celsius', 1), u('f', 'Fahrenheit', 1), u('k', 'Kelvin', 1)],
    toBase: (v, x) => (x === 'c' ? v : x === 'f' ? ((v - 32) * 5) / 9 : v - 273.15),
    fromBase: (v, x) => (x === 'c' ? v : x === 'f' ? (v * 9) / 5 + 32 : v + 273.15),
  },
  { id: 'data', name: 'Digital storage', units: [u('b', 'Bits', 0.125), u('B', 'Bytes', 1), u('KB', 'Kilobytes (1000)', 1e3), u('MB', 'Megabytes (1000)', 1e6), u('GB', 'Gigabytes (1000)', 1e9), u('TB', 'Terabytes (1000)', 1e12), u('KiB', 'Kibibytes (1024)', 1024), u('MiB', 'Mebibytes (1024)', 1024 ** 2), u('GiB', 'Gibibytes (1024)', 1024 ** 3), u('TiB', 'Tebibytes (1024)', 1024 ** 4)] },
  { id: 'area', name: 'Area', units: [u('cm2', 'Square centimeters', 1e-4), u('m2', 'Square meters', 1), u('km2', 'Square kilometers', 1e6), u('ha', 'Hectares', 1e4), u('ft2', 'Square feet', 0.09290304), u('ac', 'Acres', 4046.8564224), u('mi2', 'Square miles', 2589988.110336)] },
  { id: 'volume', name: 'Volume', units: [u('ml', 'Milliliters', 0.001), u('l', 'Liters', 1), u('m3', 'Cubic meters', 1000), u('tsp', 'Teaspoons (US)', 0.00492892159375), u('tbsp', 'Tablespoons (US)', 0.01478676478125), u('cup', 'Cups (US)', 0.2365882365), u('floz', 'Fluid ounces (US)', 0.0295735295625), u('pt', 'Pints (US)', 0.473176473), u('gal', 'Gallons (US)', 3.785411784), u('galuk', 'Gallons (UK)', 4.54609)] },
  { id: 'speed', name: 'Speed', units: [u('mps', 'Meters/second', 1), u('kmh', 'Kilometers/hour', 1 / 3.6), u('mph', 'Miles/hour', 0.44704), u('kn', 'Knots', 0.514444), u('fts', 'Feet/second', 0.3048)] },
  { id: 'time', name: 'Time', units: [u('ms', 'Milliseconds', 0.001), u('s', 'Seconds', 1), u('min', 'Minutes', 60), u('h', 'Hours', 3600), u('d', 'Days', 86400), u('wk', 'Weeks', 604800), u('yr', 'Years (365.25 d)', 31557600)] },
];

export function convertUnit(group: UnitGroup, value: number, from: string, to: string): number {
  const f = group.units.find((x) => x.id === from)!;
  const t = group.units.find((x) => x.id === to)!;
  const base = group.toBase ? group.toBase(value, from) : value * f.factor;
  return group.fromBase ? group.fromBase(base, to) : base / t.factor;
}

export function gcd(a: number, b: number): number {
  a = Math.abs(a); b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Simplify w:h. Handles decimals by scaling to integers (up to 3 decimals). */
export function simplifyRatio(w: number, h: number): [number, number] | null {
  if (!(w > 0) || !(h > 0)) return null;
  const scale = 1000;
  let a = Math.round(w * scale);
  let b = Math.round(h * scale);
  const g = gcd(a, b) || 1;
  a /= g; b /= g;
  // try common ratios with tolerance to avoid ugly numbers like 683:384
  const common: [number, number][] = [[1, 1], [4, 3], [3, 2], [16, 9], [16, 10], [21, 9], [5, 4], [2, 1], [3, 1], [9, 16], [3, 4], [2, 3]];
  const r = w / h;
  for (const [cw, ch] of common) if (Math.abs(r - cw / ch) / (cw / ch) < 0.005) return [cw, ch];
  return [a, b];
}

export const COMMON_RATIOS: [string, number, number][] = [
  ['1:1', 1, 1], ['4:3', 4, 3], ['3:2', 3, 2], ['16:9', 16, 9], ['16:10', 16, 10], ['21:9', 21, 9], ['2:3', 2, 3], ['9:16', 9, 16], ['3:4', 3, 4],
];

export function percentOf(p: number, x: number) { return (p / 100) * x; }
export function whatPercent(x: number, y: number) { return y === 0 ? NaN : (x / y) * 100; }
export function percentChange(from: number, to: number) { return from === 0 ? NaN : ((to - from) / Math.abs(from)) * 100; }
