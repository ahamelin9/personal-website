import { describe, expect, it } from 'vitest';
import { CAPS, FULL, KEYS, KEYS_DEPTH, KEYS_WIDTH, SHORT, hasKey, keyAt, typedBy } from './layout';

const EPSILON = 1e-9;

describe('the 3D keyboard\'s layout', () => {
  it('gives every key its own code', () => {
    const codes = KEYS.map(k => k.code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('has every letter, digit and arrow', () => {
    for (const l of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') expect(hasKey(`Key${l}`), l).toBe(true);
    for (const d of '0123456789') expect(hasKey(`Digit${d}`), d).toBe(true);
    for (const a of ['Up', 'Down', 'Left', 'Right']) expect(hasKey(`Arrow${a}`), a).toBe(true);
    for (const c of ['Space', 'Enter', 'Backspace', 'ShiftLeft', 'ShiftRight']) expect(hasKey(c), c).toBe(true);
  });

  it('has no two keys overlapping', () => {
    CAPS.forEach((a, i) => CAPS.slice(i + 1).forEach(b => {
      const apart = a.x + a.w <= b.x + EPSILON || b.x + b.w <= a.x + EPSILON || a.y + a.h <= b.y + EPSILON || b.y + b.h <= a.y + EPSILON;
      expect(apart, `${a.code} and ${b.code}`).toBe(true);
    }));
  });

  it('fits every key in one of the case\'s openings, and the openings in the case', () => {
    for (const { caps, wells, case: box, strip, power } of [FULL, SHORT]) {
      for (const k of caps) expect(wells.some(w => k.x >= w.x && k.y >= w.y && k.x + k.w <= w.x + w.w + EPSILON && k.y + k.h <= w.y + w.d + EPSILON), k.code).toBe(true);
      for (const w of wells) expect(w.x > box.x && w.y > box.y && w.x + w.w < box.x + box.w && w.y + w.d < box.y + box.d).toBe(true);
      expect(power.x + 0.5 < strip.x + strip.w).toBe(true);
    }
  });

  it('leaves only the number pad\'s side off the short one', () => {
    const gone = CAPS.filter(k => !SHORT.caps.includes(k)).map(k => k.code);
    expect(gone.filter(code => !code.startsWith('Num'))).toEqual(['Help', 'Home', 'PageUp', 'PageDown']);
    expect(gone).toHaveLength(22);
  });

  it('fills both openings, with no gap in a row', () => {
    for (const [from, to] of [[0, 15], [15.6, KEYS_WIDTH]]) for (const y of [0.3, 1.2, 2.2, 3.2, 4.2, 5, 5.5]) {
      const across = CAPS.filter(k => k.x >= from && k.x < to && y >= k.y && y < k.y + k.h);
      expect(across.reduce((w, k) => w + k.w, 0), `${y}`).toBeCloseTo(to - from);
    }
    expect(Math.max(...CAPS.map(k => k.y + k.h))).toBeCloseTo(KEYS_DEPTH);
  });

  it('stands the up arrow over the down arrow', () => {
    const up = KEYS.find(k => k.code === 'ArrowUp')!, down = KEYS.find(k => k.code === 'ArrowDown')!;
    expect(up.x).toBeCloseTo(down.x);
  });

  it('finds the key under a point, and none in the gaps', () => {
    for (const k of KEYS) expect(keyAt(k.x + k.w / 2, k.y + k.h / 2)?.code).toBe(k.code);
    expect(keyAt(1.5, 0.3)).toBeUndefined();   // the blank cap between esc and F1
    expect(keyAt(15.3, 3)).toBeUndefined();    // between the letters and the pad
    expect(keyAt(-1, 3)).toBeUndefined();
  });

  it('prints the shifted sign above the plain one', () => {
    expect(KEYS.find(k => k.code === 'Digit1')!.legend).toEqual(['!', '1']);
    expect(KEYS.find(k => k.code === 'Minus')!.legend).toEqual(['_', '-']);
    expect(KEYS.find(k => k.code === 'CapsLock')!.legend).toEqual(['caps lock']);
  });

  it('types what a clicked key says, with shift and caps lock', () => {
    const typed = (code: string, shift = false, caps = false) => typedBy(code, shift, caps);
    expect([typed('KeyA'), typed('KeyA', true), typed('KeyA', false, true), typed('KeyA', true, true)]).toEqual(['a', 'A', 'A', 'a']);
    expect([typed('Digit1'), typed('Digit1', true), typed('Digit1', false, true)]).toEqual(['1', '!', '1']);
    expect([typed('Space'), typed('Numpad7'), typed('NumpadEnter'), typed('Enter'), typed('ArrowUp'), typed('ShiftLeft')]).toEqual([' ', '7', 'Enter', 'Enter', 'ArrowUp', 'Shift']);
  });
});
