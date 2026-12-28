import { describe, expect, it } from 'vitest';
import { browserKeeps, dragStart, typedKey, wheelZoom } from './input';

const key = (code: string, held: Partial<Record<'metaKey' | 'ctrlKey' | 'altKey', boolean>> = {}) =>
  ({ code, metaKey: false, ctrlKey: false, altKey: false, ...held });

describe('typing on the real keyboard', () => {
  it('moves the matching key', () => {
    for (const code of ['KeyA', 'Digit7', 'Space', 'Enter', 'ShiftLeft', 'ArrowUp', 'CapsLock']) expect(typedKey(key(code))).toBe(code);
  });

  it('leaves Tab, Escape and unknown keys alone', () => {
    for (const code of ['Tab', 'Escape', 'ContextMenu', 'AudioVolumeUp', '']) expect(typedKey(key(code)), code).toBeUndefined();
  });

  it('leaves shortcuts alone', () => {
    for (const held of ['metaKey', 'ctrlKey', 'altKey'] as const) expect(typedKey(key('KeyR', { [held]: true })), held).toBeUndefined();
  });

  it('lets the browser keep its function keys', () => {
    expect(browserKeeps('F5')).toBe(true);
    expect(browserKeeps('KeyF')).toBe(false);
    expect(browserKeeps('Space')).toBe(false);
  });
});

describe('the pointer', () => {
  it('gives a finger more room than a mouse before a tap becomes a drag', () => {
    expect(dragStart('touch')).toBeGreaterThan(dragStart('mouse'));
  });

  it('zooms in for up and out for down, never by a jump', () => {
    const wheel = (deltaY: number, deltaMode = 0, ctrlKey = false) => wheelZoom({ deltaY, deltaMode, ctrlKey });
    expect(wheel(-100)).toBeLessThan(1);
    expect(wheel(100)).toBeGreaterThan(1);
    expect(wheel(3, 1)).toBeCloseTo(wheel(48));
    expect(wheel(5, 0, true)).toBeGreaterThan(wheel(5));
    expect(wheel(100000)).toBeLessThanOrEqual(1.25);
  });
});
