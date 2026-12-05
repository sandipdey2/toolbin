export function daysBetween(a: Date, b: Date): number {
  const ms = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  return Math.round(ms / 86400000);
}

export function addToDate(d: Date, parts: { years?: number; months?: number; days?: number }): Date {
  const out = new Date(d.getTime());
  if (parts.years) out.setFullYear(out.getFullYear() + parts.years);
  if (parts.months) out.setMonth(out.getMonth() + parts.months);
  if (parts.days) out.setDate(out.getDate() + parts.days);
  return out;
}

export function ageOn(birth: Date, on: Date) {
  let years = on.getFullYear() - birth.getFullYear();
  let months = on.getMonth() - birth.getMonth();
  let days = on.getDate() - birth.getDate();
  if (days < 0) {
    months -= 1;
    const prev = new Date(on.getFullYear(), on.getMonth(), 0).getDate();
    days += prev;
  }
  if (months < 0) { years -= 1; months += 12; }
  const totalDays = daysBetween(birth, on);
  return { years, months, days, totalDays };
}

export function isoWeek(d: Date): { week: number; year: number } {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return { week, year: date.getUTCFullYear() };
}

export const TZ_LIST = [
  'UTC', 'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Europe/Madrid', 'Europe/Moscow',
  'Asia/Dubai', 'Asia/Kolkata', 'Asia/Singapore', 'Asia/Shanghai', 'Asia/Tokyo', 'Asia/Seoul',
  'Australia/Sydney', 'Pacific/Auckland',
  'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Sao_Paulo',
  'Africa/Cairo', 'Africa/Johannesburg',
];

export function formatInZone(d: Date, zone: string) {
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: zone, dateStyle: 'full', timeStyle: 'long' });
  return fmt.format(d);
}
