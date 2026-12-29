import { describe, expect, it } from 'vitest';
import { HIGHEST, LOWEST, isBlack } from './music';
import { PIECES, follow, nameOf, stepsOf } from './pieces';
import { rowOf } from './score';
import { KNOWN } from './songs';

describe.each(PIECES.map(p => [p.title, p] as const))('%s', (_, piece) => {
  it('has as many bars in every voice, each of them full', () => {
    for (const { bars } of piece.voices) {
      expect(bars).toHaveLength(piece.bars);
      for (const bar of bars) if (bar.length) expect(bar.at(-1)!.at + bar.at(-1)!.long).toBe(piece.beats);
    }
  });
  it('is all on the piano, from the lowest note of a chord up, and ties only the same notes', () => {
    for (const { bars } of piece.voices) {
      const marks = bars.flat();
      marks.forEach(({ notes, tied }, i) => {
        for (const { note, letter } of notes) {
          expect(note).toBeGreaterThanOrEqual(LOWEST);
          expect(note).toBeLessThanOrEqual(HIGHEST);
          expect(letter).toBeGreaterThan(0);
        }
        expect(notes.map(n => n.note)).toEqual(notes.map(n => n.note).sort((a, b) => a - b));
        if (tied) expect(marks[i + 1].notes.map(n => n.note)).toEqual(notes.map(n => n.note));
      });
    }
  });
  it('can be followed to its end by the tune alone, in any octave, and by both hands', () => {
    const steps = stepsOf(piece), end = (notes: number[]) => notes.reduce((now, note) => follow(steps, now, note), 0);
    const last = steps.findLastIndex(s => s.tune !== undefined), tune = steps.flatMap(s => s.tune ?? []);
    expect(end(tune)).toBe(last + 1);
    expect(end(steps.flatMap(s => s.notes))).toBe(steps.length);
  });
  it('waits at a wrong note', () => {
    const steps = stepsOf(piece);
    expect(follow(steps, 0, 61)).toBe(0);
  });
});

describe('Gymnopédie No. 1', () => {
  const [satie] = PIECES;
  it('begins as Satie wrote it', () => {
    const steps = stepsOf(satie);
    expect(steps.slice(0, 4).map(s => s.notes)).toEqual([[43], [59, 62, 66], [38], [57, 61, 66]]);
    expect(steps.flatMap(s => s.tune ?? []).slice(0, 10)).toEqual([78, 81, 79, 78, 73, 71, 73, 74, 69, 66]);
  });
  it('prints a sign only where the key hasn’t said so already', () => {
    const signs = satie.voices.flatMap(v => v.bars.flat().flatMap(m => m.notes.filter(n => n.sign).map(n => [n.note, n.sign])));
    // The one surprise in it: an F without its sharp, in its last bar
    expect(signs).toEqual([[53, 'natural']]);
    expect(isBlack(53)).toBe(false);
  });
});

describe('the letters under the notes', () => {
  it('name each as it sounds, not as the staff shows it', () => {
    // Middle C, the F of G major, and a B flat
    expect([{ letter: 28, note: 60 }, { letter: 31, note: 66 }, { letter: 34, note: 70 }].map(nameOf)).toEqual(['C', 'F♯', 'B♭']);
    for (const piece of KNOWN) for (const { notes } of piece.voices.flatMap(v => v.bars.flat())) for (const n of notes) {
      expect((['C', 'D', 'E', 'F', 'G', 'A', 'B'].indexOf(nameOf(n)[0]) + 7 - (n.letter % 7)) % 7).toBe(0);
    }
  });
  it('have room of their own, clear of every staff', () => {
    for (const piece of KNOWN) {
      const plain = rowOf(piece), row = rowOf(piece, true), { lanes } = row;
      expect(plain.lanes).toBeUndefined();
      expect(row.high).toBeGreaterThanOrEqual(plain.high);
      expect(lanes!.treble).toBeGreaterThan(row.treble + 4.7);
      if (row.bass) {
        expect(row.bass).toBeGreaterThan(lanes!.treble + 0.7);
        expect(lanes!.bass).toBeGreaterThan(row.bass + 4.7);
      }
      expect(row.high).toBeGreaterThan((row.bass ? lanes!.bass : lanes!.treble) + 0.7);
    }
  });
});
