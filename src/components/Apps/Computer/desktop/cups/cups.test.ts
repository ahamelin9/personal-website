import { describe, expect, it } from 'vitest';
import { RUNGS } from '../cast';
import { moneyOf, START } from '../hall/purse';
import type { Pen } from '../pen';
import { createDisk, GONE, type Disk } from '../program';
import { packDisk, unpackDisk } from '../save';
import type { SoundName } from '../sounds';
import { THROWN } from './balls';
import { think, WITS } from './brain';
import { createCups } from './cups';
import { climbOf, createGrab } from './grab';
import { bounceAt, CUP, finish, FLOOR, fly, landing, move, TABLE, throwAt, tumble, WALL, type Throw } from './flight';
import { ARM, flicked, learned, thrown } from './hand';
import { CUPS, drawCup, see, turnedBy } from './looks';
import { GROUNDS } from './places';
import { ALL, BALLS, newGame, onFire, settle, standing, targets, type Game } from './rules';
import { TOPS } from './tops';

const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const is = (events: { is: string }[]) => events.map(e => e.is);
const IN = { into: 0, bounces: 0 }, MISS = { bounces: 1 };
/** One after another */
const after = (game: Game, ...balls: { into?: number; bounces: number }[]) => balls.reduce((g, ball) => settle(g, ball).game, game);

describe('the ball in the air', () => {
  it('goes into whichever cup it is thrown at, straight or off the table', () => {
    for (const cup of standing(ALL)) {
      const f = finish(fly(throwAt(cup)), [cup]), low = finish(fly(bounceAt(cup)), [cup]);
      expect([f.into, f.bounces]).toEqual([0, 0]);
      expect([low.into, low.bounces]).toEqual([0, 1]);
      const { x, u } = landing(throwAt(cup));
      expect(Math.hypot(x - cup.x, u - cup.u)).toBeLessThan(0.5);
    }
  });
  it('is always over, and never in a cup that isn\'t under it', () => {
    const random = dice(3), cups = standing(ALL);
    for (let i = 0; i < 400; i++) {
      const f = finish(fly({ aside: (random() - 0.5) * 0.9, hard: 0.4 + random() }), cups);
      expect(f.time).toBeLessThan(5.1);
      if (f.into !== undefined) expect(Math.hypot(cups[f.into].x - f.x, cups[f.into].u - f.u)).toBeLessThan(CUP.r);
    }
  });
  it('comes to rest on the floor when it misses, and never falls through it or goes past the wall', () => {
    const random = dice(8), cups = standing(ALL);
    let down = 0;
    for (let i = 0; i < 300; i++) {
      const f = finish(fly({ aside: (random() - 0.5) * 1.4, hard: 0.5 + random() * 1.2 }), cups);
      if (f.into !== undefined) continue;
      expect(f.first).toBeDefined();
      for (let t = 0; t < 2.4; t += 1 / 30) {
        tumble(f, cups, 1 / 30);
        expect(f.h).toBeGreaterThanOrEqual(FLOOR);
        expect(f.u).toBeLessThan(WALL + 5);
      }
      if (f.h === FLOOR) down++;
    }
    expect(down).toBeGreaterThan(60);
  });
  it('misses when it is too short, too long or too wide', () => {
    for (const [x, u] of [[0, 90], [0, 260], [45, 160]]) expect(finish(fly(throwAt({ x, u })), standing(ALL).slice(0, 1)).into).toBeUndefined();
  });
});

