import { useRef, type ReactNode } from 'react';
import { panelId, tabId } from '@/shared/components/navigation/Tabs';
import { useSwipeTabs } from '@/shared/gestures/useSwipeTabs';
import { cn } from '@/shared/utils/cn';

interface TabPanelsProps {
  /** Tab ids, in the strip's order. */
  ids: string[];
  value: string;
  onChange: (id: string) => void;
  /** The same prefix as the `Tabs` strip, linking each panel to its tab. */
  idPrefix: string;
  /** Horizontal swipe between panels on touch screens (the strip stays the visible equivalent). */
  swipeable?: boolean;
  children: (id: string) => ReactNode;
  className?: string;
}

/**
 * The active tab's panel; only it is rendered. With `swipeable`, a horizontal swipe moves to the
 * neighbouring tab (it never fights vertical scroll, see `useSwipeTabs`). Switches are instant, like
 * native tabs: only the strip's indicator moves.
 */
export const TabPanels = ({ ids, value, onChange, idPrefix, swipeable = false, children, className }: TabPanelsProps) => {
  const panel = useRef<HTMLDivElement>(null);
  const index = Math.max(0, ids.indexOf(value));
  const swipe = useSwipeTabs({
    target: panel,
    index,
    count: ids.length,
    enabled: swipeable,
    onChange: (next) => { const id = ids[next]; if (id) onChange(id); },
  });

  return (
    <div
      key={value}
      ref={panel}
      role="tabpanel"
      id={panelId(idPrefix, value)}
      aria-labelledby={tabId(idPrefix, value)}
      onPointerDown={swipe.onPointerDown}
      className={cn('min-w-0', swipeable && 'touch-pan-y', className)}
    >
      {children(value)}
    </div>
  );
};
