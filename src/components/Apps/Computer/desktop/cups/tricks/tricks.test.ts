import { describe, expect, it } from 'vitest';
import { textWidth } from '../../font';
import { moneyOf, START } from '../../hall/purse';
import type { Pen } from '../../pen';
import { createDisk, type Disk } from '../../program';
import { keepBest, packDisk, unpackDisk } from '../../save';
import { createCups } from '../cups';
import { CUP } from '../flight';
import { createSheet } from '../paint';
import { aimed, fly, GUST, HAND, move, needs, timeTo, worldOf, type Ball, type Cup } from './toss';
import { BALLS, cupOn, gust, HOLES, HOT, isCarried, keep, lapOf, missed, onwards, PAYS, rideAt, sank, setOut, STOPS, stopOf, type Tour } from './tour';
import { from, groundAt, see, sizeOn, VIEW } from './view';

const dice = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
/** As somebody does who never errs: at where it will be, and as far to the side as the wind takes it */
const best = (tour: Tour, clock: number) => {
  const world = worldOf(stopOf(tour), tour.wind), cup = cupOn(tour, clock), later = cupOn(tour, clock + timeTo(cup, world)), mouth = see({ x: later.x - tour.wind * GUST, h: later.h + CUP.high, z: later.z });
  return { world, cup, later, flick: { speed: needs(cup), slope: (mouth.x - HAND.x) / (HAND.y - mouth.y) } };
};
const follow = (ball: Ball, tour: Tour, clock: number, wind = tour.wind) => {
  for (let t = clock; ball.is === 'up'; t += 1 / 60) move(ball, cupOn(tour, t), worldOf(stopOf(tour), wind), 1 / 60);
  return ball;
};

describe('the places', () => {
  it('are twelve, with names and words that fit, and cups that can be seen and are clear of the hand', () => {
    expect(new Set(STOPS.map(s => s.name)).size).toBe(12);
    for (const { name, says, spots, ride, wind, blows } of STOPS) {
      expect(textWidth(name, true) * 2, name).toBeLessThan(VIEW.w - 16);
      expect(textWidth(says), says).toBeLessThan(VIEW.w - 16);
      expect(spots.length, name).toBeGreaterThanOrEqual(HOLES + 1);
      if (wind) expect(blows, name).toBeDefined();
      for (const { x, y, s } of [...spots, { ...ride, x: ride.x - ride.by }, { ...ride, x: ride.x + ride.by }]) {
        expect(x - CUP.r * s, name).toBeGreaterThan(0);
        expect(x + CUP.r * s, name).toBeLessThan(VIEW.w);
        expect(y - CUP.high * s, name).toBeGreaterThan(26);
        expect(y, name).toBeLessThan(HAND.y + 2);
      }
    }
  });
  it('have cups on the ground only where the ground is, and as large as it is there', () => {
    for (const stop of STOPS) for (const { x, y, s, wide } of stop.spots) {
      if (wide) continue;
      expect(Math.abs(from(x, y, s).h), `${stop.name} ${x},${y}`).toBeLessThan(6);
      expect(Math.abs(s - sizeOn(y))).toBeLessThan(0.08);
      if (stop.ends) expect(y).toBeGreaterThan(stop.ends.y);
      if (stop.wall) expect(y).toBeGreaterThan(stop.wall);
    }
  });
  it('are painted all over, the same each time', () => {
    for (const { paint } of STOPS) {
      const [a, b] = [createSheet(VIEW.w, VIEW.h), createSheet(VIEW.w, VIEW.h)];
      paint(a);
      paint(b);
      expect(a.dots).toEqual(b.dots);
      expect(new Set(a.dots).size).toBeGreaterThan(6);
    }
  });
  it('have ground that is nearer further down', () => expect(groundAt(200)).toBeGreaterThan(groundAt(400)));
});

