import type { PointerEvent } from 'react';
import { isTextEntry } from '@/shared/utils/isTextEntry';

/**
 * `onPointerDown` for controls that act on the field being typed in (send, stop, a command
 * suggestion): the press never takes focus, so the field keeps it and its keyboard stays up, as in
 * native messaging apps. The click still fires.
 *
 * Controls that open a system picker (a file input's photo menu) use it too: the browser anchors that
 * menu at the press and never moves it, so the layout must not move under it. Mooi's own menus, sheets
 * and popovers need nothing: they place themselves from the frame after the keyboard has gone.
 */
export const keepKeyboard = (event: PointerEvent<HTMLElement>): void => {
  if (event.button === 0 && isTextEntry(document.activeElement)) event.preventDefault();
};
