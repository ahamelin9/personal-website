// How a ball flies in Cups: up, over and down, into a cup, off its rim, or off
// the table and on, and how one that missed comes to rest on the floor: at first it
// fell through it (Alex, 2027-01-02). Everything is as whoever throws sees it: `x` across, `u`
// away from them along the table, `h` up. Pure.

/** The table, in its own measure: half as wide as it is long */
export const TABLE = { half: 50, long: 200 };
/** A cup: how wide it is at the top, half of it, and how high */
export const CUP = { r: 9, high: 16 };
export const BALL = 3.4;
/** Where it leaves the hand */
export const HAND = { u: 34, h: 30 };
const G = 690, UP = 258, ON = 141;
/** What is left of its speed when it comes up off the table */
const SPRING = 0.72, KEEPS = 0.82;
/** As near the middle of a cup as this and it is in; a little further, and it hits the rim */
const INSIDE = CUP.r - 1.2, RIM = CUP.r + 2.4;
const STEP = 1 / 240;
/** The floor is so far under the table, and what is behind it all stands there: nothing goes past */
export const FLOOR = -44, WALL = 284;

export interface Spot { x: number; u: number }
/** Which way, as how far to the side it would come down for each step it goes on; and how hard, 1 being about a cup's distance */
export interface Throw { aside: number; hard: number }
export interface Flight {
  x: number; u: number; h: number;
  vx: number; vu: number; vh: number;
  time: number;
  /** How often it has come up off the table */
  bounces: number;
  /** Where it first came down on anything */
  first?: Spot;
  /** The cup it is in, by its place in the list */
  into?: number;
  /** It is over, in or not */
  done: boolean;
}
export type Sound = { is: 'table' | 'rim'; hard: number };

export const fly = ({ aside, hard }: Throw): Flight => ({ x: 0, u: HAND.u, h: HAND.h, vx: aside * ON * hard, vu: ON * hard, vh: UP * hard, time: 0, bounces: 0, done: false });
/** How hard for it to come down at that height so far away */
export const hardFor = (far: number, height = CUP.high) => {
  let low = 0.2, high = 2;
  for (let i = 0; i < 24; i++) {
    const hard = (low + high) / 2, up = UP * hard, time = (up + Math.sqrt(Math.max(0, up * up + 2 * G * (HAND.h - height)))) / G;
    if (ON * hard * time + HAND.u < far) low = hard;
    else high = hard;
  }
  return (low + high) / 2;
};
/** The throw that comes down there, if nothing is in the way */
export const throwAt = ({ x, u }: Spot, height = CUP.high): Throw => ({ aside: x / (u - HAND.u), hard: hardFor(u, height) });
/** And where a throw comes down */
export const landing = ({ aside, hard }: Throw, height = CUP.high): Spot => {
  const up = UP * hard, time = (up + Math.sqrt(Math.max(0, up * up + 2 * G * (HAND.h - height)))) / G, far = ON * hard * time;
  return { x: far * aside, u: HAND.u + far };
};
/** Off the table once, and into a cup there: found by trying, as it has to come down again in time */
export const bounceAt = ({ x, u }: Spot): Throw => {
  let best: Throw = { aside: 0, hard: 0.7 }, near = Infinity;
  for (let hard = 0.55; hard < 0.95; hard += 0.004) {
    const first = landing({ aside: 0, hard }, 0), down = Math.sqrt((UP * hard) ** 2 + 2 * G * HAND.h), up = down * SPRING, over = up * up - 2 * G * CUP.high;
    if (over <= 0) continue;
    const at = first.u + ON * hard * KEEPS * ((up + Math.sqrt(over)) / G), off = Math.abs(at - u);
    if (off < near) [near, best] = [off, { aside: x / (at - HAND.u), hard }];
  }
  return best;
};

