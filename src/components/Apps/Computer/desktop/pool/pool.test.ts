import { afterEach, describe, expect, it, vi } from 'vitest';
import { RUNGS } from '../cast';
import { moneyOf, START } from '../hall/purse';
import type { Pen } from '../pen';
import { createDisk, GONE, type Disk } from '../program';
import { DAILIES } from '../daily';
import { keepBest, packDisk, unpackDisk } from '../save';
import { dayOf } from '../words/rules';
import type { SoundName } from '../sounds';
import { think, WITS } from './brain';
import { DESIGNS, OWN } from './designs';
import { begin, challengeOf, GOALS, judge, PRIZES, RING, SAYS, starsFor } from './challenge';
import { BALLS, CUES, GIFTS, inkOf } from './looks';
import { HALLS } from './places';
import { createPool } from './pool';
import { giftOf, kindFor, leftFor, newGame, POWERS, settle, type Game, type Power } from './rules';
import { finish, FOOT, isFree, move, nearestFree, POCKETS, R, rack, roll, sightline, TABLE, type Ball } from './table';

const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** All sixteen, only these of them on the table */
const laid = (at: Record<number, [number, number]>): Ball[] => Array.from({ length: 16 }, (_, n) => ({ n, x: at[n]?.[0] ?? 0, y: at[n]?.[1] ?? 0, vx: 0, vy: 0, rolled: 0, ...(at[n] ? {} : { in: true as const }) }));
const midway = (at: Record<number, [number, number]>, more: Partial<Game> = {}): Game => ({ ...newGame(dice(1)), balls: laid(at), breaking: false, low: 0, gold: 0, ...more });
const shoot = (game: Game, angle: number, hard: number, power?: Power, spin = 0) => {
  const r = finish(roll(game.balls, { angle, hard, spin }, giftOf(power)));
  return { r, ...settle(game, r, dice(3), power) };
};
const is = (events: { is: string }[]) => events.map(e => e.is);

describe('the table', () => {
  it('has fifteen in a tight pack with the 8 in the middle, one of each kind at the back corners', () => {
    for (let seed = 1; seed < 30; seed++) {
      const balls = rack(dice(seed));
      expect(balls.map(b => b.n).sort((a, b) => a - b)).toEqual(Array.from({ length: 16 }, (_, n) => n));
      for (const a of balls) for (const b of balls) if (a.n < b.n) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(R * 2 - 0.01);
      const back = balls.filter(b => b.n).sort((a, b) => b.x - a.x).slice(0, 5).sort((a, b) => a.y - b.y);
      expect(back[0].n > 8).not.toBe(back[4].n > 8);
    }
  });
  it('comes to rest with every ball on it or in a pocket, and none in another, however it is hit', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const random = dice(seed), r = finish(roll(rack(random), { angle: (random() - 0.5) * 0.3, hard: 0.4 + random() * 0.8, spin: Math.floor(random() * 3) - 1 }));
      expect(r.time).toBeLessThan(12);
      const on = r.balls.filter(b => !b.in);
      expect(on.length + r.potted.length).toBe(16);
      for (const b of on) expect(b.x >= R - 0.6 && b.y >= R - 0.6 && b.x <= TABLE.w - R + 0.6 && b.y <= TABLE.h - R + 0.6, `${seed}: ${b.n} at ${b.x},${b.y}`).toBe(true);
      for (const a of on) for (const b of on) if (a.n < b.n) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(R * 2 - 0.5);
    }
  });
  it('sends a ball where the line says it goes', () => {
    const balls = laid({ 0: [60, 56], 3: [140, 62] }), line = sightline(balls, 0.06);
    expect(line.meets?.n).toBe(3);
    const way = Math.atan2(line.meets!.y - line.y, line.meets!.x - line.x);
    const after = roll(balls, { angle: 0.06, hard: 0.3 });
    while (!after.balls[3].vx) move(after, 1 / 60);
    expect(Math.atan2(after.balls[3].vy, after.balls[3].vx)).toBeCloseTo(way, 1);
  });
  it('rolls on or comes back by where the white one is struck', () => {
    const at = (spin: number) => finish(roll(laid({ 0: [80, 56], 3: [120, 56] }), { angle: 0, hard: 0.45, spin })).balls[0].x;
    expect(at(-1)).toBeLessThan(at(0) - 8);
    expect(at(1)).toBeGreaterThan(at(0) + 8);
  });
  it('finds a free place for the white ball', () => {
    const balls = rack(dice(2));
    const spot = nearestFree(balls, FOOT.x, FOOT.y);
    expect(isFree(balls, spot.x, spot.y)).toBe(true);
  });
});

