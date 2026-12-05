import { REDUCED_MOTION_QUERY } from '@/shared/hooks/mediaQueries';

/**
 * Screen arrival choreography. The shell never moves and screens swap instantly; the new screen's
 * blocks settle in instead: top to bottom, a short stagger, a few pixels of travel and a spring
 * that lands with a hint of overshoot, all over in about a third of a second.
 *
 * Blocks opt in with `data-settle` (shared components mark theirs: page header, section headers,
 * cards, list rows, stats, empty and error states); the phone bar's contents only fade. A `data-settle-scope` (a page section) with no marked block inside settles as one, so
 * feature content arrives with its section. Only what is in view animates, nested blocks ride with
 * their outermost one, and everything runs on the compositor (transform and opacity, Web Animations
 * with `backwards` fill), so nothing is left on the elements once it ends. Data that arrives later
 * settles in the same way where it replaces its placeholder (`settleContent`, run by `Pending`).
 *
 * "In view" is clipped to the block's `data-settle-viewport` (an inner scroller such as the chat), so
 * a long conversation pinned to its end settles its last messages, not the hidden ones above. A block
 * that also animates its own live arrivals (a CSS enter animation) drops it while it settles.
 */

const STAGGER = 22;
const MAX_STEPS = 9;
const MOVE_DURATION = 360;
const FADE_DURATION = 200;
/** At most this many blocks animate per cascade; the rest simply show. */
const MAX_BLOCKS = 40;
/** Blocks that mount right after arrival (a list filled from a store) join the cascade. */
const LATE_WINDOW = 320;

const SELECTOR = '[data-settle], [data-settle-scope]';
const VIEWPORT = '[data-settle-viewport]';

const EASE_FALLBACK = 'cubic-bezier(0.16, 1, 0.3, 1)';
let springEase: string | null = null;
const spring = (): string => {
  if (springEase === null) {
    const token = getComputedStyle(document.documentElement).getPropertyValue('--ease-settle').trim();
    springEase = token && CSS.supports('transition-timing-function', token) ? token : EASE_FALLBACK;
  }
  return springEase;
};

const MOVE: Keyframe[] = [{ transform: 'translate3d(0, 10px, 0) scale(0.985)' }, { transform: 'none' }];
const FADE: Keyframe[] = [{ opacity: 0 }, { opacity: 1 }];

const running = new Set<Animation>();

const cancelRunning = (): void => {
  running.forEach((animation) => animation.cancel());
  running.clear();
};

const track = (animation: Animation): void => {
  running.add(animation);
  animation.addEventListener('finish', () => running.delete(animation), { once: true });
};

/** True when a marked ancestor of `element` (inside `within`, when given) is in `blocks`. */
const ridesWith = (element: HTMLElement, blocks: { has: (block: HTMLElement) => boolean }, within?: HTMLElement): boolean => {
  for (let parent = element.parentElement?.closest<HTMLElement>(SELECTOR); parent; parent = parent.parentElement?.closest<HTMLElement>(SELECTOR)) {
    if (within && !within.contains(parent)) return false;
    if (blocks.has(parent)) return true;
  }
  return false;
};

/** Marked blocks, plus scopes that hold none, outermost first; nested blocks ride with their ancestor. */
const blocksIn = (root: ParentNode): HTMLElement[] => {
  const blocks = new Set<HTMLElement>();
  for (const element of root.querySelectorAll<HTMLElement>(SELECTOR)) {
    if (element.hasAttribute('data-settle-scope') && element.querySelector('[data-settle]')) continue;
    if (!ridesWith(element, blocks)) blocks.add(element);
  }
  return [...blocks];
};

interface Bounds { top: number; bottom: number }

/** The visible band of the window, narrowed to the block's inner viewport; measured once per pass. */
const boundsOf = (element: HTMLElement, cache: Map<Element | null, Bounds>): Bounds => {
  const viewport = element.closest(VIEWPORT);
  let bounds = cache.get(viewport);
  if (!bounds) {
    const rect = viewport?.getBoundingClientRect();
    bounds = { top: Math.max(0, rect?.top ?? 0), bottom: Math.min(window.innerHeight, rect?.bottom ?? Infinity) };
    cache.set(viewport, bounds);
  }
  return bounds;
};

const inView = (element: HTMLElement, cache: Map<Element | null, Bounds>): boolean => {
  const rect = element.getBoundingClientRect();
  const { top, bottom } = boundsOf(element, cache);
  return rect.height > 0 && rect.top < bottom && rect.bottom > top;
};

