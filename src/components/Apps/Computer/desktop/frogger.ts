// Frogger: over the road, then over the river on whatever floats, into every
// empty home. Each level has its own traffic. A swipe or a key is one hop.
import { BAR, drawBar, drawWords, LIVES, mod, type State } from './arcade';
import { createLevels, toGo } from './levels';
import type { Ink, Pen } from './pen';
import type { Host, Program } from './program';
import { createSwipes } from './swipe';

export const POND = { w: 17, h: 13 };
const CELL = 14;
const START = 12, REST = 6;
/** The middles of the five homes, and how far from one a frog still gets in */
export const DOORS = [1.5, 5, 8.5, 12, 15.5];
const REACH = 1.05;
/** Seconds for the whole of a home's bonus to run out, and what it was */
const BONUS = { lasts: 25, points: 50 };

/** What goes along a row, round and round: c a car, T a lorry, R a racing car, L a log, t turtles, d turtles that dive. `go`: squares a second, to the left below zero */
interface Lane { go: number; row: string }
interface Crossing { /** Homes taken already as it begins */ full: number; river: readonly Lane[]; road: readonly Lane[] }
const lane = (go: number, row: string): Lane => ({ go, row });
/** Five rows of river from the far bank, five of road from the grass, then round again and quicker */
export const CROSSINGS: readonly Crossing[] = [
  { full: 2,
    river: [lane(0.9, 'LLLLL....LLLLL....LLLLL...'), lane(-0.8, 'tttt...tttt...tttt...tttt..'), lane(1.1, 'LLLLLL....LLLLLL....LLLL..'), lane(-0.8, 'LLLL...LLLL...LLLL...LLLL.'), lane(0.8, 'tttt...tttt...tttt...tttt..')],
    road: [lane(-1.6, 'TT.........TT.........TT...'), lane(1.6, 'c........c........c......'), lane(-1.3, 'c.........c.........c.....'), lane(1.2, 'TT..........TT............'), lane(-1.1, 'c........c.........c......')] },
  { full: 1,
    river: [lane(1.2, 'LLLL....LLLL....LLLL....'), lane(-1, 'ttt...ttt...ttt...ttt...'), lane(1.6, 'LLLLLL.....LLLLLL.....LLL..'), lane(-1.1, 'LLL...LLLL....LLL....LLL...'), lane(1, 'ttt...ttt....ttt...ttt...')],
    road: [lane(-1.8, 'TT......TT......TT......TT..'), lane(2.8, 'R..............R...........'), lane(-1.6, 'c.....c......c.....c......'), lane(1.5, 'c.c.......c.c.......c.....'), lane(-1.3, 'TT.......c.......TT.......')] },
  // Turtles that dive
  { full: 0,
    river: [lane(1.3, 'LLLL....LLL.....LLLL.....'), lane(-1.2, 'ddd...ttt...ddd...ttt...'), lane(1.7, 'LLLLL......LLLLL......LL...'), lane(-1.3, 'LLL....LLL....LLL....LLL...'), lane(1.1, 'ttt...ddd...ttt...ddd...')],
    road: [lane(-2, 'c...c......c...c......c....'), lane(3.4, 'R.............R............'), lane(-1.7, 'TT.....TT.....TT.....TT....'), lane(1.8, 'c....c....c....c....c....'), lane(-1.5, 'c.c.c.......c.c.c.........')] },
  // Rush hour, and long logs after it
  { full: 0,
    river: [lane(1.1, 'LLLLLL...LLLLLL...LLLLL...'), lane(-1.4, 'LLLL....LLLL....LLLL....'), lane(1.6, 'LLLLLL....LLLLL....LLLLL...'), lane(-1.5, 'ttt...ttt...ttt...ttt...'), lane(1.2, 'LLLL...LLLL....LLLL....')],
    road: [lane(-2.4, 'c...c...c.....c...c...c.....'), lane(2, 'TT....TT....TT....TT....'), lane(-2.6, 'c.....c...c.....c...c.....'), lane(2.2, 'c...c....c...c....c...c....'), lane(-1.8, 'TTT.....TT.....TTT.....')] },
  // Nearly everything one way: it carries you off
  { full: 0,
    river: [lane(1.1, 'LLLLL.....LLLLL.....LLLL...'), lane(-0.9, 'tttt....tttt....tttt.....'), lane(1.4, 'LLLL.....LLLL.....LLLL....'), lane(1, 'LLLLL.....LLLLL.....LLLL...'), lane(0.8, 'tttt....tttt....tttt.....')],
    road: [lane(2.2, 'TTT......TTT......TTT.....'), lane(2.8, 'c......c......c......c...'), lane(1.8, 'c....c........c....c......'), lane(2.4, 'TT......TT......TT........'), lane(1.5, 'c.....c.....c.....c.......')] },
  // Little to stand on
  { full: 0,
    river: [lane(1.3, 'LLLL.....LLLL.....LLL.....'), lane(-1.1, 'ddd...ttt...ddd...ttt...'), lane(1.7, 'LLLL.....LLLL.....LLLL....'), lane(-1.3, 'LLL....LLL.....LLL.....LLL...'), lane(1, 'ttt...dd...ttt...dd...tt...')],
    road: [lane(-3.2, 'R..............R...........'), lane(2.4, 'TT.....c.....TT.....c.....'), lane(-2.4, 'c...c.......c...c.........'), lane(3.4, 'R.............R............'), lane(-2, 'TTT......TTT......TTT.....')] }
];
export const crossingOf = (level: number) => CROSSINGS[(level - 1) % CROSSINGS.length];
const quicker = (level: number) => 1 + Math.floor((level - 1) / CROSSINGS.length) * 0.18;
/** What goes along a row of the pond: the far bank is 0, the river 1 to 5, the grass 6, the road 7 to 11 */
export const laneAt = (level: number, y: number): Lane | undefined => {
  const { river, road } = crossingOf(level);
  return y > 0 && y < REST ? river[y - 1] : y > REST && y < START ? road[y - REST - 1] : undefined;
};

