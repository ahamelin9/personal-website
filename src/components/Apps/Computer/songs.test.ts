import { describe, expect, it } from 'vitest';
import { PIECES, stepsOf } from './pieces';
import { KNOWN, knownFor } from './songs';

describe('the songs people know', () => {
  it('all can be read, once each, with the pieces for both hands among them', () => {
    expect(KNOWN.every(Boolean)).toBe(true);
    expect(new Set(KNOWN.map(p => p.id)).size).toBe(KNOWN.length);
    for (const piece of PIECES) expect(KNOWN).toContain(piece);
  });
  it.each(KNOWN.map(p => [p.title, p] as const))('%s has full bars, but for one before the first and the last', (_, piece) => {
    const long = (bar: number) => Math.max(0, ...piece.voices.map(v => v.bars[bar].reduce((sum, m) => sum + m.long, 0)));
    const before = long(0) < piece.beats ? 1 : 0;
    for (let bar = before; bar < piece.bars - 1; bar++) expect([bar, long(bar)]).toEqual([bar, piece.beats]);
    expect(long(piece.bars - 1)).toBeLessThanOrEqual(piece.beats);
    expect(stepsOf(piece).length).toBeGreaterThan(10);
  });
  it('are found by name, by whose they are and by other names, accents or not', () => {
    expect(knownFor('')).toEqual(KNOWN);
    expect(knownFor('fur elise').map(p => p.id)).toEqual(['elise']);
    expect(knownFor('Beethoven').map(p => p.id)).toEqual(['joy', 'elise']);
    expect(knownFor('tetris').map(p => p.id)).toEqual(['korobeiniki']);
    expect(knownFor('christmas').length).toBe(4);
    expect(knownFor('zzz')).toEqual([]);
  });
});