describe('the rules', () => {
  /** Straight into the corner at the bottom right */
  const line = (n: number): Record<number, [number, number]> => ({ 0: [180, 54], [n]: [208, 82] });
  const down = Math.PI / 4;
  it('gives the kind that goes in first to whoever sank it, and another go', () => {
    const { game, events } = shoot(midway({ ...line(12), 3: [30, 30] }, { low: undefined }), down, 0.35);
    expect(game.balls[12].in).toBe(true);
    expect([game.low, kindFor(game, 0), game.turn]).toEqual([1, 1, 0]);
    expect(is(events)).toEqual(['low', 'more']);
  });
  it('passes the turn and the white ball on after a foul', () => {
    for (const [n, low, why] of [[12, 0, 'That was theirs'], [8, 0, 'The 8 comes last']] as const) {
      const { game, events } = shoot(midway({ 0: [60, 56], [n]: [100, 56], 3: [30, 20] }, { low }), 0, 0.2);
      expect(events).toContainEqual({ is: 'foul', by: 0, why });
      expect([game.turn, game.hand]).toEqual([1, true]);
    }
    const miss = shoot(midway({ 0: [60, 56], 3: [200, 20] }), 0, 0.1);
    expect(miss.events).toContainEqual({ is: 'foul', by: 0, why: 'It hit nothing' });
    const white = shoot(midway({ 0: [208, 82], 3: [30, 20] }), down, 0.3);
    expect(white.game.balls[0].in).toBeUndefined();
    expect(isFree(white.game.balls, white.game.balls[0].x, white.game.balls[0].y)).toBe(true);
  });
  it('is won with the 8 last, and lost with it too soon', () => {
    expect(shoot(midway(line(8)), down, 0.35).game.over).toEqual({ winner: 0, by: 0, why: 'sank the 8' });
    expect(shoot(midway({ ...line(8), 3: [30, 30] }), down, 0.35).game.over?.winner).toBe(1);
  });
  it('only puts the 8 back if it goes in off the break', () => {
    const { game } = shoot(midway({ ...line(8), 3: [30, 30] }, { breaking: true, low: undefined }), down, 0.35);
    expect(game.over).toBeUndefined();
    expect(game.balls[8].in).toBeUndefined();
  });
  it('gives a power for two in a row, and one for the golden pocket, which moves', () => {
    const corner = POCKETS.findIndex(p => p.x > TABLE.w / 2 && p.y > TABLE.h / 2 && !p.side);
    const row = shoot(midway({ ...line(3), 4: [30, 30] }, { row: 1, gold: 1 }), down, 0.35);
    expect(row.game.powers[0]).toHaveLength(1);
    const gold = shoot(midway({ ...line(3), 4: [30, 30] }, { gold: corner }), down, 0.35);
    expect(gold.game.powers[0]).toHaveLength(1);
    expect(gold.game.gold).not.toBe(corner);
    expect(is(gold.events)).toContain('gold');
    // Two are all that can be held, and two alike are never given
    const full = shoot(midway({ ...line(3), 4: [30, 30] }, { row: 4, gold: corner, powers: [['heavy', 'look'], []] }), down, 0.35);
    expect(full.game.powers[0]).toEqual(['heavy', 'look']);
  });
  it('has powers that do as they say, once each', () => {
    const way = midway({ 0: [40, 56], 12: [90, 56], 3: [150, 56], 4: [30, 20] }, { powers: [[...POWERS], []] });
    const again = shoot(way, 1.2, 0.1, 'again');
    expect([again.game.turn, is(again.events)]).toEqual([0, ['foul', 'more']]);
    // A heavy one is slowed less by what it hits
    expect(shoot(way, 0, 0.4, 'heavy').r.balls[0].x).toBeGreaterThan(shoot(way, 0, 0.4).r.balls[0].x + 10);
    expect(shoot(way, 0, 0.4, 'heavy').game.powers[0]).not.toContain('heavy');
    // A jinx is for the other side's next shot, whenever that is, and only that one
    const jinx = shoot(way, 1.2, 0.1, 'jinx');
    expect(jinx.game.jinxed).toBe(1);
    expect(shoot({ ...jinx.game, hand: false }, 1.2, 0.1).game.jinxed).toBeUndefined();
    expect(shoot({ ...way, jinxed: 1 }, 1.2, 0.1).game.jinxed).toBe(1);
  });
});