interface Thing { kind: string; x: number; long: number }
/** Everything along a row at a time: where its left end is, in squares */
export const thingsIn = ({ go, row }: Lane, time: number, speed = 1): Thing[] =>
  [...row.matchAll(/c|R|T+|L+|t+|d+/g)].map(({ 0: run, index }) => ({ kind: run[0], long: run.length, x: mod(index + go * speed * time + run.length, row.length) - run.length }));
/** Diving turtles are under for a second and a half in every five */
const DIVE = { every: 5, sink: 3, under: 3.5 };
const dived = (time: number) => time % DIVE.every;

export interface FroggerGame {
  /** The frog's left edge, in squares; anywhere along a row once it has floated */
  x: number;
  y: number;
  /** The way it faces, and how long since it hopped, for the drawing */
  way: string;
  hopped: number;
  time: number;
  homes: boolean[];
  /** The furthest row in this crossing, as each new one is worth points */
  best: number;
  since: number;
  /** What was just got, shown for a moment; or where it met its end */
  note?: { x: number; y: number; text: string; left: number };
  lost?: { x: number; y: number; wet: boolean; left: number };
  lives: number;
  score: number;
  level: number;
  state: State;
}
const atStart = () => ({ x: 8, y: START, way: 'up', hopped: 1, best: START, since: 0 });
const enter = (level: number) => ({ ...atStart(), time: 0, homes: DOORS.map((_, i) => (crossingOf(level).full > 1 ? i === 0 || i === 4 : crossingOf(level).full > 0 && i === 2)), level });
export const newFrogger = (level = 1): FroggerGame => ({ ...enter(level), lives: LIVES, score: 0, state: 'waiting' });
export const homesLeft = (game: FroggerGame) => game.homes.filter(h => !h).length;

const lose = (game: FroggerGame, wet: boolean) => {
  game.lost = { x: game.x, y: game.y, wet, left: 0.9 };
  if (!--game.lives) game.state = 'over';
};
/** The thing it stands on in the river, if it does */
const under = (game: FroggerGame) => {
  const row = laneAt(game.level, game.y);
  if (!row || game.y >= REST) return undefined;
  const middle = game.x + 0.5, there = thingsIn(row, game.time, quicker(game.level)).find(t => middle > t.x - 0.1 && middle < t.x + t.long + 0.1);
  return there && (there.kind !== 'd' || dived(game.time) < DIVE.under) ? row : undefined;
};

