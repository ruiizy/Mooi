import { useCallback } from 'react';
import { useNavigate, useRouterState } from '@tanstack/react-router';
import type { AppSearch } from '@/shared/router/AppLink';

/**
 * A view kept in the URL (`?tab=files`), so reloads, shared links and Back keep it. Switching
 * replaces the history entry and keeps the scroll position: tabs are views of one screen, not steps
 * to go back through. Subscribes to its own key only.
 */
export const useTabParam = <T extends string>(ids: readonly T[], fallback: T, param = 'tab'): [T, (id: T) => void] => {
  const raw = useRouterState({ select: (state) => (state.location.search as AppSearch)[param] });
  const navigate = useNavigate();
  const value = raw !== undefined && (ids as readonly string[]).includes(raw) ? (raw as T) : fallback;

  const setValue = useCallback((id: T) => {
    void navigate({ to: '.', search: (current: AppSearch) => ({ ...current, [param]: id === fallback ? undefined : id }), replace: true, resetScroll: false });
  }, [navigate, fallback, param]);

  return [value, setValue];
};
