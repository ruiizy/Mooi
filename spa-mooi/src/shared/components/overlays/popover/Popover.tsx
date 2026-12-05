import { useCallback, useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import type { MenuTriggerProps } from '@/shared/components/overlays/menu/MenuTriggerProps';
import type { Placement } from '@/shared/components/overlays/positioning/Placement';
import { Sheet } from '@/shared/components/overlays/sheet/Sheet';
import { AnchoredSurface } from '@/shared/components/overlays/surface/AnchoredSurface';
import { useSheetPickers } from '@/shared/hooks/useSheetPickers';
import { cn } from '@/shared/utils/cn';

interface PopoverProps {
  /** Names the popover and its trigger; the sheet's title on phones. */
  label: string;
  /** The content; receives `close` for content that finishes the task (a filter applied, a value copied). */
  content: ReactNode | ((close: () => void) => ReactNode);
  /** The default trigger's content: a full-width text button. Use `renderTrigger` for anything else. */
  children?: ReactNode;
  renderTrigger?: (props: MenuTriggerProps) => ReactNode;
  triggerClassName?: string;
  placement?: Placement;
  /** Panel classes on desktop (width, padding). */
  className?: string;
  /** No padding, for content that lays out its own sticky header and full-bleed list. */
  flush?: boolean;
  /** What takes focus on open with a pointer (a search field); sheets never raise the keyboard by themselves. */
  initialFocus?: RefObject<HTMLElement | null>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * Interactive content anchored to its trigger (details, filters, small forms): a non-modal
 * floating panel with a pointer, a bottom sheet on phones and touch screens (like `Menu` and `Select`),
 * so a field inside it always rides the on-screen keyboard with the sheet. Use `Menu` for a list of actions and
 * `Tooltip` for a read-only hint.
 */
export const Popover = ({ label, content, children, renderTrigger, triggerClassName, placement = 'bottom-start', className,
  flush = false, initialFocus, open: controlledOpen, onOpenChange }: PopoverProps) => {
  const sheet = useSheetPickers();
  const trigger = useRef<HTMLButtonElement>(null);
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const id = useId();

  const setOpen = useCallback((next: boolean) => {
    setUncontrolledOpen(next);
    onOpenChange?.(next);
  }, [onOpenChange]);
  const close = useCallback(() => setOpen(false), [setOpen]);
  const body = typeof content === 'function' ? content(close) : content;

  const triggerProps: MenuTriggerProps = {
    ref: trigger,
    onClick: () => setOpen(!open),
    'aria-haspopup': 'dialog',
    'aria-expanded': open,
    'aria-controls': open ? id : undefined,
    'data-state': open ? 'open' : 'closed',
  };

  return (
    <>
      {renderTrigger ? renderTrigger(triggerProps) : (
        <button {...triggerProps} type="button" aria-label={label}
          className={cn('block w-full min-w-0 rounded-chip text-left transition active:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand', triggerClassName)}>
          {children}
        </button>
      )}
      {sheet ? (
        <Sheet open={open} onClose={close} title={label} flush={flush}>{body}</Sheet>
      ) : (
        <AnchoredSurface open={open} onClose={close} anchor={trigger} placement={placement} id={id} role="dialog" label={label}
          initialFocus={initialFocus} className={cn('w-max max-w-[min(26rem,calc(100vw-1rem))]', className)}>
          <div data-scroller className={cn('min-h-0 overflow-y-auto overscroll-contain', !flush && 'p-3')}>{body}</div>
        </AnchoredSurface>
      )}
    </>
  );
};