export type Hop = 'left' | 'right' | 'up' | 'down';
export const hop = (game: FroggerGame, way: Hop) => {
  if (game.state === 'waiting') game.state = 'playing';
  if (game.state !== 'playing' || game.lost) return false;
  const y = game.y + (way === 'up' ? -1 : way === 'down' ? 1 : 0), x = game.x + (way === 'left' ? -1 : way === 'right' ? 1 : 0);
  if (y > START) return false;
  Object.assign(game, { way, hopped: 0, y, x: Math.min(POND.w - 1, Math.max(0, x)) });
  // On dry land it stands in the squares again
  if (y >= REST) game.x = Math.round(game.x);
  if (y < game.best) {
    game.best = y;
    game.score += 10;
  }
  if (y > 0) return true;
  const door = DOORS.findIndex((middle, i) => !game.homes[i] && Math.abs(game.x + 0.5 - middle) < REACH);
  if (door < 0) {
    lose(game, false);
    return true;
  }
  const bonus = Math.ceil(BONUS.points * Math.max(0, 1 - game.since / BONUS.lasts));
  game.homes[door] = true;
  game.score += 50 + bonus;
  if (!homesLeft(game)) {
    Object.assign(game, enter(game.level + 1), { state: 'ready', lives: Math.min(LIVES, game.lives + 1) });
    return true;
  }
  Object.assign(game, atStart());
  game.note = { x: DOORS[door], y: 1, text: `+${50 + bonus}`, left: 1 };
  return true;
};

export const stepFrogger = (game: FroggerGame, dt: number) => {
  if (game.state === 'waiting') return;
  game.time += dt;
  game.hopped += dt;
  if (game.note && (game.note.left -= dt) <= 0) game.note = undefined;
  if (game.lost) {
    if ((game.lost.left -= dt) > 0) return;
    game.lost = undefined;
    if (game.state === 'playing') Object.assign(game, atStart());
    return;
  }
  if (game.state !== 'playing') return;
  game.since += dt;
  const row = laneAt(game.level, game.y);
  if (!row) return;
  if (game.y < REST) {
    const on = under(game);
    if (!on) {
      lose(game, true);
      return;
    }
    game.x += on.go * quicker(game.level) * dt;
    // Carried off the edge
    if (game.x < -0.6 || game.x > POND.w - 0.4) lose(game, true);
  } else if (thingsIn(row, game.time, quicker(game.level)).some(t => game.x + 0.8 > t.x + 0.05 && game.x + 0.2 < t.x + t.long - 0.05)) lose(game, false);
};

const FROG: Record<Hop, string[]> = (() => {
  const up = ['x...xx...x', 'xx.oxxo.xx', '.x.xxxx.x.', '.xxxxxxxx.', '...xyyx...', '...xyyx...', '.xxxyyxxx.', '.x.xxxx.x.', 'xx..xx..xx', 'x........x'];
  const turn = (rows: string[]) => rows.map((_, y) => rows.map(row => row[y]).reverse().join(''));
  const right = turn(up), down = turn(right);
  return { up, right, down, left: turn(down) };
})();
const CAR_INKS: Ink[] = ['red', 'yellow', 'pink', 'orange', 'purple'];

const drawThing = (pen: Pen, { kind, x, long }: Thing, y: number, go: number, row: number, depth: number) => {
  const left = Math.round(x * CELL), wide = long * CELL, right = go > 0;
  if (kind === 'L') {
    pen.rect(left + 1, y + 2, wide - 2, CELL - 4, 'brown');
    pen.rect(left + 2, y + 4, wide - 6, 1, 'orange');
    pen.rect(left + 5, y + 8, wide - 14, 1, 'black');
    pen.rect(left + wide - 4, y + 3, 3, CELL - 6, 'orange');
  } else if (kind === 't' || kind === 'd') {
    if (depth > 1) return;
    for (let i = 0; i < long; i++) {
      const at = left + i * CELL;
      if (depth) pen.frame(at + 3, y + 3, CELL - 6, CELL - 6, 'sky');
      else {
        pen.rect(at + 2, y + 3, CELL - 4, CELL - 6, kind === 'd' ? 'teal' : 'green');
        pen.rect(at + 3, y + 2, CELL - 6, CELL - 4, kind === 'd' ? 'teal' : 'green');
        pen.rect(at + 4, y + 5, 5, 4, kind === 'd' ? 'sky' : 'lime');
        pen.rect(right ? at + CELL - 2 : at, y + 5, 2, 4, 'yellow');
      }
    }
  } else if (kind === 'T') {
    const cab = right ? left + wide - 9 : left + 1;
    pen.rect(right ? left + 1 : left + 10, y + 2, wide - 11, CELL - 4, 'mist');
    pen.rect(right ? left + 1 : left + 10, y + 6, wide - 11, 1, 'silver');
    pen.rect(cab, y + 3, 8, CELL - 6, 'blue');
    pen.rect(right ? cab + 5 : cab + 1, y + 4, 2, CELL - 8, 'sky');
  } else {
    const ink = kind === 'R' ? 'white' : CAR_INKS[row % CAR_INKS.length];
    for (const i of [2, 9]) for (const j of [1, CELL - 3]) pen.rect(left + i, y + j, 3, 2, 'slate');
    pen.rect(left + 1, y + 3, CELL - 2, CELL - 6, ink);
    pen.rect(left + (right ? 7 : 4), y + 4, 3, CELL - 8, 'sky');
    if (kind === 'R') pen.rect(left + 1, y + 6, CELL - 2, 2, 'red');
  }
};

