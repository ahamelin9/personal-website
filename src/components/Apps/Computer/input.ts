// The mouse, touch and the real keyboard, turned into what the scene does.
// Sitting at the computer, the mouse on its screen belongs to the small
// desktop; anywhere else it presses 3D keys and buttons, or turns the view.
// Everything listens on the app's own element, never on window, so typing in
// another app never moves these keys, and dragging here never moves the
// window or scrolls the page.
import { hasKey } from './layout';

/** What is drawn at a point: a key, the computer's screen, a power button, the mouse on the desk (its button, or the rest of it), the piano across the room, or something else there that does something */
export type Spot = { kind: 'key'; code: string } | { kind: 'screen' } | { kind: 'power' } | { kind: 'mouse'; button: boolean }
  | { kind: 'piano' } | { kind: 'thing'; name: string } | undefined;

export interface Controls {
  spotAt: (clientX: number, clientY: number) => Spot;
  /** A 3D key goes down, or comes back up */
  /** `clicked`: with the mouse or a finger, not typed */
  press: (code: string, clicked?: boolean) => void;
  release: (code: string) => void;
  releaseAll: () => void;
  /** Types on the small desktop: what a real key says it is (KeyboardEvent.key)… */
  type: (key: string, code?: string, repeat?: boolean) => void;
  /** …or what is printed on a 3D key */
  typeCode: (code: string, shift: boolean) => void;
  /** Whether the screen fills the window, so the mouse is the small desktop's */
  isSeated: () => boolean;
  /** Whether two players each have a finger on the screen: then a second one is no pinch, and `second` on it says it is the other's */
  isShared: () => boolean;
  /** A game that follows the mouse is going on, wherever the mouse is */
  isFollowed: () => boolean;
  sit: () => void;
  /** Taps something in the room */
  tap: (name: string) => void;
  /** Over to the piano; there, every press and key is the piano's */
  play: () => void;
  isPlaying: () => boolean;
  noteAt: (clientX: number, clientY: number) => number | undefined;
  strike: (note: number) => void;
  lift: (note: number) => void;
  /** A real key at the piano: a note, the pedal (Space), or an octave down or up (Z and X, or the arrows) */
  pianoKey: (code: string, down: boolean) => void;
  togglePower: () => void;
  /** The mouse on the small desktop, in the page's pixels */
  screen: (kind: 'down' | 'move' | 'up', clientX: number, clientY: number, second: boolean) => void;
  /** The mouse is off the screen; `cancel` gives up a press without it counting */
  leaveScreen: (cancel: boolean) => void;
  /** The mouse on the desk: its button (`cancel` gives up a press without it counting), and sliding it by the page's pixels, which moves the arrow on the screen */
  mouseButton: (down: boolean, cancel?: boolean) => void;
  slideMouse: (dx: number, dy: number) => void;
  /** Turns the view with the pointer, by pixels */
  drag: (dx: number, dy: number) => void;
  /** The pointer let go while moving, in pixels a second: the view glides on */
  fling: (vx: number, vy: number) => void;
  /** Which thing in the room a mouse is over, if any */
  reachFor: (name?: string) => void;
  /** Closer (under 1) or further (over 1) */
  zoomBy: (factor: number) => void;
  /** So many of the page's pixels down a list on the small desktop; false if there is none to scroll */
  scrollBy: (pixels: number) => boolean;
  /** Any press: stop gliding */
  touched: () => void;
  setCapsLight: (on: boolean) => void;
  toggleCapsLight: () => void;
  /** Whether typing goes to this app */
  listen: (on: boolean) => void;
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

/** Whether it counts in pixels, lines or pages */
const wheelPixels = (e: Pick<WheelEvent, 'deltaY' | 'deltaMode'>) => e.deltaY * [1, 16, 200][e.deltaMode];
/** How far a turn of the wheel zooms */
export const wheelZoom = (e: Pick<WheelEvent, 'deltaY' | 'deltaMode' | 'ctrlKey'>) => {
  const pixels = wheelPixels(e);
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
  let spot: Spot;                      // what the press landed on
  let pressed: string | undefined;     // the key under the pointer, down until it lifts or drags
  let shift: string | undefined;       // a clicked Shift stays down for the next key, as there is one mouse
  let using = false;                   // the press belongs to the small desktop
  let second = false;                  // …and is the other mouse button
  let holding: 'body' | 'button' | undefined; // a hand on the desk's mouse, or on its button
  let slid = false;                    // …which has moved it
  let turning = false;
  let trail: { x: number; y: number; t: number }[] = [];

  const letGoOfKey = () => {
    if (pressed && pressed !== shift) controls.release(pressed);
    pressed = undefined;
  };
  const letGoOfShift = () => {
    if (shift) controls.release(shift);
    shift = undefined;
  };
  const stopUsing = () => {
    if (using) controls.leaveScreen(true);
    using = false;
  };
  /** By its body the mouse only slides, and a tap clicks; by its button it is held down as it slides, to draw or drag */
  const letGoOfMouse = (tapped: boolean) => {
    if (holding === 'button') controls.mouseButton(false, !tapped);
    else if (holding && tapped && !slid) {
      controls.mouseButton(true);
      controls.mouseButton(false);
    }
    holding = undefined;
    delete el.dataset.holding;
  };
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const clickKey = (code: string) => {
    pressed = code;
    controls.press(code, true);
    if (code === 'CapsLock') controls.toggleCapsLight();
    else if (code.startsWith('Shift')) {
      if (shift) letGoOfShift();
      else shift = code;
    } else {
      controls.typeCode(code, !!shift);
      letGoOfShift();
    }
  };

  // At the piano each finger plays, and slides from key to key
  const fingers = new Map<number, number | undefined>();
  const moveFinger = (id: number, note?: number) => {
    const was = fingers.get(id);
    if (was === note) return;
    fingers.set(id, note);
    if (note !== undefined) controls.strike(note);
    if (was !== undefined) controls.lift(was);
  };

  // Two players at one phone: each finger is one of them, by the order they came down
  const players = new Map<number, boolean>();

  /** A phone can lose the news that a finger went; still counted, it would make a pinch of every tap after it */
  const forgetFingers = () => {
    for (const id of fingers.keys()) moveFinger(id);
    fingers.clear();
    players.clear();
    letGoOfKey();
    stopUsing();
    letGoOfMouse(false);
    pointers.clear();
    spot = undefined;
    turning = false;
    delete el.dataset.turning;
  };

  on('pointerdown', e => {
    // The first finger down: no other is there
    if (e.pointerType === 'touch' && e.isPrimary && pointers.size + fingers.size + players.size) forgetFingers();
    if (e.pointerType === 'touch' && controls.isShared() && controls.spotAt(e.clientX, e.clientY)?.kind === 'screen') {
      if (players.size > 1) return;
      const other = [...players.values()].includes(false);
      el.focus({ preventScroll: true });
      el.setPointerCapture(e.pointerId);
      players.set(e.pointerId, other);
      controls.screen('down', e.clientX, e.clientY, other);
      return;
    }
    if (controls.isPlaying()) {
      if (e.button !== 0) return;
      el.focus({ preventScroll: true });
      el.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId, undefined);
      moveFinger(e.pointerId, controls.noteAt(e.clientX, e.clientY));
      return;
    }
    const first = pointers.size === 1 && spot?.kind === 'key' && controls.isSeated() ? [...pointers.keys()][0] : undefined;
    if (first !== undefined && !turning && controls.spotAt(e.clientX, e.clientY)?.kind === 'key') {
      // Typing with two thumbs: the next key is often down before the last is up
      letGoOfKey();
      pointers.delete(first);
    }
    if (pointers.size >= 2 || (e.button !== 0 && e.button !== 2)) return;
    const landed = pointers.size ? undefined : controls.spotAt(e.clientX, e.clientY);
    // The other button is only for the small desktop
    if (e.button === 2 && !(landed?.kind === 'screen' && controls.isSeated())) return;
    el.focus({ preventScroll: true });
    el.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY });
    if (pointers.size === 2) {
      // A second finger: a pinch, not a key or a click
      letGoOfKey();
      stopUsing();
      letGoOfMouse(false);
      spot = undefined;
      turning = false;
      return;
    }
    spot = landed;
    trail = [];
    if (spot?.kind === 'screen' && controls.isSeated()) {
      using = true;
      second = e.button === 2 || e.ctrlKey;
      controls.screen('down', e.clientX, e.clientY, second);
      return;
    }
    controls.touched();
    if (spot?.kind === 'mouse') {
      holding = spot.button ? 'button' : 'body';
      slid = false;
      el.dataset.holding = '';
      if (spot.button) controls.mouseButton(true);
      return;
    }
    // Down at once, so it feels like a key; a drag lets go of it below
    if (spot?.kind === 'key') clickKey(spot.code);
  });

  on('pointermove', e => {
    const player = players.get(e.pointerId);
    if (player !== undefined) {
      controls.screen('move', e.clientX, e.clientY, player);
      return;
    }
    if (fingers.has(e.pointerId)) {
      moveFinger(e.pointerId, controls.noteAt(e.clientX, e.clientY));
      return;
    }
    if (controls.isPlaying() && !pointers.has(e.pointerId)) {
      if (e.pointerType !== 'touch' && controls.noteAt(e.clientX, e.clientY) !== undefined) el.dataset.over = 'note';
      else delete el.dataset.over;
      return;
    }
    const p = pointers.get(e.pointerId);
    if (!p) {
      if (e.pointerType === 'touch') return;
      const under = controls.spotAt(e.clientX, e.clientY);
      const over = under?.kind === 'mouse' && under.button ? 'button' : under?.kind === 'thing' ? under.name : under?.kind;
      if ((over === 'screen' && controls.isSeated()) || controls.isFollowed()) controls.screen('move', e.clientX, e.clientY, false);
      else if (el.dataset.over === 'screen' && controls.isSeated()) controls.leaveScreen(false);
      controls.reachFor(under?.kind === 'thing' ? under.name : undefined);
      if (over) el.dataset.over = over;
      else delete el.dataset.over;
      return;
    }
    if (using) {
      controls.screen('move', e.clientX, e.clientY, second);
      return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (pointers.size === 2) {
      const before = spread();
      p.x = e.clientX;
      p.y = e.clientY;
      const after = spread();
      if (before > 0 && after > 0) controls.zoomBy(before / after);
      return;
    }
    if (holding) {
      // A mouse slides at once; a finger that only rolls doesn't. Either way a small slide is still a tap
      if (!slid && Math.hypot(e.clientX - p.startX, e.clientY - p.startY) >= dragStart(e.pointerType)) slid = true;
      if (!slid && e.pointerType === 'touch') return;
      p.x = e.clientX;
      p.y = e.clientY;
      controls.slideMouse(dx, dy);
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
  on('pointerleave', () => {
    if (using) return;
    controls.reachFor();
    if (el.dataset.over === 'screen' && controls.isSeated() && !controls.isFollowed()) controls.leaveScreen(false);
    delete el.dataset.over;
  });

  // A game played by the mouse goes on with it over the rest of the page
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || pointers.size || el.contains(e.target as Node) || !controls.isFollowed()) return;
    controls.screen('move', e.clientX, e.clientY, false);
  }, { signal: stop.signal });

  const lift = (e: PointerEvent) => {
    const player = players.get(e.pointerId);
    if (player !== undefined) {
      players.delete(e.pointerId);
      controls.screen('up', e.clientX, e.clientY, player);
      if (!players.size) controls.leaveScreen(false);
      return;
    }
    if (fingers.has(e.pointerId)) {
      moveFinger(e.pointerId);
      fingers.delete(e.pointerId);
      return;
    }
    if (!pointers.delete(e.pointerId)) return;
    if (using) {
      if (e.type === 'pointerup') {
        using = false;
        controls.screen('up', e.clientX, e.clientY, second);
        // A finger leaves no arrow behind
        if (e.pointerType === 'touch') controls.leaveScreen(false);
      } else stopUsing();
      return;
    }
    if (holding) {
      letGoOfMouse(e.type === 'pointerup');
      spot = undefined;
      return;
    }
    letGoOfKey();
    if (!turning && pointers.size === 0 && e.type === 'pointerup') {
      if (spot?.kind === 'screen') controls.sit();
      if (spot?.kind === 'power') controls.togglePower();
      if (spot?.kind === 'piano') controls.play();
      if (spot?.kind === 'thing') controls.tap(spot.name);
    }
    spot = undefined;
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
  on('contextmenu', e => e.preventDefault());
  // A tap and then a hold is an iPhone's way to pick text, with its magnifying glass, whatever user-select says
  on('touchstart', e => e.preventDefault());

  on('wheel', e => {
    e.preventDefault();
    if (!e.ctrlKey && controls.scrollBy(wheelPixels(e))) return;
    controls.touched();
    controls.zoomBy(wheelZoom(e));
  });

  // ---- The real keyboard
  on('keydown', e => {
    // With ⌘ down a Mac never says when the other keys come up, so let go of them all now
    if (e.key === 'Meta') controls.releaseAll();
    const code = typedKey(e);
    if (controls.isPlaying()) {
      if (!code || browserKeeps(code)) return;
      e.preventDefault();
      if (!e.repeat) controls.pianoKey(code, true);
      return;
    }
    if (!code) {
      // A key this keyboard hasn't got still types, if it is a letter of some kind
      if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        controls.type(e.key);
      }
      return;
    }
    letGoOfShift();
    // Space and the arrows would scroll, ' and / open Firefox's find bar
    if (!browserKeeps(code)) e.preventDefault();
    controls.type(e.key, code, e.repeat);
    if (e.repeat) return;
    controls.press(code);
    // A Mac sends Caps Lock's keydown when it goes on and its keyup when it
    // goes off, so its key is always a tap; the light follows the real one
    if (code === 'CapsLock') controls.release(code);
    controls.setCapsLight(e.getModifierState('CapsLock'));
  });
  on('keyup', e => {
    if (controls.isPlaying()) controls.pianoKey(e.code, false);
    if (e.code === 'CapsLock') {
      if (!e.getModifierState('CapsLock')) controls.setCapsLight(false);
      return;
    }
    controls.release(e.code);
    // Windows can miss one keyup when both Shifts are down
    if (e.key === 'Shift' && !e.shiftKey) for (const side of ['ShiftLeft', 'ShiftRight']) controls.release(side);
  });
  on('focus', () => controls.listen(true));
  on('blur', () => {
    shift = undefined;
    controls.releaseAll();
    controls.listen(false);
  });
  controls.listen(document.activeElement === el);

  return () => {
    stop.abort();
    delete el.dataset.turning;
    delete el.dataset.holding;
  };
};