describe('a throw', () => {
  it('that is right goes in, at every cup of every place, in any wind, and with any ball', () => {
    for (let at = 0; at < STOPS.length * 2; at++) for (let n = 0; n < 24; n++) {
      const random = dice(at * 50 + n + 1), here = { ...setOut(at, false, random), hole: n % HOLES }, tour = { ...here, wind: gust(here, random) }, clock = n * 1.7, { world, cup, later, flick } = best(tour, clock);
      expect(follow(fly(aimed(flick, 1, cup, later, n % 2 ? 0.25 : 0.55, world), world), tour, clock).is, `${stopOf(tour).name} ${tour.hole} ${tour.wind}`).toBe('in');
    }
  });
  it('goes to the side with the wind, and only falls short if it is a good deal too soft', () => {
    const tour = { ...setOut(5, false, dice(4)), wind: 6 }, { world, cup, later, flick } = best(tour, 0), straight = { speed: flick.speed, slope: flick.slope + 0.6 };
    expect(follow(fly(aimed(straight, 1, cup, later, 0.25, world), world), tour, 0).near!.x).toBeGreaterThan(10);
    const at = (part: number) => follow(fly(aimed({ ...flick, speed: flick.speed * part }, 1, cup, later, 0.25, world), world), tour, 0);
    expect([at(0.72).is, at(1.35).is, at(0.4).is, at(2.6).is]).toEqual(['in', 'in', 'missed', 'missed']);
  });
  it('is over sooner or later whatever it does, and never falls through the floor where there is one', () => {
    const random = dice(77);
    for (let n = 0; n < 900; n++) {
      const tour = { ...setOut(n % STOPS.length, false, random), hole: n % HOLES }, { world, cup, later } = best(tour, n), ball = follow(fly(aimed({ speed: 0.3 + random() * 2.5, slope: (random() - 0.5) * 3 }, 1, cup, later, 0.25, world), world), tour, n);
      expect(ball.time).toBeLessThan(13);
      for (let t = 0; t < 2.3 && ball.is === 'missed'; t += 1 / 60) {
        move(ball, cup as Cup, world, 1 / 60);
        expect([ball.x, ball.h, ball.z].every(Number.isFinite)).toBe(true);
        if (!world.ends || ball.z < world.ends) expect(ball.h).toBeGreaterThan(world.ends ? -270 : -0.01);
      }
    }
  });
});

describe('the tour', () => {
  const kept = (): Disk['cups']['tour'] => ({ best: 0, been: 1, stamps: [] });
  it('goes on to the next place after three cups and one that is carried, with a stamp, and a golden one for no miss', () => {
    const random = dice(9), mine = kept();
    let tour = setOut(0, false, random), paid = 0;
    for (let i = 0; i < HOLES; i++) {
      expect(isCarried(tour)).toBe(i === HOLES - 1);
      const was = tour, { tour: next, place } = sank(was, mine, random);
      paid = next.earned;
      tour = place ? onwards(next, random) : next;
      keep(mine, tour, place && { no: was.at, clean: place.clean });
    }
    expect([tour.at, tour.hole, tour.sunk, tour.balls]).toEqual([1, 0, HOLES, BALLS]);
    expect(paid).toBe(HOLES * PAYS.cup + PAYS.place + PAYS.clean);
    expect([mine.best, mine.been, mine.stamps[0]]).toEqual([HOLES, 2, 2]);
    // No more for the same stamp again
    expect(sank({ ...setOut(0, false, random), hole: HOLES - 1 }, mine, random).place!.first).toBe(0);
  });
  it('costs a ball for a miss, gives one back, and pays double for a few in a row', () => {
    const random = dice(5), tour = missed(setOut(3, false, random));
    expect([tour.balls, tour.clean, tour.row]).toEqual([BALLS - 1, false, 0]);
    expect(sank({ ...tour, hole: HOLES - 1 }, kept(), random).tour.balls).toBe(BALLS);
    expect(sank({ ...tour, at: 15, hole: HOLES - 1 }, kept(), random).tour.balls).toBe(BALLS - 1);
    expect([sank({ ...tour, row: HOT - 2 }, kept(), random).paid, sank({ ...tour, row: HOT - 1 }, kept(), random).paid]).toEqual([PAYS.cup, PAYS.cup * 2]);
  });
  it('blows no more than a place may, and nothing on the Moon', () => {
    const random = dice(6);
    for (let n = 0; n < 500; n++) {
      const tour = { at: n % 30, hole: n % HOLES }, much = Math.abs(gust(tour, random));
      expect(much).toBeLessThanOrEqual(Math.min(9, Math.round(stopOf(tour).wind * (1 + lapOf(tour) * 0.3))));
      if (stopOf(tour).name === 'The Moon') expect(much).toBe(0);
      const { x, y } = rideAt(tour, n);
      expect(x > 0 && x < VIEW.w && y > 40 && y < HAND.y).toBe(true);
    }
  });
});

