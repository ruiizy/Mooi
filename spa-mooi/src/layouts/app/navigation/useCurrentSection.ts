import { useRouterState } from '@tanstack/react-router';
import { appNavLinks } from '@/layouts/app/navigation/appNavLinks';
import type { AppNavLink } from '@/layouts/app/types/AppNavLink';

const sectionOf = (pathname: string): AppNavLink | undefined => appNavLinks
  .filter((link) => pathname === link.to || pathname.startsWith(`${link.to}/`))
  .sort((a, b) => b.to.length - a.to.length)[0];

/**
 * The top-level section the current path belongs to, by the longest matching link. Subscribes to
 * the section alone, so the shell's bars re-render only when it changes, not on every navigation.
 */
export const useCurrentSection = (): AppNavLink | undefined =>
  useRouterState({ select: (state) => sectionOf(state.location.pathname) });
