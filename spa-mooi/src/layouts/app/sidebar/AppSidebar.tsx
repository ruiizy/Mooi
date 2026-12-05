import { useRef } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { ROUTES } from '@/app/routes';
import { AppAccountMenu } from '@/layouts/app/account/AppAccountMenu';
import { useNavLinks } from '@/layouts/app/navigation/useNavLinks';
import { AppSidebarItem } from '@/layouts/app/sidebar/AppSidebarItem';
import { AppSidebarProjects } from '@/layouts/app/sidebar/AppSidebarProjects';
import { IconButton } from '@/shared/components/actions/IconButton';
import { Logo } from '@/shared/components/brand/Logo';
import { Eyebrow } from '@/shared/components/data-display/Eyebrow';
import { useSlidingIndicator } from '@/shared/components/navigation/useSlidingIndicator';
import { cn } from '@/shared/utils/cn';
import { useSidebarStore } from '@/stores/sidebarStore';

interface AppSidebarProps {
  className?: string;
}

/**
 * The desktop rail: brand, destinations, recent projects and the account. Collapses to icons
 * (remembered per device). The active destination is lifted onto one surface with a brand bar at its
 * edge, which slides to the next destination on the indicator spring (`useSlidingIndicator`).
 */
export const AppSidebar = ({ className }: AppSidebarProps) => {
  const links = useNavLinks();
  const collapsed = useSidebarStore((state) => state.collapsed);
  const toggle = useSidebarStore((state) => state.toggleCollapsed);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const nav = useRef<HTMLElement>(null);
  const surface = useRef<HTMLSpanElement>(null);
  useSlidingIndicator(nav, surface, 'a[aria-current="page"]', `${pathname}|${collapsed}|${links.length}`);

  return (
    <aside aria-label="Sidebar" className={cn('flex flex-col transition-[width] duration-300 ease-sheet', collapsed ? 'w-[72px]' : 'w-[252px]', className)}>
      <div className={cn('flex h-16 shrink-0 items-center gap-2', collapsed ? 'flex-col justify-center pt-3' : 'justify-between pr-2 pl-5')}>
        <Link to={ROUTES.projects} aria-label="Projects"
          className="rounded-control transition-opacity hover-device:hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand">
          <Logo compact={collapsed} />
        </Link>
        <IconButton icon={collapsed ? PanelLeftOpen : PanelLeftClose} label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} size="sm" onClick={toggle}
          aria-expanded={!collapsed} />
      </div>

      <nav ref={nav} aria-label="Main" className={cn('relative flex flex-col gap-0.5 px-3', collapsed ? 'pt-6' : 'pt-2')}>
        <span ref={surface} aria-hidden className="pointer-events-none absolute top-0 left-0 origin-top-left rounded-control bg-surface opacity-0 shadow-card ring-1 ring-line">
          <span className="absolute top-1/2 -left-3 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-brand-gradient" />
        </span>
        {collapsed ? null : <Eyebrow className="px-2.5 pb-2">Workspace</Eyebrow>}
        {links.map((link) => <AppSidebarItem key={link.id} link={link} collapsed={collapsed} />)}
      </nav>

      {collapsed ? <div className="min-h-0 flex-1" /> : <AppSidebarProjects />}

      <div className="shrink-0 p-3">
        <div className="rounded-xl border border-line bg-surface/70 p-1 shadow-card">
          <AppAccountMenu collapsed={collapsed} />
        </div>
      </div>
    </aside>
  );
};
