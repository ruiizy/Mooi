import { Link } from '@tanstack/react-router';
import { AgentProviderIcon } from '@/features/agents/components/AgentProviderIcon';
import { sessionChatLabel } from '@/features/sessions/lib/sessionChatLabel';
import { sessionChatLink } from '@/features/sessions/lib/sessionChatLink';
import { sessionKindIcon } from '@/features/sessions/lib/sessionKindIcon';
import { sessionStatusLabel, sessionStatusPulses, sessionStatusTone } from '@/features/sessions/lib/sessionStatusTone';
import type { Session } from '@/features/sessions/types/Session';
import { StatusDot } from '@/shared/components/data-display/StatusDot';
import { cn } from '@/shared/utils/cn';

interface AppRecentSessionProps {
  session: Session;
}

/** One open conversation under its project: what it is, and what its agent is doing right now. */
export const AppRecentSession = ({ session }: AppRecentSessionProps) => {
  const Icon = sessionKindIcon(session.kind);
  const label = sessionChatLabel(session);
  const status = sessionStatusLabel(session.status);

  return (
    <li>
      {/* Active on its own screen; a platform chat only on its page's chat tab (the link's `?tab=chat`). */}
      <Link
        {...sessionChatLink(session)}
        activeOptions={{ exact: true, includeSearch: true }}
        title={`${label} · ${status}`}
        className="flex min-h-11 items-center gap-2.5 rounded-control py-1.5 pr-2.5 pl-2.5 text-ink-muted transition-colors duration-150 hover-device:hover:bg-surface/60 hover-device:hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:min-h-10 data-[status=active]:bg-surface data-[status=active]:text-ink data-[status=active]:shadow-card data-[status=active]:ring-1 data-[status=active]:ring-line"
      >
        {session.kind === 'session'
          ? <AgentProviderIcon provider={session.provider} className="size-3.5" />
          : <Icon className="size-3.5 shrink-0 text-ink-subtle" aria-hidden />}
        <span className="min-w-0 flex-1">
          <span className={cn('block truncate text-xs font-medium', session.kind === 'session' && 'font-mono')}>{label}</span>
          <span className="mt-0.5 flex items-center gap-1.5 text-caption font-medium text-ink-subtle">
            <StatusDot tone={sessionStatusTone(session.status)} pulse={sessionStatusPulses(session.status)} />
            <span className="truncate">{status}</span>
          </span>
        </span>
      </Link>
    </li>
  );
};
