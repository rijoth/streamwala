import React from 'react';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ContentFooter } from './ContentFooter.tsx';

function setNow(hour: number, minute: number) {
  vi.setSystemTime(new Date(2026, 0, 15, hour, minute, 0, 0));
}

describe('ContentFooter', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps the clock and the credit on the legend row', () => {
    vi.useFakeTimers();
    setNow(21, 7);

    render(<ContentFooter showRemoteHints clockHourCycle="12" />);

    const footer = screen.getByTestId('content-footer');
    expect(footer).toContainElement(screen.getByTestId('remote-hint-bar'));
    expect(footer).toContainElement(screen.getByTestId('clock'));
    expect(footer).toContainElement(screen.getByTestId('app-copyright-footer'));
    expect(screen.getByTestId('clock')).toHaveTextContent(/9:07\s*PM/);
  });

  it('keeps the clock when the legend is disabled, and right-aligns the row', () => {
    vi.useFakeTimers();
    setNow(21, 7);

    render(<ContentFooter showRemoteHints={false} clockHourCycle="24" />);

    expect(screen.queryByTestId('remote-hint-bar')).not.toBeInTheDocument();
    const footer = screen.getByTestId('content-footer');
    expect(footer.className).toContain('justify-end');
    expect(footer).toContainElement(screen.getByTestId('clock'));
    expect(screen.getByTestId('clock')).toHaveTextContent('21:07');
    expect(footer).toContainElement(screen.getByTestId('app-copyright-footer'));
  });

  it('gives the clock its own D-pad-free box so it never becomes a focus stop', () => {
    vi.useFakeTimers();
    setNow(9, 5);

    render(<ContentFooter showRemoteHints clockHourCycle="12" />);

    const clock = screen.getByTestId('clock');
    expect(clock).not.toHaveAttribute('tabindex');
    expect(clock.closest('button')).toBeNull();
    expect(clock.closest('a')).toBeNull();
    // Fixed boxes stop the ticking minute reflowing the credit.
    expect(clock.querySelector('.min-w-\\[5ch\\]')).not.toBeNull();
  });
});
