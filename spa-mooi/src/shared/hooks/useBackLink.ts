import { useRouterState } from '@tanstack/react-router';
import type { BackLink } from '@/shared/types/BackLink';

/** History state outlives the code that wrote it (reloads, old entries): only a well-formed in-app link is trusted. */
const isBackLink = (value: unknown): value is BackLink => {
  if (typeof value !== 'object' || value === null) return false;
  const { link, label } = value as Partial<BackLink>;
  const to = (link as { to?: unknown } | undefined)?.to;
  return typeof label === 'string' && typeof to === 'string' && to.startsWith('/') && !to.startsWith('//');
};

/** The back destination the opening screen left in the history state with `backLinkState`, if any. */
export const useStoredBackLink = (): BackLink | undefined =>
  useRouterState({
    select: (state) => (isBackLink(state.location.state.backLink) ? state.location.state.backLink : undefined),
    // The entry's own object: a new one only when the location changes.
    structuralSharing: false,
  });

/**
 * The back destination the opening screen left in the history state (it survives reloads of the
 * same history entry), or `fallback` for deep links and every other way in.
 */
export const useBackLink = (fallback: BackLink): BackLink => useStoredBackLink() ?? fallback;
