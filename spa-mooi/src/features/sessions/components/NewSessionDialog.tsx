import { useEffect, useRef, useState, type ReactNode } from 'react';
import { GitBranch } from 'lucide-react';
import type { AgentConnection } from '@/features/agents/types/AgentConnection';
import type { Project } from '@/features/projects/types/Project';
import { AgentModelFields } from '@/features/sessions/components/AgentModelFields';
import { useAgentModelChoice } from '@/features/sessions/hooks/useAgentModelChoice';
import { contextHandoverOptions, parseContextHandover } from '@/features/sessions/lib/contextHandover';
import type { CreateSessionRequest } from '@/features/sessions/types/CreateSessionRequest';
import { Button } from '@/shared/components/actions/Button';
import { Alert } from '@/shared/components/feedback/Alert';
import { SelectField } from '@/shared/components/forms/select/SelectField';
import { TextField } from '@/shared/components/forms/TextField';
import { Dialog } from '@/shared/components/overlays/dialog/Dialog';

interface NewSessionDialogProps {
  open: boolean;
  /** The project the session starts on; null until the picker has one. */
  project: Project | null;
  /** Shown first when the project is picked here (the Sessions overview) rather than given. */
  projectPicker?: ReactNode;
  connections: AgentConnection[];
  busy: boolean;
  actionError: string | null;
  onRefreshConnections: () => Promise<void>;
  onClose: () => void;
  onCreate: (request: CreateSessionRequest) => Promise<boolean>;
}

const slugify = (value: string): string => {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-+|-+$)/g, '');

  return slug.length > 0 ? slug : 'session';
};

const MAX_BRANCH_LENGTH = 120;
const BRANCH_PREFIX = 'feat/';

const randomSuffix = (): string => Math.random().toString(36).slice(2, 8);

/**
 * Suggest a fresh branch per opening; users can also reuse an existing remote branch.
 * Each session has its own clone, so matching branch names can run independently.
 */
const proposeBranchName = (projectName: string): string => {
  const suffix = randomSuffix();
  const slugBudget = MAX_BRANCH_LENGTH - BRANCH_PREFIX.length - suffix.length - 1;
  const slug = slugify(projectName).slice(0, Math.max(slugBudget, 1));

  return `${BRANCH_PREFIX}${slug}-${suffix}`;
};

export const NewSessionDialog = ({
  open,
  project,
  projectPicker,
  connections,
  busy,
  actionError,
  onRefreshConnections,
  onClose,
  onCreate,
}: NewSessionDialogProps) => {
  const [branch, setBranch] = useState('');
  const [refreshingConnections, setRefreshingConnections] = useState(false);
  const choice = useAgentModelChoice(open, connections);
  const [contextHandover, setContextHandover] = useState<number | null>(null);
  const defaultContextHandover = choice.selectedProvider?.defaultContextHandover ?? null;
  const wasOpenRef = useRef(false);
  const branchEditedRef = useRef(false);
  const projectName = project?.name ?? null;

  /**
   * Opening seeds the branch, and so does picking another project until the user edits it. Nothing
   * else does: a `connections` refresh (e.g. the account page linking a provider in another tab)
   * must not wipe what the user is typing.
   */
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      branchEditedRef.current = false;
      setRefreshingConnections(true);
      void onRefreshConnections().finally(() => setRefreshingConnections(false));
    }
    if (open && !branchEditedRef.current) setBranch(projectName ? proposeBranchName(projectName) : '');
    wasOpenRef.current = open;
  }, [open, projectName, onRefreshConnections]);

  // Each provider's catalog carries the administrator's default: a new account or adapter starts from it.
  useEffect(() => {
    setContextHandover(defaultContextHandover);
  }, [defaultContextHandover, choice.selectedProvider]);

  const canSubmit = !refreshingConnections && Boolean(project) && choice.ready && branch.trim().length > 0;

  const handleSubmit = () => {
    if (!project || !canSubmit) {
      return;
    }

    void onCreate({
      projectId: project.id,
      provider: choice.provider,
      adapter: choice.adapter || undefined,
      connectionId: choice.connectionId,
      model: choice.model,
      effort: choice.effort || null,
      contextHandover,
      branch: branch.trim(),
    }).then((succeeded) => {
      if (succeeded) {
        onClose();
      }
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="New session"
      description={project && !projectPicker ? `Start a live agent session on ${project.fullName}.`
        : 'Pick a project and start a live agent session on it.'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="brand" onClick={handleSubmit} disabled={busy || !canSubmit}>
            {busy ? 'Creating…' : 'Create session'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {projectPicker ? <div className="flex flex-col gap-2">
          <span className="text-footnote font-medium text-ink-muted">Project</span>
          {projectPicker}
        </div> : null}

        <AgentModelFields choice={choice} onLeave={onClose} />

        {choice.selectedProvider && !choice.selectedProvider.unavailable ? (
          <SelectField label="Context handover" value={contextHandover == null ? '' : String(contextHandover)}
            options={contextHandoverOptions(contextHandover)} onChange={(value) => setContextHandover(parseContextHandover(value))}
            hint="Past this context, the agent wraps up and leaves a progress file in docs/progress/ so a fresh conversation continues the task. You can change it later from the chat." />
        ) : null}

        {connections.length > 0 ? (
          <TextField label="Branch" value={branch} mono placeholder="feat/my-change" autoComplete="off" autoCapitalize="none"
            spellCheck={false} enterKeyHint="done" maxLength={MAX_BRANCH_LENGTH}
            leading={<GitBranch aria-hidden className="size-4 shrink-0 text-ink-subtle" />}
            onChange={(value) => {
              branchEditedRef.current = true;
              setBranch(value);
            }}
            hint={`Created from ${project?.defaultBranch ?? 'the default branch'}. Reusing this branch replaces its previous live session safely; the remote branch is never deleted.`} />
        ) : null}
      </div>

      {actionError ? <Alert tone="danger" className="mt-4">{actionError}</Alert> : null}
    </Dialog>
  );
};
