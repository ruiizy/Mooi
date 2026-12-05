import { cn } from '@/shared/utils/cn';
import { usePageChromeStore } from '@/stores/pageChromeStore';

interface AppPageBarProps {
  /** Receives the slot each screen's `PageHeader` renders its back link, compact title and actions into. */
  slotRef: (slot: HTMLDivElement | null) => void;
  /** Immersive screens own their header: the bar stays mounted, out of sight and empty. */
  hidden: boolean;
}

/**
 * The phone navigation bar, part of the persistent frame: it never unmounts or moves when the screen
 * changes, only its contents do (instantly) and its material follows the screen's large title, from
 * the canvas at rest to frosted once the title slides under it. It floats over the top of `main`, so
 * the page scrolls beneath its blur. A new screen's contents fade in place (`settleScreen`).
 */
export const AppPageBar = ({ slotRef, hidden }: AppPageBarProps) => {
  const compact = usePageChromeStore((state) => state.compact);

  return (
    <div
      hidden={hidden}
      className={cn('absolute inset-x-0 top-0 z-header border-b transition-[background-color,border-color] duration-200',
        compact ? 'border-line bg-frosted' : 'border-transparent bg-canvas')}>
      <div ref={slotRef} data-page-bar-slot className="flex h-(--bar-height) min-w-0 items-center gap-2 px-gutter" />
    </div>
  );
};
