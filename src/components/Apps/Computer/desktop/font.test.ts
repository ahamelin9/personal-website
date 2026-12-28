import { describe, expect, it } from 'vitest';
import { allShapes, glyph, textWidth, wrap } from './font';

describe('the pixel lettering', () => {
  it('has every character a US keyboard types', () => {
    for (let i = 32; i < 127; i++) expect(glyph(String.fromCharCode(i)) !== glyph('\u25a1'), String.fromCharCode(i)).toBe(true);
  });
  it('draws every row of a letter as wide as the rest, and no lower than a tail', () => {
    for (const [letter, shape] of allShapes()) {
      const rows = shape.split('|');
      expect(new Set(rows.map(r => r.length)).size, letter).toBe(1);
      expect(rows.length, letter).toBeLessThanOrEqual(9);
    }
  });
  it('keeps the strokes of a bold letter apart', () => {
    // They were solid blocks. Across the middle of each there is now a gap after every stroke
    for (const letter of 'mwx') {
      const across = glyph(letter, true).runs.filter(([, y]) => y === 5);
      expect(across.length, letter).toBeGreaterThan(1);
      across.slice(1).forEach(([x], i) => expect(x, letter).toBeGreaterThan(across[i][0] + across[i][2] + 1));
    }
    expect(textWidth('m', true)).toBe(8);
  });
  it('has no two letters alike', () => {
    const seen = new Map<string, string>();
    for (const [letter, shape] of allShapes()) {
      expect(seen.get(shape), `${letter} and ${seen.get(shape)}`).toBeUndefined();
      seen.set(shape, letter);
    }
  });
  it('shows a box for one it lacks', () => expect(glyph('字')).toBe(glyph('\u25a1')));
});

describe('wrapping', () => {
  it('breaks after a space, and loses nothing', () => {
    const text = 'the quick brown fox jumps over the lazy dog';
    const lines = wrap(text, 60);
    expect(lines.length).toBeGreaterThan(2);
    expect(lines.map(l => l.text).join('')).toBe(text);
    for (const l of lines) {
      expect(textWidth(l.text.trimEnd())).toBeLessThanOrEqual(60);
      expect(text.startsWith(l.text, l.start)).toBe(true);
    }
  });
  it('breaks a word too long for a line', () => {
    const lines = wrap('m'.repeat(40), 60);
    expect(lines.map(l => l.text).join('')).toBe('m'.repeat(40));
    for (const l of lines) expect(textWidth(l.text)).toBeLessThanOrEqual(60);
  });
  it('starts a line at every return', () => {
    expect(wrap('a\n\nb\n', 60)).toEqual([{ text: 'a', start: 0 }, { text: '', start: 2 }, { text: 'b', start: 3 }, { text: '', start: 5 }]);
  });
});
