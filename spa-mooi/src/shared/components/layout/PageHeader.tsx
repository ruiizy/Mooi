import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BackButton } from '@/shared/components/navigation/BackButton';
import { usePageChrome } from '@/shared/components/layout/PageChrome';
import { useCollapsedOnScroll } from '@/shared/components/layout/useCollapsedOnScroll';
import type { BackLink } from '@/shared/types/BackLink';
import { cn } from '@/shared/utils/cn';

interface PageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  /** Small label above the title on desktop (the section, a kind). */
  eyebrow?: string;
  /** Leads back to the parent screen (nested routes). */
  back?: BackLink;
  /** A badge or status next to the title. */
  status?: ReactNode;
  /** Leading visual beside the title (initials, an avatar). */
  leading?: ReactNode;
  /** Header actions: one `ResponsiveActions` (primary inline, the rest in a menu on phones). */
  actions?: ReactNode;
  /** Below the title: tabs, a search field, filters. Sticks under the bar on phones. */
  children?: ReactNode;
  /** Phones show a large title that collapses into the bar on scroll; off for dense tool screens. */
  largeTitle?: boolean;
}

/** The phone bar's height (`--bar-height`): the large title collapses once it scrolls under it. */
const BAR = 56;

/**
 * The top of a screen. On phones it fills the shell's persistent bar (back, compact title, actions)
 * instead of drawing its own, so the bar never remounts or moves between screens, and lays a large
 * title in the page that slides under the bar as it scrolls, the iOS navigation pattern; the bar
 * turns frosted and shows the compact title once it has. On desktop, or without the shell's bar:
 * one row with the title, subtitle and actions, while the shell's top bar shows breadcrumbs.
 * Registers its title for those breadcrumbs.
 */
export const PageHeader = ({ title, subtitle, eyebrow, back, status, leading, actions, children, largeTitle = true }: PageHeaderProps) => {
  const { scroller, bar, setTitle, setCompact } = usePageChrome();
  const [large, setLarge] = useState<HTMLDivElement | null>(null);
  const collapsed = useCollapsedOnScroll(large, scroller, BAR);
  const compact = !largeTitle || collapsed;

  useEffect(() => {
    setTitle(title);
    return () => setTitle(null);
  }, [setTitle, title]);

  // The bar belongs to the shell: hand its material back at rest when the screen leaves.
  useEffect(() => {
    if (!bar) return;
    setCompact(compact);
    return () => setCompact(false);
  }, [bar, compact, setCompact]);

  // `top-0`: sticky offsets count from the scroller's padding edge, and `main` already pads the bar's height.
  const rowClass = 'sticky top-0 z-header min-w-0 border-b border-line bg-frosted px-gutter py-2 lg:static lg:border-transparent lg:bg-transparent lg:backdrop-filter-none';

  if (!bar) {
    return (
      <>
        <header data-settle className="flex min-w-0 items-start gap-2 px-gutter pt-7 pb-2">
          <div className="min-w-0 flex-1">
            {eyebrow ? <p className="mb-1 text-caption font-medium tracking-[0.04em] text-ink-subtle uppercase">{eyebrow}</p> : null}
            <div className="flex min-w-0 items-center gap-3">
              {leading}
              <h1 className="min-w-0 truncate text-title text-ink">{title}</h1>
              {status}
            </div>
            {subtitle ? <div className="mt-1 text-callout text-ink-muted">{subtitle}</div> : null}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-1.5">{actions}</div> : null}
        </header>
        {children ? <div data-settle className={rowClass}>{children}</div> : null}
      </>
    );
  }

  return (
    <>
      {createPortal(
        <>
          {back ? <BackButton back={back} compact={compact} /> : null}
          <p aria-hidden={!compact}
            className={cn('min-w-0 flex-1 truncate text-headline text-ink transition-[opacity,translate] duration-200',
              compact ? 'translate-y-0 opacity-100' : 'translate-y-1.5 opacity-0')}>
            {title}
          </p>
          {actions ? <div className="flex shrink-0 items-center gap-1.5">{actions}</div> : null}
        </>,
        bar,
      )}
      {largeTitle ? (
        <div ref={setLarge} data-settle className="min-w-0 px-gutter pt-1 pb-2">
          <div className="flex min-w-0 items-center gap-3">
            {leading}
            <h1 className="min-w-0 text-large-title break-words text-ink">{title}</h1>
          </div>
          {status ? <div className="mt-2 flex flex-wrap items-center gap-2">{status}</div> : null}
          {subtitle ? <div className="mt-1.5 text-callout text-ink-muted">{subtitle}</div> : null}
        </div>
      ) : <h1 className="sr-only">{title}</h1>}
      {children ? <div data-settle className={rowClass}>{children}</div> : null}
    </>
  );
};
