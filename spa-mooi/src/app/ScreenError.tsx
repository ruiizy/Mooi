import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router';
import { ROUTES } from '@/app/routes';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { Page } from '@/shared/components/layout/Page';
import { PageHeader } from '@/shared/components/layout/PageHeader';
import { PageSection } from '@/shared/components/layout/PageSection';
import { buttonStyles } from '@/shared/styles/buttonStyles';

/**
 * A screen that crashed while rendering. Every route's error boundary renders it in place of the
 * failed screen only, so the shell stays usable; leaving the screen or retrying clears it.
 */
export const ScreenError = ({ error, reset }: ErrorComponentProps) => {
  const router = useRouter();
  const retry = () => {
    reset();
    void router.invalidate();
  };

  return (
    <Page width="narrow">
      <PageHeader title="Something went wrong" largeTitle={false} />
      <PageSection>
        <ErrorState title="This screen could not be shown" description={error instanceof Error ? error.message : String(error)} onRetry={retry} />
        <div className="mt-4 flex justify-center">
          <Link to={ROUTES.projects} className={buttonStyles('secondary', 'md')}>Go to projects</Link>
        </div>
      </PageSection>
    </Page>
  );
};
