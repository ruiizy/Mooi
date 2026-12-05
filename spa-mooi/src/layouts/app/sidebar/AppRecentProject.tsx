import { Link } from '@tanstack/react-router';
import { projectLink } from '@/app/paths';
import { AppRecentSession } from '@/layouts/app/sidebar/AppRecentSession';
import type { RecentProject } from '@/layouts/app/types/RecentProject';
import { Initials } from '@/shared/components/data-display/Initials';

interface AppRecentProjectProps {
  entry: RecentProject;
}

/** A Recent project and, threaded beneath it, the conversations it still has open. */
export const AppRecentProject = ({ entry }: AppRecentProjectProps) => (
  <div>
    <Link
      {...projectLink(entry.project.id)}
      activeOptions={{ exact: true, includeSearch: false }}
      className="flex h-9 items-center gap-2.5 rounded-control px-2.5 text-footnote font-medium text-ink-muted transition-colors duration-150 hover-device:hover:bg-surface/60 hover-device:hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand data-[status=active]:bg-surface data-[status=active]:text-ink data-[status=active]:shadow-card data-[status=active]:ring-1 data-[status=active]:ring-line"
    >
      <Initials value={entry.project.name} size="sm" />
      <span className="min-w-0 flex-1 truncate">{entry.project.name}</span>
      {entry.sessions.length > 0 ? (
        <span className="shrink-0 text-caption font-semibold text-ink-subtle tabular-nums"
          aria-label={`${entry.sessions.length} open ${entry.sessions.length === 1 ? 'conversation' : 'conversations'}`}>
          {entry.sessions.length}
        </span>
      ) : null}
    </Link>

    {entry.sessions.length > 0 ? (
      <ul aria-label={`Open conversations in ${entry.project.name}`}
        className="mt-0.5 mb-1 ml-[22px] flex flex-col gap-0.5 border-l border-line pl-1.5">
        {entry.sessions.map((session) => (
          <AppRecentSession key={session.id} session={session} />
        ))}
      </ul>
    ) : null}
  </div>
);
