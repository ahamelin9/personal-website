// Frogger's worlds: what each row of a crossing is, how what is on it moves,
// and the thirty crossings, five to a world (Alex, 2026-12-30). A crossing is a
// plan, a letter for each row, and the traffic is laid from a fixed seed, so it
// is the same for everyone every time. Endless mode lays rows the same way for
// ever. frogger.ts has the rules, hoppers.ts the drawing. Pure.
import { mod } from './arcade';

/** What shows at once, in squares */
export const POND = { w: 17, h: 13 };
export const EACH = 5;

export interface World {
  name: string;
  /** What is new there */
  about: string;
  /** Its crossings, from the near side: `.` grass, `r` road, `w` river, `b` where its creature lives (each run of them has one), `i` ice, `t` rails. The first row and the far side are not in it */
  crossings: readonly { name: string; plan: string }[];
}
/** Which world has what: for the rules below */
const [, MOUNTAIN, WEST, SEA, DREAM, SPACE] = [0, 1, 2, 3, 4, 5];
export const WORLDS: readonly World[] = [
  { name: 'Creek', about: 'Mind the goose', crossings: [
    { name: 'First Hops', plan: 'rr..ww..r..w' },
    { name: 'Goose Green', plan: 'rr.ww.bbb.r.w' },
    { name: 'Two Streams', plan: 'rrr.www.bbb.rr.ww' },
    { name: 'Rush Hour', plan: 'rrrr.bbb.rrrr.www' },
    { name: 'The Big Creek', plan: 'rrr.wwww.bbb.rrr.wwwww' }] },
  { name: 'Mountain', about: 'Ice slides you one further', crossings: [
    { name: 'Thin Ice', plan: 'rr.i.ww.i.r.i.' },
    { name: 'Slippery Road', plan: 'ir.w.ir.bbb.ww.i.' },
    { name: 'Yeti Country', plan: 'rr.bbbb.ir.www.i.r' },
    { name: 'Black Ice', plan: 'irr.ww.ii.r.bbb.wwww' },
    { name: 'The Summit', plan: 'irr.wwww.bbbb.irr.www.ir' }] },
  { name: 'Wild West', about: 'Trains: watch the lights', crossings: [
    { name: 'High Noon', plan: 'r.t..ww.t.rr' },
    { name: 'Rattlesnake Pass', plan: 'rr.t.bbb.tt.ww' },
    { name: 'The Ford', plan: 'tr.www.bbbb.t.rr' },
    { name: 'The Junction', plan: 'rtr.wwww.tt.bbb.rr' },
    { name: 'The Last Express', plan: 'rrt.bbbb.wwww.trt.bbb.www' }] },
  { name: 'Under the Sea', about: 'Currents rush, then rest', crossings: [
    { name: 'The Shallows', plan: 'rr.ww..r.ww.r' },
    { name: 'Eel Rocks', plan: 'rr.www.bbb.rr.ww' },
    { name: 'Strong Current', plan: 'rrr.wwww.r.bbb.www' },
    { name: 'Fish Market', plan: 'rrrr.ww.bbbb.rr.www' },
    { name: 'The Deep', plan: 'rrr.wwwww.bbb.rrr.wwww' }] },
  { name: 'Dreamland', about: 'Stars fade: hop through them', crossings: [
    { name: 'Nodding Off', plan: 'rr..rr.ww..rr' },
    { name: 'Under the Bed', plan: 'rrr.bbb.ww.rr.r' },
    { name: 'Counting Sheep', plan: 'rrrr.www.bbbb.rr' },
    { name: 'Cloud Nine', plan: 'rrr.bbb.wwww.rrrr.ww' },
    { name: 'The Long Dream', plan: 'rrrr.bbbb.wwww.rrr.bbb.www' }] },
  { name: 'Space', about: 'Platforms drift both ways', crossings: [
    { name: 'Lift Off', plan: 'rr.www..r.ww' },
    { name: 'Moon Base', plan: 'rrr.bbb.www.r.w' },
    { name: 'Blob Crater', plan: 'rr.wwww.bbbb.rrr.ww' },
    { name: 'Asteroid Belt', plan: 'rrrr.wwwww.bbb.rr.www' },
    { name: 'The Far Side', plan: 'rrrr.bbbb.wwwww.rrr.bbb.wwww' }] }
];
export const LEVELS = WORLDS.length * EACH;
/** Which world a level is in, and which of its five it is */
export const worldAt = (level: number) => Math.floor((level - 1) / EACH);
export const numberOf = (level: number) => ((level - 1) % EACH) + 1;
export const crossingOf = (level: number) => WORLDS[worldAt(level)].crossings[numberOf(level) - 1];

export type RowKind = 'safe' | 'goal' | 'road' | 'river' | 'ice' | 'rail';
export interface Row {
  kind: RowKind;
  world: number;
  /** What goes along it, round and round: c a car, T a lorry, R a racer, L a log, t turtles, d turtles that dive. `go`: squares a second, to the left below zero */
  row: string;
  go: number;
  /** Solid ground, a square at a time: # something in the way, ~ water */
  squares: string;
  /** Where in its round a dream or a train is, in seconds, and how long a round of trains is */
  phase: number;
  every: number;
  /** It fades in and out */
  ghost: boolean;
  /** The rows its creature keeps to, and where one starts on this row */
  den?: readonly [number, number];
  creature?: number;
  hard: number;
}

