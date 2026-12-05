import { createContext, useContext, type RefObject } from 'react';

/**
 * What the app shell offers the screen inside it: the scroll container the page lives in (for the
 * collapsing large title), the persistent phone bar its header fills (null on desktop and on
 * immersive screens, which own their header), and ways to name the screen (desktop breadcrumbs) and
 * to say whether its large title has collapsed (the bar's material). Provided by `AppLayout`; a
 * screen outside the shell gets inert defaults.
 */
export interface PageChrome {
  scroller: RefObject<HTMLElement | null> | null;
  bar: HTMLElement | null;
  setTitle: (title: string | null) => void;
  setCompact: (compact: boolean) => void;
}

export const PageChromeContext = createContext<PageChrome>({ scroller: null, bar: null, setTitle: () => undefined, setCompact: () => undefined });

export const usePageChrome = (): PageChrome => useContext(PageChromeContext);
