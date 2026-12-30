import { describe, expect, it } from 'vitest';
import { createAsteroids, fieldOf, FIELDS, leftIn, newAsteroids, SKY, stepAsteroids } from './asteroids';
import { createFrogger, CROSSINGS, crossingOf, DOORS, homesLeft, hop, newFrogger, POND, stepFrogger, thingsIn } from './frogger';
import { BIG, HOLES, holeOf, NINE, sizeOf, WORLDS } from './courses';
import { createGolf, hit, MOST, newGolf, newMatch, nextHole, onGreen, pointsFor, shotFor, stepGolf, totalOf } from './golf';
import { createInvaders, newInvaders, shoot, SPACE, stepInvaders, WAVES } from './invaders';
import { createPong, moveBat, newPong, RIVALS, stepPong, TABLE, TO_WIN } from './pong';
import type { Pen } from './pen';
import { createDisk, GONE, type Host, type Program } from './program';
import { CLEAR, createSkiing, laySlope, newSkiing, runOf, RUNS, scoreOf, stepSkiing } from './skiing';
import { textWidth } from './font';

const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const STEP = 1 / 60;
const host = (finger = false): Host => ({ disk: createDisk(), held: new Set<string>(), play: () => {}, finger, pick: () => {} });

describe('Space Invaders', () => {
  it('has waves that fit, each its own', () => {
    for (const wave of WAVES) {
      expect(new Set(wave.map(row => row.length)).size).toBe(1);
      expect(wave[0].length * 18).toBeLessThanOrEqual(SPACE.w - 40);
      expect(wave.join('')).toMatch(/^[abc#.]+$/);
    }
    expect(new Set(WAVES.map(w => w.join())).size).toBe(WAVES.length);
  });
  it('is hit by a shot, armour by two, and moves on once they are gone', () => {
    const game = newInvaders(4, () => 0.99);
    game.state = 'playing';
    game.bugs = game.bugs.filter(b => b.kind === '#').slice(0, 1);
    game.shields = [];
    const fire = () => {
      game.ship = game.x + game.bugs[0].column * 18 + 9 - 6.5;
      game.untilShot = 0;
      expect(shoot(game)).toBe(true);
      game.waited = -9;
      for (let i = 0; i < 90 && game.shots.length; i++) stepInvaders(game, STEP, () => 0.99);
    };
    fire();
    expect(game.bugs).toMatchObject([{ hits: 1 }]);
    game.lives = 1;
    fire();
    expect(game).toMatchObject({ level: 5, state: 'ready', lives: 2, score: 40 });
  });
  it('is over when they land', () => {
    const game = newInvaders(1, () => 0.99);
    game.state = 'playing';
    game.y = 140;
    for (let i = 0; i < 200 && game.state === 'playing'; i++) stepInvaders(game, STEP, () => 0.99);
    expect(game.state).toBe('over');
  });
});

describe('Asteroids', () => {
  it('breaks a rock in two, then in two again, and a big one is seven in all', () => {
    const game = newAsteroids(1, seeded(3));
    game.state = 'playing';
    game.rocks = [{ x: game.ship.x + 40, y: game.ship.y, vx: 0, vy: 0, size: 3, hits: 1, turned: 0, spin: 0, shape: 0 }];
    expect(leftIn(game)).toBe(7);
    for (let i = 0; i < 20 && game.rocks.length === 1; i++) stepAsteroids(game, STEP, { turn: 0, push: false, fire: true, toward: 0 }, seeded(4));
    expect(game.rocks.map(r => r.size)).toEqual([2, 2]);
    expect([leftIn(game), game.score]).toEqual([6, 20]);
  });
  it('comes back on the other side, and stays safe for a moment after a crash', () => {
    const game = newAsteroids(1, seeded(3)), idle = { turn: 0, push: false, fire: false };
    game.state = 'playing';
    game.ship.x = SKY.w - 0.1;
    game.ship.vx = 60;
    game.rocks = [{ ...game.rocks[0], x: 60, y: 20, vx: 0, vy: 0 }];
    stepAsteroids(game, STEP, idle);
    expect(game.ship.x).toBeLessThan(2);
    game.safe = 0;
    Object.assign(game.rocks[0], { x: game.ship.x, y: game.ship.y });
    stepAsteroids(game, STEP, idle);
    expect(game.lives).toBe(2);
    for (let i = 0; i < 100; i++) stepAsteroids(game, STEP, idle);
    expect(game.safe).toBeGreaterThan(0);
  });
  it('never begins with a rock on the ship, and says what is new in a few words', () => {
    for (let level = 1; level <= FIELDS.length; level++) for (let n = 1; n < 20; n++) {
      const { ship, rocks } = newAsteroids(level, seeded(n * 31 + level));
      expect(Math.min(...rocks.map(r => Math.hypot(r.x - ship.x, r.y - ship.y))), `${level}`).toBeGreaterThan(28);
      expect(textWidth(fieldOf(level).name)).toBeLessThan(SKY.w - 30);
    }
  });
});

describe('Frogger', () => {
  it('has rows long enough to go round out of sight, and a way over every one', () => {
    for (const { river, road } of CROSSINGS) {
      expect([river.length, road.length]).toEqual([5, 5]);
      for (const { row, go } of [...river, ...road]) {
        const longest = Math.max(...[...row.matchAll(/[^.]+/g)].map(m => m[0].length));
        expect(row.length, row).toBeGreaterThanOrEqual(POND.w + longest);
        expect(go).not.toBe(0);
      }
      for (const { row } of river) expect(row).toMatch(/^[Ltd.]+$/);
      for (const { row } of road) expect(row).toMatch(/^[cTR.]+$/);
      // Never only turtles that dive
      for (const { row } of river) expect(row).toMatch(/L|t/);
    }
    expect(thingsIn({ go: 1, row: 'c..LL...' }, 2)).toEqual([{ kind: 'c', long: 1, x: 2 }, { kind: 'L', long: 2, x: 5 }]);
  });
  it('drowns off a log, rides on one, and is run over', () => {
    const game = newFrogger(1);
    hop(game, 'left');
    const log = thingsIn(crossingOf(1).river[2], game.time).find(t => t.x > 2 && t.x < 12)!;
    Object.assign(game, { y: 3, x: log.x + 1 });
    stepFrogger(game, 0.1);
    expect(game.lost).toBeUndefined();
    expect(game.x).toBeCloseTo(log.x + 1 + 0.11);
    Object.assign(game, { x: log.x + log.long + 1 });
    stepFrogger(game, STEP);
    expect(game).toMatchObject({ lives: 2, lost: { wet: true } });
    for (let i = 0; i < 80; i++) stepFrogger(game, STEP);
    expect(game).toMatchObject({ y: 12, lost: undefined });
    const car = thingsIn(crossingOf(1).road[4], game.time).find(t => t.x > 2 && t.x < 14)!;
    Object.assign(game, { y: 11, x: car.x });
    stepFrogger(game, STEP);
    expect(game).toMatchObject({ lives: 1, lost: { wet: false } });
  });
  it('fills each home once, and all of them end the level', () => {
    const game = newFrogger(1);
    game.state = 'playing';
    expect(homesLeft(game)).toBe(3);
    const home = (door: number) => {
      Object.assign(game, { y: 1, x: DOORS[door] - 0.5 });
      hop(game, 'up');
    };
    home(1);
    expect(game).toMatchObject({ y: 12, score: 110, lives: 3 });
    home(1);
    expect(game.lives).toBe(2);
    game.lost = undefined;
    home(2);
    home(3);
    expect(game).toMatchObject({ level: 2, state: 'ready', lives: 3 });
  });
});

describe('Skiing', () => {
  it('always leaves a way through', () => {
    for (let level = 1; level <= RUNS.length; level++) for (let n = 1; n < 12; n++) {
      const { things, way } = laySlope(level, seeded(n * 97 + level));
      for (const { x, y } of way) for (const t of things) {
        if (t.kind === 'gate' || t.kind === 'jump' || Math.abs(t.y - y) > runOf(level).gap / 3) continue;
        expect(Math.abs(t.x - x), `level ${level}`).toBeGreaterThan(CLEAR);
      }
    }
  });
  it('falls over a tree, is safe for a moment, and flies over things from a jump', () => {
    const game = newSkiing(1, seeded(2));
    game.state = 'playing';
    game.things = [{ kind: 'tree', x: game.x, y: 20 }, { kind: 'jump', x: game.x, y: 400 }, { kind: 'rock', x: game.x, y: 440 }];
    for (let i = 0; i < 30; i++) stepSkiing(game, STEP, 0);
    expect(game.lives).toBe(2);
    for (let i = 0; i < 420; i++) stepSkiing(game, STEP, 0);
    expect(game.y).toBeGreaterThan(450);
    expect([game.lives, game.extra]).toEqual([2, 20]);
  });
  it('is worth more for gates in a row, and none for one missed', () => {
    const game = newSkiing(2, seeded(2));
    game.state = 'playing';
    game.things = [{ kind: 'gate', x: game.x, y: 20 }, { kind: 'gate', x: game.x, y: 60 }, { kind: 'gate', x: game.x + 60, y: 100 }];
    for (let i = 0; i < 100; i++) stepSkiing(game, STEP, 0);
    expect([game.extra, game.row]).toEqual([30, 0]);
  });
  it('goes on to the next slope at the finish, with what was earned', () => {
    const game = newSkiing(1, seeded(2));
    Object.assign(game, { state: 'playing', things: [], y: 1999, extra: 40 });
    stepSkiing(game, STEP, 0);
    expect(game).toMatchObject({ level: 2, state: 'ready', y: 0 });
    expect(scoreOf(game)).toBe(290);
  });
  it('sends the yeti only where it is said to', () => {
    for (const level of [1, 5]) {
      const game = newSkiing(level, seeded(2));
      Object.assign(game, { state: 'playing', things: [], y: runOf(level).long * 4 });
      let seen = false;
      for (let i = 0; i < 200; i++) {
        stepSkiing(game, STEP, 0, () => 0.001);
        seen ||= !!game.yeti;
      }
      expect(seen).toBe(level === 5);
      // Straight down, it never catches up
      expect(game.lives).toBe(3);
    }
  });
});

describe('Mini Golf', () => {
  const roll = (game: ReturnType<typeof newGolf>) => { for (let i = 0; i < 1500 && game.state === 'rolling'; i++) stepGolf(game, STEP); };
  it('has the ball and the cup on the grass of every hole, out of the water', () => {
    HOLES.forEach((hole, i) => {
      for (const [x, y] of [hole.tee, hole.cup]) {
        expect(onGreen(hole, x, y), `${i + 1}`).toBe(true);
        expect(hole.water?.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h) ?? false).toBe(false);
      }
      for (const [x, y] of hole.edge) expect(x > 4 && y > 4 && x < sizeOf(hole).w - 4 && y < sizeOf(hole).h - 4).toBe(true);
    });
  });
  it.each(WORLDS.map((world, i) => [world.name, i] as const))('keeps the ball on the grass and comes to rest, whatever it is hit with: %s', (_, world) => {
    const chance = seeded(9);
    for (let level = world * NINE + 1; level <= (world + 1) * NINE; level++) for (let n = 0; n < 25; n++) {
      const game = newGolf(level);
      for (let stroke = 0; stroke < 4 && game.state === 'still'; stroke++) {
        const way = chance() * Math.PI * 2, back = 5 + chance() * 80;
        hit(game, Math.cos(way) * back, Math.sin(way) * back);
        roll(game);
        expect(game.state, `hole ${level}`).not.toBe('rolling');
        expect(onGreen(holeOf(level), game.ball.x, game.ball.y), `hole ${level}`).toBe(true);
      }
    }
  });
  it('leaves room for the ball at both ends of a block that slides, or it would be squeezed into the wall', () => {
    for (const hole of HOLES) for (const { box: [x, y, w, h], x: far, y: down } of hole.gates ?? []) for (const [cx, cy] of far ? [[x - 6.5, y + h / 2], [x + far + w + 6.5, y + h / 2]] : [[x + w / 2, y - 6.5], [x + w / 2, y + down + h + 6.5]]) expect(onGreen(hole, cx, cy)).toBe(true);
  });
  it('goes the other way from the pull, harder the further it is, up to a point', () => {
    expect(shotFor(30, 0).vx).toBeLessThan(0);
    expect(shotFor(0, -30).vy).toBeGreaterThan(0);
    expect(shotFor(200, 0)).toEqual(shotFor(90, 0));
    const game = newGolf(1);
    expect(hit(game, 2, 0)).toBe(false);
    expect(game.strokes).toBe(0);
  });
  it.each([9, 27, 63])('drops in when it is slow enough, scores, and ends after the ninth of a world: hole %i', level => {
    const game = newGolf(level);
    Object.assign(game.ball, { x: holeOf(level).cup[0] - 12, y: holeOf(level).cup[1] });
    hit(game, -14, 0);
    roll(game);
    expect(game).toMatchObject({ state: 'in', strokes: 1, score: 300 });
    nextHole(game);
    expect(game.state).toBe('over');
    expect([pointsFor(2, 3), pointsFor(3, 3), pointsFor(4, 3), pointsFor(12, 3)]).toEqual([150, 100, 75, 10]);
  });
  const putt = (game: ReturnType<typeof newGolf>) => {
    Object.assign(game.ball, { x: holeOf(game.level).cup[0] - 9, y: holeOf(game.level).cup[1] });
    hit(game, -12, 0);
    roll(game);
  };
  it('takes two players through every hole of a world, each to its end, going first by turns', () => {
    // From the world of the hole it was at
    const game = newMatch(14), went: number[] = [];
    for (let i = 0; i < NINE * 2; i++) {
      expect(game.level).toBe(Math.floor(i / 2) + 10);
      went.push(game.match!.turn);
      putt(game);
      expect(game.state, `hole ${game.level}`).toBe('in');
      expect(nextHole(game)).toBe(i === NINE * 2 - 1);
    }
    expect(went.slice(0, 6)).toEqual([0, 1, 1, 0, 0, 1]);
    expect(game.state).toBe('over');
    expect(game.match!.cards.map(card => card.length)).toEqual([9, 9]);
    expect(totalOf(game.match!.cards[0])).toBe(9);
  });
  it('gives a hole up after so many strokes, only with two', () => {
    for (const game of [newMatch(), newGolf(1)]) {
      for (let i = 0; i < MOST; i++) {
        Object.assign(game.ball, { x: holeOf(1).tee[0], y: holeOf(1).tee[1] });
        hit(game, -6, 0);
        roll(game);
      }
      expect(game.state).toBe(game.match ? 'in' : 'still');
      if (game.match) expect(game.match.cards[0]).toEqual([MOST]);
    }
  });
  /** Rolls from there, hit so hard (dots a second), until it stops */
  const from = (level: number, x: number, y: number, vx: number, vy: number) => {
    const game = newGolf(level), met: string[] = [];
    Object.assign(game.ball, { x, y });
    hit(game, -10, 0);
    Object.assign(game.ball, { vx, vy });
    for (let i = 0; i < 1500 && game.state === 'rolling'; i++) met.push(stepGolf(game, STEP) ?? '');
    return { game, met };
  };
  const holeNamed = (name: string) => HOLES.findIndex(hole => hole.name === name) + 1;
  it('has seven worlds of nine, and each says what it is', () => {
    expect(WORLDS.map(world => world.holes.length)).toEqual([9, 9, 9, 9, 9, 9, 9]);
    expect(new Set(HOLES.map(hole => hole.name)).size).toBe(63);
    for (const { name, about, holes } of WORLDS) {
      expect(textWidth(about, false), name).toBeLessThan(150);
      holes.forEach((hole, i) => expect(textWidth(`${i + 1}. ${hole.name}, par ${hole.par}`, true), hole.name).toBeLessThan(230));
    }
  });
  it('keeps the cup and the tee clear of whatever else is there', () => {
    for (const { name, tee, cup, bumpers = [], portals = [], planets = [], mills = [], boosts = [], tides = [] } of HOLES) for (const [x, y] of [tee, cup]) {
      for (const b of [...bumpers, ...planets]) expect(Math.hypot(b.x - x, b.y - y), name).toBeGreaterThan(b.r + 8);
      for (const [px, py] of portals.flat()) expect(Math.hypot(px - x, py - y), name).toBeGreaterThan(14);
      for (const mill of mills) expect(Math.hypot(mill.x - x, mill.y - y), name).toBeGreaterThan(mill.long + 6);
      for (const { box: [a, b, w, h] } of boosts) expect(x > a && x < a + w && y > b && y < b + h, name).toBe(false);
      for (const { box: [a, b, w, h], x: far, y: down } of tides) for (const part of [0, 0.5, 1]) expect(x > a + far * part && x < a + far * part + w && y > b + down * part && y < b + down * part + h, name).toBe(false);
    }
  });
  it('slides further on ice than on grass, and is shot off by a launch pad', () => {
    const ice = from(holeNamed('Black ice'), 100, 120, 30, 0).game.ball.x, snow = from(holeNamed('The cabin'), 30, 120, 30, 0).game.ball.x;
    expect(ice - 100).toBeGreaterThan((snow - 30) * 1.4);
    const { met, game } = from(holeNamed('Turbo'), 201, 128, 0, 5);
    expect(met).toContain('pad');
    expect(game.ball.y).toBeLessThan(80);
  });
  it('goes in at one end of a wormhole and out at the other, once', () => {
    const { game, met } = from(holeNamed('The wormhole'), 60, 54, 90, 0);
    expect(met.filter(m => m === 'portal')).toHaveLength(1);
    expect(game.ball.x).toBeGreaterThan(130);
  });
  it('is knocked away by a button, drawn aside by a planet, and swallowed by a black hole', () => {
    const boing = from(holeNamed('Boing'), 80, 82, 80, 0);
    expect(boing.met).toContain('button');
    expect(boing.game.ball.x).toBeLessThan(100);
    expect(from(holeNamed('Lift off'), 60, 104, 150, 0).game.ball.y).toBeLessThan(100);
    expect(from(holeNamed('The black hole'), 80, 82, 60, 0)).toMatchObject({ game: { state: 'still', ball: { x: 80, y: 82 } } });
  });
  it('has a bigger ninth in every world, and no other', () => {
    HOLES.forEach((hole, i) => expect(!!hole.size, hole.name).toBe(i % NINE === NINE - 1));
  });
  it('sends a ghost for a ball that lies too long, which throws it at no stroke, and none before the first', () => {
    const game = newGolf(holeNamed('Who is there?')), met: { at: number; met: string }[] = [];
    const wait = (seconds: number) => {
      for (let i = 0; i < seconds * 60; i++) {
        const said = stepGolf(game, STEP);
        if (said === 'ghost' || said === 'thrown') met.push({ at: i / 60, met: said });
        if (said === 'thrown') return;
      }
    };
    wait(20);
    expect(met).toEqual([]);
    hit(game, -14, 0);
    roll(game);
    const lay = game.ball.x;
    wait(30);
    expect(met.map(m => m.met)).toEqual(['ghost', 'thrown']);
    // Long enough to take a shot, and then to see it coming
    expect(met[0].at).toBeGreaterThan(3);
    expect(met[1].at - met[0].at).toBeGreaterThan(1.5);
    expect(game).toMatchObject({ state: 'rolling', strokes: 1 });
    roll(game);
    expect(Math.hypot(game.ball.x - lay, game.ball.y - 82)).toBeGreaterThan(5);
  });
  it('sends the ghost home once the ball is hit', () => {
    const game = newGolf(holeNamed('Who is there?'));
    hit(game, -14, 0);
    roll(game);
    for (let i = 0; i < 60 * 5 && !game.held; i++) stepGolf(game, STEP);
    expect(game.hunter).toBe(0);
    if (!game.held) expect(hit(game, -10, 10)).toBe(true);
    roll(game);
    for (let i = 0; i < 60 * 3; i++) stepGolf(game, STEP);
    expect(game.ghosts).toEqual(holeOf(game.level).ghosts);
  });
  it('looks over a big hole from its cup to the ball, then keeps the ball in view, and a press cuts that short', () => {
    const disk = createDisk();
    disk.shots = HOLES.map(() => 2);
    const golf = createGolf({ ...host(true), disk });
    /** Where the world is drawn: how far it is moved for the view */
    const eye = () => {
      let at = [0, 0];
      const nothing = () => {}, pen: Pen = { rect: nothing, frame: nothing, box: nothing, sprite: nothing, picture: nothing, text: nothing, middle: nothing, button: nothing, within: (x, y, w, _h, draw) => { if (w === BIG.w) at = [0 - x, 0 - y]; draw(pen); } };
      golf.draw(pen);
      return at;
    };
    golf.worlds!().choose(9);
    golf.step!(STEP);
    // The cup is at the top on the right, the ball at the top on the left
    expect(eye()).toEqual([160, 0]);
    for (let i = 0; i < 60 * 4; i++) golf.step!(STEP);
    expect(eye()).toEqual([0, 0]);
    golf.worlds!().choose(18);
    golf.step!(STEP);
    golf.pointer!('down', 60, 60, false);
    golf.pointer!('up', 60, 60, false);
    for (let i = 0; i < 60 * 1.5; i++) golf.step!(STEP);
    const [x, y] = eye();
    expect([Math.round(x), Math.round(y)]).toEqual([0, 116]);
  });
  it('loses a ball the tide comes in over, though it lies still', () => {
    const game = newGolf(holeNamed('Low tide'));
    Object.assign(game.ball, { x: 120, y: 80 });
    game.from = { x: 120, y: 80 };
    let met: string | undefined;
    for (let i = 0; i < 60 * 5 && met !== 'water'; i++) met = stepGolf(game, STEP);
    expect(met).toBe('water');
    expect([game.ball.x, game.ball.y]).toEqual(holeOf(game.level).tee);
  });
  it('comes back from the water to where it was hit from', () => {
    const game = newGolf(8);
    Object.assign(game.ball, { x: 100, y: 30 });
    hit(game, -40, 0);
    roll(game);
    expect(game).toMatchObject({ state: 'still', strokes: 1, ball: { x: 100, y: 30 } });
  });
});

describe('two players', () => {
  const said = (program: Program) => {
    const list: string[] = [], nothing = () => {};
    const pen: Pen = { rect: nothing, frame: nothing, box: nothing, sprite: nothing, picture: nothing, text: t => { list.push(t); }, middle: t => { list.push(t); }, button: t => { list.push(t); }, within: (_x, _y, _w, _h, draw) => draw(pen) };
    program.draw(pen);
    return list;
  };
  it('Frogger hops once for a tap, and once for a swipe of any length', () => {
    const game = createFrogger({ disk: createDisk(), held: new Set<string>(), play: () => {}, finger: true, pick: () => {} });
    game.pointer!('down', 20, 150, false);
    for (let y = 145; y > 20; y -= 5) game.pointer!('move', 20, y, false);
    game.pointer!('up', 20, 20, false);
    expect(said(game)).toContain('Score 10');
    game.pointer!('down', 20, 100, false);
    game.pointer!('up', 20, 100, false);
    expect(said(game)).toContain('Score 20');
  });
  it('strikes the ball at Mini Golf as the pull is let go of, and not if it is given up', () => {
    const golf = createGolf(host(true));
    for (const [at, waits] of [[GONE, true], [90, false]] as const) {
      golf.pointer!('down', 60, 60, false);
      golf.pointer!('move', 90, 90, false);
      golf.pointer!('up', at, at, false);
      expect(said(golf).includes('Pull back anywhere, and let go'), said(golf).join()).toBe(waits);
    }
  });
  it('chooses two at Mini Golf by its button, and one again', () => {
    const golf = createGolf(host(true)), press = () => {
      golf.pointer!('down', 160, 160, false);
      golf.pointer!('up', 160, 160, false);
    };
    expect(said(golf)).toContain('2 players');
    press();
    expect(said(golf)).toEqual(expect.arrayContaining(['1 player', 'Player 1', 'Player 1: pull back, and let go']));
    press();
    expect(said(golf)).toEqual(expect.arrayContaining(['2 players', 'Score 0']));
  });
  it('counts the games each has won at Pong, until 2 players is chosen again', () => {
    const pong = createPong(host(true));
    pong.key!('2');
    const play = () => {
      for (let i = 0; i < 60 * 400 && pong.playing!(); i++) pong.step!(STEP);
      const list = said(pong);
      // A press still meant for the ball starts nothing
      pong.key!(' ');
      expect(pong.playing!()).toBe(false);
      for (let i = 0; i < 60; i++) pong.step!(STEP);
      pong.key!(' ');
      expect(pong.playing!()).toBe(true);
      return Number(/(\d) to (\d)/.exec(list.find(t => t.startsWith('Games won'))!)!.slice(1).reduce((a, b) => `${Number(a) + Number(b)}`));
    };
    expect([play(), play()]).toEqual([1, 2]);
  });
});

describe('Pong', () => {
  it('is won by the first to so many points', () => {
    const game = newPong(true, 1, seeded(1));
    moveBat(game, 0, 0);
    for (let i = 0; i < 60 * 200 && !game.over; i++) {
      // The left bat always follows, and the right one keeps out of the way
      moveBat(game, 0, game.ball.y);
      moveBat(game, 1, game.ball.y > TABLE.h / 2 ? 0 : TABLE.h);
      stepPong(game, STEP, seeded(i + 1));
    }
    expect(game).toMatchObject({ over: true, score: [TO_WIN, 0] });
  });
  it('has five who play better and better', () => {
    expect(RIVALS).toHaveLength(5);
    RIVALS.slice(1).forEach((r, i) => {
      expect(r.pace).toBeGreaterThan(RIVALS[i].pace);
      expect(r.ball).toBeGreaterThan(RIVALS[i].ball);
    });
  });
});

describe('the quick games', () => {
  it.each([['Space Invaders', createInvaders], ['Asteroids', createAsteroids], ['Frogger', createFrogger], ['Skiing', createSkiing], ['Mini Golf', createGolf], ['Pong', createPong]] as const)('%s fits on the screen, and rests until it is played', (_, create) => {
    for (const finger of [true, false]) {
      const game = create(host(finger));
      expect(game.width).toBeLessThanOrEqual(256);
      expect(game.height).toBeLessThanOrEqual(240 - 14 - 19);
      expect(game.step!(0.05)).toBe('rest');
      expect(game.levels?.at() ?? 1).toBe(1);
    }
  });
});