describe('a flick of the finger', () => {
  /** So quick, so far to the side for each step up, told every so many seconds */
  const path = (speed: number, slope = 0, every = 1 / 60, long = 0.15) => Array.from({ length: Math.round(long / every) + 1 }, (_, i) => ({ x: slope * speed * i * every, y: -speed * i * every, t: i * every }));
  const flick = (...by: Parameters<typeof path>) => { const list = path(...by); return flicked(list, list.at(-1)!.t + 0.01); };
  it('is as quick as the finger, however often the phone tells of it', () => {
    for (const every of [1 / 120, 1 / 60, 1 / 30]) expect(flick(900, 0, every)!.speed).toBeCloseTo(900, 0);
    expect(flick(900, 0.3)!.slope).toBeCloseTo(0.3, 3);
    // As quick as it was, though it slows down before it lets go
    const slowed = [...path(900), { x: 0, y: -900 * 0.15 - 3, t: 0.17 }, { x: 0, y: -900 * 0.15 - 4, t: 0.19 }];
    expect(flicked(slowed, 0.2)!.speed).toBeCloseTo(900, 0);
  });
  it('is none if it is a tap, goes down, is slow, or stops before it lets go', () => {
    expect([flick(900, 0, 1 / 60, 0), flick(-900), flick(60, 0, 1 / 60, 0.5), flicked(path(900), 0.5)]).toEqual([undefined, undefined, undefined, undefined]);
  });
  it('goes further the quicker it is, and an ordinary one among the cups', () => {
    const at = (times: number) => landing(thrown({ speed: 900 * times, slope: 0 }, 900)).u, all = [0.3, 0.5, 0.8, 1, 1.25, 1.6, 2.5].map(at);
    expect([...all].sort((a, b) => a - b)).toEqual(all);
    for (const times of [0.85, 1, 1.2]) expect(at(times) > 130 && at(times) < TABLE.long).toBe(true);
    expect(all[0]).toBeLessThan(110);
    expect(all.at(-1)).toBeGreaterThan(TABLE.long + 20);
  });
  it('learns what is ordinary for somebody, but not from a soft one', () => {
    let arm: number = ARM.finger;
    for (let i = 0; i < 12; i++) arm = learned(arm, { speed: 2400, slope: 0 }, i < 5);
    expect(arm > 1700 && arm <= 2400).toBe(true);
    expect(learned(900, { speed: 300, slope: 0 }, false)).toBe(900);
    for (let i = 0; i < 99; i++) arm = learned(arm, { speed: 99999, slope: 0 }, true);
    expect(arm).toBe(ARM.most);
  });
});

describe('the rules', () => {
  it('has as many cups as it says, on the table, none in another', () => {
    for (let many = 1; many <= ALL; many++) {
      if (many > 6 && many < ALL) continue;
      const cups = standing(many);
      expect(cups).toHaveLength(many);
      for (const c of cups) expect(Math.abs(c.x) + CUP.r < TABLE.half && c.u + CUP.r < TABLE.long).toBe(true);
      cups.forEach((a, i) => cups.slice(i + 1).forEach(b => expect(Math.hypot(a.x - b.x, a.u - b.u)).toBeGreaterThan(CUP.r * 2)));
    }
  });
  it('takes one for one in, and two off the table: the nearest as well', () => {
    const { game, events } = settle(newGame(), IN);
    expect([game.cups[1].length, game.cups[0].length, game.balls]).toEqual([9, 10, 1]);
    expect(is(events)).toEqual(['in']);
    const two = settle(newGame(), { into: 9, bounces: 1 }), took = two.events[0];
    expect(two.game.cups[1]).toHaveLength(8);
    expect(took.is === 'in' && Math.hypot(took.took[0].x - took.took[1].x, took.took[0].u - took.took[1].u)).toBeLessThan(CUP.r * 2 + 3);
  });
  it('passes on after two balls, unless both went in', () => {
    expect(after(newGame(), IN, MISS).turn).toBe(1);
    const both = after(newGame(), IN, IN);
    expect([both.turn, both.balls]).toEqual([0, BALLS]);
    expect(is(settle(after(newGame(), IN), IN).events)).toContain('back');
  });
  it('burns for one ball after three in a row, over the turns, and then it has to be earned again', () => {
    const warm = after(newGame(), MISS, IN, MISS, MISS, IN);
    expect(warm.row[0]).toBe(2);
    const lit = settle(warm, IN);
    expect(is(lit.events)).toContain('fire');
    expect(lit.game.cups[1]).toHaveLength(7);
    const burns = settle(lit.game, IN);
    expect(burns.game.cups[1]).toHaveLength(5);
    expect([burns.game.row[0], onFire(burns.game, 0)]).toEqual([0, false]);
    expect(after(lit.game, MISS).row[0]).toBe(0);
  });
  it('puts them together again at six, three and one, only between turns', () => {
    const seven: Game = { ...newGame(), cups: [standing(ALL), standing(ALL).slice(0, 7)] };
    const six = settle(seven, IN);
    expect(is(six.events)).not.toContain('rack');
    const next = settle(six.game, MISS);
    expect(next.events).toContainEqual({ is: 'rack', of: 1 });
    expect(next.game.cups[1]).toEqual(standing(6));
    expect(next.game.put[1]).toBe(6);
  });
  it('is over as the last one goes', () => {
    const { game, events } = settle({ ...newGame(1), cups: [standing(1), standing(4)] }, IN);
    expect([game.winner, is(events).at(-1)]).toEqual([1, 'over']);
  });
});

