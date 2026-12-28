import { describe, expect, it } from 'vitest';
import { CASE, KEYS, KEYS_DEPTH, KEYS_WIDTH, WELLS, hasKey, keyAt } from './layout';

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
    KEYS.forEach((a, i) => KEYS.slice(i + 1).forEach(b => {
      const apart = a.x + a.w <= b.x + EPSILON || b.x + b.w <= a.x + EPSILON || a.y + a.h <= b.y + EPSILON || b.y + b.h <= a.y + EPSILON;
      expect(apart, `${a.code} and ${b.code}`).toBe(true);
    }));
  });

  it('fits every key in one of the case\'s openings, and the openings in the case', () => {
    for (const k of KEYS) {
      expect(WELLS.some(w => k.x >= w.x && k.y >= w.y && k.x + k.w <= w.x + w.w + EPSILON && k.y + k.h <= w.y + w.d + EPSILON), k.code).toBe(true);
    }
    for (const w of WELLS) {
      expect(w.x > CASE.x && w.y > CASE.y && w.x + w.w < CASE.x + CASE.w && w.y + w.d < CASE.y + CASE.d).toBe(true);
    }
  });

  it('ends every row at the same right edge', () => {
    for (const y of new Set(KEYS.map(k => k.y))) {
      expect(Math.max(...KEYS.filter(k => k.y === y).map(k => k.x + k.w))).toBeCloseTo(KEYS_WIDTH);
    }
    expect(Math.max(...KEYS.map(k => k.y + k.h))).toBeCloseTo(KEYS_DEPTH);
  });

  it('stands the up arrow over the down arrow', () => {
    const up = KEYS.find(k => k.code === 'ArrowUp')!, down = KEYS.find(k => k.code === 'ArrowDown')!;
    expect(up.x).toBeCloseTo(down.x);
  });

  it('finds the key under a point, and none in the gaps', () => {
    for (const k of KEYS) expect(keyAt(k.x + k.w / 2, k.y + k.h / 2)?.code).toBe(k.code);
    expect(keyAt(1.25, 0.3)).toBeUndefined();   // between esc and F1
    expect(keyAt(-1, 3)).toBeUndefined();
  });

  it('prints the shifted sign above the plain one', () => {
    expect(KEYS.find(k => k.code === 'Digit1')!.legend).toEqual(['!', '1']);
    expect(KEYS.find(k => k.code === 'Minus')!.legend).toEqual(['_', '-']);
    expect(KEYS.find(k => k.code === 'CapsLock')!.legend).toEqual(['caps lock']);
  });
});
