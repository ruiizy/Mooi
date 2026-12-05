import type { AppSearch } from '@/shared/router/AppLink';

/**
 * The query string as plain strings, the way the server and GitHub write it. The router's default
 * would read `?code=0123` or a long numeric code as JSON and change its value.
 */
export const parseSearch = (search: string): AppSearch => Object.fromEntries(new URLSearchParams(search));

export const stringifySearch = (search: Record<string, unknown>): string => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  const query = params.toString();
  return query ? `?${query}` : '';
};