/** The block's own finite CSS animation (its live-arrival enter) would play twice: settling replaces it. */
const dropOwnEnter = (element: HTMLElement): void => {
  for (const animation of element.getAnimations()) {
    if ('animationName' in animation && animation.effect?.getTiming().iterations !== Infinity) animation.cancel();
  }
};

const fade = (element: Element, delay = 0): void => {
  track(element.animate(FADE, { duration: FADE_DURATION, delay, easing: 'ease-out', fill: 'backwards' }));
};

const settle = (element: HTMLElement, step: number): void => {
  dropOwnEnter(element);
  const delay = Math.min(step, MAX_STEPS) * STAGGER;
  fade(element, delay);
  track(element.animate(MOVE, { duration: MOVE_DURATION, delay, easing: spring(), fill: 'backwards' }));
};

const reducedMotion = (): boolean => window.matchMedia(REDUCED_MOTION_QUERY).matches;
const canAnimate = (): boolean => !reducedMotion() && typeof HTMLElement.prototype.animate === 'function';

/** The cascade in flight: what already settled (or rode along) and the next stagger step. */
interface Cascade {
  seen: WeakSet<HTMLElement>;
  step: number;
  /** True while blocks that mount after arrival still join this cascade. */
  open: boolean;
}

let cascade: Cascade = { seen: new WeakSet(), step: 0, open: false };
let stopLate: (() => void) | null = null;

/** Settles each block not seen yet; `within` limits the ride-along check to a subtree that just mounted. */
const arrive = (blocks: HTMLElement[], within?: HTMLElement): void => {
  const bounds = new Map<Element | null, Bounds>();
  for (const block of blocks) {
    if (cascade.seen.has(block) || ridesWith(block, cascade.seen, within)) continue;
    cascade.seen.add(block);
    if (cascade.step >= MAX_BLOCKS || !inView(block, bounds)) continue;
    settle(block, cascade.step);
    cascade.step += 1;
  }
};

interface ScreenRegions {
  /** The page scroller the screen renders into. */
  page: HTMLElement | null;
  /** The phone bar's slot the screen's header fills (back, compact title, actions). */
  bar: HTMLElement | null;
}

/**
 * Settles the blocks of a screen that just rendered, before its first paint and once its scroll
 * position is restored. Calling it again cancels a cascade still in flight.
 */
export const settleScreen = ({ page, bar }: ScreenRegions): void => {
  cancelRunning();
  stopLate?.();
  cascade = { seen: new WeakSet(), step: 0, open: false };
  if (!page || !canAnimate()) return;

  // A hidden child (the compact title before the large one scrolls away) stays hidden: a running
  // fade would override its opacity and flash it.
  if (bar) for (const child of bar.children) if (getComputedStyle(child).opacity !== '0') fade(child);

  arrive(blocksIn(page));
  cascade.open = true;

  // Mutation records are delivered before the next paint, so a late block never shows unsettled.
  const observer = new MutationObserver(() => arrive(blocksIn(page)));
  observer.observe(page, { childList: true, subtree: true });
  const timer = window.setTimeout(() => stopLate?.(), LATE_WINDOW);
  stopLate = () => {
    observer.disconnect();
    window.clearTimeout(timer);
    cascade.open = false;
    stopLate = null;
  };
};

/**
 * Settles content that just replaced a placeholder (data that arrived after the screen): it joins the
 * screen's cascade while that one is still open, and runs its own short cascade afterwards. Its blocks
 * animate even inside a section that already settled, and only once. Call it before paint (a layout
 * effect). Each top-level piece settles by its marked blocks, or as one when it holds none, so
 * unmarked parts never pop in beside settling ones; a `display: contents` root contributes its children.
 */
export const settleContent = (root: HTMLElement): void => {
  if (!canAnimate()) return;
  if (!cascade.open) cascade = { seen: cascade.seen, step: 0, open: false };
  const pieces = getComputedStyle(root).display === 'contents'
    ? [...root.children].filter((child): child is HTMLElement => child instanceof HTMLElement) : [root];
  const blocks = pieces.flatMap((piece) => {
    if (piece.matches(SELECTOR) && !(piece.hasAttribute('data-settle-scope') && piece.querySelector('[data-settle]'))) return [piece];
    const inner = blocksIn(piece);
    return inner.length > 0 ? inner : [piece];
  });
  arrive(blocks, root);
};
