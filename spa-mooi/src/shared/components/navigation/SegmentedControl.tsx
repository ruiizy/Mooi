import { useRef, type KeyboardEvent } from 'react';
import { useSlidingIndicator } from '@/shared/components/navigation/useSlidingIndicator';
import type { SegmentItem } from '@/shared/types/SegmentItem';
import { cn } from '@/shared/utils/cn';

interface SegmentedControlProps {
  items: SegmentItem[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
  /** Id of the element naming the group. */
  labelledBy?: string;
  /** Names the group when no visible label exists. */
  ariaLabel?: string;
  /** The setting cannot change right now (saving, or switched off elsewhere). */
  disabled?: boolean;
}

/**
 * Two to five mutually exclusive options of one view or setting; arrow keys move the choice. One
 * thumb slides between them on the indicator spring (`useSlidingIndicator`).
 */
export const SegmentedControl = ({ items, value, onChange, className, labelledBy, ariaLabel, disabled = false }: SegmentedControlProps) => {
  const group = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  useSlidingIndicator(group, thumb, '[role="radio"][aria-checked="true"]', value);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const index = items.findIndex((item) => item.id === value);
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
    const next = step ? items[(index + step + items.length) % items.length] : undefined;
    if (!next) return;
    event.preventDefault();
    onChange(next.id);
    requestAnimationFrame(() => (event.target as HTMLElement).parentElement?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus());
  };

  return (
    <div ref={group} role="radiogroup" aria-labelledby={labelledBy} aria-label={ariaLabel} onKeyDown={onKeyDown}
      className={cn('relative inline-flex flex-wrap gap-1 rounded-control border border-line bg-surface-2 p-0.5', className)}>
      <span ref={thumb} aria-hidden className="pointer-events-none absolute top-0 left-0 origin-top-left rounded-[8px] bg-surface opacity-0 shadow-raised ring-1 ring-line" />
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = item.id === value;

        return (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            tabIndex={isActive ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(item.id)}
            className={cn(
              'relative inline-flex min-h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[8px] px-3 text-footnote font-medium transition-[color,transform] duration-200 ease-standard active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50',
              isActive ? 'text-ink' : 'text-ink-muted hover-device:hover:text-ink',
            )}
          >
            {Icon ? <Icon aria-hidden className="size-4" /> : null}
            {item.label}
          </button>
        );
      })}
    </div>
  );
};
