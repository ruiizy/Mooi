import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import type { AppLink } from '@/shared/router/AppLink';
import { ArrowUpRight, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { fetchProductionDeploymentDetail } from '@/features/production/api/productionHistoryApi';
import { OperationOutput } from '@/features/production/components/operation/OperationOutput';
import { OperationStateBadge } from '@/features/production/components/operation/OperationStateBadge';
import { PRODUCTION_DOCUMENTS } from '@/features/production/lib/productionDocuments';
import type { ProductionDeployment } from '@/features/production/types/ProductionDeployment';
import type { ProductionDeploymentDetail } from '@/features/production/types/ProductionDeploymentDetail';
import { ProductionTargetLink } from '@/features/production/components/ProductionTargetLink';
import { Button } from '@/shared/components/actions/Button';
import { Alert } from '@/shared/components/feedback/Alert';
import { Spinner } from '@/shared/components/feedback/Spinner';
import { Tabs } from '@/shared/components/navigation/Tabs';
import { ConfirmDialog } from '@/shared/components/overlays/confirm/ConfirmDialog';
import { Dialog } from '@/shared/components/overlays/dialog/Dialog';
import { buttonStyles } from '@/shared/styles/buttonStyles';
import { formatDate } from '@/shared/utils/formatDate';
import { formatDuration } from '@/shared/utils/formatDuration';
import { formatTime } from '@/shared/utils/formatTime';

interface ProductionDeploymentDetailDialogProps {
  deployment: ProductionDeployment;
  projectName: string;
  /** Shown from the cross-project history: leads to the project's production screen. */
  projectTo?: AppLink;
  onClose: () => void;
  onRedeploy?: () => void;
  onFix?: () => void;
  onDelete?: () => Promise<void>;
}

/** The saved files a tab can show; the deployment's targets are links, not a document. */
type ProductionDocumentKey = 'manifest' | 'script' | 'statusScript';
type DetailView = ProductionDocumentKey | 'output';

/** One recorded attempt: its result, the exact files it ran and its redacted output. */
export const ProductionDeploymentDetailDialog = ({ deployment, projectName, projectTo, onClose, onRedeploy, onFix, onDelete }: ProductionDeploymentDetailDialogProps) => {
  const [detail, setDetail] = useState<ProductionDeploymentDetail | null>(null);
  const [view, setView] = useState<DetailView>('output');
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchProductionDeploymentDetail(deployment.projectId, deployment.operationId)
      .then((result) => { if (active) setDetail(result); })
      .catch((failure: Error) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [deployment.projectId, deployment.operationId]);

  const remove = async () => {
    if (!onDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try { await onDelete(); }
    catch (failure) { setDeleteError((failure as Error).message); setDeleting(false); }
  };

  const files = detail?.files;
  const views = [{ id: 'output', label: 'Output' },
    ...PRODUCTION_DOCUMENTS.filter(({ key }) => key !== 'targets' && Boolean(files?.[key]))
      .map(({ key, name }) => ({ id: key as ProductionDocumentKey, label: name }))];
  const content = view === 'output' ? (detail?.logs.join('\n') || 'No output was recorded.') : files?.[view] ?? '';
  const finished = deployment.finishedAt;
  const settled = deployment.state !== 'running';

  return <>
    <Dialog open size="lg" onClose={onClose} title={`${deployment.releaseTag} · ${projectName}`}
      description={`${formatDate(deployment.startedAt)} at ${formatTime(deployment.startedAt)}${finished ? ` · took ${formatDuration(deployment.startedAt, finished)}` : ''}`}
      footer={<>
        {onDelete && settled ? <Button variant="ghost" icon={Trash2} onClick={() => setConfirmDelete(true)} className="text-danger sm:mr-auto">Delete from history</Button> : null}
        {projectTo ? <Link {...projectTo} className={buttonStyles('secondary', 'md')}><ArrowUpRight aria-hidden className="size-4" />Open project</Link> : null}
        {onFix && deployment.state === 'failed' ? <Button variant="secondary" icon={Sparkles} onClick={onFix}>Fix with agent</Button> : null}
        {onRedeploy && settled ? <Button variant="brand" icon={RotateCcw} onClick={onRedeploy}>Redeploy</Button> : null}
      </>}>
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
          <OperationStateBadge state={deployment.state} />
          {detail?.message ? <p className="min-w-0 flex-1 text-callout break-words text-ink-muted">{detail.message}</p> : null}
        </div>
        {deployment.targets.length > 0 ? <div className="flex flex-wrap items-center gap-2 rounded-control border border-line bg-surface-2 px-3.5 py-2.5">
          <span className="mr-1 text-footnote font-semibold text-ink-muted">Deployed to</span>
          {deployment.targets.map((target) => <ProductionTargetLink key={`${target.label}:${target.url}`} target={target}
            className="rounded-full bg-surface px-2.5 py-1" />)}
        </div> : null}
        {error ? <Alert tone="danger">{error}</Alert>
          : !detail ? <Spinner label="Loading deployment…" />
            : <>
              {views.length > 1 ? <Tabs items={views} value={view} onChange={(next) => setView(next as DetailView)} ariaLabel="Deployment content" /> : null}
              <OperationOutput content={content} kind={view === 'output' ? 'log' : 'file'} label={views.find((item) => item.id === view)?.label ?? 'Output'} />
              {!files ? <p className="text-footnote text-ink-subtle">This attempt predates saved file snapshots.</p> : null}
            </>}
      </div>
    </Dialog>
    <ConfirmDialog open={confirmDelete} onClose={() => setConfirmDelete(false)} onConfirm={() => void remove()} tone="danger" busy={deleting}
      error={deleteError} title="Delete from history?" confirmLabel="Delete saved data" cancelLabel="Keep it"
      description="Removes this entry, its files and its output from Mooi. The deployed service and the current configuration stay in place." />
  </>;
};