// ---- How it all moves
const TIDE = { by: 0.65, every: 7 }, SWING = 2.6;
const turnOf = (every: number) => (Math.PI * 2) / every;
/** How far along its own time a row is: the sea runs fast and slow, and in space things drift there and back */
const flow = ({ kind, world }: Row, time: number) => (kind !== 'river' ? time : world === SEA ? time + (TIDE.by * Math.sin(turnOf(TIDE.every) * time)) / turnOf(TIDE.every) : world === SPACE ? SWING * Math.sin(time / SWING) : time);
/** Squares a second at this moment, for whoever rides on it */
export const paceOf = (row: Row, time: number) => row.go * (row.kind !== 'river' ? 1 : row.world === SEA ? 1 + TIDE.by * Math.cos(turnOf(TIDE.every) * time) : row.world === SPACE ? Math.cos(time / SWING) : 1);

export interface Thing { kind: string; x: number; long: number }
/** A train fills its rails for a moment, after its lights have warned of it */
export const TRAIN = { long: 13, pace: 17, warns: 1.3 };
/** Seconds since its lights came on */
export const signalOf = (row: Row, time: number) => mod(time + row.phase, row.every);
/** Everything along a row at a time: where its left end is, in squares */
export const thingsIn = (row: Row, time: number): Thing[] => {
  if (row.kind === 'rail') {
    const run = (signalOf(row, time) - TRAIN.warns) * TRAIN.pace;
    return run > 0 && run < POND.w + TRAIN.long ? [{ kind: 'train', long: TRAIN.long, x: row.go > 0 ? run - TRAIN.long : POND.w - run }] : [];
  }
  const round = row.row.length, by = row.go * flow(row, time);
  return [...row.row.matchAll(/c|R|T+|L+|t+|d+/g)].map(({ 0: run, index }) => ({ kind: run[0], long: run.length, x: mod(index + by + run.length, round) - run.length }));
};
/** Diving turtles are under for a second and a half in every five */
export const DIVE = { every: 5, sink: 3, under: 3.5 };
export const dived = (time: number) => time % DIVE.every;
/** Dreams can be walked through while they are faint. They flicker before they are solid again */
export const HAUNT = { every: 4.6, solid: 2.8, warns: 0.6 };
const hauntOf = (row: Row, time: number) => mod(time + row.phase, HAUNT.every);
export const isSolid = (row: Row, time: number) => !row.ghost || hauntOf(row, time) < HAUNT.solid;
export const isStirring = (row: Row, time: number) => row.ghost && hauntOf(row, time) > HAUNT.every - HAUNT.warns;

