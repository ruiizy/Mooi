import type { LinkOptions, RegisteredRouter } from '@tanstack/react-router';

/**
 * Where a link leads, as typed router options (`to`, `params`, `search`, `state`): built with the
 * helpers in `app/paths` or as `{ to: ROUTES.x }`, then spread into `Link` or passed to `navigate`.
 * Components that navigate take one of these, never a hand-built URL.
 */
export type AppLink = LinkOptions<RegisteredRouter, string, string>;

/** The query string, flat strings only (`?tab=files&filter=live`), as the router parses it. */
export type AppSearch = Partial<Record<string, string>>;
