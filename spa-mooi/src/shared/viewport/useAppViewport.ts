import { useEffect } from 'react';
import { REDUCED_MOTION_QUERY, TOUCH_QUERY } from '@/shared/hooks/mediaQueries';
import { isTextEntry } from '@/shared/utils/isTextEntry';
import { keyboardKind, keyboardMemory } from '@/shared/viewport/keyboardMemory';
import { keyboardMotion } from '@/shared/viewport/keyboardMotion';
import { createKeyboardSensor } from '@/shared/viewport/keyboardSensor';
import { useViewportStore } from '@/shared/viewport/viewportStore';

/** A smaller loss of height is browser chrome or an accessory bar (hardware keyboard), not a keyboard. */
const MIN_KEYBOARD = 120;
/** A remembered keyboard height not confirmed by then (hardware keyboard, no keyboard at all) is dropped. */
const PREDICTION_MS = 900;
/** How long a dismissed keyboard may take to slide away before the visible height is trusted again. */
const CLOSING_MS = 900;
/** A field losing focus this soon after a press lost it to that press: the layout waits for its click. */
const PRESS_MS = 600;
/** Below this shell height with the keyboard up, the conversation takes the screen (`composing:`). */
const COMPACT_HEIGHT = 480;

interface Frame {
  height: number;
  offset: number;
  keyboard: boolean;
  composing: boolean;
}

const sameFrame = (a: Frame, b: Frame): boolean =>
  a.height === b.height && a.offset === b.offset && a.keyboard === b.keyboard && a.composing === b.composing;

/**
 * Keeps the app shell above the on-screen keyboard the way a native app sits on it: every keyboard
 * move is one layout change, made when the move starts, and the surfaces docked to the bottom slide
 * with the keyboard (`keyboardMotion`).
 *
 * - The keyboard's height comes from a `KeyboardSensor`: exact on Chrome and Edge (VirtualKeyboard API,
 *   the keyboard overlays the page), the visual viewport's loss elsewhere (Safari).
 * - When a field gets focus the shell makes room in that very frame, from the height the keyboard took
 *   last time (`keyboardMemory`), so iOS has nothing to pan and the composer rises with the keyboard; the
 *   sensor then confirms or corrects it. While the keyboard rises the shell only shrinks: a partial
 *   report never gives back room already made.
 * - When the field loses focus to a press (a button, a link, a row), the layout holds still until that
 *   press's click has landed, so the click reaches what was under the finger; only then does the room go
 *   back, with the keyboard sliding away.
 *
 * Writes `--app-height` and `--app-offset` (where the shell starts if the browser pans anyway),
 * `data-keyboard` while a touch screen shows its keyboard (`keyboard:` variant) and `data-composing`
 * while a message (`data-compose`) is written on a screen too short for its chrome (`composing:`), and
 * publishes the frame in `useViewportStore`.
 */
