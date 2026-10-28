import React from 'react';
import type { ClockHourCycle } from '../../domain/types.ts';
import { formatClock } from '../../domain/clock.ts';
import { useMinuteTick } from '../hooks/useMinuteTick.ts';

export interface ClockProps {
  /** Hour cycle picked in Settings → Appearance → Clock Format. */
  hourCycle: ClockHourCycle;
  /** Typography and colour for the digits; the caller owns size and emphasis. */
  className?: string;
  /** Smaller, dimmer style for AM/PM. Never rendered in 24-hour mode. */
  dayPeriodClassName?: string;
  testId?: string;
}

/**
 * Wall clock for passive chrome: the content footer and the player controls
 * overlay (ADR 039).
 *
 * Inert by design — it is never registered with the spatial-navigation engine,
 * takes no pointer events, and is not a tab stop. `role="timer"` with
 * `aria-live="off"` lets a screen reader find the current time on demand
 * without announcing it once per minute while a programme plays.
 *
 * Width stability: the digits live in a fixed `5ch` box with tabular figures
 * and the day period in its own `3ch` box, so `9:05 PM → 9:06 PM → 10:07 PM`
 * and the AM↔PM swap never reflow the attribution credit next to it.
 */
export const Clock: React.FC<ClockProps> = ({
  hourCycle,
  className = '',
  dayPeriodClassName = '',
  testId = 'clock',
}) => {
  const now = useMinuteTick();
  const { time, dayPeriod } = formatClock(now, hourCycle);

  return (
    <span
      data-testid={testId}
      role="timer"
      aria-live="off"
      aria-atomic="true"
      className={`
        inline-flex items-baseline justify-end gap-1.5 whitespace-nowrap
        select-none pointer-events-none tabular-nums
        ${className}
      `}
    >
      <span className="inline-block min-w-[5ch] text-right">{time}</span>
      {dayPeriod ? (
        <span className={`inline-block min-w-[3ch] ${dayPeriodClassName}`}>{dayPeriod}</span>
      ) : null}
    </span>
  );
};
