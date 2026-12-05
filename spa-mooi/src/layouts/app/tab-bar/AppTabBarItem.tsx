import type { LucideIcon } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import type { AppNavLink } from '@/layouts/app/types/AppNavLink';
import { cn } from '@/shared/utils/cn';
import { formatCount } from '@/shared/utils/formatCount';

interface AppTabBarItemProps {
  link: AppNavLink;
}

const itemClass = 'group/tab relative flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[10.5px] leading-tight font-semibold tracking-[0.01em] transition-[color,opacity,transform] duration-150 active:scale-[0.96] active:opacity-70 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-brand';

/** The icon sits centred in a pill tinted while active: switching tabs changes colour only, nothing moves. */
export const TabIcon = ({ icon: Icon, active }: { icon: LucideIcon; active: boolean }) => (
  <span className="relative flex h-7 w-14 items-center justify-center">
    <span aria-hidden className={cn('absolute inset-0 rounded-full bg-brand-soft transition-opacity duration-150',
      active ? 'opacity-100' : 'opacity-0')} />
    <Icon aria-hidden className="relative size-5.5" strokeWidth={active ? 2.25 : 2} />
  </span>
);

export const TabBadge = ({ count }: { count: number }) => (
  <span className="absolute top-0.5 left-[calc(50%+6px)] inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-warning-dot px-1 text-[9.5px] font-bold text-white tabular-nums ring-2 ring-surface">
    {formatCount(count)}
  </span>
);

export const tabItemClass = (active: boolean): string => cn(itemClass, active ? 'text-brand-strong' : 'text-ink-subtle');

export const AppTabBarItem = ({ link }: AppTabBarItemProps) => {
  return (
    <Link to={link.to} activeOptions={{ exact: link.end, includeSearch: false }}
      activeProps={{ className: tabItemClass(true) }} inactiveProps={{ className: tabItemClass(false) }}
      aria-label={link.attention ? `${link.label}, ${link.attention} waiting for you` : link.tabLabel ? link.label : undefined}>
      {({ isActive }) => (
        <>
          <TabIcon icon={link.icon} active={isActive} />
          <span className="relative max-w-full truncate px-1">{link.tabLabel ?? link.label}</span>
          {link.attention ? <TabBadge count={link.attention} /> : null}
        </>
      )}
    </Link>
  );
};