export const useAppViewport = (): void => {
  useEffect(() => {
    const root = document.documentElement;
    const viewport = window.visualViewport;
    const touch = window.matchMedia(TOUCH_QUERY);
    const motion = window.matchMedia(REDUCED_MOTION_QUERY);
    const sensor = createKeyboardSensor();
    /** The keyboard-less visible height for the current width. */
    let baseline = 0;
    let width = 0;
    /** The text field holding the keyboard (touch screens only). */
    let field: Element | null = touch.matches && isTextEntry(document.activeElement) ? document.activeElement : null;
    let predicted = 0;
    let predictedUntil = 0;
    let closingUntil = 0;
    let pressing = false;
    let releasedAt = Number.NEGATIVE_INFINITY;
    /** A press took focus from the field: nothing moves until its click lands. */
    let held = false;
    let applied: Frame = { height: -1, offset: -1, keyboard: false, composing: false };
    let revealed: Element | null = null;
    let frame = 0;
    let timer = 0;
    let holdTimer = 0;

    const measure = (now: number): { next: Frame; rotated: boolean } => {
      const visible = Math.round(viewport?.height ?? window.innerHeight);
      const visibleWidth = Math.round(viewport?.width ?? window.innerWidth);
      const rotated = visibleWidth !== width;
      if (rotated) {
        width = visibleWidth;
        // iOS keeps the full height in the layout viewport even with the keyboard up.
        baseline = field ? Math.max(visible, window.innerHeight) : visible;
        closingUntil = 0;
      }
      baseline = field || now < closingUntil ? Math.max(baseline, visible) : visible;

      let inset = 0;
      if (field) {
        const measured = sensor.inset(baseline, visible);
        if (measured >= MIN_KEYBOARD) keyboardMemory.set(width, keyboardKind(field), measured);
        inset = now < predictedUntil ? Math.max(measured, predicted) : measured;
      }
      const height = Math.max(0, baseline - inset);
      const keyboard = inset >= MIN_KEYBOARD;
      return {
        rotated,
        next: {
          height,
          offset: Math.max(0, Math.round(viewport?.offsetTop ?? 0)),
          keyboard,
          composing: keyboard && height < COMPACT_HEIGHT && field instanceof HTMLElement && field.hasAttribute('data-compose'),
        },
      };
    };

    const reveal = (shrank: boolean) => {
      // The field is brought into view inside its own scroller (page, sheet or dialog) when the shell
      // shrank under it or focus moved to another field; done before the docks start sliding, whose
      // offsets would otherwise count as the field being out of view.
      if (field && (shrank || field !== revealed)) {
        field.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: motion.matches ? 'auto' : 'smooth' });
      }
      revealed = field;
    };

    const update = () => {
      if (held) return;
      const now = performance.now();
      const { next, rotated } = measure(now);

      if (!sameFrame(next, applied)) {
        // Only keyboard moves slide; a rotation or browser chrome settles at once.
        const slides = !rotated && applied.height >= 0 && next.height !== applied.height && (field !== null || now < closingUntil);
        const before = slides ? keyboardMotion.capture() : null;
        if (next.height !== applied.height) root.style.setProperty('--app-height', `${next.height}px`);
        if (next.offset !== applied.offset) root.style.setProperty('--app-offset', `${next.offset}px`);
        if (next.keyboard !== applied.keyboard) root.toggleAttribute('data-keyboard', next.keyboard);
        if (next.composing !== applied.composing) root.toggleAttribute('data-composing', next.composing);
        const shrank = next.height < applied.height;
        applied = next;
        useViewportStore.setState({ height: next.height, offset: next.offset, keyboard: next.keyboard });
        reveal(shrank);
        if (before) keyboardMotion.play(before);
      } else reveal(false);

      // A guess that is never confirmed, or a keyboard that never reports its end, expires.
      window.clearTimeout(timer);
      const until = Math.max(predictedUntil, closingUntil);
      if (until > now) timer = window.setTimeout(update, until - now);
    };

    const schedule = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(update);
    };

    const updateNow = () => {
      window.cancelAnimationFrame(frame);
      update();
    };

    const onClickAfterHold = () => window.setTimeout(release);

    const release = () => {
      if (!held) return;
      held = false;
      window.clearTimeout(holdTimer);
      document.removeEventListener('click', onClickAfterHold, true);
      if (!field && applied.keyboard) closingUntil = performance.now() + CLOSING_MS;
      updateNow();
    };

    const hold = () => {
      held = true;
      window.clearTimeout(holdTimer);
      holdTimer = window.setTimeout(release, PRESS_MS);
      // After the click's own handlers: whatever they open or focus is part of the same layout change.
      document.removeEventListener('click', onClickAfterHold, true);
      document.addEventListener('click', onClickAfterHold, { capture: true, once: true });
    };

    // Focus changes apply synchronously: the layout is final before the browser decides whether to pan.
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as Element;
      if (!touch.matches || !isTextEntry(target)) return;
      if (!applied.keyboard && !field) {
        predicted = keyboardMemory.get(width, keyboardKind(target)) ?? 0;
        predictedUntil = performance.now() + PREDICTION_MS;
      }
      field = target;
      closingUntil = 0;
      updateNow();
    };

    const onFocusOut = (event: FocusEvent) => {
      if (!touch.matches || !isTextEntry(event.target as Element)) return;
      // Moving to another field keeps the keyboard: its own focus-in takes over.
      if (isTextEntry(event.relatedTarget as Element | null)) return;
      field = null;
      predictedUntil = 0;
      if (pressing || performance.now() - releasedAt < PRESS_MS) {
        hold();
        return;
      }
      if (applied.keyboard) closingUntil = performance.now() + CLOSING_MS;
      updateNow();
    };

    const onPointerDown = () => { pressing = true; };
    const onPointerUp = () => {
      pressing = false;
      releasedAt = performance.now();
    };

    update();
    const stopSensor = sensor.watch(schedule);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('pointerup', onPointerUp, true);
    document.addEventListener('pointercancel', onPointerUp, true);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      window.clearTimeout(holdTimer);
      stopSensor();
      document.removeEventListener('click', onClickAfterHold, true);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('pointerup', onPointerUp, true);
      document.removeEventListener('pointercancel', onPointerUp, true);
    };
  }, []);
};
