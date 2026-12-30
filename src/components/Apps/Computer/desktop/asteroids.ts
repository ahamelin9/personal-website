// Asteroids: a ship that drifts, among rocks that break in two. What goes off
// one side comes back on the other. Press where to shoot: it turns there.
import { BAR, drawBar, drawWords, how, isHeld, KEYS, LIVES, mod, type State } from './arcade';
import { createLevels, toGo } from './levels';
import type { Ink, Pen } from './pen';
import type { Host, Program } from './program';
import { disc, line } from './shapes';

export const SKY = { w: 226, h: 176 };
const TURN = 4.4, PUSH = 130, SLOWS = 0.55, STEADY = 1.3, TOP = 135;
const SHOT = { fast: 175, lasts: 0.85, again: 0.26, most: 4 };
/** Round, points, and pace, by size: 1 the smallest */
const SIZES = [{ r: 0, points: 0, fast: 0 }, { r: 5, points: 100, fast: 44 }, { r: 9, points: 50, fast: 32 }, { r: 15, points: 20, fast: 20 }];

interface Field { name: string; rocks: number; fast: number; /** Of the rocks, how many take two hits */ iron?: number; /** Something in the middle that pulls */ star?: true; saucer?: true; small?: true }
/** What is out there at each level, then round again and quicker */
export const FIELDS: readonly Field[] = [
  { name: 'A few rocks', rocks: 4, fast: 0.85 },
  { name: 'More of them', rocks: 6, fast: 1 },
  { name: 'A saucer', rocks: 6, fast: 1.05, saucer: true },
  { name: 'A star that pulls', rocks: 5, fast: 1, star: true },
  { name: 'Iron rocks', rocks: 7, fast: 1.1, iron: 4 },
  { name: 'A swarm', rocks: 22, fast: 1.7, small: true },
  { name: 'Everything', rocks: 7, fast: 1.1, iron: 2, star: true, saucer: true }
];
export const fieldOf = (level: number) => FIELDS[(level - 1) % FIELDS.length];
const quicker = (level: number) => 1 + Math.floor((level - 1) / FIELDS.length) * 0.2;

export interface Rock { x: number; y: number; vx: number; vy: number; size: number; hits: number; turned: number; spin: number; shape: number }
interface Shot { x: number; y: number; vx: number; vy: number; left: number; theirs?: true }
export interface AsteroidsGame {
  ship: { x: number; y: number; vx: number; vy: number; angle: number };
  /** Seconds until it is there again, after a crash; and seconds nothing can hurt it */
  gone: number;
  safe: number;
  pushing: boolean;
  rocks: Rock[];
  shots: Shot[];
  untilShot: number;
  saucer?: { x: number; y: number; vx: number; until: number };
  untilSaucer: number;
  bits: { x: number; y: number; vx: number; vy: number; left: number; ink: Ink }[];
  lives: number;
  score: number;
  level: number;
  state: State;
}

type Chance = () => number;
const rock = (x: number, y: number, size: number, fast: number, hits: number, chance: Chance): Rock => {
  const way = chance() * Math.PI * 2, pace = SIZES[size].fast * fast * (0.75 + chance() * 0.5);
  return { x, y, vx: Math.cos(way) * pace, vy: Math.sin(way) * pace, size, hits, turned: chance() * 6, spin: (chance() - 0.5) * 2, shape: Math.floor(chance() * 4) };
};
const middle = () => ({ x: SKY.w / 2, y: SKY.h / 2 + 46, vx: 0, vy: 0, angle: -Math.PI / 2 });
const enter = (level: number, chance: Chance) => {
  const field = fieldOf(level);
  const rocks = Array.from({ length: field.rocks }, (_, i) => {
    // Along the top and the two sides, never where the ship is
    const at = (i + 0.5) / field.rocks, x = at < 0.25 ? 12 : at > 0.75 ? SKY.w - 12 : ((at - 0.25) * 2 * SKY.w), y = at < 0.25 ? 20 + at * 200 : at > 0.75 ? 20 + (1 - at) * 200 : 14;
    return rock(x, y, field.small ? 1 : 3, field.fast * quicker(level), i < (field.iron ?? 0) ? 2 : 1, chance);
  });
  return { ship: middle(), gone: 0, safe: 1.5, pushing: false, rocks, shots: [], untilShot: 0, saucer: undefined, untilSaucer: 6 + chance() * 6, bits: [], level };
};
export const newAsteroids = (level = 1, chance: Chance = Math.random): AsteroidsGame => ({ ...enter(level, chance), lives: LIVES, score: 0, state: 'waiting' });