// ---- Laying rows
export type Chance = () => number;
/** The same numbers in the same order from the same seed */
export const seeded = (seed: number): Chance => {
  let a = seed * 7919 + 17;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const MIDDLE = 8;
const OPEN = '.'.repeat(POND.w);

/** Lays rows one after another. `hard` goes from 0 to 1 */
export const createLayer = (chance: Chance) => {
  const from = (least: number, most: number) => least + chance() * (most - least), whole = (least: number, most: number) => Math.floor(from(least, most + 1));
  let way = chance() < 0.5 ? 1 : -1, before = OPEN;
  /** Runs of things with room between, far enough round for each to come back out of sight */
  const fill = (next: () => { run: string; gap: number }) => {
    let row = '', longest = 0;
    while (row.length < POND.w + longest + 1) {
      const { run, gap } = next();
      row += run + '.'.repeat(gap);
      longest = Math.max(longest, run.length);
    }
    return row;
  };
  const road = (hard: number) => {
    const sort = chance();
    if (sort < 0.08 + hard * 0.16) return { go: from(2.4, 2.8) + hard * 1.2, row: fill(() => ({ run: 'R', gap: whole(12, 15) })) };
    if (sort < 0.42) return { go: from(0.8, 1.2) + hard * 1.1, row: fill(() => ({ run: 'T'.repeat(whole(2, hard > 0.4 ? 3 : 2)), gap: Math.round(from(6.5, 9.5) - hard * 2.5) })) };
    return { go: from(0.9, 1.5) + hard * 1.4, row: fill(() => ({ run: chance() < hard * 0.5 ? 'c.c' : 'c', gap: Math.round(from(6, 9.5) - hard * 2.5) })) };
  };
  const river = (world: number, hard: number) => {
    const go = from(0.7, 1) + hard * 0.65 + (world === SPACE ? 0.35 : 0);
    if (chance() < 0.58) return { go: go + 0.1, row: fill(() => ({ run: 'L'.repeat(whole(4, hard > 0.45 ? 5 : 6)), gap: whole(3, hard > 0.4 ? 5 : 4) })) };
    // Never only ones that dive
    let dives = false;
    return { go, row: fill(() => ({ run: ((dives = !dives) && hard > 0.3 ? 'd' : 't').repeat(whole(3, 4)), gap: whole(2, hard > 0.4 ? 4 : 3) })) };
  };
  /** Things in the way, never two side by side, so there is always a way round */
  const strew = (share: number, clear = false) => {
    let row = '';
    for (let x = 0; x < POND.w; x++) row += chance() < share && row[x - 1] !== '#' && !before.slice(Math.max(0, x - 1), x + 2).includes('#') && !(clear && Math.abs(x - MIDDLE) < 3) ? '#' : '.';
    return row;
  };
  const lay = (letter: string, n: number, world: number, hard: number, den?: readonly [number, number]): Row => {
    const base: Row = { kind: 'safe', world, row: '', go: 0, squares: OPEN, phase: 0, every: 1, ghost: false, hard };
    if (letter === '.' || letter === 'b') {
      // Nor anything in front of you as you set off
      base.squares = strew(den ? 0.24 : 0.16, n < 2);
      if (den) {
        base.den = den;
        // One towards the top, and in a big place late on another
        if (n === den[1] || (n === den[0] + 1 && den[1] - den[0] > 2 && hard > 0.45)) base.creature = [...Array(POND.w).keys()].filter(x => base.squares[x] === '.' && Math.abs(x - (n === den[1] ? MIDDLE : 3)) < 4)[whole(0, 3)] ?? MIDDLE;
      }
      before = base.squares;
      return base;
    }
    before = OPEN;
    if (letter === 'i') return { ...base, kind: 'ice' };
    // Mostly the other way from the last
    if (chance() < 0.82) way = -way;
    if (letter === 't') return { ...base, kind: 'rail', go: way, every: from(6.6, 8.2) - hard * 1.6, phase: from(0, 6) };
    const { go, row } = letter === 'w' ? river(world, hard) : road(hard);
    // Begun anywhere along it but inside something, which would come out in two pieces
    let turned = whole(0, row.length - 1);
    while (turned && row[turned - 1] !== '.') turned--;
    return { ...base, kind: letter === 'w' ? 'river' : 'road', go: go * way, row: row.slice(turned) + row.slice(0, turned), ghost: letter === 'r' && world === DREAM && chance() < 0.62, phase: from(0, HAUNT.every) };
  };
  return {
    /** The rows of a plan, the first of them the nth */
    plan: (plan: string, n: number, world: number, hard: number) => [...plan].map((letter, i) => {
      if (letter !== 'b') return lay(letter, n + i, world, hard);
      let low = i, high = i;
      while (plan[low - 1] === 'b') low--;
      while (plan[high + 1] === 'b') high++;
      return lay(letter, n + i, world, hard, [n + low, n + high]);
    }),
    /** The far side: all of it will do, but for the water in it */
    goal: (n: number, world: number, hard: number): Row => {
      const squares = [...OPEN];
      for (let i = 0; i < Math.round(1 + hard * 3); i++) {
        const at = whole(0, POND.w - 4), wide = whole(2, 3);
        for (let x = at; x < at + wide; x++) squares[x] = '~';
      }
      // Never so much of it that there is nowhere to land
      if (squares.filter(s => s === '.').length < 8) squares.fill('.', 6, 11);
      return { ...lay('i', n, world, hard), kind: 'goal', squares: squares.join('') };
    }
  };
};
/** Harder with each crossing of a world, and a little with each world: any of them can be the first */
export const hardOf = (level: number) => worldAt(level) * 0.045 + (numberOf(level) - 1) * 0.13;

/** A crossing, from the row it starts on to the far side */
export const rowsOf = (level: number): Row[] => {
  const layer = createLayer(seeded(level)), world = worldAt(level), hard = hardOf(level), { plan } = crossingOf(level);
  return [...layer.plan('.', 0, world, hard), ...layer.plan(plan, 1, world, hard), layer.goal(plan.length + 1, world, hard)];
};

/** Rows for ever: each call lays some more. A stretch of one world, then of another */
export const createEndless = (chance: Chance) => {
  const layer = createLayer(chance);
  let world = 0, until = 24, n = 0;
  return (): Row[] => {
    const hard = Math.min(1, n / 220), some = (letter: string, most: number) => letter.repeat(1 + Math.floor(chance() * Math.min(most, 1.6 + hard * 4)));
    if (!n) {
      const rows = layer.plan('...', 0, 0, 0);
      n = rows.length;
      return rows;
    }
    if (n > until) {
      world = (world + 1 + Math.floor(chance() * (WORLDS.length - 1))) % WORLDS.length;
      until = n + 18 + Math.floor(chance() * 10);
    }
    const sort = chance(), own = world === MOUNTAIN ? 'ir' : world === WEST ? (hard > 0.3 && chance() < 0.5 ? 'tt' : 't') : undefined;
    const plan = sort < 0.17 && n > 10 ? 'b'.repeat(chance() < hard ? 4 : 3) : own && sort < 0.42 ? own : sort < 0.7 ? some('r', 5) : some('w', 5);
    const rows = layer.plan(`${plan}.`, n, world, hard);
    n += rows.length;
    return rows;
  };
};
