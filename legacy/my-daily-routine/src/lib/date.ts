import {
  addDays,
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import type { DateOnly, TimeFormat, TimeOnly, WeekStart } from '../types';

export const pad = (n: number) => String(n).padStart(2, '0');

export function localDate(date: Date = new Date()): DateOnly {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function localTime(date: Date = new Date()): TimeOnly {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function localDateTime(date: Date = new Date()): string {
  return `${localDate(date)}T${localTime(date)}`;
}

/** Parse a date-only value as a LOCAL calendar date (never UTC). */
export function parseDateOnly(value: DateOnly): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function combineDateTime(date: DateOnly | null, time: TimeOnly | null): Date | null {
  if (!date || !time) return null;
  const d = parseDateOnly(date);
  const [h, m] = time.split(':').map(Number);
  d.setHours(h ?? 0, m ?? 0, 0, 0);
  return d;
}

export function formatTime(time: TimeOnly, format12: TimeFormat = '24h'): string {
  const [h, m] = time.split(':').map(Number);
  if (format12 === '24h') return `${pad(h ?? 0)}:${pad(m ?? 0)}`;
  const suffix = (h ?? 0) >= 12 ? 'PM' : 'AM';
  const hour = (h ?? 0) % 12 || 12;
  return `${hour}:${pad(m ?? 0)} ${suffix}`;
}

export function formatClock(date: Date, timeFormat: TimeFormat = '24h'): string {
  return formatTime(localTime(date), timeFormat);
}

export function formatLongDate(date: Date): string {
  return format(date, 'EEEE, MMMM d, yyyy');
}

export function formatShortDate(date: DateOnly | Date): string {
  const d = typeof date === 'string' ? parseDateOnly(date) : date;
  return format(d, 'MMM d, yyyy');
}

export function formatRelative(dateValue: string): string {
  const d = parseISO(dateValue);
  const diff = differenceInCalendarDays(d, new Date());
  if (diff === 0) return `Today, ${formatTime(localTime(d))}`;
  if (diff === -1) return `Yesterday, ${formatTime(localTime(d))}`;
  if (diff === 1) return `Tomorrow, ${formatTime(localTime(d))}`;
  return format(d, 'MMM d, yyyy');
}

export function addDaysISO(value: DateOnly, days: number): DateOnly {
  return localDate(addDays(parseDateOnly(value), days));
}

export function rangeForWeek(anchor: Date, weekStart: WeekStart): Date[] {
  const start = startOfWeek(anchor, { weekStartsOn: weekStart === 'monday' ? 1 : 0 });
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function rangeForMonth(anchor: Date, weekStart: WeekStart = 'monday'): Date[] {
  const weekStartsOn = weekStart === 'monday' ? 1 : 0;
  const start = startOfWeek(startOfMonth(anchor), { weekStartsOn });
  const end = endOfWeek(endOfMonth(anchor), { weekStartsOn });
  const days: Date[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
  return days;
}

export function getWeekNumber(date: Date): number {
  const firstThursday = new Date(date.getFullYear(), 0, 4);
  return Math.ceil(((date.getTime() - firstThursday.getTime()) / 86400000 + firstThursday.getDay() + 1) / 7);
}

export function minutes(time: TimeOnly): number {
  const [h, m] = time.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

export function overlaps(a: { start_time: TimeOnly; end_time: TimeOnly }, b: { start_time: TimeOnly; end_time: TimeOnly }): boolean {
  return minutes(a.start_time) < minutes(b.end_time) && minutes(b.start_time) < minutes(a.end_time);
}

export function durationLabel(start: TimeOnly, end: TimeOnly): string {
  const mins = minutes(end) - minutes(start);
  if (mins <= 0) return '0m';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return [h ? `${h}h` : '', m ? `${m}m` : ''].filter(Boolean).join(' ');
}

export function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = parseDateOnly(value);
  return localDate(d) === value;
}
