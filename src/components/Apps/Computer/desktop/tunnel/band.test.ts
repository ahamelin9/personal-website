import { describe, expect, it } from 'vitest';
import { pitch } from '../../music';
import { BAR } from '../arcade';
import type { Note } from '../notes';
import { createDisk, type Host } from '../program';
import { SOUNDS } from '../sounds';
import { AIRS, HOME, HOOK } from './airs';
import { CALM, createBand, MORE, partsAt, tempoAt, type Mood } from './band';
import { THEMES } from './themes';
import { createTunnel } from './tunnel';

const DIGITS = '0123456789abcdef', all = Object.entries({ home: HOME, ...AIRS });
/** So many moments of it, and how long they are together */
const listen = (mood: Mood, many: number, band = createBand(() => mood)) => {
  const moments = Array.from({ length: many }, () => band.next());
  return { moments, notes: moments.flatMap(m => m.notes), long: moments.reduce((sum, m) => sum + m.long, 0) };
};
const loudness = (notes: readonly Note[]) => notes.reduce((sum, n) => sum + n.loud * n.long, 0);

describe('the tunes', () => {
  it('has one for every theme, no two alike', () => {
    expect(Object.keys(AIRS).sort()).toEqual(THEMES.map(t => t.id).sort());
    for (const part of ['tune', 'beat', 'hunt', 'light'] as const) expect(new Set(THEMES.map(t => String(AIRS[t.id][part]))).size, part).toBe(THEMES.length);
  });
  it.each(all)('%s is written out whole, and its tune agrees with its chords', (_, { chords, tune, ripple, light, beat, hunt, scale }) => {
    expect(chords).toHaveLength(8);
    expect(tune).toHaveLength(8);
    expect(scale).toHaveLength(7);
    expect(ripple).toMatch(/^[0-3.]{8}$/);
    for (const drums of [light, beat]) expect(drums).toMatch(/^[kshotw.]{16}$/);
    expect(hunt).toMatch(/^[0-9a.]{16}$/);
    tune.forEach((bar, i) => {
      expect(bar).toMatch(/^[0-9a-f][0-9a-f.-]{7}$/);
      // Nothing is held that wasn't begun
      expect(bar).not.toMatch(/\.-/);
      expect([0, 2, 4], `bar ${i + 1}`).toContain((DIGITS.indexOf(bar[0]) - chords[i] + 14) % 7);
    });
  });
  it.each(all)('%s is where a phone can play it', (_, air) => {
    for (const { notes } of [listen({ air, at: 700 }, 128), listen({ air }, 128)]) {
      const high = notes.filter(n => n.wave !== 'noise').map(n => n.from);
      expect(Math.max(...high)).toBeLessThan(4300);
      for (const bar of air.tune) for (const c of bar) if (DIGITS.includes(c)) expect(pitch(air.root)).toBeGreaterThan(290);
    }
  });
});

