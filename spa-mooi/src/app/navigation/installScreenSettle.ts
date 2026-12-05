import type { AnyRouter } from '@tanstack/react-router';
import { settleScreen } from '@/shared/motion/settle';

/**
 * Every new screen (the first one, and each path change after it) settles its content in once the
 * router has rendered it. Registered after the router's own scroll restoration, which also runs on
 * `onRendered`, so the cascade measures what is really in view. Same-screen updates (a tab or a
 * filter in the query string) swap their content at once.
 */
export const installScreenSettle = (router: AnyRouter): void => {
  router.subscribe('onRendered', ({ fromLocation, pathChanged }) => {
    if (fromLocation && !pathChanged) return;
    settleScreen({
      page: document.querySelector<HTMLElement>('[data-scroll-restoration-id="page"]'),
      bar: document.querySelector<HTMLElement>('[data-page-bar-slot]'),
    });
  });
};