describe('who they play', () => {
  it('has somebody, a place and a bet for every rung, each dearer than the last', () => {
    expect([WITS.length, HALLS.length]).toEqual([RUNGS, RUNGS]);
    expect(HALLS[0].bet).toBe(0);
    for (let i = 1; i < RUNGS; i++) {
      expect(HALLS[i].bet).toBeGreaterThan(HALLS[i - 1].bet);
      expect(WITS[i].off).toBeLessThan(WITS[i - 1].off);
    }
  });
  it('always has a shot, puts the white ball where it may, and uses only a power it has', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const random = dice(seed);
      let game = newGame(random, seed % 2 ? 1 : 0), shots = 0;
      for (; !game.over && shots < 140; shots++) {
        const plan = think(game, WITS[seed - 1], random);
        expect(Number.isFinite(plan.angle) && plan.hard > 0 && plan.hard <= 1.2).toBe(true);
        if (plan.power) expect(game.powers[game.turn]).toContain(plan.power);
        if (plan.from) {
          expect((game.hand || plan.power === 'hand') && isFree(game.balls, plan.from.x, plan.from.y)).toBe(true);
          Object.assign(game.balls[0], plan.from);
        }
        game = settle(game, finish(roll(game.balls, plan, giftOf(plan.power))), random, plan.power).game;
      }
      expect(game.over, `seed ${seed}, ${shots} shots`).toBeDefined();
    }
  }, 20000);
  it('hits its own kind first nearly always, and oftener the better it is', () => {
    const game = midway({ 0: [60, 56], 3: [160, 56], 12: [60, 20] });
    const fine = (wits: (typeof WITS)[number]) => Array.from({ length: 60 }, (_, seed) => finish(roll(game.balls, think(game, wits, dice(seed)))).first).filter(n => n === 3).length;
    expect(fine(WITS[4])).toBeGreaterThan(48);
    expect(fine(WITS[4])).toBeGreaterThan(fine(WITS[0]));
  });
});