describe('the music', () => {
  const air = AIRS.candy;
  it('gets quicker and fuller the further you are', () => {
    expect(MORE.map(partsAt)).toEqual([1, 2, 3, 4, 5]);
    expect(partsAt(0)).toBe(0);
    const at = [0, ...MORE].map(at => listen({ air, at }, 128));
    at.slice(1).forEach(({ notes, long }, i) => {
      expect(notes.length).toBeGreaterThan(at[i].notes.length);
      expect(long).toBeLessThan(at[i].long);
    });
    expect(tempoAt(0, air)).toBeGreaterThan(100);
    expect(tempoAt(5000, air)).toBeLessThan(165);
  });
  it('is something else while somebody shoots, from the next beat, and more so shot by shot', () => {
    for (const { id } of THEMES) {
      const mood: Mood = { air: AIRS[id], at: 130 }, band = createBand(() => mood);
      const play = (many: number) => listen(mood, many, band).notes.map(n => n.from.toFixed(1));
      const before = new Set(play(66)), sung = (notes: readonly Note[]) => notes.filter(n => n.wave === 'square');
      mood.foe = 0;
      // The beat it is in is played out
      play(2);
      play(16);
      mood.foe = 1;
      play(2);
      const early = listen(mood, 16, band).notes;
      mood.foe = 1.75;
      const late = listen(mood, 16, band).notes;
      expect(sung(early).filter(n => !before.has(n.from.toFixed(1))).length, id).toBeGreaterThan(sung(early).length / 5);
      expect(loudness(late), id).toBeGreaterThan(loudness(early));
      mood.foe = undefined;
      play(4);
      expect(before.has(play(1)[0]), id).toBe(true);
    }
  });
  /** The pitches of the tune's own instrument as each begins, the loudest at once first */
  const sung = (mood: Mood, many: number, band = createBand(() => mood)) => listen(mood, many, band).moments.flatMap(({ notes }) => notes.filter(n => n.plucked && n.loud > 0.15 && n.from > 290 && n.at < 0.02).slice(0, 1).map(n => Math.round(12 * Math.log2(n.from / pitch(mood.air.root)))));
  it('begins every tunnel with the same few notes, and again when whoever shot is gone, and the first screen too', () => {
    const steps = (scale: readonly number[]) => [2, 4, 9, 8, 7].map(d => scale[d % 7] + 12 * Math.floor(d / 7));
    expect(HOME.tune.slice(0, 2)).toEqual(HOOK);
    for (const { id } of THEMES) {
      const mood: Mood = { air: AIRS[id], at: 0 }, band = createBand(() => mood);
      expect(sung(mood, 32, band), id).toEqual(steps(AIRS[id].scale));
      listen(mood, 64, band);
      mood.foe = 1;
      listen(mood, 32, band);
      mood.foe = undefined;
      expect(sung(mood, 32, band), id).toEqual(steps(AIRS[id].scale));
    }
  });
  it('rises to your best, and has the hook with everything as you pass it, once', () => {
    const mood: Mood = { air, at: 300 }, band = createBand(() => mood), loud = () => loudness(listen(mood, 16, band).notes);
    listen(mood, 32, band);
    const before = loud();
    mood.closing = 0.2;
    const early = loud();
    mood.closing = 0.9;
    expect(early).toBeGreaterThan(before);
    expect(loud()).toBeGreaterThan(early);
    mood.closing = 0;
    band.cheer();
    const cheered = listen(mood, 32, band).notes;
    expect(loudness(cheered)).toBeGreaterThan(loudness(listen({ air, at: 300 }, 32).notes));
    expect(Math.max(...cheered.filter(n => n.wave !== 'noise').map(n => n.from))).toBeLessThan(4300);
    // Then the tune, from its beginning
    expect(sung(mood, 8, band)[0]).toBe(air.scale[4]);
  });
  it('is dull and thin while you are dazed', () => {
    const well = listen({ air, at: 300 }, 64), dazed = listen({ air, at: 300, dazed: true }, 64);
    expect(well.moments.every(m => !m.dull)).toBe(true);
    expect(dazed.moments.every(m => m.dull)).toBe(true);
    expect(dazed.notes.length).toBeLessThan(well.notes.length);
  });
  it('leaves you in peace after a while on the first screen, until you do something', () => {
    const band = createBand(() => ({ air: HOME })), round = 128;
    expect(listen({ air }, round * CALM.rounds, band).notes.length).toBeGreaterThan(50);
    expect(listen({ air }, round, band).notes).toEqual([]);
    band.stir();
    expect(listen({ air }, round, band).notes.length).toBeGreaterThan(50);
  });
  it('is never too much at once for a phone, nor loud', () => {
    for (const { id } of THEMES) for (const foe of [undefined, 1.9]) for (const { notes } of listen({ air: AIRS[id], at: 900, foe }, 256).moments) {
      expect(notes.length, id).toBeLessThan(18);
      expect(Math.max(0, ...notes.map(n => n.loud)), id).toBeLessThan(0.6);
    }
  });
  it('gives coins in a row higher and higher notes, and hops their own', () => {
    const band = createBand(() => ({ air, at: 0 }));
    band.next();
    const pitches = [0, 1, 2, 3, 4, 5].map(i => band.coin(i)[0].from);
    expect(pitches).toEqual([...pitches].sort((a, b) => a - b));
    expect(band.coin(40)).toEqual(band.coin(5));
    expect(band.hop()).not.toEqual(band.hop());
  });
});

describe('the game and its music', () => {
  const make = () => {
    const heard: string[] = [], disk = createDisk(), tones: number[] = [];
    const host: Host = { disk, held: new Set(), finger: true, play: s => { heard.push(s); }, tones: n => { tones.push(n[0].from); }, pick: () => {} };
    return { heard, tones, disk, game: createTunnel(host) };
  };
  it('has music on the first screen and all through, and a silence after the end', () => {
    const { game, heard, tones } = make();
    expect(game.music!()).toBeDefined();
    game.key!(' ');
    expect(heard).toEqual(['rush']);
    for (let i = 0; i < 60 * 120 && game.playing!(); i++) game.step!(1 / 60);
    expect(tones.length).toBeGreaterThan(3);
    expect(heard).toContain('tunnel-over');
    expect(heard.some(s => s === 'tumble' || s === 'wham')).toBe(true);
    expect(game.music!()).toBeUndefined();
    // Before it rests, or nobody would ask again
    let rested = false;
    for (let i = 0; i < 130 && !game.music!(); i++) rested ||= game.step!(1 / 60) === 'rest';
    expect(game.music!()).toBeDefined();
    expect(rested).toBe(false);
  });
  it('has a button that turns only the music off, and then each tunnel has its jingle', () => {
    const { game, disk, heard } = make(), press = (x: number, y: number) => { game.pointer!('down', x, y, false); game.pointer!('up', x, y, false); };
    press(game.width - 30, BAR + 140);
    expect(disk.tuneless).toBe(true);
    game.key!('n');
    expect(disk.tuneless).toBe(false);
    game.key!('n');
    expect(game.playing!()).toBe(false);
    game.key!(' ');
    expect(THEMES.map(t => t.tune)).toContain(heard.at(-1));
  });
  it('says so as you pass your best, once', () => {
    const { game, disk, heard } = make();
    disk.tunnel.far = 60;
    disk.tuneless = true;
    game.fresh!();
    game.key!(' ');
    for (let i = 0; i < 60 * 3; i++) game.step!(1 / 60);
    expect(heard.filter(s => s === 'further')).toHaveLength(1);
  });
  it('has somebody else come in with another sound in each', () => {
    expect(new Set(THEMES.map(t => JSON.stringify(SOUNDS[t.foe.comes]))).size).toBe(THEMES.length);
  });
});