describe('who they play', () => {
  it('has somebody, a place and a bet for every rung, each better and dearer than the last', () => {
    expect([WITS.length, GROUNDS.length]).toEqual([RUNGS, RUNGS]);
    expect(GROUNDS[0].bet).toBe(0);
    for (let i = 1; i < RUNGS; i++) {
      expect(GROUNDS[i].bet).toBeGreaterThan(GROUNDS[i - 1].bet);
      expect(WITS[i].off).toBeLessThan(WITS[i - 1].off);
    }
  });
  it('gets to the end of a game, and the best of them wins most', () => {
    let best = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const random = dice(seed);
      let game = newGame(seed % 2 ? 0 : 1), throws = 0;
      for (; game.winner === undefined && throws < 400; throws++) game = settle(game, finish(fly(think(game, WITS[game.turn ? 4 : 0], random)), targets(game))).game;
      expect(throws).toBeLessThan(400);
      best += Number(game.winner === 1);
    }
    expect(best).toBeGreaterThan(30);
  });
});

describe('what is sold', () => {
  it('costs something but for the first of each, and only a ball helps', () => {
    for (const list of [THROWN, CUPS, TOPS]) {
      expect(list[0].price).toBe(0);
      for (let i = 1; i < list.length; i++) expect(list[i].price).toBeGreaterThan(list[i - 1].price);
    }
    for (let i = 1; i < THROWN.length; i++) expect(THROWN[i].grip).toBeGreaterThanOrEqual(THROWN[i - 1].grip);
  });
  it('has the same mouth on every cup, as high up, so that none is easier', () => {
    for (const cup of CUPS) {
      let first: number[] | undefined, widest = 0;
      const pen = { ...reader().pen, rect: (x: number, y: number, w: number) => { first ??= [y]; if (y === first[0]) widest = Math.max(widest, w); } };
      drawCup(pen, cup, 'yellow', 100, 100, 1.6, 0.45);
      expect([cup.id, first![0] > 60, Math.abs(cup.wide(0) - 1) < 0.17]).toEqual([cup.id, true, true]);
      expect(widest).toBeGreaterThan(0);
    }
  });
});

/** Everything that was written */
const reader = () => {
  const words: string[] = [], ignore = () => {};
  const pen: Pen = {
    rect: ignore, frame: ignore, box: ignore, sprite: ignore, picture: ignore, button: label => { words.push(label); },
    text: text => { words.push(text); }, middle: text => { words.push(text); }, within: (_x, _y, _w, _h, draw) => draw(pen)
  };
  return { pen, words };
};
const sit = (disk: Disk = createDisk(), finger = true) => {
  const heard: SoundName[] = [], held = new Set<string>();
  let clock = 0;
  const game = createCups({ disk, held, play: sound => { heard.push(sound); }, finger, pick: () => {} }, dice(4), () => clock);
  const read = () => {
    const { pen, words } = reader();
    game.draw(pen);
    return words.join(' | ');
  };
  const run = (seconds: number) => { for (let t = 0; t < seconds; t += 1 / 60) { clock += 1 / 60; game.step!(1 / 60); } };
  const tap = (x: number, y: number) => {
    game.pointer!('down', x, y, false);
    game.pointer!('up', x, y, false);
  };
  /** As it takes to throw so hard, by somebody whose ordinary flick is known */
  const flick = (hard: number, slope = 0, out = false) => {
    disk.cups.arm = 900;
    let speed = 200;
    while (thrown({ speed, slope }, 900).hard < hard) speed++;
    game.pointer!('down', 128, 172, false);
    for (let i = 1; i <= 6; i++) {
      run(0.01);
      game.pointer!('move', 128 + (slope * speed * i) / 60, 172 - (speed * i) / 60, false);
    }
    game.pointer!('up', out ? GONE : 128 + (slope * speed) / 10, out ? GONE : 172 - speed / 10, false);
  };
  return { disk, game, heard, held, read, run, tap, flick };
};
/** One cup from a win, at a place */
const nearly = (at: number): Disk => {
  const disk = createDisk();
  disk.levels.cups.reached = at;
  disk.purse.won = 1000;
  disk.cups.left = { at, two: false, sunk: 9, game: { ...newGame(), cups: [standing(ALL), standing(1)], put: [ALL, 1] } };
  return disk;
};
const ON = [128, 117] as const, PLAY = [128, 117] as const, TWO = [60, 138] as const, TWO2 = [60, 159] as const;
/** How hard it is for the cup that is left */
const LAST = throwAt(standing(1)[0]).hard, FAR: Throw['hard'] = 1.4;

