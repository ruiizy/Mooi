import { createRootRoute, createRoute, createRouter, lazyRouteComponent, Outlet, redirect } from '@tanstack/react-router';
import { installNavigationGuards } from '@/app/navigation/installNavigationGuards';
import { installScreenSettle } from '@/app/navigation/installScreenSettle';
import { parseSearch, stringifySearch } from '@/app/navigation/search';
import { ScreenError } from '@/app/ScreenError';
import { ROUTES } from '@/app/routes';
import { AppLayout } from '@/layouts/app/AppLayout';
import type { AppSearch } from '@/shared/router/AppLink';
import { GuestRoute } from '@/shared/router/GuestRoute';
import { ProtectedRoute } from '@/shared/router/ProtectedRoute';
import { RoleRoute } from '@/shared/router/RoleRoute';
import { RouteErrorBoundary } from '@/shared/components/RouteErrorBoundary';
import type { BackLink } from '@/shared/types/BackLink';

const rootRoute = createRootRoute({
  // One flat query string for every screen (`?tab=files`): each screen reads only the keys it owns.
  validateSearch: (search: Record<string, unknown>): AppSearch => search as AppSearch,
  component: Outlet,
});

/**
 * Every screen lives behind a session. The application is a workspace, not a site: the guest tree
 * holds the login screen alone and even the not-found route sits inside the protected tree, so an
 * unknown path reached signed out lands on the login screen rather than on a dead end.
 */
// The trees and the shell itself fail on a recoverable full screen (`RouteErrorBoundary`); a screen
// inside the shell fails in place, with the shell still usable (`ScreenError`, the default).
const guestRoute = createRoute({ getParentRoute: () => rootRoute, id: 'guest', component: GuestRoute, errorComponent: RouteErrorBoundary });
const protectedRoute = createRoute({ getParentRoute: () => rootRoute, id: 'protected', component: ProtectedRoute, errorComponent: RouteErrorBoundary });
/** The persistent shell: mounted once for every signed-in screen, only its `Outlet` changes. */
const shellRoute = createRoute({ getParentRoute: () => protectedRoute, id: 'shell', component: AppLayout, errorComponent: RouteErrorBoundary });
const adminOnlyRoute = createRoute({ getParentRoute: () => shellRoute, id: 'admin-only', component: () => <RoleRoute role="admin" /> });

const immersive = { immersive: true };
const inShell = () => shellRoute;

/**
 * Every screen is its own chunk, loaded before the router renders it: the current screen stays on
 * screen until the next one is ready (never a blank frame), links preload theirs on intent (touch
 * start, hover) and the shell warms the rest up while idle (`warmUpRoutes`).
 */
const routeTree = rootRoute.addChildren([
  guestRoute.addChildren([
    createRoute({ getParentRoute: () => guestRoute, path: ROUTES.login, component: lazyRouteComponent(() => import('@/pages/LoginPage'), 'LoginPage') }),
  ]),
  protectedRoute.addChildren([
    shellRoute.addChildren([
      createRoute({ getParentRoute: inShell, path: ROUTES.root, beforeLoad: () => { throw redirect({ to: ROUTES.projects, replace: true }); } }),
      // In warm-up order: the tab bar's destinations first, then the screens they open, then the rest.
      createRoute({ getParentRoute: inShell, path: ROUTES.projects, component: lazyRouteComponent(() => import('@/pages/ProjectsPage'), 'ProjectsPage') }),
      createRoute({ getParentRoute: inShell, path: ROUTES.sessions, component: lazyRouteComponent(() => import('@/pages/SessionsPage'), 'SessionsPage') }),
      createRoute({ getParentRoute: inShell, path: ROUTES.todos, component: lazyRouteComponent(() => import('@/pages/TodosPage'), 'TodosPage') }),
      createRoute({ getParentRoute: inShell, path: ROUTES.deployments, component: lazyRouteComponent(() => import('@/pages/DeploymentsPage'), 'DeploymentsPage') }),
      createRoute({ getParentRoute: inShell, path: ROUTES.project, component: lazyRouteComponent(() => import('@/pages/ProjectPage'), 'ProjectPage') }),
      createRoute({ getParentRoute: inShell, path: ROUTES.session, component: lazyRouteComponent(() => import('@/pages/SessionPage'), 'SessionPage'), staticData: immersive }),
      createRoute({ getParentRoute: inShell, path: ROUTES.deployment, component: lazyRouteComponent(() => import('@/pages/ProjectDeploymentPage'), 'ProjectDeploymentPage'), staticData: immersive }),
      createRoute({ getParentRoute: inShell, path: ROUTES.backups, component: lazyRouteComponent(() => import('@/pages/BackupsPage'), 'BackupsPage') }),
      createRoute({ getParentRoute: inShell, path: ROUTES.backup, component: lazyRouteComponent(() => import('@/pages/ProjectBackupPage'), 'ProjectBackupPage'), staticData: immersive }),
      createRoute({ getParentRoute: inShell, path: ROUTES.account, component: lazyRouteComponent(() => import('@/pages/AccountPage'), 'AccountPage') }),
      createRoute({ getParentRoute: inShell, path: ROUTES.githubCallback, component: lazyRouteComponent(() => import('@/pages/GithubCallbackPage'), 'GithubCallbackPage') }),
      adminOnlyRoute.addChildren([
        createRoute({ getParentRoute: () => adminOnlyRoute, path: ROUTES.admin, component: lazyRouteComponent(() => import('@/pages/AdminPage'), 'AdminPage') }),
      ]),
      createRoute({ getParentRoute: inShell, path: '$', component: lazyRouteComponent(() => import('@/pages/NotFoundPage'), 'NotFoundPage') }),
    ]),
  ]),
]);

export const router = createRouter({
  routeTree,
  basepath: import.meta.env.BASE_URL,
  parseSearch,
  stringifySearch,
  defaultPreload: 'intent',
  defaultStructuralSharing: true,
  defaultErrorComponent: ScreenError,
  // Screens scroll inside the shell's `main`, not the window: a new screen starts at its top, Back
  // and Forward return to where each history entry was left (across reloads of the tab), and
  // same-screen updates (a tab in the query string) navigate with `resetScroll: false`.
  scrollRestoration: true,
  scrollToTopSelectors: ['[data-scroll-restoration-id="page"]'],
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
  interface StaticDataRouteOption {
    /** A full-screen tool that brings its own header with a back button: the phone bars step aside. */
    immersive?: boolean;
  }
}

declare module '@tanstack/history' {
  interface HistoryState {
    /** Where the opened screen's back button leads (see `useBackLink`). */
    backLink?: BackLink;
  }
}

installNavigationGuards(router);
installScreenSettle(router);
