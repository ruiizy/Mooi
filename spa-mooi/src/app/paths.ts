import { linkOptions } from '@tanstack/react-router';
import { ROUTES } from '@/app/routes';
import type { AppSearch } from '@/shared/router/AppLink';

/** Typed destinations of the screens with parameters: spread into `Link`, pass to `navigate` or keep as an `AppLink`. */
export const projectLink = (projectId: string, search?: AppSearch) =>
  linkOptions({ to: ROUTES.project, params: { projectId }, search });

export const sessionLink = (projectId: string, sessionId: string) =>
  linkOptions({ to: ROUTES.session, params: { projectId, sessionId } });

export const deploymentLink = (projectId: string) => linkOptions({ to: ROUTES.deployment, params: { projectId } });

export const backupLink = (projectId: string) => linkOptions({ to: ROUTES.backup, params: { projectId } });
