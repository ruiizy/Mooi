import { useMemo } from 'react';
import { AppRecentProject } from '@/layouts/app/sidebar/AppRecentProject';
import { recentProjects } from '@/layouts/app/sidebar/recentProjects';
import { Eyebrow } from '@/shared/components/data-display/Eyebrow';
import { useProjectsStore } from '@/stores/projectsStore';
import { useSessionsStore } from '@/stores/sessionsStore';

/** Quiet projects shown at most; projects with open conversations are always listed on top. */
const SIDEBAR_PROJECTS = 6;

/**
 * Shortcuts to the latest projects, each with the conversations it still has open and what their
 * agents are doing; only rendered once there is a workspace, so no heading promises an empty list.
 */
export const AppSidebarProjects = () => {
  const projects = useProjectsStore((state) => state.projects);
  const sessions = useSessionsStore((state) => state.sessions);
  const recent = useMemo(() => recentProjects(projects, sessions, SIDEBAR_PROJECTS), [projects, sessions]);
  if (recent.length === 0) return <div className="min-h-0 flex-1" />;

  return (
    <div data-scroller className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-7 pb-3">
      <Eyebrow className="px-2.5">Recent projects</Eyebrow>
      <div className="mt-2 flex flex-col gap-0.5">
        {recent.map((entry) => <AppRecentProject key={entry.project.id} entry={entry} />)}
      </div>
    </div>
  );
};
