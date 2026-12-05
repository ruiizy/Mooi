import { Skeleton } from '@/shared/components/feedback/Skeleton';
import { cn } from '@/shared/utils/cn';

interface ListSkeletonProps {
  rows?: number;
  /** Each row's height utility, matching the rows it stands for. */
  rowClassName?: string;
}

/** A `ListGroup` of `ListRow`s while it loads: leading, title and subtitle, trailing. */
export const ListSkeleton = ({ rows = 4, rowClassName = 'min-h-16' }: ListSkeletonProps) => (
  <ul aria-hidden className="min-w-0 divide-y divide-line overflow-hidden rounded-card border border-line bg-surface shadow-card">
    {Array.from({ length: rows }, (_, index) => (
      <li key={index} className={cn('flex items-center gap-3 px-4 py-2.5', rowClassName)}>
        <Skeleton className="size-9 shrink-0 rounded-control" />
        <span className="flex min-w-0 flex-1 flex-col gap-2">
          <Skeleton className="h-3.5 w-2/5" />
          <Skeleton className="h-3 w-3/5" />
        </span>
        <Skeleton className="h-6 w-20 shrink-0 rounded-full" />
      </li>
    ))}
  </ul>
);
