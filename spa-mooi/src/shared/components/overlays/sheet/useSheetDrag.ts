import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import type { SheetDetent } from '@/shared/components/overlays/sheet/SheetDetent';
import { rubberBand } from '@/shared/gestures/rubberBand';
import { useDrag } from '@/shared/gestures/useDrag';
import { createVelocityTracker } from '@/shared/gestures/velocityTracker';
import { isTextEntry } from '@/shared/utils/isTextEntry';
import { useViewportStore } from '@/shared/viewport/viewportStore';

interface UseSheetDragOptions {
  panel: RefObject<HTMLElement | null>;
  /** The backdrop: it fades with the distance dragged, so the page reappears under the finger. */
  scrim: RefObject<HTMLElement | null>;
  /** The sheet's body scroller: pulling down from its top drags the sheet instead. */
  scroller: RefObject<HTMLElement | null>;
  enabled: boolean;
  onDismiss: () => void;
  detents?: SheetDetent[];
}

/** How far a release is projected by its velocity, in ms: a flick travels further than a slow drag. */
const PROJECTION_MS = 180;

const settle = 'translate var(--duration-slow) var(--ease-sheet)';

/** A dismissing sheet keeps the flick's speed (px/ms) and never outlasts the exit (`EXIT_MS.sheet`). */
const MIN_DISMISS_SPEED = 1.6;
const MAX_DISMISS_MS = 220;
const MIN_DISMISS_MS = 110;

/**
 * Drag-to-dismiss and detents for a bottom sheet. The grabber and header (`handleProps`) drag it
 * with pointer events; the body hands over to the sheet when pulled down from its top (or up while
 * a larger detent is left), with touch events, because the browser would otherwise claim that
 * gesture for scrolling. The sheet resists past its top (rubber band), snaps to the detent nearest
 * to where the release velocity projects it, and dismisses below the lowest one, carrying on at the
 * speed of the flick. Moves are applied once per frame with the height read once per drag, so the
 * finger is followed on the compositor without forcing layout.
 */
