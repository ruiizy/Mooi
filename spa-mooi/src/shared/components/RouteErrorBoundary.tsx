import { Link, type ErrorComponentProps } from '@tanstack/react-router';
import { TriangleAlert } from 'lucide-react';
import { ROUTES } from '@/app/routes';
import { Button } from '@/shared/components/actions/Button';
import { buttonStyles } from '@/shared/styles/buttonStyles';

const describe = (error: unknown): string => {
  if (error instanceof Error) return error.message;
  return typeof error === 'string' && error ? error : 'Unknown error';
};

const reload = () => window.location.reload();

/**
 * The error boundary of the route trees and of the shell itself: when there is no shell left to keep
 * (see `ScreenError` for a single screen), a recoverable full screen replaces the router's default.
 */
export const RouteErrorBoundary = ({ error }: ErrorComponentProps) => {

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col items-center px-4 py-24 text-center lg:px-6">
      <span className="flex size-14 items-center justify-center rounded-card bg-surface-2 text-danger">
        <TriangleAlert className="size-6" />
      </span>

      <h1 className="mt-8 text-title text-balance text-ink sm:text-large-title">
        Something went wrong
      </h1>
      <p className="mt-3 max-w-md text-base leading-relaxed text-ink-muted">
        This screen hit an unexpected error. Reload to try again, or head back to your projects.
      </p>
      <p className="mt-4 max-w-md font-mono text-xs text-ink-muted [overflow-wrap:anywhere]">{describe(error)}</p>

      <div className="mt-9 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
        <Button variant="brand" className="w-full sm:w-auto" onClick={reload}>
          Reload
        </Button>
        <Link to={ROUTES.projects} className={buttonStyles('secondary', 'md', 'w-full sm:w-auto')}>
          Go to projects
        </Link>
      </div>
    </div>
  );
};