describe('Trick Shots as it is played', () => {
  const blank = (said: string[] = []): Pen => {
    const pen: Pen = { rect: () => {}, frame: () => {}, box: () => {}, button: text => said.push(text), sprite: () => {}, picture: () => {}, text: text => said.push(text), middle: text => said.push(text), within: (_x, _y, _w, _h, draw) => draw(pen) };
    return pen;
  };
  const open = (disk = createDisk()) => {
    let now = 0;
    const game = createCups({ disk, held: new Set(), play: () => {}, finger: true, pick: () => {} }, dice(12), () => now);
    const run = (s: number) => { for (let t = 0; t < s; t += 1 / 60) { now += 1 / 60; game.step!(1 / 60); } };
    const press = (x: number, y: number) => { game.pointer!('down', x, y, false); game.pointer!('up', x, y, false); };
    const says = () => { const said: string[] = []; game.draw(blank(said)); return said.join('|'); };
    const flick = (slope: number, speed = 950) => { const t = now; game.pointer!('down', 128, 174, false); for (let i = 1; i <= 8; i++) { now = t + i / 60; game.pointer!('move', 128 + (slope * speed * i) / 60, 174 - (speed * i) / 60, false); } game.pointer!('up', 128 + (slope * speed * 8) / 60, 174 - (speed * 8) / 60, false); };
    press(190, 20);
    game.draw(blank());
    return { game, disk, run, press, says, flick };
  };
  it('begins from its own tab, and ends when the balls are gone, with what it earned', () => {
    const { disk, run, press, says, flick } = open();
    expect(says()).toContain('The Cubicle');
    press(128, 117);
    run(2.5);
    for (let i = 0; i < BALLS; i++) { flick(1.9); run(2.4); }
    run(3);
    expect(says()).toMatch(/0 cups sunk|1 cup sunk/);
    expect(says()).toContain('Play again');
    expect(moneyOf(disk.purse)).toBe(START + disk.cups.tour.best);
  });
  it('has places that have not been got to yet, and starts at any other', () => {
    const disk = createDisk();
    disk.cups.tour.been = 3;
    const { run, press, says } = open(disk);
    press(220, 60);
    expect(says()).toContain('Clear City Rooftop first');
    press(128, 117);
    run(0.5);
    expect(says()).not.toContain('Sunk 0');
    press(70, 60);
    press(128, 117);
    run(2.5);
    expect(says()).toContain('Friend\'s Basement');
    expect(says()).toContain('Sunk 0');
  });
  it('is kept, and another tab\'s is put together with it', () => {
    const [mine, other] = [createDisk(), createDisk()];
    mine.cups.tour = { best: 12, been: 4, stamps: [1, 2, 0] };
    other.cups.tour = { best: 9, been: 6, stamps: [2, 0, 1, 1] };
    const back = unpackDisk(packDisk(mine));
    expect(back.cups.tour).toEqual(mine.cups.tour);
    keepBest(back, other);
    expect(back.cups.tour).toEqual({ best: 12, been: 6, stamps: [2, 2, 1, 1] });
    expect(unpackDisk('{"cups":{"tour":{"best":"x","been":99,"stamps":[7,"y"]}}}').cups.tour).toEqual({ best: 0, been: 12, stamps: [2, 0] });
  });
});
