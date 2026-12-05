/**
 * Every screen's path, in TanStack Router syntax (`$param`). `root` only redirects: the signed-in
 * player lands on their projects, which is the workspace itself. Links to screens with parameters
 * are built with the typed helpers in `app/paths`.
 */
export const ROUTES = {
  root: '/',
  login: '/login',
  projects: '/projects',
  project: '/projects/$projectId',
  session: '/projects/$projectId/sessions/$sessionId',
  sessions: '/sessions',
  todos: '/todos',
  deployments: '/deployments',
  deployment: '/deployments/$projectId',
  backups: '/backups',
  backup: '/backups/$projectId',
  account: '/account',
  githubCallback: '/account/github/callback',
  admin: '/admin',
} as const;