describe('playing it', () => {
  it('is won with the last cup, for three times the bet and the next place', () => {
    const t = sit(nearly(2)), before = moneyOf(t.disk.purse);
    t.tap(...ON);
    t.run(0.6);
    t.flick(LAST);
    t.run(4);
    expect(t.read()).toContain('You won!');
    expect(moneyOf(t.disk.purse)).toBe(before + 75);
    expect(t.disk.levels.cups.reached).toBe(3);
    expect(t.disk.cups.left).toBeUndefined();
  });
  it('can be thrown off the table, for two', () => {
    const t = sit();
    t.tap(...PLAY);
    t.flick(bounceAt(standing(ALL)[9]).hard);
    t.run(2.5);
    expect(t.disk.cups.left!.game.cups[1]).toHaveLength(8);
    expect(t.heard).toContain('splashes');
  });
  it('goes where the finger goes, and not at all if it is only a tap or is taken away', () => {
    for (const across of [-0.6, 0.6]) {
      const t = sit();
      t.tap(...TWO);
      t.run(2);
      t.flick(1, across);
      t.run(3);
      expect(t.heard).toContain('toss');
      expect(t.disk.cups.left!.game.cups[1]).toHaveLength(ALL);
    }
    const t = sit();
    t.tap(...PLAY);
    t.tap(128, 172);
    t.flick(1, 0, true);
    t.run(1);
    expect(t.heard).not.toContain('toss');
    // Nor if it is only carried up, and it says so
    t.game.pointer!('down', 128, 172, false);
    for (let i = 1; i < 40; i++) {
      t.run(0.03);
      t.game.pointer!('move', 128, 172 - i * 2, false);
    }
    t.run(0.3);
    t.game.pointer!('up', 128, 94, false);
    expect(t.heard).not.toContain('toss');
    expect(t.read()).toContain('Quicker! Flick it');
  });
  it('says what was wrong with a miss', () => {
    const t = sit();
    t.tap(...PLAY);
    t.flick(FAR);
    t.run(2);
    expect(t.read()).toContain('Too hard');
    const two = sit();
    two.tap(...TWO);
    two.run(2);
    two.flick(1, 0.9);
    two.run(2);
    expect(two.read()).toContain('Too far right');
  });
  it('turns the table round between two people, with a banner, and nobody throws meanwhile', () => {
    for (const { x, u } of standing(ALL)) {
      // Theirs are where yours were
      const at = turnedBy(-x, TABLE.long - u, Math.PI);
      expect([at.x, at.z]).toEqual([expect.closeTo(x, 6), expect.closeTo(u, 6)]);
    }
    const t = sit();
    t.tap(...TWO);
    t.run(0.6);
    expect(t.read()).toContain('10 cups to go');
    t.run(2);
    for (let i = 0; i < 2; i++) {
      t.flick(FAR);
      t.run(i ? 1.2 : 3);
    }
    while (!t.heard.includes('swish')) t.run(0.05);
    const thrown = t.heard.filter(s => s === 'toss').length;
    t.run(0.3);
    t.flick(1);
    expect(t.heard.filter(s => s === 'toss')).toHaveLength(thrown);
    t.run(1.2);
    t.flick(LAST);
    expect(t.heard.filter(s => s === 'toss')).toHaveLength(thrown + 1);
    t.run(3);
    expect(t.disk.cups.left!.game.turn).toBe(1);
  });
  it('throws for them by itself, then it is your turn again', () => {
    const t = sit();
    t.tap(...PLAY);
    for (let i = 0; i < 2; i++) {
      t.flick(FAR);
      t.run(3);
    }
    t.run(25);
    expect(t.disk.cups.left!.game.turn).toBe(0);
    expect(t.heard.filter(s => s === 'toss').length).toBeGreaterThanOrEqual(4);
  });
  it('can be played with the keys', () => {
    const t = sit(createDisk(), false);
    t.game.key!('Enter');
    t.game.key!('ArrowUp');
    t.game.key!(' ');
    expect(t.heard).toContain('toss');
  });
  it('has no money in it for two people, and asks before a bet is left', () => {
    const two = sit();
    two.tap(...TWO);
    expect(two.read()).toContain('Player 2');
    expect(two.disk.purse).toEqual(createDisk().purse);
    const t = sit(nearly(3));
    t.tap(...ON);
    // The menu costs nothing, but another game does
    t.tap(18, 24);
    expect(t.read()).toContain('Go on with your game');
    t.tap(...TWO2);
    expect(t.read()).toContain('The Bear keeps your $75.');
    t.tap(90, 113);
    expect(t.disk.cups.left!.two).toBe(true);
  });
  it('pays for the cups of a game at the free place that is left', () => {
    const t = sit(nearly(1));
    t.tap(...ON);
    t.tap(18, 24);
    t.tap(...TWO2);
    expect(t.read()).toContain('You still get $9');
    t.tap(90, 113);
    expect(t.disk.purse.won).toBe(1009);
  });
  it('shares its money with Pool', () => {
    const disk = createDisk();
    disk.purse.won = 100;
    const hall = sit(disk).game.worlds!();
    hall.choose('tab1');
    hall.choose(2);
    hall.choose('do');
    expect([disk.cups.ball, moneyOf(disk.purse)]).toEqual(['ball-tennis', START + 40]);
  });
});