/** From one to the other, the short way round the edges */
const apart = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  const dx = mod(b.x - a.x + SKY.w / 2, SKY.w) - SKY.w / 2, dy = mod(b.y - a.y + SKY.h / 2, SKY.h) - SKY.h / 2;
  return { dx, dy, far: Math.hypot(dx, dy) };
};
const burst = (game: AsteroidsGame, x: number, y: number, ink: Ink, many: number, chance: Chance) => {
  for (let i = 0; i < many; i++) {
    const way = chance() * Math.PI * 2, pace = 15 + chance() * 40;
    game.bits.push({ x, y, vx: Math.cos(way) * pace, vy: Math.sin(way) * pace, left: 0.3 + chance() * 0.4, ink });
  }
};
/** What is left to break: a big one is seven in all */
export const leftIn = (game: AsteroidsGame) => game.rocks.reduce((n, r) => n + 2 ** r.size - 1, 0);

const breakRock = (game: AsteroidsGame, hit: Rock, chance: Chance) => {
  if (--hit.hits) return;
  const { r, points } = SIZES[hit.size], fast = fieldOf(game.level).fast * quicker(game.level);
  game.score += points;
  game.rocks = game.rocks.filter(o => o !== hit);
  if (hit.size > 1) for (let i = 0; i < 2; i++) game.rocks.push(rock(hit.x, hit.y, hit.size - 1, fast, 1, chance));
  burst(game, hit.x, hit.y, 'silver', r, chance);
};
const crash = (game: AsteroidsGame, chance: Chance) => {
  burst(game, game.ship.x, game.ship.y, 'yellow', 14, chance);
  game.lives--;
  game.gone = 1.2;
  game.pushing = false;
  if (!game.lives) game.state = 'over';
};

/** `turn`: -1 to 1. `toward`: an angle to turn to, for a pointer, which it does as fast as it can */
export interface Hands { turn: number; push: boolean; fire: boolean; toward?: number; /** On a phone: it comes to rest sooner, as one hand has both the aiming and the shooting */ steady?: boolean }
export const stepAsteroids = (game: AsteroidsGame, dt: number, hands: Hands, chance: Chance = Math.random): { fired: boolean } => {
  const { ship } = game, field = fieldOf(game.level), going = game.state === 'playing';
  let fired = false;
  game.bits = game.bits.filter(b => {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    return (b.left -= dt) > 0;
  });
  for (const r of game.rocks) {
    r.x = mod(r.x + r.vx * dt, SKY.w);
    r.y = mod(r.y + r.vy * dt, SKY.h);
    r.turned += r.spin * dt;
  }
  if (!going) return { fired };
  game.untilShot -= dt;
  game.safe = Math.max(0, game.safe - dt);

  if (game.gone > 0) {
    // Back as soon as there is room
    if ((game.gone -= dt) <= 0) {
      const at = middle();
      if (game.rocks.some(r => apart(at, r).far < SIZES[r.size].r + 28)) game.gone = 0.05;
      else {
        game.gone = 0;
        game.ship = at;
        game.safe = 2;
      }
    }
  } else {
    const off = hands.toward === undefined ? 0 : mod(hands.toward - ship.angle + Math.PI, Math.PI * 2) - Math.PI;
    ship.angle += hands.toward === undefined ? hands.turn * TURN * dt : Math.sign(off) * Math.min(Math.abs(off), TURN * 1.4 * dt);
    game.pushing = hands.push;
    if (hands.push) {
      ship.vx += Math.cos(ship.angle) * PUSH * dt;
      ship.vy += Math.sin(ship.angle) * PUSH * dt;
    }
    if (field.star) {
      const { dx, dy, far } = apart(ship, { x: SKY.w / 2, y: SKY.h / 2 });
      const pull = Math.min(24, 420 / Math.max(far, 12)) * dt;
      ship.vx += (dx / Math.max(far, 1)) * pull;
      ship.vy += (dy / Math.max(far, 1)) * pull;
      if (far < 9 && !game.safe) crash(game, chance);
    }
    const slows = Math.exp(-(hands.steady ? STEADY : SLOWS) * dt), pace = Math.hypot(ship.vx, ship.vy), most = pace > TOP ? TOP / pace : 1;
    ship.vx *= slows * most;
    ship.vy *= slows * most;
    ship.x = mod(ship.x + ship.vx * dt, SKY.w);
    ship.y = mod(ship.y + ship.vy * dt, SKY.h);
    if (hands.fire && Math.abs(off) < 0.5 && game.untilShot <= 0 && !game.gone && game.shots.filter(s => !s.theirs).length < SHOT.most) {
      const x = Math.cos(ship.angle), y = Math.sin(ship.angle);
      game.shots.push({ x: ship.x + x * 7, y: ship.y + y * 7, vx: x * SHOT.fast + ship.vx, vy: y * SHOT.fast + ship.vy, left: SHOT.lasts });
      game.untilShot = SHOT.again;
      fired = true;
    }
  }

  // ---- The saucer: across and gone, shooting more or less at the ship
  if (game.saucer) {
    const s = game.saucer;
    s.x += s.vx * dt;
    s.y += Math.sin(s.x / 22) * 18 * dt;
    if ((s.until -= dt) <= 0 && !game.gone) {
      const { dx, dy } = apart(s, ship), way = Math.atan2(dy, dx) + (chance() - 0.5) * 0.7;
      game.shots.push({ x: s.x, y: s.y, vx: Math.cos(way) * 95, vy: Math.sin(way) * 95, left: 1.5, theirs: true });
      s.until = 1.5;
    }
    if (s.x < -12 || s.x > SKY.w + 12) game.saucer = undefined;
  } else if (field.saucer && (game.untilSaucer -= dt) <= 0) {
    const way = chance() < 0.5 ? 1 : -1;
    game.saucer = { x: way > 0 ? -10 : SKY.w + 10, y: 25 + chance() * (SKY.h - 70), vx: way * 42, until: 1 };
    game.untilSaucer = 10 + chance() * 6;
  }

  game.shots = game.shots.filter(shot => {
    shot.x = mod(shot.x + shot.vx * dt, SKY.w);
    shot.y = mod(shot.y + shot.vy * dt, SKY.h);
    if ((shot.left -= dt) <= 0) return false;
    if (shot.theirs) {
      if (game.gone || game.safe || apart(shot, ship).far > 5) return true;
      crash(game, chance);
      return false;
    }
    if (game.saucer && apart(shot, game.saucer).far < 9) {
      game.score += 200;
      burst(game, game.saucer.x, game.saucer.y, 'red', 12, chance);
      game.saucer = undefined;
      return false;
    }
    const hit = game.rocks.find(r => apart(shot, r).far < SIZES[r.size].r + 1);
    if (hit) breakRock(game, hit, chance);
    return !hit;
  });
  if (!game.gone && !game.safe && (game.state as State) === 'playing') {
    const hit = game.rocks.find(r => apart(ship, r).far < SIZES[r.size].r + 3.5);
    if (hit) {
      hit.hits = 1;
      breakRock(game, hit, chance);
      crash(game, chance);
    } else if (game.saucer && apart(ship, game.saucer).far < 11) {
      game.saucer = undefined;
      crash(game, chance);
    }
  }
  if (!game.rocks.length && (game.state as State) === 'playing') Object.assign(game, enter(game.level + 1, chance), { state: 'ready', lives: Math.min(LIVES, game.lives + 1) });
  return { fired };
};