describe('nine-ball', () => {
  const nine = (at: Record<number, [number, number]>, more: Partial<Game> = {}) => midway(at, { nine: true, low: undefined, ...more });
  const into: Record<number, [number, number]> = { 0: [180, 54] };
  it('has nine in a diamond, the 1 in front and the 9 in the middle', () => {
    for (let seed = 1; seed < 20; seed++) {
      const { balls } = newGame(dice(seed), 0, true), on = balls.filter(b => !b.in && b.n);
      expect(balls.map(b => b.n)).toEqual(Array.from({ length: 16 }, (_, n) => n));
      expect(on).toHaveLength(9);
      expect([...on].sort((a, b) => a.x - b.x)[0].n).toBe(1);
      expect(balls[9].x).toBeCloseTo(on.reduce((sum, b) => sum + b.x, 0) / 9, 0);
      for (const a of on) for (const b of on) if (a.n < b.n) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(R * 2 - 0.01);
    }
  });
  it('goes on for the lowest, and is a foul for any other', () => {
    const good = shoot(nine({ ...into, 2: [208, 82], 5: [30, 30], 9: [60, 90] }), Math.PI / 4, 0.35);
    expect([good.game.turn, good.game.balls[2].in, good.game.over]).toEqual([0, true, undefined]);
    const wrong = shoot(nine({ ...into, 5: [208, 82], 2: [30, 30], 9: [60, 90] }), Math.PI / 4, 0.35);
    expect(wrong.events).toContainEqual({ is: 'foul', by: 0, why: 'The 2 comes first' });
    expect([wrong.game.turn, wrong.game.hand]).toEqual([1, true]);
  });
  it('is won with the 9 at any time, but off the lowest', () => {
    const last = shoot(nine({ ...into, 9: [208, 82] }), Math.PI / 4, 0.35);
    expect(last.game.over).toEqual({ winner: 0, by: 0, why: 'sank the 9' });
    const foul = shoot(nine({ ...into, 9: [208, 82], 3: [30, 30] }), Math.PI / 4, 0.35);
    expect(foul.game.over).toBeUndefined();
    expect(foul.game.balls[9].in).toBeUndefined();
  });
  it('is played to its end by every character', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const random = dice(seed);
      let game = newGame(random, seed % 2 ? 1 : 0, true), shots = 0;
      for (; !game.over && shots < 160; shots++) {
        const plan = think(game, WITS[seed - 1], random);
        if (plan.from) Object.assign(game.balls[0], plan.from);
        game = settle(game, finish(roll(game.balls, plan, giftOf(plan.power))), random, plan.power).game;
      }
      expect(game.over, `seed ${seed}`).toBeDefined();
    }
  }, 20000);
  it('is chosen on the first screen, and comes back after it is closed', () => {
    const t = sit();
    t.tap(128, 22);
    t.tap(...PLAY);
    t.pull(60);
    t.run(6);
    expect(t.disk.pool.left!.game.nine).toBe(true);
    const back = unpackDisk(packDisk(t.disk));
    expect(back.pool.nine).toBe(true);
    expect(back.pool.left!.game.balls.map(b => b.in)).toEqual(t.disk.pool.left!.game.balls.map(b => b.in));
  });
});

