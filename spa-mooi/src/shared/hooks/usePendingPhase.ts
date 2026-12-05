import { useEffect, useLayoutEffect, useState } from 'react';

/** Below this, a load never shows its placeholder: a skeleton that flashes reads as a glitch. */
const PLACEHOLDER_DELAY = 180;
/** Once shown, a placeholder stays at least this long, so it never blinks away mid-glance. */
const PLACEHOLDER_MIN = 450;

/** `blank` while a load is still short, `placeholder` once it takes a while, `content` once ready. */
export type PendingPhase = 'blank' | 'placeholder' | 'content';

/**
 * The professional loading cadence: nothing for a short load, a placeholder only when the wait is
 * noticeable and then kept for a minimum time, and data already at hand at once. It only covers the
 * first load: once the content showed, later reloads keep it on screen.
 */
export const usePendingPhase = (pending: boolean): PendingPhase => {
  const [shownAt, setShownAt] = useState<number | null>(null);
  const [ready, setReady] = useState(!pending);

  const phase: PendingPhase = ready || (!pending && shownAt === null) ? 'content' : shownAt === null ? 'blank' : 'placeholder';

  useLayoutEffect(() => {
    if (!ready && !pending && shownAt === null) setReady(true);
  }, [ready, pending, shownAt]);

  useEffect(() => {
    if (ready) return;
    if (pending && shownAt === null) {
      const timer = window.setTimeout(() => setShownAt(performance.now()), PLACEHOLDER_DELAY);
      return () => window.clearTimeout(timer);
    }
    if (!pending && shownAt !== null) {
      const timer = window.setTimeout(() => setReady(true), Math.max(0, PLACEHOLDER_MIN - (performance.now() - shownAt)));
      return () => window.clearTimeout(timer);
    }
  }, [ready, pending, shownAt]);

  return phase;
};
