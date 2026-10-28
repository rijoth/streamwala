import React from 'react';
import type { ClockHourCycle } from '../../domain/types.ts';
import { Clock } from './Clock.tsx';
import { CopyrightFooter } from './CopyrightFooter.tsx';
import { RemoteHintBar } from './RemoteHintBar.tsx';

export interface ContentFooterProps {
  /** Whether the color-key legend is enabled in Settings → Appearance. */
  showRemoteHints: boolean;
  /** Footer clock format, from Settings → Appearance → Clock Format. */
  clockHourCycle: ClockHourCycle;
}

/**
 * Single footer row at the bottom of the content safe area.
 *
 * The legend, the clock and the attribution share one row, so neither the
 * clock nor the credit costs extra vertical space while hints are on. With
 * hints off the clock and the credit stay put and anchor themselves to the
 * right edge of the footer instead of disappearing with the legend. The row
 * lives inside `.tv-safe-container`, so the overscan padding that protects the
 * rest of the shell protects it too, and it is unmounted with `<main>` while
 * the fullscreen player is open — the player owns its own clock on the controls
 * overlay, so there are never two clocks (ADR 039).
 */
export const ContentFooter: React.FC<ContentFooterProps> = ({
  showRemoteHints,
  clockHourCycle,
}) => (
  <footer
    data-testid="content-footer"
    className={`shrink-0 flex items-center gap-6 pt-3 ${
      showRemoteHints ? 'justify-between' : 'justify-end'
    }`}
  >
    {showRemoteHints && <RemoteHintBar />}
    <div className="shrink-0 flex items-center gap-6">
      <Clock
        hourCycle={clockHourCycle}
        className="font-medium leading-none text-[length:var(--clock-font-size)] text-[var(--md-sys-color-on-surface-variant)]"
        dayPeriodClassName="font-semibold text-[length:0.62em] text-[var(--md-sys-color-outline)]"
      />
      <CopyrightFooter />
    </div>
  </footer>
);
