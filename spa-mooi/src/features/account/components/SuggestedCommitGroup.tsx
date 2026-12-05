import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { fetchSuggestedCommitPreferences, saveSuggestedCommitPreferences } from '@/features/account/api/suggestedCommitApi';
import type { SuggestedCommitLanguage, SuggestedCommitPreferences } from '@/features/account/types/SuggestedCommitPreferences';
import { Button } from '@/shared/components/actions/Button';
import { ListGroup } from '@/shared/components/data-display/ListGroup';
import { Alert } from '@/shared/components/feedback/Alert';
import { Skeleton } from '@/shared/components/feedback/Skeleton';
import { Switch } from '@/shared/components/forms/Switch';
import { SegmentedControl } from '@/shared/components/navigation/SegmentedControl';
import type { SegmentItem } from '@/shared/types/SegmentItem';

const languages: SegmentItem[] = [
  { id: 'en', label: 'English' },
  { id: 'es', label: 'Español' },
];

const ROW_CLASS = 'flex min-h-13 min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-surface px-4 py-2.5';

/**
 * Whether the merge dialog starts from an editable commit title suggested from the session (the
 * request and the work done), and in which language. Saved with the account, unlike the theme.
 */
export const SuggestedCommitGroup = () => {
  const [preferences, setPreferences] = useState<SuggestedCommitPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchSuggestedCommitPreferences()
      .then((loaded) => { if (active) setPreferences(loaded); })
      .catch((failure: unknown) => {
        if (active) setError(failure instanceof Error ? failure.message : 'Could not load suggested commit settings.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const update = async (next: SuggestedCommitPreferences) => {
    if (!preferences || saving) return;
    const previous = preferences;
    setPreferences(next);
    setSaving(true);
    setError(null);
    try {
      setPreferences(await saveSuggestedCommitPreferences(next));
    } catch (failure) {
      setPreferences(previous);
      setError(failure instanceof Error ? failure.message : 'Could not save suggested commit settings.');
    } finally {
      setSaving(false);
    }
  };

  const retry = async () => {
    setLoading(true);
    setError(null);
    try {
      setPreferences(await fetchSuggestedCommitPreferences());
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not load suggested commit settings.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ListGroup title="Suggested commit message"
      footer="Fills the merge dialog with an editable title based on your request and the work completed in the session.">
      {preferences ? <>
        <li className={ROW_CLASS}>
          <Switch label="Suggest a commit title" checked={preferences.enabled} disabled={saving} className="w-full"
            onChange={(enabled) => void update({ ...preferences, enabled })} />
        </li>
        <li className={ROW_CLASS}>
          <span className="min-w-0">
            <span id="suggested-commit-language" className="block text-body font-medium text-ink">Language</span>
            <span className="mt-0.5 block text-footnote text-ink-subtle">Used for new suggestions in every development session.</span>
          </span>
          <SegmentedControl items={languages} value={preferences.language} labelledBy="suggested-commit-language"
            disabled={!preferences.enabled || saving} className="w-full sm:w-auto"
            onChange={(language) => void update({ ...preferences, language: language as SuggestedCommitLanguage })} />
        </li>
      </> : loading ? (
        <li className={ROW_CLASS} aria-busy><Skeleton className="h-4 w-48 max-w-full" /></li>
      ) : null}
      {error ? (
        <li className="bg-surface px-4 py-3">
          <Alert tone="danger" action={!preferences ? <Button variant="secondary" size="sm" icon={RefreshCw} loading={loading}
            onClick={() => void retry()}>Try again</Button> : undefined}>{error}</Alert>
        </li>
      ) : null}
    </ListGroup>
  );
};
