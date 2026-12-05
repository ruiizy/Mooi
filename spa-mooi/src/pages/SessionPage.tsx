import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { Compass } from 'lucide-react';
import { projectLink } from '@/app/paths';
import { ROUTES } from '@/app/routes';
import { useProjects } from '@/features/projects/hooks/useProjects';
import { findProject } from '@/features/projects/lib/findProject';
import { ChatPanel } from '@/features/sessions/components/chat/ChatPanel';
import { SessionWorkspace } from '@/features/sessions/components/SessionWorkspace';
import { DeploymentTestedBar } from '@/features/sessions/components/deploy/DeploymentTestedBar';
import { deploymentAvailable } from '@/features/sessions/lib/deploymentAvailable';
import { WorkspaceHeader } from '@/features/sessions/components/WorkspaceHeader';
import { useProjectSessions } from '@/features/sessions/hooks/useProjectSessions';
import { useSession } from '@/features/sessions/hooks/useSession';
import { useSessionStream } from '@/features/sessions/hooks/useSessionStream';
import { Card } from '@/shared/components/data-display/Card';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { useBackLink } from '@/shared/hooks/useBackLink';
import { buttonStyles } from '@/shared/styles/buttonStyles';
import { useSessionsStore } from '@/stores/sessionsStore';

export const SessionPage = () => {
  const { projectId, sessionId } = useParams({ strict: false });
  const navigate = useNavigate();
  const { projects, status: projectsStatus } = useProjects();
  const project = findProject(projects, projectId);
  const {
    session,
    loading: sessionLoading,
    error: sessionError,
    busy,
    actionError,
    send,
    queue,
    unqueue,
    interrupt,
    recover,
    compact,
    clearConversation,
    allowPermission,
    denyPermission,
    answer,
    modelOptions,
    modelLoading,
    modelError,
    updateConfiguration,
    updateContextHandover,
    updateLimitsResume,
  } = useSession(sessionId);
  useSessionStream(sessionId);
  const { close, busy: closing, actionError: closeError } = useProjectSessions(projectId);
  const transcript = useSessionsStore((state) => (sessionId ? state.byId[sessionId] : undefined));
  const back = useBackLink(project ? { link: projectLink(project.id), label: project.name } : { link: { to: ROUTES.projects }, label: 'projects' });

  if (!project || !session) {
    const stillLoading = projectsStatus === 'loading' || projectsStatus === 'idle' || sessionLoading;

    if (stillLoading) {
      return (
        <div className="flex h-full min-h-0 flex-col gap-4 px-4 py-6 lg:px-6">
          <Card className="h-16 shrink-0 animate-pulse-soft" />
          <Card className="min-h-0 flex-1 animate-pulse-soft" />
        </div>
      );
    }

    return (
      <div className="px-4 py-8 lg:px-6">
        <EmptyState
          icon={Compass}
          title="Session not found"
          description={sessionError ?? 'This session is not part of your workspace.'}
        >
          <Link {...back.link} className={buttonStyles('secondary', 'md')}>
            Back to {back.label}
          </Link>
        </EmptyState>
      </div>
    );
  }

  const isTerminal = session.status === 'failed' || session.status === 'closed';
  const entries = transcript?.entries ?? [];
  const pending = transcript?.pending ?? [];
  const streamState = transcript?.streamState ?? 'closed';
  const deployEnabled = deploymentAvailable(project, session.deployment);

  const handleClose = () => close(session.id).then((closed) => {
    if (closed) navigate({ ...back.link, replace: true });
    return closed;
  });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <WorkspaceHeader
        key={`header-${session.id}`}
        project={project}
        back={back}
        session={session}
        deployEnabled={deployEnabled}
        onClose={handleClose}
        closeBusy={closing}
        closeError={closeError}
      />

      {isTerminal ? (
        <div role="status" className="max-h-[30dvh] shrink-0 overflow-y-auto border-b border-line bg-surface-2 px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1 basis-48">
              <p className="text-sm font-semibold text-ink">{session.status === 'failed' ? 'This session failed' : 'This session is closed'}</p>
              <p className="mt-1 break-words text-sm text-ink-muted">{session.detail ?? 'Your conversation is available below. Start a new session to continue.'}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link {...back.link} className={buttonStyles('secondary', 'sm')}>Back to {back.label}</Link>
            </div>
          </div>
        </div>
      ) : null}
      <SessionWorkspace key={`workspace-${session.id}`} sessionId={session.id} deployEnabled={deployEnabled}>
        <div className="flex h-full min-h-0 flex-col">
          <DeploymentTestedBar session={session} busy={busy} onClear={clearConversation} />
          <div className="min-h-0 flex-1">
            <ChatPanel
              session={session}
              entries={entries}
              pending={pending}
              streamState={streamState}
              synced={transcript?.synced ?? false}
              busy={busy}
              modelOptions={modelOptions}
              modelLoading={modelLoading}
              modelError={modelError}
              actionError={actionError}
              onSend={send}
              onQueue={queue}
              onUnqueue={unqueue}
              onInterrupt={interrupt}
              onRecover={recover}
              onCompact={compact}
              onClear={clearConversation}
              onConfigurationChange={(configuration) => void updateConfiguration(configuration)}
              onContextHandoverChange={(percent) => void updateContextHandover(percent)}
              onLimitsResumeChange={(autoResume) => void updateLimitsResume(autoResume)}
              onAllowPermission={(requestId, updatedInput) => void allowPermission(requestId, updatedInput)}
              onDenyPermission={(requestId, message) => void denyPermission(requestId, message)}
              onAnswerQuestion={(requestId, answers) => void answer(requestId, answers)}
            />
          </div>
        </div>
      </SessionWorkspace>
    </div>
  );
};