/** A level from above, a dot and a bit to a square */
const drawSmall = (pen: Pen, level: number) => {
  const inks: Record<string, Ink> = { L: 'brown', t: 'green', d: 'sky', T: 'mist', R: 'white' };
  pen.rect(0, 0, 26, 26, 'green');
  pen.rect(0, 2, 26, 10, 'blue');
  pen.rect(0, 14, 26, 10, 'black');
  for (let y = 1; y < START; y++) {
    const row = laneAt(level, y);
    if (row) for (const { kind, x, long } of thingsIn(row, 0)) pen.rect(Math.round(x * 1.5), y * 2, Math.max(1, Math.round(long * 1.5) - 1), 1, inks[kind] ?? CAR_INKS[y % CAR_INKS.length]);
  }
};

const HOPS: Record<string, Hop> = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };

export const createFrogger = ({ disk, play, finger, pick }: Host): Program => {
  const w = POND.w * CELL, h = POND.h * CELL;
  const levels = createLevels(disk, 'frogger', w / 2, BAR + 116, pick);
  let game = newFrogger(levels.begin()), wait = 0;
  const swipes = createSwipes(true);
  const fresh = () => { game = newFrogger(levels.begin()); };
  const go = (way: Hop) => {
    if (game.state === 'over') {
      if (!game.lost) fresh();
      return;
    }
    const { level, lives, y, state } = game;
    if (!hop(game, way)) return;
    if (state === 'waiting') play('goFrogger');
    if (game.level > level) {
      levels.reach(game.level, game.score);
      play('level');
    } else if (game.lives < lives) play(game.lives ? 'miss' : levels.ended(game.score));
    else if (state !== 'waiting') play(y === 1 && game.y === START ? 'cherry' : 'hop');
    levels.score(game.score);
  };
  return {
    width: w,
    height: h + BAR,
    fresh,
    levels: {
      ...levels,
      start: level => {
        levels.startAt(level);
        fresh();
      },
      goal: level => `fill ${5 - crossingOf(level).full} homes`,
      picture: { w: 26, h: 26, draw: drawSmall }
    },
    loud: true,
    playing: () => game.state === 'playing' || game.state === 'ready',
    pad: { ways: ['Left', 'Right', 'Up', 'Down'], acts: [{ label: 'Hop', key: ' ' }] },
    key: key => {
      const way = HOPS[key.length === 1 ? key.toLowerCase() : key] ?? (key === ' ' || key === 'Enter' ? 'up' : undefined);
      if (way) go(way);
    },
    // As in Crossy Road (Alex): a tap is one hop on, and a swipe one hop that way,
    // however long it is. A click hops towards where it lands
    pointer: (kind, x, y) => {
      if (finger) {
        const swiped = swipes(kind, x, y);
        if (!swiped) return;
        if (swiped !== 'tap') go(swiped.x ? (swiped.x < 0 ? 'left' : 'right') : swiped.y < 0 ? 'up' : 'down');
        else if (game.state !== 'waiting' || !levels.press(x, y)) go('up');
        return;
      }
      if (kind !== 'down' || (game.state === 'waiting' && levels.press(x, y))) return;
      const dx = x / CELL - game.x - 0.5, dy = (y - BAR) / CELL - game.y - 0.5;
      go(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0.5 ? 'up' : 'down');
    },
    step: dt => {
      if (game.state === 'waiting' || (game.state === 'over' && !game.lost)) return 'rest';
      if (game.state === 'ready' && (wait += dt) > 1.6) {
        wait = 0;
        game.state = 'playing';
        play('go');
      }
      const { lives } = game;
      stepFrogger(game, dt);
      if (game.lives < lives) play(!game.lives ? levels.ended(game.score) : game.lost?.wet ? 'splash' : 'miss');
      return 'changed';
    },
    draw: pen => {
      const on = game.state === 'playing' || game.state === 'ready';
      drawBar(pen, w, { score: `Score ${game.score}`, said: on ? toGo(homesLeft(game), 'home') : `Best ${disk.best.frogger}`, level: game.level, lives: game.lives });
      pen.within(0, BAR, w, h, pen => {
        pen.rect(0, 0, w, CELL, 'green');
        pen.rect(0, CELL, w, 5 * CELL, 'blue');
        for (const y of [REST, START]) {
          pen.rect(0, y * CELL, w, CELL, 'green');
          for (let i = 0; i < 12; i++) pen.rect((i * 41 + y * 9) % w, y * CELL + 3 + ((i * 5) % 8), 2, 1, 'lime');
        }
        pen.rect(0, (REST + 1) * CELL, w, 5 * CELL, 'black');
        for (let y = REST + 2; y < START; y++) for (let x = 4; x < w; x += 22) pen.rect(x, y * CELL, 9, 1, 'slate');
        DOORS.forEach((middle, i) => {
          const x = Math.round((middle - 0.85) * CELL);
          pen.rect(x, 2, Math.round(1.7 * CELL), CELL, 'blue');
          if (game.homes[i]) pen.sprite(FROG.down, Math.round(middle * CELL) - 5, 3, { x: 'lime', y: 'yellow', o: 'black' });
          else pen.rect(x + 7, 9, 10, 3, 'teal');
        });
        const beat = dived(game.time), depth = beat > DIVE.under ? 2 : beat > DIVE.sink || beat < 0.2 ? 1 : 0;
        for (let y = 1; y < START; y++) {
          const row = laneAt(game.level, y);
          if (row) for (const thing of thingsIn(row, game.time, quicker(game.level))) if (thing.x < POND.w) drawThing(pen, thing, y * CELL, row.go, y, thing.kind === 'd' ? depth : 0);
        }
        if (game.lost) {
          const x = Math.round(game.lost.x * CELL), y = game.lost.y * CELL;
          if (game.lost.wet) for (const r of [2, 5]) pen.frame(x + 7 - r, y + 7 - r, r * 2, r * 2, 'white');
          else pen.sprite(['x..xx..x', '.x.xx.x.', '..xxxx..', 'xxxxxxxx', '..xxxx..', '.x.xx.x.', 'x..xx..x'], x + 3, y + 3, { x: 'red' });
        } else if (game.state !== 'over') {
          // It slides into the square, so the eye can follow
          const back = Math.max(0, 1 - game.hopped / 0.07) * CELL, dx = game.way === 'left' ? back : game.way === 'right' ? -back : 0, dy = game.way === 'up' ? back : game.way === 'down' ? -back : 0;
          pen.sprite(FROG[game.way as Hop], Math.round(game.x * CELL + 2 + dx), Math.round(game.y * CELL + 2 + dy), { x: 'lime', y: 'yellow', o: 'black' });
        }
        if (game.note) pen.middle(game.note.text, game.note.x * CELL, game.note.y * CELL + 4, 'yellow', true);
        if (game.state === 'playing' || game.lost) return;
        if (game.state === 'ready') drawWords(pen, w / 2, 76, `Level ${game.level}`, `${homesLeft(game)} homes to fill`);
        else if (game.state === 'over') drawWords(pen, w / 2, 76, levels.overText(), finger ? 'Tap to play again' : 'Space or a click to play again');
        else drawWords(pen, w / 2, 78, 'Frogger', finger ? 'Tap to hop, swipe to turn' : 'Hop with the arrow keys');
      });
      if (game.state === 'waiting') levels.draw(pen);
    }
  };
};
