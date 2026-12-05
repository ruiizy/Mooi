import { create } from 'zustand';

interface ViewportState {
  /** The app shell's height: the visible viewport above the on-screen keyboard. */
  height: number;
  /** Where the shell starts when the browser pans the page anyway (iOS). */
  offset: number;
  /** An on-screen keyboard is up (or rising) over the shell. */
  keyboard: boolean;
}

/**
 * The one source of truth for the frame the app lives in, written only by `useAppViewport` in the same
 * frame as `--app-height`. Overlays place themselves from it (sheet detents, anchored menus) instead of
 * reading the browser's viewport, which on Android never shrinks for the keyboard.
 */
export const useViewportStore = create<ViewportState>(() => ({ height: 0, offset: 0, keyboard: false }));
