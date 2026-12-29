export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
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

export function addMonths(year: number, monthIndex: number, delta: number): { year: number; monthIndex: number } {
  const d = new Date(year, monthIndex + delta, 1);
  return { year: d.getFullYear(), monthIndex: d.getMonth() };
}

export function getDayOfYear(date: Date): { day: number; totalDays: number } {
  const year = date.getFullYear();
  const start = new Date(year, 0, 1);
  const current = new Date(year, date.getMonth(), date.getDate());
  const day = Math.round((current.getTime() - start.getTime()) / 86400000) + 1;
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  return { day, totalDays: isLeap ? 366 : 365 };
}

export function getGreeting(date: Date): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatClock(date: Date, timeFormat: '12h' | '24h'): string {
  if (timeFormat === '24h') {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
  const h = date.getHours();
  const m = String(date.getMinutes()).padStart(2, '0');
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${m} ${suffix}`;
}

export function formatTimeStr(hhmm: string, timeFormat: '12h' | '24h'): string {
  if (!hhmm) return '';
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  if (timeFormat === '24h') {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return m === 0 ? `${h12} ${suffix}` : `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatFullDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(iso: string): string {
  const d = parseISODate(iso);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatTimestamp(isoTimestamp: string, timeFormat: '12h' | '24h'): string {
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return '';
  const datePart = d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `${datePart}, ${formatClock(d, timeFormat)}`;
}

export function getLastNDays(anchorIso: string, n: number): string[] {
  const days: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    days.push(addDays(anchorIso, -i));
  }
  return days;
}

export function getWeekDays(anchorIso: string, weekStartsOn: 'sunday' | 'monday'): string[] {
  const d = parseISODate(anchorIso);
  const dow = d.getDay(); // 0=Sun..6=Sat
  const offset = weekStartsOn === 'monday' ? (dow === 0 ? -6 : 1 - dow) : -dow;
  const start = addDays(anchorIso, offset);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function getCalendarGridDays(
  year: number,
  monthIndex: number,
  weekStartsOn: 'sunday' | 'monday'
): { iso: string; inMonth: boolean; dayNumber: number }[] {
  const firstDay = new Date(year, monthIndex, 1);
  const firstDow = firstDay.getDay();
  const lead = weekStartsOn === 'monday' ? (firstDow === 0 ? 6 : firstDow - 1) : firstDow;
  const gridStart = new Date(year, monthIndex, 1 - lead);
  const cells: { iso: string; inMonth: boolean; dayNumber: number }[] = [];
  for (let i = 0; i < 42; i++) {
    const cur = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    cells.push({
      iso: toISODate(cur),
      inMonth: cur.getMonth() === monthIndex,
      dayNumber: cur.getDate(),
    });
  }
  return cells;
}

export function calculateHabitStreak(completedDates: string[], todayIso: string): number {
  if (completedDates.length === 0) return 0;
  const set = new Set(completedDates);
  let cursor = set.has(todayIso) ? todayIso : addDays(todayIso, -1);
  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export const MONTH_SHORT_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];
