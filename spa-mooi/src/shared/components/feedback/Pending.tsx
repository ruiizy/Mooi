import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { usePendingPhase } from '@/shared/hooks/usePendingPhase';
import { settleContent } from '@/shared/motion/settle';

interface PendingProps {
  /** True until everything the content needs (and its order) is known; only the first load counts. */
  pending: boolean;
  /** Skeletons in the shape of the content, shown only when the wait is noticeable. */
  placeholder: ReactNode;
  /** The content, rendered only once ready, so it may read data that `pending` guards. */
  children: () => ReactNode;
}

/**
 * Loaded content with the loading cadence of `usePendingPhase` (no flash for fast loads, a skeleton
 * kept long enough when shown) whose blocks settle in as they arrive, in the screen's cascade or in
 * their own, so data that lands after the screen arrives like the screen did. Layout-neutral
 * (`display: contents`): it lays out exactly like its content.
 */
export const Pending = ({ pending, placeholder, children }: PendingProps) => {
  const phase = usePendingPhase(pending);
  const root = useRef<HTMLDivElement>(null);
  const waited = useRef(phase !== 'content');

  // The placeholder settles in too when it appears, and the content when it replaces a wait; content
  // at hand from the start already rode the screen's own cascade.
  useLayoutEffect(() => {
    if (phase === 'blank' || !waited.current || !root.current) return;
    if (phase === 'content') waited.current = false;
    settleContent(root.current);
  }, [phase]);

  return (
    <div ref={root} className="contents" aria-busy={phase !== 'content' || undefined}>
      {phase === 'content' ? children() : phase === 'placeholder' ? placeholder : null}
    </div>
  );
};
