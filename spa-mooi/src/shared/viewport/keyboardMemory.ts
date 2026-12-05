const STORAGE_KEY = 'mooi.keyboard-inset';

type Insets = Record<string, number>;

const read = (): Insets => {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    return value && typeof value === 'object' ? (value as Insets) : {};
  } catch {
    return {};
  }
};

let insets: Insets | null = null;

const NUMERIC = new Set(['numeric', 'decimal', 'tel', 'number']);
const PLAIN = new Set(['email', 'password', 'url']);

/** Keyboards differ in height by layout: number pads, and no suggestion bar for emails, passwords and URLs. */
export const keyboardKind = (field: Element): string => {
  if (!(field instanceof HTMLElement)) return 'text';
  const mode = field.inputMode || (field instanceof HTMLInputElement ? field.type : '');
  if (NUMERIC.has(mode)) return 'numeric';
  return PLAIN.has(mode) ? 'plain' : 'text';
};

/** One entry per viewport width (one per orientation) and keyboard kind; text keyboards key by width alone. */
const keyOf = (width: number, kind: string): string => (kind === 'text' ? String(width) : `${width}:${kind}`);

/**
 * The height the on-screen keyboard took last time, per orientation and keyboard kind. Knowing it
 * before the keyboard rises lets the shell make room in the very frame a field gets focus, so iOS has
 * nothing to pan and the docked surfaces slide up with the keyboard instead of after it.
 */
export const keyboardMemory = {
  get(width: number, kind: string): number | null {
    insets ??= read();
    return insets[keyOf(width, kind)] ?? insets[keyOf(width, 'text')] ?? null;
  },
  set(width: number, kind: string, inset: number): void {
    insets ??= read();
    const key = keyOf(width, kind);
    if (insets[key] === inset) return;
    insets[key] = inset;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(insets));
    } catch {
      // Private mode or full storage: the inset is still remembered for this visit.
    }
  },
};
