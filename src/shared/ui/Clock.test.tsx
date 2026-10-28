import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Clock } from './Clock.tsx';

/** Pin the wall clock so the formatted text is deterministic. */
function setNow(hour: number, minute: number, second = 0) {
  vi.setSystemTime(new Date(2026, 0, 15, hour, minute, second, 0));
}

describe('Clock', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders the 12-hour wall clock with AM/PM', () => {
    vi.useFakeTimers();
    setNow(21, 7);

    render(<Clock hourCycle="12" />);

    const clock = screen.getByTestId('clock');
    expect(clock).toHaveTextContent(/9:07\s*PM/);
    expect(clock).toHaveAttribute('role', 'timer');
    // A screen reader must be able to find it without hearing it every minute.
    expect(clock).toHaveAttribute('aria-live', 'off');
  });

  it('drops the day period entirely in 24-hour mode', () => {
    vi.useFakeTimers();
    setNow(21, 7);

    render(<Clock hourCycle="24" />);

    const clock = screen.getByTestId('clock');
    expect(clock).toHaveTextContent('21:07');
    expect(clock).not.toHaveTextContent(/AM|PM/);
  });

  it('flips on the wall-clock minute, not one minute after mount', () => {
    vi.useFakeTimers();
    setNow(21, 7, 30);

    render(<Clock hourCycle="24" />);
    expect(screen.getByTestId('clock')).toHaveTextContent('21:07');

    // 30s to the next minute boundary, so 30s is enough for the first refresh.
    act(() => {
      vi.advanceTimersByTime(30_000);
    });
    expect(screen.getByTestId('clock')).toHaveTextContent('21:08');

    // ...and it keeps ticking once per minute from there.
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(screen.getByTestId('clock')).toHaveTextContent('21:09');
  });

  it('re-reads the clock when the app returns to the foreground', () => {
    vi.useFakeTimers();
    setNow(21, 7);

    let hidden = true;
    const hiddenSpy = vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);

    render(<Clock hourCycle="24" />);
    expect(screen.getByTestId('clock')).toHaveTextContent('21:07');

    // A device that slept for 40 minutes: no timer fires, but the wall clock
    // moved on. Becoming visible must correct the display immediately.
    vi.setSystemTime(new Date(2026, 0, 15, 21, 47, 0, 0));
    hidden = false;
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(screen.getByTestId('clock')).toHaveTextContent('21:47');
    hiddenSpy.mockRestore();
  });

  it('is inert: not a tab stop and no pointer interaction', () => {
    vi.useFakeTimers();
    setNow(21, 7);

    render(<Clock hourCycle="24" testId="inert-clock" />);

    const clock = screen.getByTestId('inert-clock');
    expect(clock).not.toHaveAttribute('tabindex');
    expect(clock.className).toContain('pointer-events-none');
    expect(clock.className).toContain('select-none');
    // Focusable elements are buttons/inputs; this must never be one.
    expect(clock).not.toHaveRole('button');
  });
});
