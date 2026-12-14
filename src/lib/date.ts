export function toISODate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function getTodayISO(offsetDays = 0): string {
  const now = new Date();
  now.setDate(now.getDate() + offsetDays);
  return toISODate(now);
}

export function getDayOfWeek(iso: string): number {
  return parseISODate(iso).getDay(); // 0=Sun..6=Sat
}

export function isWeekend(iso: string): boolean {
  const dow = getDayOfWeek(iso);
  return dow === 0 || dow === 6;
}

export function formatShortDate(iso: string, lang: 'en' | 'tl' = 'en'): string {
  const d = parseISODate(iso);
  const daysEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const daysTl = ['Lin', 'Lun', 'Mar', 'Miy', 'Huw', 'Biy', 'Sab'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dayName = lang === 'tl' ? daysTl[d.getDay()] : daysEn[d.getDay()];
  return `${dayName}, ${months[d.getMonth()]} ${d.getDate()}`;
}

export function formatWeekday(iso: string, lang: 'en' | 'tl' = 'en'): string {
  const d = parseISODate(iso);
  const daysEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const daysTl = ['Linggo', 'Lunes', 'Martes', 'Miyerkules', 'Huwebes', 'Biyernes', 'Sabado'];
  return lang === 'tl' ? daysTl[d.getDay()] : daysEn[d.getDay()];
}

export function diffDays(aISO: string, bISO: string): number {
  const a = parseISODate(aISO).getTime();
  const b = parseISODate(bISO).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function isValidISODate(str: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}
