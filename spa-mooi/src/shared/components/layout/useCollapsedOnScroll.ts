import { useEffect, useState, type RefObject } from 'react';

/**
 * True once `target` (a large title) has scrolled under the sticky bar of `offset` px, observed
 * against the page's own scroller: no scroll listener, no work while nothing moves. It takes the
 * element itself (from a callback ref), so a title that mounts after its screen (the shell's bar
 * arriving a render later) is observed too, and a screen restored mid-scroll starts collapsed.
 */
export const useCollapsedOnScroll = (target: HTMLElement | null, scroller: RefObject<HTMLElement | null> | null, offset: number): boolean => {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => setCollapsed(entry ? !entry.isIntersecting : false),
      { root: scroller?.current ?? null, rootMargin: `-${offset}px 0px 0px 0px`, threshold: 0 });
    observer.observe(target);
    return () => observer.disconnect();
  }, [target, scroller, offset]);

  return target ? collapsed : false;
};
