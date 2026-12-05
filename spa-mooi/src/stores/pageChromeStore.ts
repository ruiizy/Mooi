import { create } from 'zustand';

interface PageChromeState {
  /** The current screen's title, as its `PageHeader` names it; null while it has none. */
  title: string | null;
  /** The screen's large title has scrolled under the phone bar (or it has none): the bar turns frosted. */
  compact: boolean;
  setTitle: (title: string | null) => void;
  setCompact: (compact: boolean) => void;
}

/**
 * What the current screen tells the persistent shell (desktop breadcrumbs, the phone bar's material),
 * so the shell reacts without re-rendering around the screen.
 */
export const usePageChromeStore = create<PageChromeState>((set) => ({
  title: null,
  compact: false,
  setTitle: (title) => set({ title }),
  setCompact: (compact) => set({ compact }),
}));
