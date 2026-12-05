import { ChevronRight } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { useCurrentSection } from '@/layouts/app/navigation/useCurrentSection';
import { ThemeToggle } from '@/shared/components/actions/ThemeToggle';
import { useStoredBackLink } from '@/shared/hooks/useBackLink';
import { usePageChromeStore } from '@/stores/pageChromeStore';

/**
 * The desktop bar above every screen: breadcrumbs (section, where the screen was opened from, the
 * screen's own title) and the theme toggle. Phones use `AppPageBar` instead, filled by each
 * screen's `PageHeader`, and navigation lives in the tab bar.
 */
export const AppTopBar = () => {
  const section = useCurrentSection();
  const title = usePageChromeStore((state) => state.title);
  const back = useStoredBackLink();
  const SectionIcon = section?.icon;
  const middle = back && back.link.to !== section?.to ? back : null;
  const current = title && title !== section?.label ? title : null;

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-canvas px-5">
      <nav aria-label="Breadcrumbs" className="min-w-0 flex-1">
        <ol className="flex min-w-0 items-center gap-1.5 text-footnote font-medium text-ink-muted">
          {section && SectionIcon ? (
            <li className="flex min-w-0 shrink-0 items-center">
              <Link to={section.to} activeOptions={{ exact: true, includeSearch: false }}
                className="flex items-center gap-2 rounded-chip px-1 py-0.5 transition-colors hover-device:hover:text-ink">
                <SectionIcon aria-hidden className="size-4 shrink-0 text-ink-subtle" />
                <span className={current || middle ? undefined : 'text-ink'}>{section.label}</span>
              </Link>
            </li>
          ) : null}
          {middle ? (
            <li className="flex min-w-0 items-center gap-1.5">
              <ChevronRight aria-hidden className="size-3.5 shrink-0 text-line-strong" />
              <Link {...middle.link} className="truncate rounded-chip px-1 py-0.5 transition-colors hover-device:hover:text-ink">{middle.label}</Link>
            </li>
          ) : null}
          {current ? (
            <li className="flex min-w-0 items-center gap-1.5">
              <ChevronRight aria-hidden className="size-3.5 shrink-0 text-line-strong" />
              <span aria-current="page" className="truncate px-1 text-ink">{current}</span>
            </li>
          ) : null}
        </ol>
      </nav>
      <ThemeToggle />
    </header>
  );
};