describe('the challenge of the day', () => {
  /** Two years of it, from 2027-01-01 */
  const from = 20819, days = Array.from({ length: 371 }, (_, i) => from + i);
  it('can be done, every day of the year', () => {
    for (const day of days) {
      const it = challengeOf(day);
      let now = begin(it), won = false;
      for (const shot of it.way) {
        const went = judge(it, now, finish(roll(now.balls, shot)));
        now = went.now;
        won = !!went.won;
      }
      // If not, run .claude/skills/know-how/pool-days.mjs
      expect(won, `${day}: ${it.goal}`).toBe(true);
      expect(it.way.length).toBeLessThanOrEqual(SAYS[it.goal].shots);
    }
  });
  it('is another kind each weekday, another table each week, and the same whenever it is asked', () => {
    expect(new Set(days.slice(0, 7).map(d => challengeOf(d).goal)).size).toBe(7);
    // 2027-01-03 was a Sunday
    expect(challengeOf(from + 2).goal).toBe(GOALS[0]);
    expect(new Set(days.map(d => JSON.stringify(challengeOf(d).balls))).size).toBe(371);
    expect(challengeOf(from)).toEqual(challengeOf(from));
    for (const day of days) {
      const { balls, ring } = challengeOf(day), on = balls.filter(b => !b.in);
      for (const a of on) for (const b of on) if (a.n < b.n) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(R * 2);
      if (ring) expect(ring.x > RING && ring.y > RING && ring.x < TABLE.w - RING && ring.y < TABLE.h - RING).toBe(true);
    }
  });
  it('knows what went wrong', () => {
    const table = (at: Record<number, [number, number]>) => ({ balls: laid(at), used: 0, golds: 0 }), down = { angle: Math.PI / 4, hard: 0.35 };
    const go = (goal: (typeof GOALS)[number], at: Record<number, [number, number]>, more = {}) => { const was = table(at); return judge({ goal, balls: was.balls, ...more }, was, finish(roll(was.balls, down))); };
    const line = { 0: [180, 54], 3: [208, 82] } as Record<number, [number, number]>;
    expect(go('two', { ...line, 4: [30, 30] }).lost).toBe('Only the one');
    expect(go('wall', line).lost).toBe('No cushion first');
    expect(go('order', { ...line, 1: [30, 30] }).lost).toBe('Out of order');
    expect(go('park', line, { ring: { x: 30, y: 30 } }).lost).toBe('Not in the ring');
    expect(go('sweep', line).won).toBe(true);
    expect(go('sweep', { ...line, 4: [30, 30] })).toMatchObject({ now: { used: 1 } });
    expect(go('sweep', { 0: [208, 82], 4: [30, 30] }).lost).toBe('The white ball went in');
  });
  afterEach(() => void vi.useRealTimers());
  const onDay = (day: number) => vi.useFakeTimers({ now: new Date(2027, 0, day, 12), toFake: ['Date'] });
  it.each(Array.from({ length: Number(process.env.WEEKS ?? 1) * 7 }, (_, i) => i + 3))('pays once, by how many tries it took, and a game with a bet is still there after (January %i)', date => {
    onDay(date);
    const disk = nearly(2), { left } = disk.pool, t = sit(disk, false), { way, balls, goal } = challengeOf(dayOf(new Date())), before = moneyOf(disk.purse);
    t.tap(210, 22);
    t.tap(...PLAY);
    expect(t.read()).toContain(SAYS[goal].says);
    // Taken up and put back is a miss, if it was more than a look
    t.pull(8);
    t.run(0.1);
    t.tap(18, 14);
    expect(disk.pool.day).toMatchObject({ tries: 1 });
    const play = () => {
      let now = balls;
      for (const shot of way) {
        // The corner of the cloth is at 9, 49
        const x = 9 + now[0].x + Math.cos(shot.angle) * 6, y = 49 + now[0].y + Math.sin(shot.angle) * 6;
        for (let i = 0; i < (shot.spin! < 0 ? 2 : shot.spin!); i++) t.tap(241, 186);
        t.game.pointer!('down', x, y, false);
        t.game.pointer!('up', x, y, false);
        t.pull(shot.hard * 84 + 3);
        t.run(14);
        now = finish(roll(now, shot)).balls;
      }
    };
    t.tap(...PLAY);
    play();
    expect(t.read()).toContain('done!');
    expect(disk.pool.day).toMatchObject({ tries: 2, stars: 3 });
    expect(moneyOf(disk.purse)).toBe(before + PRIZES[2]);
    // For fun from then on
    t.tap(128, 120);
    play();
    expect(t.read()).toContain('done!');
    expect(disk.pool.day).toMatchObject({ tries: 2, stars: 3 });
    expect(moneyOf(disk.purse)).toBe(before + PRIZES[2]);
    expect(disk.pool.left).toBe(left);
  });
  it('gives fewer stars for more tries', () => {
    expect([1, 3, 4, 7, 8].map(starsFor)).toEqual([3, 3, 2, 2, 1]);
  });
  it('counts a try that is left part way, once', () => {
    onDay(4);
    const t = sit(createDisk(), false);
    t.tap(210, 22);
    t.tap(...PLAY);
    t.pull(8);
    t.run(0.1);
    t.tap(18, 14);
    expect([t.disk.pool.day!.tries, t.disk.pool.day!.stars]).toEqual([1, undefined]);
    // And looking is not one
    t.tap(...PLAY);
    t.tap(18, 14);
    expect(t.disk.pool.day!.tries).toBe(1);
  });
  it('wears its ribbon until it is done, and two tabs agree', () => {
    const disk = createDisk(), day = 20900;
    expect(DAILIES.pool!(disk, day)).toBeUndefined();
    disk.pool.day = { day, tries: 4 };
    expect(DAILIES.pool!(disk, day)).toBeUndefined();
    disk.pool.day = { day, tries: 5, stars: 2 };
    expect([DAILIES.pool!(disk, day), DAILIES.pool!(disk, day + 1)]).toEqual(['got', undefined]);
    expect(unpackDisk(packDisk(disk)).pool.day).toEqual(disk.pool.day);
    const other = createDisk();
    other.pool.day = { day, tries: 9 };
    keepBest(disk, other);
    expect(disk.pool.day.stars).toBe(2);
  });
});

