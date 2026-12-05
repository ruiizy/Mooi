import { useRef, useState } from 'react';
import { ChevronDown, FolderGit2 } from 'lucide-react';
import type { Project } from '@/features/projects/types/Project';
import { Button } from '@/shared/components/actions/Button';
import { Checkbox } from '@/shared/components/forms/Checkbox';
import { SearchInput } from '@/shared/components/forms/SearchInput';
import { Popover } from '@/shared/components/overlays/popover/Popover';
import { buttonStyles } from '@/shared/styles/buttonStyles';
import { cn } from '@/shared/utils/cn';
import { formatCount } from '@/shared/utils/formatCount';

interface TodoProjectFilterProps {
  projects: Project[];
  selectedIds: Set<string>;
  onChange: (projectIds: string[] | null) => void;
}

/**
 * The projects the To-dos page shows: a searchable checklist in a `Popover`, so it rides the shared
 * overlay stack (Back, Escape, outside presses) and, as a sheet on touch screens, the on-screen keyboard.
 */
export const TodoProjectFilter = ({ projects, selectedIds, onChange }: TodoProjectFilterProps) => {
  const [query, setQuery] = useState('');
  const search = useRef<HTMLInputElement>(null);
  const selectedCount = projects.filter((project) => selectedIds.has(project.id)).length;
  const term = query.trim().toLowerCase();
  const matches = projects.filter((project) => project.fullName.toLowerCase().includes(term));

  const toggle = (projectId: string) => {
    const next = new Set(selectedIds);
    if (!next.delete(projectId)) next.add(projectId);
    onChange([...next]);
  };

  return (
    <Popover label="Projects to show" flush initialFocus={search} className="w-[min(21rem,calc(100vw-1rem))]"
      onOpenChange={(open) => { if (!open) setQuery(''); }}
      renderTrigger={(props) => (
        <button {...props} type="button" className={buttonStyles('secondary', 'sm')}>
          <FolderGit2 className="size-4 shrink-0" />
          Projects
          <span className="font-mono text-xs text-ink-muted tabular-nums">{formatCount(selectedCount)}/{formatCount(projects.length)}</span>
          <ChevronDown className={cn('size-4 shrink-0 transition-transform', props['aria-expanded'] && 'rotate-180')} />
        </button>
      )}
      content={(
        <>
          <div className="sticky top-0 z-sticky flex flex-col gap-2 border-b border-line bg-surface px-4 py-3">
            <SearchInput inputRef={search} value={query} onChange={setQuery} placeholder="Find a project" />
            <div className="flex items-center justify-between gap-2">
              <Button variant="ghost" size="sm" onClick={() => onChange(null)}>Select all</Button>
              <Button variant="ghost" size="sm" onClick={() => onChange([])}>Clear selection</Button>
            </div>
          </div>
          <div className="px-4 py-1">
            {matches.map((project) => (
              <Checkbox key={project.id} checked={selectedIds.has(project.id)} onChange={() => toggle(project.id)}
                label={<span className="block truncate font-semibold">{project.name}</span>}
                description={<span className="block truncate">{project.fullName}</span>} />
            ))}
            {matches.length === 0 ? <p className="py-4 text-sm text-ink-muted">No matching projects.</p> : null}
          </div>
        </>
      )} />
  );
};
