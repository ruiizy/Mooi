import { Skeleton } from '@/shared/components/feedback/Skeleton';

/** An operation's overview while it loads: the lifecycle card and its numbers. */
export const OperationOverviewSkeleton = () => (
  <div className="flex flex-col gap-4">
    <Skeleton className="h-56 rounded-panel" />
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-22 rounded-card" />)}</div>
  </div>
);
