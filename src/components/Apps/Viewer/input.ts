// The mouse, touch and the real keyboard, turned into what the scene does.
// Everything listens on the app's own element, never on window, so typing in
// another app never moves these keys, and dragging here never moves the
// window or scrolls the page.
import { hasKey } from './layout';

export interface Controls {
  /** The key drawn at a point on the screen */
  keyAt: (clientX: number, clientY: number) => string | undefined;
  press: (code: string) => void;
  release: (code: string) => void;
  releaseAll: () => void;
  /** Turns the view with the pointer, by pixels */
  drag: (dx: number, dy: number) => void;
  /** The pointer let go while moving, in pixels a second: the view glides on */
  fling: (vx: number, vy: number) => void;
  /** Closer (under 1) or further (over 1) */
  zoomBy: (factor: number) => void;
  /** The first press of a real key: face the typist if it is still turning by itself */
  startTyping: () => void;
  /** Any other touch: stop turning by itself */
  touched: () => void;
  setCapsLight: (on: boolean) => void;
  toggleCapsLight: () => void;
}

/** What the keyboard rules read of a KeyboardEvent */
type Typed = Pick<KeyboardEvent, 'code' | 'metaKey' | 'ctrlKey' | 'altKey'>;

/**
 * The 3D key a real key moves, if any. Tab and Escape keep their jobs
 * (moving the focus, closing things), and so does anything with ⌘, Ctrl or
 * Alt: those are the browser's shortcuts.
 */
export const typedKey = (e: Typed): string | undefined =>
  e.metaKey || e.ctrlKey || e.altKey || e.code === 'Tab' || e.code === 'Escape' || !hasKey(e.code) ? undefined : e.code;

/** F5, F11 and F12 belong to the browser: the key moves, and the browser still does its part */
export const browserKeeps = (code: string) => /^F\d+$/.test(code);

/** A press that moves further than this is a drag, not a tap: more for a finger, which rolls */
export const dragStart = (pointerType: string) => (pointerType === 'mouse' ? 4 : 9);

/** How far a turn of the wheel zooms, whether it counts in pixels, lines or pages */
export const wheelZoom = (e: Pick<WheelEvent, 'deltaY' | 'deltaMode' | 'ctrlKey'>) => {
  const pixels = e.deltaY * [1, 16, 200][e.deltaMode];
  // A trackpad pinch arrives as a wheel with ctrlKey, in much smaller steps
  const zoom = Math.exp(pixels * (e.ctrlKey ? 0.01 : 0.0015));
  return Math.min(1.25, Math.max(0.8, zoom));
};

interface Pointer { x: number; y: number; startX: number; startY: number }

/** Starts listening on the element; call what it returns to stop */
export const listen = (el: HTMLElement, controls: Controls): (() => void) => {
  const stop = new AbortController();
  const on = <K extends keyof HTMLElementEventMap>(type: K, handler: (e: HTMLElementEventMap[K]) => void) =>
    el.addEventListener(type, handler, { signal: stop.signal, passive: false });

  // ---- Mouse and touch
  const pointers = new Map<number, Pointer>();
  let pressed: string | undefined;     // the key under the pointer, down until it lifts or drags
  let turning = false;
  let trail: { x: number; y: number; t: number }[] = [];

  const letGoOfKey = () => {
    if (pressed) controls.release(pressed);
    pressed = undefined;
  };
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  on('pointerdown', e => {
    if (e.button !== 0 || pointers.size >= 2) return;
    el.focus({ preventScroll: true });
    el.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY });
    controls.touched();
    if (pointers.size === 2) {
      // A second finger: a pinch, not a key
      letGoOfKey();
      turning = false;
      return;
    }
    // Down at once, so it feels like a key; a drag lets go of it below
    pressed = controls.keyAt(e.clientX, e.clientY);
    if (pressed) controls.press(pressed);
    if (pressed === 'CapsLock') controls.toggleCapsLight();
    trail = [];
  });

  on('pointermove', e => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (pointers.size === 2) {
      const before = spread();
      p.x = e.clientX;
      p.y = e.clientY;
      const after = spread();
      if (before > 0 && after > 0) controls.zoomBy(before / after);
      return;
    }
    if (!turning) {
      if (Math.hypot(e.clientX - p.startX, e.clientY - p.startY) < dragStart(e.pointerType)) return;
      turning = true;
      el.dataset.turning = '';
      letGoOfKey();
    }
    p.x = e.clientX;
    p.y = e.clientY;
    controls.drag(dx, dy);
    trail = [...trail, { x: e.clientX, y: e.clientY, t: e.timeStamp }].filter(q => e.timeStamp - q.t < 80);
  });

  const lift = (e: PointerEvent) => {
    if (!pointers.delete(e.pointerId)) return;
    letGoOfKey();
    const first = trail[0], last = trail.at(-1);
    // Only if it was still moving when let go
    if (turning && pointers.size === 0 && e.type === 'pointerup' && first && last && last.t > first.t && e.timeStamp - last.t < 50) {
      const seconds = (last.t - first.t) / 1000;
      controls.fling((last.x - first.x) / seconds, (last.y - first.y) / seconds);
    }
    trail = [];
    // After a pinch, the finger still down turns it from where it is
    turning = pointers.size > 0;
    if (!turning) delete el.dataset.turning;
  };
  on('pointerup', lift);
  on('pointercancel', lift);
  on('lostpointercapture', lift);

  on('wheel', e => {
    e.preventDefault();
    controls.touched();
    controls.zoomBy(wheelZoom(e));
  });

  // ---- The real keyboard
  on('keydown', e => {
    // With ⌘ down a Mac never says when the other keys come up, so let go of them all now
    if (e.key === 'Meta') controls.releaseAll();
    const code = typedKey(e);
    if (!code) return;
    // Space and the arrows would scroll, ' and / open Firefox's find bar
    if (!browserKeeps(code)) e.preventDefault();
    if (e.repeat) return;
    controls.startTyping();
    controls.press(code);
    // A Mac sends Caps Lock's keydown when it goes on and its keyup when it
    // goes off, so its key is always a tap; the light follows the real one
    if (code === 'CapsLock') controls.release(code);
    controls.setCapsLight(e.getModifierState('CapsLock'));
  });
  on('keyup', e => {
    if (e.code === 'CapsLock') {
      if (!e.getModifierState('CapsLock')) controls.setCapsLight(false);
      return;
    }
    controls.release(e.code);
    // Windows can miss one keyup when both Shifts are down
    if (e.key === 'Shift' && !e.shiftKey) for (const side of ['ShiftLeft', 'ShiftRight']) controls.release(side);
  });
  on('blur', () => controls.releaseAll());

  return () => {
    stop.abort();
    delete el.dataset.turning;
  };
};
