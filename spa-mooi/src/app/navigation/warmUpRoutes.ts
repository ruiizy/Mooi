import type { AnyRoute, AnyRouter } from '@tanstack/react-router';

/** Chunks a screen renders on arrival behind its own `lazy` (the chat's Markdown renderer). */
const ARRIVAL_CHUNKS: (() => Promise<unknown>)[] = [
  () => import('@/features/sessions/components/chat/MarkdownContent'),
];

/** Screens nobody reaches by tapping inside the shell. */
const SKIPPED = new Set(['/login', '/account/github/callback']);

const whenIdle = (task: () => void): void => {
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(task, { timeout: 2000 });
  else window.setTimeout(task, 150);
};

let warming = false;

/**
 * Fetches every screen chunk ahead of time, one per idle period once the shell is on screen and in
 * route order (tab bar destinations first), so a tap never waits on the network; links also preload
 * their own screen on intent. Skipped on data saver. A failed fetch is left to the navigation that
 * needs it, which retries and reports it.
 */
export const warmUpRoutes = (router: AnyRouter): void => {
  if (warming || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
  warming = true;
  const queue: (() => Promise<unknown>)[] = [
    ...(Object.values(router.routesById) as AnyRoute[]).filter((route) => !SKIPPED.has(route.fullPath))
      .map((route) => async () => router.loadRouteChunk(route)),
    ...ARRIVAL_CHUNKS,
  ];
  const next = () => {
    const load = queue.shift();
    if (load) void load().catch(() => undefined).finally(() => whenIdle(next));
  };
  whenIdle(next);
};
