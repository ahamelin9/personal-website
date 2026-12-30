import { describe, expect, it } from 'vitest';
import { ANTICS, INKS, PROPS, type Frame, type Move } from './antics';
import { CASTS } from './desktop/cast';

const everyone = Object.values(CASTS).flat(), acts = everyone.map(who => ({ name: who.name, act: ANTICS[who.name] }));
/** At rest: where it is drawn, the right way up */
const rests = ([, x = 0, y = 0, turn = 0, wide = 1, tall = 1, shown = 1]: Frame) => !x && !y && turn % 360 === 0 && wide === 1 && tall === 1 && shown === 1;
const runs = (frames: readonly Frame[]) => frames[0][0] === 0 && frames.at(-1)![0] === 1 && frames.every(([at], i) => !i || at > frames[i - 1][0]);

describe('what everyone gets up to while the room loads', () => {
  it('is something for every opponent there is, and for nobody else', () => {
    expect(Object.keys(ANTICS).sort()).toEqual(everyone.map(who => who.name).sort());
  });
  it('is drawn in whole rows, in inks there are', () => {
    for (const [name, rows] of Object.entries(PROPS)) {
      for (const row of rows) {
        expect(row.length, `${name}: ${row}`).toBe(rows[0].length);
        for (const dot of row) expect(dot === '.' || dot in INKS, `${name}: ${dot}`).toBe(true);
      }
    }
  });
  it('is nobody else\'s: not the words, the arrival, the routine or the trick', () => {
    for (const part of [acts.map(a => a.act.said), ...(['arrives', 'parts', 'trick'] as const).map(k => acts.map(a => JSON.stringify(a.act[k])))]) expect(new Set(part).size).toBe(everyone.length);
  });
  it('sounds like nobody else, and is over soon after the trick is', () => {
    expect(new Set(acts.map(a => JSON.stringify(a.act.trick.sound))).size).toBe(everyone.length);
    for (const { name, act: { trick } } of acts) {
      const end = Math.max(...trick.sound.map(n => n.at + n.long)) * 1000;
      expect(end, name).toBeLessThan(trick.ms + 250);
      expect(end, name).toBeGreaterThan(trick.ms * 0.55);
      for (const n of trick.sound) expect(n.long > 0.02 && n.loud > 0 && n.loud <= 1 && (n.wave === 'noise' || n.from >= 45), `${name}: ${JSON.stringify(n)}`).toBe(true);
    }
  });
  it('has times that go from start to end', () => {
    for (const { name, act } of acts) {
      const moves: Move['frames'][] = [act.arrives.frames, ...act.parts.flatMap(p => (p.move ? [p.move.frames] : [])), ...Object.values(act.trick.moves)];
      for (const frames of moves) expect(runs(frames), `${name}: ${JSON.stringify(frames)}`).toBe(true);
    }
  });
  it('has an arrival and a trick that end where the routine goes on, in the time there is', () => {
    for (const { name, act } of acts) {
      expect(rests(act.arrives.frames.at(-1)!), `${name} arrives`).toBe(true);
      expect(act.arrives.ms, name).toBeLessThanOrEqual(2200);
      expect(act.trick.ms, name).toBeLessThanOrEqual(1800);
      expect(act.parts.filter(p => p.name === 'me').length, name).toBe(1);
      for (const [part, frames] of Object.entries(act.trick.moves)) {
        const of = act.parts.find(p => p.name === part);
        expect(part === 'all' || !!of, `${name}: ${part}`).toBe(true);
        if (of?.hidden) expect(frames.at(-1)![6], `${name}: ${part} is put away`).toBe(0);
        else expect(rests(frames[0]) && rests(frames.at(-1)!), `${name}: ${part}`).toBe(true);
      }
    }
  });
});
