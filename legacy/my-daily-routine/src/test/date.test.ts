import { describe, expect, it } from 'vitest';
import { addDaysISO, combineDateTime, durationLabel, formatTime, isValidDate, localDate, minutes, overlaps, parseDateOnly, rangeForWeek } from '../lib/date';

describe('date utilities', () => {
  it('parses date-only values in the local timezone', () => {
    const parsed = parseDateOnly('2026-11-28');
    expect(localDate(parsed)).toBe('2026-11-28');
    expect(parsed.getHours()).toBe(0);
  });

  it('formats 12-hour and 24-hour times', () => {
    expect(formatTime('09:05', '24h')).toBe('09:05');
    expect(formatTime('09:05', '12h')).toBe('9:05 AM');
    expect(formatTime('17:30', '12h')).toBe('5:30 PM');
    expect(formatTime('00:00', '12h')).toBe('12:00 AM');
  });

  it('combines a date and time into a local Date', () => {
    const value = combineDateTime('2026-11-28', '14:30');
    expect(value).not.toBeNull();
    expect(value!.getHours()).toBe(14);
    expect(value!.getMinutes()).toBe(30);
  });

  it('detects overlapping activities but allows back-to-back slots', () => {
    expect(overlaps({ start_time: '09:00', end_time: '10:00' }, { start_time: '09:30', end_time: '10:30' })).toBe(true);
    expect(overlaps({ start_time: '09:00', end_time: '10:00' }, { start_time: '10:00', end_time: '11:00' })).toBe(false);
    expect(minutes('01:30')).toBe(90);
    expect(durationLabel('09:00', '10:30')).toBe('1h 30m');
  });

  it('adds days across month boundaries', () => {
    expect(addDaysISO('2026-11-30', 1)).toBe('2026-12-01');
    expect(isValidDate('2026-02-30')).toBe(false);
    expect(isValidDate('2026-02-28')).toBe(true);
  });

  it('respects week start preference', () => {
    const anchor = new Date(2026, 10, 28);
    const monday = rangeForWeek(anchor, 'monday');
    const sunday = rangeForWeek(anchor, 'sunday');
    expect(monday[0].getDay()).toBe(1);
    expect(sunday[0].getDay()).toBe(0);
    expect(monday).toHaveLength(7);
  });
});
