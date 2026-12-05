import { memo } from 'react';
import { deploymentLink } from '@/app/paths';
import type { Project } from '@/features/projects/types/Project';
import { ExternalLink } from 'lucide-react';
import { OperationStateBadge } from '@/features/production/components/operation/OperationStateBadge';
import type { ProductionDeployment } from '@/features/production/types/ProductionDeployment';
import { Badge } from '@/shared/components/data-display/Badge';
import { Initials } from '@/shared/components/data-display/Initials';
import { ListRow } from '@/shared/components/data-display/ListRow';
import { formatRelativeTime } from '@/shared/utils/formatRelativeTime';

interface ProductionProjectCardProps {
  project: Project;
  latest: ProductionDeployment | undefined;
}

/**
 * A project on the deployments landing: its last release and outcome, opening its production view.
 * The row is one link, so the service its last successful release runs on opens from a swipe.
 */
export const ProductionProjectCard = memo(({ project, latest }: ProductionProjectCardProps) => {
  const target = latest && latest.state === 'succeeded' ? latest.targets[0] : undefined;
  return <ListRow to={deploymentLink(project.id)} leading={<Initials value={project.name} size="md" />} title={project.name}
    subtitle={latest ? <><span className="font-mono text-ink-muted">{latest.releaseTag}</span> · {formatRelativeTime(latest.finishedAt ?? latest.startedAt)}
      {target ? <> · {target.label}</> : null}</> : 'Set up production'}
    trailing={latest ? <OperationStateBadge state={latest.state} /> : <Badge>Not deployed</Badge>}
    swipeActions={target ? [{ id: 'visit', label: 'Visit', icon: ExternalLink,
      onSelect: () => { window.open(target.url, '_blank', 'noopener,noreferrer'); } }] : undefined} />;
});
ProductionProjectCard.displayName = 'ProductionProjectCard';