export const useSheetDrag = ({ panel, scrim, scroller, enabled, onDismiss, detents }: UseSheetDragOptions) => {
  const rest = useRef(0);
  /** The detent the sheet rests at: its offset is recomputed whenever the visible viewport changes. */
  const restDetent = useRef<SheetDetent>('large');
  const latest = useRef(onDismiss);
  latest.current = onDismiss;
  const height = useRef(0);
  /** The lowest resting offset during a drag: the scrim fades only below it. */
  const floor = useRef(0);
  const frame = useRef(0);
  const pending = useRef(0);

  const offsetOf = (detent: SheetDetent): number => {
    if (detent === 'large') return 0;
    const viewport = useViewportStore.getState().height || window.innerHeight;
    return Math.max(0, (panel.current?.offsetHeight ?? 0) - viewport * 0.5);
  };

  const offsets = (): number[] => {
    if (!detents?.length) return [0];
    return [...new Set(detents.map(offsetOf))].sort((a, b) => a - b);
  };

  /** Rests at a detent, animated unless `instant`. */
  const restAt = (detent: SheetDetent, instant = false) => {
    restDetent.current = detent;
    rest.current = offsetOf(detent);
    place(rest.current, instant ? null : settle);
  };

  const place = (offset: number, transition: string | null) => {
    const element = panel.current;
    if (!element) return;
    element.style.transition = transition ?? 'none';
    element.style.translate = offset === 0 ? '' : `0 ${offset}px`;
    const backdrop = scrim.current;
    if (backdrop) {
      backdrop.style.transition = transition ? transition.replace('translate', 'opacity') : 'none';
      const span = height.current - floor.current;
      backdrop.style.opacity = !height.current || offset <= floor.current || span <= 0 ? ''
        : String(Math.max(0, 1 - (offset - floor.current) / span));
    }
  };

  const cancelFrame = () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
  };

  const move = (dy: number) => {
    if (!height.current) {
      height.current = panel.current?.offsetHeight ?? 1;
      floor.current = offsets().at(-1) ?? 0;
    }
    const next = rest.current + dy;
    pending.current = next < 0 ? rubberBand(next, height.current) : next;
    if (!frame.current) frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      place(pending.current, null);
    });
  };

  const release = (dy: number, vy: number) => {
    cancelFrame();
    const full = height.current || (panel.current?.offsetHeight ?? 1);
    height.current = 0;
    const stops = offsets();
    const lowest = stops.at(-1) ?? 0;
    const current = rest.current + dy;
    const projected = current + vy * PROJECTION_MS;
    if (projected > lowest + Math.min(full * 0.3, 160) || (vy > 0.9 && dy > 0 && rest.current === lowest)) {
      const remaining = Math.max(0, full - current);
      const ms = Math.min(MAX_DISMISS_MS, Math.max(MIN_DISMISS_MS, remaining / Math.max(vy, MIN_DISMISS_SPEED)));
      // The exit keyframes would restart from the top: the sheet finishes the gesture itself instead.
      panel.current?.setAttribute('data-drag-dismiss', '');
      height.current = full;
      floor.current = lowest;
      place(full, `translate ${ms}ms cubic-bezier(0.2, 0.6, 0.35, 1)`);
      height.current = 0;
      latest.current();
      return;
    }
    const nearest = (detents?.length ? detents : ['large' as const]).reduce((best, detent) =>
      (Math.abs(offsetOf(detent) - projected) < Math.abs(offsetOf(best) - projected) ? detent : best));
    restAt(nearest);
  };

  // The first detent is where the sheet opens; placed once per opening (`move`/`release` read refs only).
  // Reopened during its exit, the same panel drops what the last drag left behind.
  useLayoutEffect(() => {
    if (!enabled) return;
    panel.current?.removeAttribute('data-drag-dismiss');
    restAt(detents?.[0] ?? 'large', true);
  }, [enabled]);

  useEffect(() => cancelFrame, []);

  // The keyboard resizes the app frame, and the panel with it: a pixel offset taken before would push
  // the sheet behind the keyboard. The resting detent is placed again for the new size in the same
  // frame (the layer already has it when the store changes), and typing in a sheet with detents
  // expands it to `large`, as native sheets do with search fields.
  useEffect(() => {
    const element = panel.current;
    if (!enabled || !detents?.length || !element) return;
    const unsubscribe = useViewportStore.subscribe((state, previous) => {
      if (state.height !== previous.height && !height.current) restAt(restDetent.current);
    });
    const onFocusIn = (event: FocusEvent) => {
      if (!height.current && isTextEntry(event.target as Element) && detents.includes('large')) restAt('large');
    };
    element.addEventListener('focusin', onFocusIn);
    return () => {
      unsubscribe();
      element.removeEventListener('focusin', onFocusIn);
    };
  }, [enabled, detents?.join()]);

  useEffect(() => {
    const element = scroller.current;
    if (!enabled || !element) return;
    const tracker = createVelocityTracker();
    let start: { x: number; y: number } | null = null;
    let active = false;
    let dy = 0;

    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (event.touches.length !== 1 || !touch) return;
      start = { x: touch.clientX, y: touch.clientY };
      active = false;
      tracker.reset();
      tracker.add(touch.clientX, touch.clientY);
    };

    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!start || !touch) return;
      tracker.add(touch.clientX, touch.clientY);
      dy = touch.clientY - start.y;
      if (!active) {
        const dx = touch.clientX - start.x;
        if (Math.abs(dy) < 6 || Math.abs(dx) > Math.abs(dy)) return;
        const atTop = element.scrollTop <= 0;
        const expandable = rest.current > 0;
        if (!((dy > 0 && atTop) || (dy < 0 && expandable))) {
          start = null;
          return;
        }
        active = true;
        start = { x: touch.clientX, y: touch.clientY };
        dy = 0;
      }
      if (event.cancelable) event.preventDefault();
      move(dy);
    };

    const onTouchEnd = () => {
      if (active) release(dy, tracker.velocity().vy);
      start = null;
      active = false;
    };

    element.addEventListener('touchstart', onTouchStart, { passive: true });
    element.addEventListener('touchmove', onTouchMove, { passive: false });
    element.addEventListener('touchend', onTouchEnd);
    element.addEventListener('touchcancel', onTouchEnd);
    return () => {
      element.removeEventListener('touchstart', onTouchStart);
      element.removeEventListener('touchmove', onTouchMove);
      element.removeEventListener('touchend', onTouchEnd);
      element.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [enabled, scroller]);

  const handleProps = useDrag({
    axis: 'y',
    enabled,
    // Only the grabber and header drag (they are `touch-none`); the body hands over through touch events above.
    filter: (event) => event.target instanceof Element && event.target.closest('[data-sheet-handle]') !== null
      && event.target.closest('button, a, input, textarea, select, [role="tab"]') === null,
    onMove: ({ dy }) => move(dy),
    onEnd: ({ dy, vy }) => release(dy, vy),
    onCancel: () => {
      cancelFrame();
      height.current = 0;
      restAt(restDetent.current);
    },
  });

  return { handleProps };
};
