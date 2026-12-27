export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(dateKey: string, delta: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + delta);
  return toDateKey(d);
}

export function getMondayOfWeek(dateKey: string): string {
  const d = parseDateKey(dateKey);
  const day = d.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return toDateKey(d);
}

export function getWeekDates(referenceDateKey: string): string[] {
  const monday = getMondayOfWeek(referenceDateKey);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export function getIsoWeekId(referenceDateKey: string): string {
  const d = parseDateKey(referenceDateKey);
  const target = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `W-${target.getUTCFullYear()}-${pad2(weekNo)}`;
}

export function getMonthKey(dateKey: string): string {
  return dateKey.slice(0, 7);
}

export function getMonthReviewId(monthKey: string): string {
  return `M-${monthKey}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1, 12, 0, 0, 0);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

export function getMonthDates(monthKey: string): string[] {
  const [y, m] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  return Array.from({ length: daysInMonth }, (_, i) => `${y}-${pad2(m)}-${pad2(i + 1)}`);
}

/**
 * Leading empty slots (0..6) before day 1 of the month, with Monday = 0.
 */
export function getMonthLeadingOffset(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  const firstDay = new Date(y, m - 1, 1).getDay(); // 0=Sun..6=Sat
  return firstDay === 0 ? 6 : firstDay - 1;
}

const WEEKDAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export function getShortWeekday(dateKey: string): string {
  return WEEKDAY_SHORT[parseDateKey(dateKey).getDay()];
}

export function formatLongDateEs(dateKey: string): string {
  const d = parseDateKey(dateKey);
  const formatted = new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(d);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatShortDateEs(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
  }).format(d);
}

export function formatMonthTitleEs(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1, 12, 0, 0, 0);
  const formatted = new Intl.DateTimeFormat('es-ES', {
    month: 'long',
    year: 'numeric',
  }).format(d);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatWeekRangeEs(weekDates: string[]): string {
  if (weekDates.length === 0) return '';
  const start = formatShortDateEs(weekDates[0]);
  const end = formatShortDateEs(weekDates[weekDates.length - 1]);
  return `${start} – ${end}`;
}

export function formatTimestampEs(iso?: string): string {
  if (!iso) return 'Nunca';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Nunca';
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}
