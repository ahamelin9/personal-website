import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { nearest } from './grand';
import { HIGHEST, LOWEST } from './music';

describe('the recorded notes', () => {
  const notes = readdirSync(new URL('./grand', import.meta.url)).map(f => Number(f.replace('.m4a', '')));
  it('are near enough to every key that none is bent far', () => {
    for (let note = LOWEST; note <= HIGHEST; note++) expect(Math.abs(nearest(note, notes) - note)).toBeLessThanOrEqual(2);
  });
});
