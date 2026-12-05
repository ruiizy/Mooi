import { backupLink, deploymentLink, sessionLink } from '@/app/paths';
import type { Session } from '@/features/sessions/types/Session';
import type { AppLink } from '@/shared/router/AppLink';

/** Where a session's conversation is read: its own screen, or the chat tab of its platform page. */
export const sessionChatLink = (session: Session): AppLink => {
  if (session.kind === 'production') return { ...deploymentLink(session.projectId), search: { tab: 'chat' } };
  if (session.kind === 'backup') return { ...backupLink(session.projectId), search: { tab: 'chat' } };
  return sessionLink(session.projectId, session.id);
};
