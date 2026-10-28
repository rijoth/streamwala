import { describe, expect, it } from 'vitest';
import { formatClock } from './clock.ts';

/** Local wall clock at a fixed minute, so the spec is timezone independent. */
const at = (hour: number, minute: number): Date => new Date(2026, 0, 15, hour, minute, 0, 0);

describe('formatClock', () => {
  it('renders 12-hour time with a separate day period', () => {
    expect(formatClock(at(9, 5), '12', 'en-US')).toEqual({ time: '9:05', dayPeriod: 'AM' });
    expect(formatClock(at(21, 7), '12', 'en-US')).toEqual({ time: '9:07', dayPeriod: 'PM' });
  });

  it('maps midnight and noon to 12 in 12-hour mode', () => {
    expect(formatClock(at(0, 5), '12', 'en-US')).toEqual({ time: '12:05', dayPeriod: 'AM' });
    expect(formatClock(at(12, 5), '12', 'en-US')).toEqual({ time: '12:05', dayPeriod: 'PM' });
  });

  it('renders 24-hour time with a zero-padded hour and no day period', () => {
    expect(formatClock(at(9, 5), '24', 'en-US')).toEqual({ time: '09:05', dayPeriod: null });
    expect(formatClock(at(23, 59), '24', 'en-US')).toEqual({ time: '23:59', dayPeriod: null });
    expect(formatClock(at(0, 5), '24', 'en-US')).toEqual({ time: '00:05', dayPeriod: null });
  });

  it('keeps the digits independent of the locale, only the wording changes', () => {
    // A locale whose day period is not AM/PM must still produce the same split.
    const { time, dayPeriod } = formatClock(at(21, 7), '12', 'de-DE');
    expect(time).toBe('9:07');
    expect(dayPeriod).toBeTruthy();
  });
});
