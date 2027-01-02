// How a ball flies in Trick Shots: at one cup, somewhere in a place, with the wind
// on it. The way of the finger is most of it, as in the tossing of paper on the
// first phones with games: how quick it was only has to be about right, as there
// is one cup here and not ten. Pure.
import { CUP } from '../flight';
import type { Flick } from '../hand';
import type { Spot, Stop } from './stop';
import { from, groundAt, LEVEL, see, sizeAt, type Point } from './view';

/** The ball in the hand, on the screen, and where that is */
export const HAND = { x: LEVEL.x, y: 174, s: 2.2 };
const HELD = from(HAND.x, HAND.y, HAND.s);
const G = 690, INSIDE = CUP.r - 0.9, RIM = CUP.r + 2.4, STEP = 1 / 240;
/** What is left of its speed: off what the cup stands on, off the ground, and along it */
const SPRING = { top: 0.6, ground: 0.5, along: 0.8 };
/** How far to the side each step of wind takes it, in the time it takes to get there */
export const GUST = 6;

/** The middle of the cup's foot, and how much there is to stand on to either side */
export interface Cup extends Point { wide?: number }
export const cupAt = ({ x, y, s, wide }: Spot): Cup => ({ ...from(x, y, s), wide: wide && wide / s });
export interface World { weighs: number; wind: number; wall?: number; ends?: number; water?: boolean }
export const worldOf = ({ weighs = 1, wall, ends }: Stop, wind: number): World => {
  const away = (y: number) => { let [near, far] = [100, 9000]; for (let i = 0; i < 30; i++) { const z = (near + far) / 2; if (groundAt(z) > y) near = z; else far = z; } return near; };
  return { weighs, wind, wall: wall && away(wall), ends: ends && away(ends.y), water: ends?.in === 'water' };
};
export interface Ball extends Point {
  vx: number; vh: number; vz: number;
  /** What the wind does to it, till it has come down on anything */
  pull: number;
  time: number;
  hits: { rim: number; down: number; wall: number };
  /** Higher than the rim a moment ago. Kept, as a cup that somebody carries may have come up past the ball since */
  over?: boolean;
  /** Beside the middle of the cup as it came down past the rim */
  near?: { x: number; z: number };
  is: 'up' | 'in' | 'missed';
  /** Out of sight: over the edge, or under water */
  gone?: 'drop' | 'water';
}
export type Sound = { is: 'table' | 'rim' | 'water'; hard: number };

