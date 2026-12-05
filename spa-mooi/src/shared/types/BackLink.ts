/** Where a detail screen's back button leads; carried in the router state by the screen that opened it. */
import type { AppLink } from '@/shared/router/AppLink';

export interface BackLink {
  link: AppLink;
  /** Destination name, e.g. "Sessions" for "Back to Sessions". */
  label: string;
}