describe('the golden pocket', () => {
  it('pays a fifth of the bet, or a little at the free table, and nothing to the other side', () => {
    for (const [at, paid] of [[1, 5], [2, 5], [4, 40]]) for (const turn of [0, 1] as const) {
      const disk = nearly(at), { game } = disk.pool.left!, corner = POCKETS.findIndex(p => p.x > TABLE.w / 2 && p.y > TABLE.h / 2 && !p.side);
      Object.assign(game, { ...midway({ 0: [180, 54], 3: [208, 82], 4: [30, 30], 8: [60, 90] }, { gold: corner, low: turn }), turn });
      const t = sit(disk);
      t.tap(...ON);
      if (turn) t.run(4);
      else {
        t.pull(35);
        for (let i = 0; i < 40 && t.disk.purse.won === 1000; i++) t.run(0.1);
        expect(t.disk.purse.won).toBe(1000 + paid);
        expect(t.read()).toContain(`Golden pocket! +$${paid}`);
      }
      if (turn) expect(t.disk.purse.won).toBe(1000);
    }
  });
});

describe('the first screen', () => {
  it('shows every place and bet, and plays the one that is pressed', () => {
    const disk = createDisk();
    disk.levels.pool.reached = 3;
    disk.purse.won = 100;
    const t = sit(disk);
    for (const bet of ['Free', '$25', '$75', '$200', '$500']) expect(t.read()).toContain(bet);
    t.tap(128, 60);
    expect(t.read()).toContain('Bet $75, and the winner takes $225');
    t.tap(220, 60);
    expect(t.read()).toContain('Beat the Moose to get in');
    t.tap(...PLAY);
    expect(t.heard).toContain('nope');
    t.tap(82, 60);
    t.tap(...PLAY);
    expect([t.disk.pool.left?.at, moneyOf(t.disk.purse)]).toEqual([2, START + 75]);
  });
});
describe('a free hand', () => {
  it('moves the white ball, and puts it back if it isn\'t used after all', () => {
    const disk = nearly(1);
    disk.pool.left!.game.powers[0] = ['hand'];
    const t = sit(disk);
    t.tap(...ON);
    // The corner of the cloth is at 9, 49
    const drag = () => {
      t.game.pointer!('down', 9 + 180, 49 + 54, false);
      t.game.pointer!('move', 100, 120, false);
      t.game.pointer!('up', 100, 120, false);
    };
    drag();
    expect(t.heard).not.toContain('lift');
    t.tap(185, 186);
    drag();
    expect(t.heard).toContain('lift');
    // Back where it was, straight behind the 8, and still to be aimed
    t.tap(185, 186);
    t.tap(9 + 208, 49 + 82);
    t.pull(35);
    t.run(6);
    expect(t.read()).toContain('You won!');
  });
});