/** How far each corner of a rock is from its middle */
const SHAPES = [[1, 0.8, 1, 0.75, 0.95, 1, 0.7, 0.95, 0.85], [0.9, 1, 0.7, 1, 0.85, 0.95, 1, 0.75, 1], [1, 0.95, 0.8, 0.95, 1, 0.65, 0.9, 1, 0.85], [0.8, 1, 0.9, 1, 0.75, 0.95, 0.8, 1, 0.95]];
const SAUCER = ['.....xxx.....', '....xxxxx....', '..xxxxxxxxx..', 'xx.xx.x.xx.xx', '.xxxxxxxxxxx.', '...xxxxxxx...'];
const drawRock = (pen: Pen, r: Rock) => {
  const far = SIZES[r.size].r, shape = SHAPES[r.shape], ink = r.hits > 1 ? 'orange' : 'silver';
  const corners = shape.map((d, i) => {
    const way = r.turned + (i / shape.length) * Math.PI * 2;
    return [r.x + Math.cos(way) * d * far, r.y + Math.sin(way) * d * far];
  });
  corners.forEach(([x, y], i) => {
    const [ex, ey] = corners[(i + 1) % corners.length];
    line(pen, x, y, ex, ey, ink);
  });
};

const drawSmall = (pen: Pen, level: number) => {
  const { rocks, iron = 0, star, saucer, small } = fieldOf(level);
  pen.rect(0, 0, 28, 22, 'black');
  for (let i = 0; i < Math.min(rocks, small ? 11 : 5); i++) {
    const x = (i * 11 + 4) % 26, y = (i * 7 + 4) % 19;
    if (small) pen.rect(x, y, 2, 2, 'silver');
    else pen.frame(x - 2, y - 2, 6, 5, i < iron ? 'orange' : 'silver');
  }
  if (star) disc(pen, 14, 11, 2.5, 'yellow');
  if (saucer) pen.rect(17, 2, 7, 2, 'red');
  pen.sprite(['.x.', '.x.', 'x.x'], 12, 17, { x: 'white' });
};

