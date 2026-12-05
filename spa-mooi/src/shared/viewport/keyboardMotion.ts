import { REDUCED_MOTION_QUERY } from '@/shared/hooks/mediaQueries';

/**
 * Surfaces that ride the on-screen keyboard as it rises and falls, the way native apps move their
 * content with it. Each keyboard move is one layout change (`useAppViewport`); FLIP turns it into a
 * slide: docked surfaces (`data-keyboard-dock`: the chat composer, sheets, dialogs, toasts) start where
 * they were and slide to their new place over the keyboard's own duration and curve
 * (`--duration-keyboard`, `--ease-keyboard`), on the compositor. Animations are additive, so a move
 * that interrupts another carries on from wherever the surfaces are, and nothing stays on the elements
 * once it ends. Content a move shifts inside a scroller (a conversation keeping its bottom edge) joins
 * the slide through `follow`.
 */

const DOCK = '[data-keyboard-dock]';
/** Scrollers report the shift a move caused in their next resize callback, before the next paint. */
const FOLLOW_MS = 150;

let timing: KeyframeAnimationOptions | null = null;
const keyboardTiming = (): KeyframeAnimationOptions => {
  if (!timing) {
    const style = getComputedStyle(document.documentElement);
    const duration = Number.parseFloat(style.getPropertyValue('--duration-keyboard')) || 300;
    const easing = style.getPropertyValue('--ease-keyboard').trim();
    timing = { duration, easing: easing && CSS.supports('transition-timing-function', easing) ? easing : 'ease-out', composite: 'add' };
  }
  return timing;
};

const reduced = (): boolean => window.matchMedia(REDUCED_MOTION_QUERY).matches;

let movedAt = -Infinity;

const slide = (element: Element, from: number): void => {
  element.animate([{ transform: `translate3d(0, ${from}px, 0)` }, { transform: 'translate3d(0, 0, 0)' }], keyboardTiming());
};

/** Where each docked surface sits before a move, in document order (ancestors first). */
export type DockPositions = Map<HTMLElement, number>;

export const keyboardMotion = {
  capture(): DockPositions {
    const positions: DockPositions = new Map();
    if (reduced()) return positions;
    for (const element of document.querySelectorAll<HTMLElement>(DOCK)) {
      const rect = element.getBoundingClientRect();
      if (rect.height > 0) positions.set(element, rect.top);
    }
    return positions;
  },

  /** Slides every docked surface from where `capture` saw it; a nested one only by what its dock did not. */
  play(before: DockPositions): void {
    if (reduced()) return;
    movedAt = performance.now();
    const shifts = new Map<HTMLElement, number>();
    for (const [element, top] of before) {
      if (!element.isConnected) continue;
      const shift = top - element.getBoundingClientRect().top;
      shifts.set(element, shift);
      const dock = element.parentElement?.closest<HTMLElement>(DOCK);
      const own = shift - (dock ? shifts.get(dock) ?? 0 : 0);
      if (Math.abs(own) >= 1) slide(element, own);
    }
  },

  /** Content a keyboard move just shifted up by `shift` px (down when negative) slides with the move. */
  follow(element: Element, shift: number): void {
    if (Math.abs(shift) < 1 || performance.now() - movedAt > FOLLOW_MS || reduced()) return;
    slide(element, shift);
  },
};
