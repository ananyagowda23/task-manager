import type { Weekday } from '../types/routines';

export const USER_TIMEZONE = 'Asia/Kolkata';

const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: USER_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const shortLabelFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: USER_TIMEZONE,
  weekday: 'short',
});

const prettyDateFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: USER_TIMEZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: USER_TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** Returns YYYY-MM-DD in Asia/Kolkata timezone. */
export function getTodayIST(): string {
  return dateFormatter.format(new Date());
}

/** Shifts a YYYY-MM-DD string by delta days cleanly in UTC calendar math. */
export function addDays(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

/** Returns weekday 0 (Sun) .. 6 (Sat) for a YYYY-MM-DD calendar date. */
export function getWeekdayForDate(dateStr: string): Weekday {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCDay() as Weekday;
}

export function getShortWeekdayLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return shortLabelFormatter.format(dt);
}

export function formatPrettyDateIST(dateStr: string): string {
  if (dateStr === getTodayIST()) return 'Today';
  if (dateStr === addDays(getTodayIST(), -1)) return 'Yesterday';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return prettyDateFormatter.format(dt);
}

/** Converts HH:MM (24h) to cozy "9:30 pm" format. */
export function formatTime12h(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(':').map(Number);
  const h = Number.isFinite(hRaw) ? hRaw : 0;
  const m = Number.isFinite(mRaw) ? mRaw : 0;
  const suffix = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function getCurrentHHMMIST(): string {
  return timeFormatter.format(new Date());
}

export function getCurrentMinutesIST(): number {
  return timeToMinutes(getCurrentHHMMIST());
}

export function isScheduledOnDay(repeatDays: Weekday[], weekday: Weekday): boolean {
  if (repeatDays.length === 0 || repeatDays.length === 7) return true;
  return repeatDays.includes(weekday);
}

export function formatRepeatLabel(repeatDays: Weekday[]): string {
  if (repeatDays.length === 0 || repeatDays.length === 7) return 'Daily';
  const map = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const sorted = [...repeatDays].sort((a, b) => a - b);
  return sorted.map((d) => map[d]).join(', ');
}

export function getLastNDaysIST(count: number): { dateStr: string; label: string; isToday: boolean }[] {
  const today = getTodayIST();
  const days: { dateStr: string; label: string; isToday: boolean }[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const dateStr = addDays(today, -i);
    days.push({
      dateStr,
      label: i === 0 ? 'Today' : getShortWeekdayLabel(dateStr),
      isToday: i === 0,
    });
  }
  return days;
}
