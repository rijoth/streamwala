import type { ClockHourCycle } from './types.ts';

/** The wall-clock pieces the UI renders, split so each keeps a fixed width. */
export interface ClockTime {
  /**
   * Hour and minute only, e.g. `21:07` in 24-hour mode and `9:07` in 12-hour
   * mode. The day period is returned separately so it can live in its own box.
   */
  time: string;
  /** `AM` / `PM` (or the locale equivalent) in 12-hour mode, `null` otherwise. */
  dayPeriod: string | null;
}

/**
 * Formats the wall clock for the footer and player-overlay clocks.
 *
 * Pure, and deliberately built on `formatToParts` rather than
 * `toLocaleTimeString`: several locales emit a narrow no-break space between
 * the minute and the day period, which would silently widen the clock once per
 * minute as the period toggles. Splitting the parts keeps the time in one
 * fixed-width box and the period in another.
 *
 * `hourCycle` is explicit, so the format never depends on the device locale —
 * only the digits, separator and day-period wording do.
 */
export function formatClock(
  now: Date,
  hourCycle: ClockHourCycle,
  locale?: string
): ClockTime {
  const is12Hour = hourCycle === '12';
  const parts = new Intl.DateTimeFormat(locale, {
    hour: is12Hour ? 'numeric' : '2-digit',
    minute: '2-digit',
    hourCycle: is12Hour ? 'h12' : 'h23',
  }).formatToParts(now);

  const part = (type: Intl.DateTimeFormatPartTypes): string | null =>
    parts.find((entry) => entry.type === type)?.value ?? null;

  return {
    time: `${part('hour') ?? '--'}:${part('minute') ?? '--'}`,
    dayPeriod: is12Hour ? part('dayPeriod') : null,
  };
}
