import type { AnyRouter } from '@tanstack/react-router';
import { releaseOverlaysForNavigation } from '@/shared/components/overlays/stack/overlayStack';

/**
 * Every navigation (links, `useNavigate`, `Navigate`, redirects) passes through `router.navigate`.
 * Open overlays give their history entries back first: a push from an open overlay takes over its
 * entry, so Back from the new screen returns to the screen behind the overlay, never to the overlay
 * (see `releaseOverlaysForNavigation`); overlays still mounted after the navigation close. Screens
 * swap instantly inside the still shell: what moves is the new screen's content, which settles in
 * (`useScreenSettle`).
 */
export const installNavigationGuards = (router: AnyRouter): void => {
  const navigate = router.navigate;
  router.navigate = (async (options) => {
    const release = await releaseOverlaysForNavigation({ replace: Boolean(options.replace) });
    await navigate({ ...options, replace: release.replace });
    release.finish();
  }) as typeof navigate;
};
