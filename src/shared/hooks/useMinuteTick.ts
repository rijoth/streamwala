import { useEffect, useState } from 'react';

/**
 * Current wall clock, refreshed once per minute.
 *
 * The first tick is aligned to the wall-clock minute, so the displayed time
 * flips at :00 instead of one minute after mount. Re-reading on
 * `visibilitychange` covers the case the timers cannot: a phone or tablet that
 * slept for an hour resumes with a throttled interval and would otherwise show
 * a stale minute until the next tick.
 *
 * Every consumer keeps this state inside its own leaf element, so a minute
 * rollover re-renders only the clock text, never the footer row or the player
 * controls' focus tree.
 */
export function useMinuteTick(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    const refresh = () => setNow(new Date());

    const timeout = setTimeout(() => {
      refresh();
      interval = setInterval(refresh, 60_000);
    }, 60_000 - (Date.now() % 60_000));

    const onVisibilityChange = () => {
      if (!document.hidden) refresh();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      clearTimeout(timeout);
      if (interval) clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return now;
}