describe('what is sold', () => {
  it('costs something but for the first of each, and helps only as a cue', () => {
    for (const list of [BALLS, CUES, DESIGNS]) {
      expect(list[0].price).toBe(0);
      for (let i = 1; i < list.length; i++) expect(list[i].price).toBeGreaterThan(list[i - 1].price);
    }
    for (let i = 1; i < CUES.length; i++) expect(CUES[i].long).toBeGreaterThanOrEqual(CUES[i - 1].long);
    expect(Object.keys(GIFTS)).toEqual([...POWERS]);
  });
  it('is drawn in whole squares, on no cloth that hides a ball', () => {
    for (const set of BALLS) for (const art of [set.low, set.high, set.eight]) expect(art.map(row => row.length)).toEqual(Array(9).fill(9));
    for (const cloth of [...DESIGNS.flatMap(d => (d.look ? [d.look.ink] : [])), ...Object.values(OWN).map(l => l.ink)]) for (let n = 0; n < 9; n++) expect(inkOf(n)).not.toBe(cloth);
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
  const heard: SoundName[] = [], random = dice(4);
  const game = createPool({ disk, held: new Set(), play: sound => { heard.push(sound); }, finger, pick: () => {} }, random);
  const read = () => {
    const { pen, words } = reader();
    game.draw(pen);
    return words.join(' | ');
  };
  const run = (seconds: number) => { for (let t = 0; t < seconds; t += 1 / 30) game.step!(1 / 30); };
  const tap = (x: number, y: number) => {
    game.pointer!('down', x, y, false);
    game.pointer!('up', x, y, false);
  };
  /** Pulls the cue that far back and lets go */
  const pull = (by: number, out = false) => {
    game.pointer!('down', 160, 186, false);
    game.pointer!('move', 160 - by, 186, false);
    game.pointer!('up', out ? GONE : 160 - by, out ? GONE : 186, false);
  };
  return { disk, game, heard, read, run, tap, pull };
};
/** One ball from a win, at a table */
const nearly = (at: number, sunk = 7): Disk => {
  const disk = createDisk();
  disk.levels.pool.reached = at;
  disk.purse.won = 1000;
  disk.pool.left = { at, two: false, sunk, game: midway({ 0: [180, 54], 8: [208, 82], 12: [30, 30] }) };
  return disk;
};
/** Where the first button is, with a game to go on with and without */
const ON = [128, 117] as const, PLAY = [128, 117] as const, BET = [128, 138] as const;

describe('playing it', () => {
  it('takes the bet as it begins, and gives three times that to a winner, who gets into the next place', () => {
    const t = sit(nearly(2)), before = moneyOf(t.disk.purse);
    t.tap(...ON);
    expect(t.read()).toContain('Bulldog');
    t.pull(35);
    t.run(6);
    expect(t.read()).toContain('You won!');
    expect(moneyOf(t.disk.purse)).toBe(before + 75);
    expect(t.disk.levels.pool.reached).toBe(3);
    expect(t.disk.pool.left).toBeUndefined();
    t.tap(128, 120);
    expect(moneyOf(t.disk.purse)).toBe(before + 50);
    expect(t.disk.pool.left).toBeDefined();
  });
  it('pays a little at the free table, win or lose', () => {
    const t = sit(nearly(1, 5));
    t.tap(...ON);
    t.pull(35);
    t.run(6);
    expect(t.disk.purse.won).toBe(1000 + 20);
  });
  it('does not shoot if the cue is put back, or the finger is taken away', () => {
    for (const out of [false, true]) {
      const t = sit();
      t.tap(...PLAY);
      t.pull(out ? 60 : 2, out);
      expect(t.heard).not.toContain('cue');
      expect(t.heard).not.toContain('cueHard');
    }
  });
  it('asks before a game that is bet on is left, for another or for good', () => {
    const t = sit(nearly(2));
    const { left } = t.disk.pool;
    // Another, from the first screen
    t.tap(...BET);
    expect(t.read()).toContain('The Bulldog keeps your $25.');
    t.tap(160, 113);
    expect(t.disk.pool.left).toBe(left);
    t.tap(...ON);
    // The menu costs nothing: it is there to go on with
    t.tap(18, 14);
    expect(t.read()).toContain('Go on with your game');
    expect(t.disk.pool.left).toBeDefined();
    t.tap(...BET);
    t.tap(90, 113);
    expect(t.read()).toContain('You break');
    expect(moneyOf(t.disk.purse)).toBe(START + 1000 - 25);
  });
  it('ends a shot that is rolling before the menu, so that it can\'t be had again', () => {
    const t = sit(nearly(1, 5));
    t.tap(...ON);
    t.pull(35);
    t.run(0.2);
    t.tap(18, 14);
    t.run(3);
    expect(t.read()).toContain('You won!');
  });
  it('can\'t be bet on with too little money, and there is always the free table', () => {
    const disk = createDisk();
    disk.levels.pool.reached = 3;
    disk.pool.at = 3;
    const t = sit(disk);
    t.tap(...PLAY);
    expect(moneyOf(disk.purse)).toBe(START);
    expect(t.heard).toContain('nope');
    const hall = t.game.worlds!();
    hall.choose(0);
    expect(hall.choose('do')).toBe(true);
    expect(t.read()).toContain('You break');
  });
  it('plays their turn by itself, and two people with no money in it', () => {
    const t = sit();
    t.tap(...PLAY);
    t.pull(50);
    t.run(40);
    expect(t.disk.pool.left!.game.breaking).toBe(false);
    expect(t.disk.pool.left!.game.turn).toBe(0);
    const two = sit();
    two.tap(60, 138);
    expect(two.read()).toContain('Player 2');
    expect(two.disk.purse).toEqual(createDisk().purse);
  });
  it('sells from the shop only when asked to, and uses what was bought', () => {
    const disk = createDisk();
    disk.purse.won = 100;
    const hall = sit(disk).game.worlds!();
    hall.choose('tab1');
    hall.choose(1);
    expect(disk.purse.bought).toEqual([]);
    hall.choose('do');
    expect([disk.purse.bought, disk.pool.cue, moneyOf(disk.purse)]).toEqual([['cue-maple'], 'cue-maple', START + 40]);
    hall.choose(5);
    hall.choose('do');
    expect(hall.refused()).toBe(true);
  });
});

describe('what is kept of it', () => {
  it('comes back as it was, a game part way too', () => {
    const disk = nearly(4);
    disk.purse.bought = ['cue-ice', 'balls-eyes'];
    Object.assign(disk.pool, { cue: 'cue-ice', balls: 'balls-eyes', at: 4 });
    const back = unpackDisk(packDisk(disk));
    expect(back.pool.left?.game.balls.map(b => [b.n, b.x, b.y, b.in])).toEqual(disk.pool.left!.game.balls.map(b => [b.n, b.x, b.y, b.in]));
    expect({ ...back.pool, left: undefined }).toEqual({ ...disk.pool, left: undefined });
    expect(back.purse).toEqual(disk.purse);
  });
  it('leaves out what was not paid for, and a game that makes no sense', () => {
    const disk = nearly(2);
    disk.pool.cue = 'cue-dragon';
    expect(unpackDisk(packDisk(disk)).pool.cue).toBe('cue');
    for (const spoil of [(g: Game) => { g.balls.pop(); }, (g: Game) => { g.balls[3].x = NaN; }, (g: Game) => { g.balls[8].in = true; }, (g: Game) => { g.gold = 9; }]) {
      const odd = nearly(2);
      spoil(odd.pool.left!.game);
      expect(unpackDisk(packDisk(odd)).pool.left).toBeUndefined();
    }
  });
  it('counts what each has left', () => {
    expect(leftFor(midway({ 0: [1, 1], 2: [9, 9], 3: [20, 20], 11: [50, 50] }), 0)).toHaveLength(2);
  });
});