describe('what is kept of it', () => {
  it('comes back as it was, a game part way too', () => {
    const disk = nearly(4);
    disk.purse.bought = ['ball-eye', 'cups-gold', 'top-space'];
    Object.assign(disk.cups, { ball: 'ball-eye', cups: 'cups-gold', top: 'top-space', at: 4, arm: 812 });
    expect(unpackDisk(packDisk(disk)).cups).toEqual(disk.cups);
  });
  it('leaves out what was not paid for, and a game that makes no sense', () => {
    const disk = nearly(2);
    disk.cups.ball = 'ball-gold';
    disk.cups.arm = 1e9;
    expect(unpackDisk(packDisk(disk)).cups).toMatchObject({ ball: 'ball' });
    expect(unpackDisk(packDisk(disk)).cups.arm).toBeUndefined();
    for (const spoil of [(g: Game) => { g.cups[0] = []; }, (g: Game) => { g.cups[1][0] = { x: NaN, u: 3 }; }, (g: Game) => { g.balls = 9; }, (g: Game) => { g.row = [-1, 0]; }]) {
      const odd = nearly(2);
      spoil(odd.cups.left!.game);
      expect(unpackDisk(packDisk(odd)).cups.left).toBeUndefined();
    }
  });
});

describe('a ball that is let go of up by the finger', () => {
  it('goes up, over and down from there, never back first', () => {
    for (const [x, u] of [[0, 186], [-25, 186], [15, 160], [0, 130]]) for (const [aside, up] of [[0, 20], [10, 60], [-20, 90]]) {
      let now = 0;
      const grab = createGrab({ now: () => now, flick: () => {}, weak: () => {} }), ball = fly(throwAt({ x, u })), ahead = { ...ball }, y = (f: typeof ball) => see(f.x, f.u, f.h, 0).y;
      grab.down(128, 174);
      for (let i = 1; i <= 6; i++) { now = i / 60; grab.move('move', 128 + (aside * i) / 6, 174 - (up * i) / 6, true); }
      const held = grab.at();
      grab.move('up', 128 + aside, 174 - up, true);
      const climb = climbOf(ahead, () => y(ahead), () => move(ahead, [], 1 / 60)), seen: number[] = [];
      expect(climb(0, y(ball))).toBe(1);
      expect(grab.beside(1).y).toBeCloseTo(held.y);
      while (!ball.first && !ball.done) { seen.push(y(ball) + grab.beside(climb(ball.time, y(ball))).y); move(ball, [], 1 / 60); }
      const top = seen.indexOf(Math.min(...seen));
      expect(top).toBeGreaterThan(5);
      seen.slice(1, top + 1).forEach((at, i) => expect(at).toBeLessThanOrEqual(seen[i] + 1e-6));
      seen.slice(top + 1).forEach((at, i) => expect(at).toBeGreaterThanOrEqual(seen[top + i] - 1e-6));
    }
  });
});
