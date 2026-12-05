import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { Compass } from 'lucide-react';
import type { Project } from '@/features/projects/types/Project';
import { OperationOverviewSkeleton } from '@/features/production/components/operation/OperationOverviewSkeleton';
import { Pending } from '@/shared/components/feedback/Pending';
import { Skeleton } from '@/shared/components/feedback/Skeleton';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { BackButton } from '@/shared/components/navigation/BackButton';
import { buttonStyles } from '@/shared/styles/buttonStyles';
import type { BackLink } from '@/shared/types/BackLink';
import { useProjectsStore } from '@/stores/projectsStore';

interface OperationProjectGateProps {
  projectId: string | undefined;
  back: BackLink;
  children: (project: Project) => ReactNode;
}

/**
 * Resolves the project of a production or backup screen: its skeleton while the workspace loads,
 * a way back when the project is not part of it, and the screen itself once it is known.
 */
export const OperationProjectGate = ({ projectId, back, children }: OperationProjectGateProps) => {
  const project = useProjectsStore((state) => state.projects.find((item) => item.id === projectId));
  const loading = useProjectsStore((state) => state.status === 'idle' || state.status === 'loading');

  return (
    <Pending pending={!project && loading} placeholder={<GateFrame back={back} loading><div className="mx-auto max-w-6xl"><OperationOverviewSkeleton /></div></GateFrame>}>
      {() => project ? children(project) : <GateFrame back={back}>
        <EmptyState icon={Compass} title="Project not found" description="This project is not part of your workspace, or it was removed.">
          <Link {...back.link} className={buttonStyles('secondary', 'md')}>Back to {back.label}</Link>
        </EmptyState>
      </GateFrame>}
    </Pending>
  );
};

/** The screen's frame before the project is known: a way back over the body. */
const GateFrame = ({ back, loading = false, children }: { back: BackLink; loading?: boolean; children: ReactNode }) => (
  <div className="flex h-full min-h-0 flex-col">
    <div className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-gutter">
      <BackButton back={back} compact={loading} />
      {loading ? <Skeleton className="h-5 w-40" /> : null}
    </div>
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-gutter">{children}</div>
  </div>
);