export const createAsteroids = ({ disk, held, play, finger, pick }: Host): Program => {
  const levels = createLevels(disk, 'asteroids', SKY.w / 2, BAR + 112, pick);
  let game = newAsteroids(levels.begin()), toward: number | undefined, wait = 0;
  const fresh = () => {
    game = newAsteroids(levels.begin());
    toward = undefined;
  };
  const go = () => {
    if (game.state === 'over') fresh();
    else if (game.state === 'waiting') game.state = 'playing';
  };
  return {
    width: SKY.w,
    height: SKY.h + BAR,
    fresh,
    levels: {
      ...levels,
      start: level => {
        levels.startAt(level);
        fresh();
      },
      goal: () => 'break every rock',
      picture: { w: 28, h: 22, draw: drawSmall }
    },
    loud: true,
    playing: () => game.state === 'playing' || game.state === 'ready',
    pad: { ways: ['Left', 'Right'], acts: [{ label: 'Go', key: 'ArrowUp' }, { label: 'Fire', key: ' ' }] },
    key: key => { if (game.state !== 'playing' && (key === ' ' || key === 'Enter' || key === 'ArrowUp')) go(); },
    // Pressed anywhere, the ship turns there and shoots
    pointer: (kind, x, y) => {
      if (kind === 'up') toward = undefined;
      else if (kind === 'down' && game.state !== 'playing') {
        if (game.state !== 'waiting' || !levels.press(x, y)) go();
      } else if (kind === 'down' || toward !== undefined) toward = Math.atan2(y - BAR - game.ship.y, x - game.ship.x);
    },
    step: dt => {
      const still = game.state === 'waiting' || game.state === 'over';
      if (still && !game.bits.length) return 'rest';
      if (game.state === 'ready') {
        if ((wait += dt) < 1.6) return 'busy';
        wait = 0;
        game.state = 'playing';
      }
      const { level, lives, score } = game;
      const { fired } = stepAsteroids(game, dt, {
        turn: Number(isHeld(held, KEYS.right)) - Number(isHeld(held, KEYS.left)), push: isHeld(held, KEYS.up), fire: toward !== undefined || held.has(' '), toward, steady: finger
      });
      if (still) return 'changed';
      if (game.level > level) {
        levels.reach(game.level, game.score);
        play('level');
      } else if (game.lives < lives) play(game.lives ? 'boom' : 'over');
      else if (game.score > score) play('blast');
      else if (fired) play('shot');
      levels.score(game.score);
      return 'changed';
    },
    draw: pen => {
      const on = game.state === 'playing' || game.state === 'ready';
      drawBar(pen, SKY.w, { score: `Score ${game.score}`, said: on ? toGo(leftIn(game)) : `Best ${disk.best.asteroids}`, level: game.level, lives: game.lives });
      pen.within(0, BAR, SKY.w, SKY.h, pen => {
        pen.rect(0, 0, SKY.w, SKY.h, 'black');
        for (let i = 0; i < 30; i++) pen.rect((i * 89) % SKY.w, (i * 53 + 7) % SKY.h, 1, 1, 'slate');
        if (fieldOf(game.level).star) {
          disc(pen, SKY.w / 2, SKY.h / 2, 7, 'orange');
          disc(pen, SKY.w / 2, SKY.h / 2, 5, 'yellow');
        }
        game.rocks.forEach(r => drawRock(pen, r));
        if (game.saucer) pen.sprite(SAUCER, Math.round(game.saucer.x) - 6, Math.round(game.saucer.y) - 3, { x: 'red' });
        for (const s of game.shots) pen.rect(Math.round(s.x) - 1, Math.round(s.y) - 1, 2, 2, s.theirs ? 'red' : 'white');
        for (const b of game.bits) pen.rect(Math.round(b.x), Math.round(b.y), 1, 1, b.ink);
        const { x, y, angle } = game.ship;
        if (game.state !== 'over' && !game.gone && (!game.safe || game.state !== 'playing' || Math.floor(game.safe * 8) % 2)) {
          const at = (far: number, off: number): [number, number] => [x + Math.cos(angle + off) * far, y + Math.sin(angle + off) * far];
          const nose = at(8, 0), left = at(7, 2.5), right = at(7, -2.5), tail = at(3, Math.PI);
          for (const [a, b] of [[nose, left], [left, tail], [tail, right], [right, nose]]) line(pen, ...a, ...b, 'white');
          if (game.pushing) line(pen, ...tail, ...at(8 + Math.random() * 5, Math.PI), 'orange');
        }
        if (game.state === 'playing') return;
        if (game.state === 'ready') drawWords(pen, SKY.w / 2, 54, `Level ${game.level}`, fieldOf(game.level).name);
        else if (game.state === 'over') drawWords(pen, SKY.w / 2, 60, 'Game over', how(finger, true));
        else drawWords(pen, SKY.w / 2, 60, 'Asteroids', finger ? 'Hold where to shoot' : 'Hold the mouse to shoot', finger ? 'Go moves the ship' : 'Up moves the ship');
      });
      if (game.state === 'waiting') levels.draw(pen);
    }
  };
};
