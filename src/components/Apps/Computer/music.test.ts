import { describe, expect, it } from 'vitest';
import { HAND, HIGHEST, LETTER_NAMES, LOWEST, RATE, RECORD, createEar, isBlack, noteFor, pitch, strike } from './music';

describe('the letters', () => {
  it('play a scale of C along the middle row, with the black keys above', () => {
    expect([...'ASDFGHJK'].map(l => noteFor(`Key${l}`, 60))).toEqual([60, 62, 64, 65, 67, 69, 71, 72]);
    expect([...'WETYUOP'].every(l => isBlack(noteFor(`Key${l}`, 60)!))).toBe(true);
    expect(LETTER_NAMES).toHaveLength(18);
  });
  it('leave the rest alone, and stop at the end of the piano', () => {
    expect(noteFor('KeyQ', 60)).toBeUndefined();
    expect(noteFor('KeyK', HAND.max)).toBe(HIGHEST);
    expect(noteFor('KeyO', HAND.max)).toBeUndefined();
  });
});

describe('a string', () => {
  /** How much of a pitch there is in the first second */
  const amount = (sound: Float32Array, f: number) => {
    let a = 0, b = 0;
    for (let i = 0; i < RATE; i++) {
      a += sound[i] * Math.cos((2 * Math.PI * f * i) / RATE);
      b += sound[i] * Math.sin((2 * Math.PI * f * i) / RATE);
    }
    return Math.hypot(a, b);
  };
  it('is in tune', () => {
    expect(pitch(69)).toBe(440);
    for (const note of [45, 60, 69, 84]) {
      const sound = strike(note);
      expect(amount(sound, pitch(note))).toBeGreaterThan(8 * amount(sound, pitch(note + 1)));
      expect(amount(sound, pitch(note))).toBeGreaterThan(8 * amount(sound, pitch(note - 1)));
    }
  });
  it('starts and ends at nothing, dies away, and is never too loud, from one end to the other', () => {
    for (let note = LOWEST; note <= HIGHEST; note += 3) {
      const sound = strike(note), loudest = (from: number, to: number) => sound.subarray(sound.length * from, sound.length * to).reduce((top, v) => Math.max(top, Math.abs(v)), 0);
      expect(Math.abs(sound[0]) + Math.abs(sound.at(-1)!)).toBeLessThan(1e-6);
      expect(loudest(0, 0.1)).toBeLessThanOrEqual(0.91);
      expect(loudest(0.8, 1)).toBeLessThan(loudest(0, 0.1) * 0.35);
      expect(sound.every(Number.isFinite)).toBe(true);
    }
  }, 30_000);
});

describe('the record', () => {
  it('fits its bars and the piano', () => {
    for (const { at, note, long, loud } of RECORD.notes) {
      expect(at).toBeLessThan(RECORD.beats);
      expect(note).toBeGreaterThanOrEqual(LOWEST);
      expect(note).toBeLessThanOrEqual(HIGHEST);
      expect(long * loud).toBeGreaterThan(0);
    }
  });
});

describe('the tunes that do something', () => {
  const play = (notes: number[]) => {
    const ear = createEar();
    return notes.map(ear).filter(Boolean);
  };
  it('are heard in any key, and after other notes', () => {
    expect(play([60, 60, 67, 67, 69, 69, 67])).toEqual(['twinkle']);
    expect(play([50, 41, 55, 55, 62, 62, 64, 64, 62])).toEqual(['twinkle']);
    expect(play([64, 64, 65, 67, 67, 65, 64, 62])).toEqual(['joy']);
  });
  it('are not heard with a wrong note, or before the end', () => {
    expect(play([60, 60, 67, 67, 69, 69])).toEqual([]);
    expect(play([60, 60, 67, 67, 69, 70, 67])).toEqual([]);
  });
});