const isOver = (f: Spot) => Math.abs(f.x) < TABLE.half && f.u > 0 && f.u < TABLE.long;
/** Against the side of a cup */
const against = (f: Flight, cups: readonly Spot[], heard: Sound[]) => {
  const cup = cups.find(c => Math.hypot(c.x - f.x, c.u - f.u) < CUP.r + BALL * 0.5);
  if (!cup) return;
  const dx = f.x - cup.x, du = f.u - cup.u, far = Math.hypot(dx, du) || 1, into = (f.vx * dx + f.vu * du) / far;
  if (into >= 0) return;
  f.vx -= 1.5 * into * (dx / far);
  f.vu -= 1.5 * into * (du / far);
  heard.push({ is: 'rim', hard: -into / UP });
};
/** And against what is behind everything */
const back = (f: Flight, heard: Sound[]) => {
  if (f.u < WALL || f.vu <= 0) return;
  f.vu *= -0.35;
  heard.push({ is: 'table', hard: 0.3 });
};
/** What becomes of one that missed, for as long as anybody looks: it bounces lower and lower, and rolls */
export const tumble = (f: Flight, cups: readonly Spot[], dt: number): Sound[] => {
  const heard: Sound[] = [];
  for (let left = dt; left > 1e-9; left -= STEP) {
    const by = Math.min(STEP, left), ground = f.h >= 0 && isOver(f) ? 0 : FLOOR;
    f.time += by;
    f.vh -= G * by;
    f.x += f.vx * by;
    f.u += f.vu * by;
    f.h += f.vh * by;
    if (f.h > 0 && f.h < CUP.high) against(f, cups, heard);
    back(f, heard);
    if (f.h > ground) continue;
    f.h = ground;
    const hard = -f.vh;
    f.vh = hard > 50 ? hard * 0.52 : 0;
    const keeps = f.vh ? KEEPS : Math.exp(-1.5 * by);
    f.vx *= keeps;
    f.vu *= keeps;
    if (f.vh) heard.push({ is: 'table', hard: hard / UP });
  }
  return heard;
};
/** Time goes on for it. `cups`: where those are that it could go into */
export const move = (f: Flight, cups: readonly Spot[], dt: number): Sound[] => {
  const heard: Sound[] = [];
  for (let left = dt; left > 1e-9 && !f.done; left -= STEP) {
    const by = Math.min(STEP, left), was = f.h;
    f.time += by;
    f.vh -= G * by;
    f.x += f.vx * by;
    f.u += f.vu * by;
    f.h += f.vh * by;
    if (f.vh < 0 && was >= CUP.high && f.h < CUP.high) {
      // Level with the rims, on its way down
      const at = cups.findIndex(c => Math.hypot(c.x - f.x, c.u - f.u) < INSIDE);
      if (at >= 0) {
        f.into = at;
        f.done = true;
        break;
      }
      const rim = cups.find(c => Math.hypot(c.x - f.x, c.u - f.u) < RIM);
      if (rim) {
        // Up off it, and away from its middle
        const dx = f.x - rim.x, du = f.u - rim.u, far = Math.hypot(dx, du) || 1, hard = -f.vh;
        f.first ??= { x: f.x, u: f.u };
        f.h = CUP.high + 0.01;
        f.vh = hard * 0.42;
        f.vx = f.vx * 0.35 + (dx / far) * hard * 0.16;
        f.vu = f.vu * 0.35 + (du / far) * hard * 0.16;
        heard.push({ is: 'rim', hard: hard / UP });
      }
    } else if (f.h < CUP.high && f.h > 0) against(f, cups, heard);
    back(f, heard);
    if (isOver(f) && was >= 0 && f.h < 0 && f.vh < 0) {
      heard.push({ is: 'table', hard: -f.vh / UP });
      f.h = 0;
      f.first ??= { x: f.x, u: f.u };
      f.vh *= -SPRING;
      f.vx *= KEEPS;
      f.vu *= KEEPS;
      f.bounces++;
      if (f.vh < 60 || f.bounces > 5) f.done = true;
    }
    // Down on the floor, where it is no good any more, or too long about it
    if (f.h < FLOOR || f.time > 5) {
      f.first ??= { x: f.x, u: f.u };
      f.done = true;
    }
  }
  return heard;
};
/** To the end of it */
export const finish = (f: Flight, cups: readonly Spot[]) => {
  while (!f.done) move(f, cups, 1 / 30);
  return f;
};
