import { useLayoutEffect, useRef, type RefObject } from 'react';
import { REDUCED_MOTION_QUERY } from '@/shared/hooks/mediaQueries';

interface Box { x: number; y: number; width: number; height: number }

/** The element's layout box inside `root` (its positioned ancestor), ignoring transforms such as a press scale. */
const boxWithin = (element: HTMLElement, root: HTMLElement): Box => {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = element;
  while (node && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent instanceof HTMLElement ? node.offsetParent : null;
  }
  return { x, y, width: element.offsetWidth, height: element.offsetHeight };
};

const sameBox = (a: Box, b: Box): boolean => a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;

/** The indicator spring from the tokens (`--duration-indicator`, `--ease-indicator`). */
const springOf = (element: HTMLElement): KeyframeAnimationOptions => {
  const style = getComputedStyle(element);
  return {
    duration: Number.parseFloat(style.getPropertyValue('--duration-indicator')) || 500,
    easing: style.getPropertyValue('--ease-indicator').trim() || 'ease-out',
  };
};

/**
 * A shared-layout indicator (segmented thumb, tab underline, active sidebar row): one element that
 * sits over the active option of `container` and slides to the next one, so the change reads as one
 * surface moving rather than two states swapping. FLIP: the indicator takes its new box at once, then
 * a transform-only animation plays from the old box into it on the indicator spring, and nothing stays
 * on the element afterwards. Instant under reduced motion; resizes reposition it without animating.
 *
 * `container` must be positioned (the indicator's containing block) and `indicator` absolutely placed
 * at its top left with `origin-top-left`. `active` selects the active option inside the container and
 * `activeKey` changes whenever it does.
 */
export const useSlidingIndicator = (
  container: RefObject<HTMLElement | null>,
  indicator: RefObject<HTMLElement | null>,
  active: string,
  activeKey: unknown,
): void => {
  const last = useRef<Box | null>(null);

  useLayoutEffect(() => {
    const root = container.current;
    const thumb = indicator.current;
    if (!root || !thumb) return;

    const place = (animate: boolean) => {
      const target = root.querySelector<HTMLElement>(active);
      if (!target) {
        thumb.style.opacity = '0';
        last.current = null;
        return;
      }
      const box = boxWithin(target, root);
      const from = last.current;
      last.current = box;
      Object.assign(thumb.style, { opacity: '1', width: `${box.width}px`, height: `${box.height}px`, transform: `translate(${box.x}px, ${box.y}px)` });
      if (!animate || !from || sameBox(from, box) || typeof thumb.animate !== 'function' || window.matchMedia(REDUCED_MOTION_QUERY).matches) return;
      const keyframes = [
        { transform: `translate(${from.x}px, ${from.y}px) scale(${from.width / box.width}, ${from.height / box.height})` },
        { transform: `translate(${box.x}px, ${box.y}px)` },
      ];
      const spring = springOf(thumb);
      try {
        thumb.animate(keyframes, spring);
      } catch {
        // Browsers without `linear()` easing reject the spring: fall back to a plain deceleration.
        thumb.animate(keyframes, { ...spring, easing: 'ease-out' });
      }
    };

    place(true);
    const observer = new ResizeObserver(() => place(false));
    observer.observe(root);
    Array.from(root.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [container, indicator, active, activeKey]);
};
