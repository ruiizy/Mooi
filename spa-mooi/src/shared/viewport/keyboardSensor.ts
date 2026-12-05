/** Chromium's VirtualKeyboard API (not in the DOM typings). */
interface VirtualKeyboard extends EventTarget {
  overlaysContent: boolean;
  readonly boundingRect: DOMRect;
}

/** Where the on-screen keyboard's height comes from: one strategy per browser capability. */
export interface KeyboardSensor {
  /** The keyboard's height over the page, given the keyboard-less height and the visible one. */
  inset(baseline: number, visible: number): number;
  /** Calls back whenever the keyboard or the viewport may have changed; returns the unsubscribe. */
  watch(onChange: () => void): () => void;
}

const watchViewport = (onChange: () => void): (() => void) => {
  const viewport = window.visualViewport;
  viewport?.addEventListener('resize', onChange);
  viewport?.addEventListener('scroll', onChange);
  window.addEventListener('resize', onChange);
  return () => {
    viewport?.removeEventListener('resize', onChange);
    viewport?.removeEventListener('scroll', onChange);
    window.removeEventListener('resize', onChange);
  };
};

/**
 * Chrome and Edge: the keyboard overlays the page (no surprise resize of the layout viewport) and
 * reports its exact geometry, so the shell makes room by itself in one change, the same way as on iOS.
 */
const virtualKeyboardSensor = (keyboard: VirtualKeyboard): KeyboardSensor => {
  keyboard.overlaysContent = true;
  return {
    inset: () => Math.round(keyboard.boundingRect.height),
    watch: (onChange) => {
      const stop = watchViewport(onChange);
      keyboard.addEventListener('geometrychange', onChange);
      return () => {
        stop();
        keyboard.removeEventListener('geometrychange', onChange);
      };
    },
  };
};

/**
 * Safari (and any browser without the VirtualKeyboard API): the keyboard is whatever the visual
 * viewport lost, whether the browser overlays the keyboard (iOS) or resizes the page for it.
 */
const visualViewportSensor: KeyboardSensor = {
  inset: (baseline, visible) => Math.max(0, baseline - visible),
  watch: watchViewport,
};

export const createKeyboardSensor = (): KeyboardSensor => {
  const keyboard = (navigator as Navigator & { virtualKeyboard?: VirtualKeyboard }).virtualKeyboard;
  return keyboard ? virtualKeyboardSensor(keyboard) : visualViewportSensor;
};