/** Seconds to get there: no more, or one for a high shelf would go over the top of the screen */
export const timeTo = ({ z, h }: Point, { weighs }: World) => (0.5 + (z - HELD.z) / 850 - Math.max(0, h) * 0.0006) / Math.sqrt(weighs);
/** So that it comes down there, if there were no wind */
export const fly = (to: Point, world: World): Ball => {
  const g = G * world.weighs, time = timeTo(to, world);
  return { ...HELD, vx: (to.x - HELD.x) / time, vz: (to.z - HELD.z) / time, vh: (to.h - HELD.h) / time + (g * time) / 2, pull: (2 * GUST * world.wind) / time ** 2, time: 0, hits: { rim: 0, down: 0, wall: 0 }, is: 'up' };
};
/** How quick a flick it takes, beside an ordinary one: more for one further up the screen */
export const needs = (cup: Point) => {
  const mouth = see({ ...cup, h: cup.h + CUP.high });
  return Math.max(0.78, Math.min(1.25, (Math.hypot(mouth.x - HAND.x, HAND.y - mouth.y) / 92) ** 0.4));
};
/** Within this of right (as a logarithm) is as good as right, and past it the ball is soon short, or long */
const LOOSE = 0.42, SHORT = 6, FAR = 110;
/** One that would come down as near as this is put some of the way right, by any ball, and more by a better one */
const HELP = { within: 22, any: 0.3, grip: 0.7 };
/** Where a flick sends it: on the line that the finger drew, as far up that as the cup or not. `later`: the cup as it will be by then */
export const aimed = ({ speed, slope }: Flick, arm: number, cup: Cup, later: Cup, grip: number, world: World): Point => {
  const more = Math.log(speed / (arm * needs(cup))), over = Math.max(0, Math.abs(more) - LOOSE);
  const z = Math.max(HELD.z + 12, later.z + Math.sign(more) * (Math.min(Math.abs(more), LOOSE) * SHORT + over * FAR) * (1 - grip * 0.5)), h = later.h + CUP.high, s = sizeAt(z);
  const x = (slope * (HAND.y - see({ x: 0, h, z }).y)) / s, off = x + world.wind * GUST - later.x;
  return { x: Math.abs(off) < HELP.within ? x - off * (HELP.any + grip * HELP.grip) : x, h, z };
};
/** Time goes on for it, whether it is still on its way or has missed and only lies about */
export const move = (b: Ball, cup: Cup, world: World, dt: number): Sound[] => {
  const heard: Sound[] = [], g = G * world.weighs, rim = cup.h + CUP.high, hardest = 260 * Math.sqrt(world.weighs);
  const land = (on: number, spring: number) => {
    const hard = -b.vh;
    b.h = on;
    b.vh = hard > 46 * Math.sqrt(world.weighs) ? hard * spring : 0;
    b.vx *= SPRING.along;
    b.vz *= SPRING.along;
    b.pull = 0;
    b.hits.down++;
    if (b.vh) heard.push({ is: 'table', hard: hard / hardest });
  };
  for (let left = dt; left > 1e-9 && b.is !== 'in' && !b.gone; left -= STEP) {
    const by = Math.min(STEP, left), was = b.h;
    b.time += by;
    b.vh -= g * by;
    b.vx += b.pull * by;
    b.x += b.vx * by;
    b.z += b.vz * by;
    b.h += b.vh * by;
    const dx = b.x - cup.x, dz = b.z - cup.z, far = Math.hypot(dx, dz) || 1;
    const over = b.over ?? was >= rim;
    b.over = b.h >= rim;
    if (b.vh < 0 && over && b.h < rim) {
      b.near ??= { x: dx, z: dz };
      if (far < INSIDE) {
        b.is = 'in';
        break;
      }
      if (far < RIM) {
        const hard = -b.vh;
        b.h = rim + 0.01;
        b.over = true;
        b.vh = hard * 0.42;
        b.vx = b.vx * 0.3 + (dx / far) * hard * 0.15;
        b.vz = b.vz * 0.3 + (dz / far) * hard * 0.15;
        b.pull = 0;
        b.hits.rim++;
        heard.push({ is: 'rim', hard: hard / hardest });
      }
    } else if (b.h < rim && b.h > cup.h && far < CUP.r + 1.7) {
      // Against its side
      const into = (b.vx * dx + b.vz * dz) / far;
      if (into < 0) {
        b.vx -= 1.5 * into * (dx / far);
        b.vz -= 1.5 * into * (dz / far);
        b.pull = 0;
        b.hits.rim++;
        heard.push({ is: 'rim', hard: -into / hardest });
      }
    }
    if (world.wall && b.z > world.wall - 3 && b.vz > 0) {
      b.vz *= -0.4;
      b.hits.wall++;
      heard.push({ is: 'table', hard: 0.35 });
    }
    // On what the cup stands on, on the ground, or past where that ends
    if (cup.wide && was >= cup.h && b.h < cup.h && Math.abs(dx) < cup.wide && Math.abs(dz) < 16) land(cup.h, SPRING.top);
    else if (b.h < 0) {
      if (!world.ends || b.z < world.ends) land(0, SPRING.ground);
      else if (world.water) {
        b.gone = 'water';
        heard.push({ is: 'water', hard: 1 });
      } else if (b.h < -260) b.gone = 'drop';
    }
    // Slower as it rolls
    if (!b.vh && b.h <= 0) {
      const keeps = Math.exp(-1.6 * by);
      b.vx *= keeps;
      b.vz *= keeps;
    }
    if (b.is === 'up' && (b.gone || b.h < -20 || b.time > 6 / Math.sqrt(world.weighs) || (b.h < rim && b.h + Math.max(0, b.vh) ** 2 / (2 * g) < rim + 1 && (b.vh > 0 || b.h < cup.h - 4 || b.hits.down > 0)))) b.is = 'missed';
  }
  return heard;
};
/** On the screen where what the cup stands on hides what is behind it: from its top down */
export const hidden = (b: Point, cup: Cup) => {
  if (!cup.wide || b.z < cup.z + 10) return undefined;
  const { x, y, s } = see(cup);
  return { x: Math.round(x - cup.wide * s), y: Math.round(y), w: Math.round(cup.wide * s * 2) };
};
