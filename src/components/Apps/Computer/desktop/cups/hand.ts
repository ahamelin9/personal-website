// A flick of the finger, and the throw it makes, as paper is tossed at a bin: how
// quick it is says how far the ball goes, and its way is the ball's way. At first
// how long it was counted, which felt like dragging (Alex, 2027-01-02). A finger is
// never as quick twice, so most of the ways to flick end up among the cups, and
// what is usual for whoever plays is learned. Pure.
import { bounceAt, finish, fly, HAND, hardFor, landing, throwAt, type Spot, type Throw } from './flight';
import { see } from './looks';

export interface Touch { x: number; y: number; /** In seconds */ t: number }
/** Dots a second of an ordinary flick, by finger and by mouse, and the least and most one may be learned to be */
export const ARM = { finger: 950, mouse: 700, least: 250, most: 3200 } as const;
/** Least of a flick: so far up, and so quick. Held still for so long before letting go, it is none */
const LEAST = { far: 10, speed: 110 }, STILL = 0.11;
/** It is measured at its quickest, over no less than this, as what a phone tells of a finger comes in lumps */
const OVER = { least: 0.04, most: 0.12, early: 0.3 };
/** How hard an ordinary one is, and how much more for one that is quicker: gently about the middle, then steeply */
const MIDDLE = hardFor(164), GENTLE = { within: 0.5, by: 0.5 }, STEEP = 0.6;

export interface Flick { speed: number; /** Across for each step up */ slope: number }
export const flicked = (path: readonly Touch[], now: number): Flick | undefined => {
  const last = path.at(-1);
  if (!last || now - last.t > STILL || path[0].y - last.y < LEAST.far) return undefined;
  let best: Flick | undefined;
  const measure = (a: Touch, b: Touch, time: number) => {
    const up = a.y - b.y, speed = Math.hypot(b.x - a.x, up) / time;
    if (up > 0 && (!best || speed > best.speed)) best = { speed, slope: Math.max(-2, Math.min(2, (b.x - a.x) / up)) };
  };
  for (const [i, a] of path.entries()) for (const b of path.slice(i + 1)) if (b.t - a.t >= OVER.least && b.t - a.t <= OVER.most && last.t - b.t < OVER.early) measure(a, b, b.t - a.t);
  // So quick that there are only two or three of them
  if (!best) measure(path[0], last, Math.max(OVER.least / 2, last.t - path[0].t));
  return best && best.speed >= LEAST.speed ? best : undefined;
};
/** `arm`: what is ordinary for them */
export const thrown = ({ speed, slope }: Flick, arm: number): Throw => {
  const more = Math.log(speed / arm), over = Math.max(0, Math.abs(more) - GENTLE.within), hard = Math.max(0.45, Math.min(1.75, MIDDLE + Math.sign(more) * (Math.min(Math.abs(more), GENTLE.within) * GENTLE.by + over * STEEP)));
  return { hard, aside: asideFor(slope, hard) };
};
/** So that it comes down on the line the finger draws across the screen */
export const asideFor = (slope: number, hard: number) => {
  const { u } = landing({ aside: 0, hard }), from = see(0, HAND.u, HAND.h, 0), to = see(0, u, 0, 0);
  return (slope * (from.y - to.y)) / to.s / (u - HAND.u);
};
/** A little nearer to how this one throws, and quicker at first (`fresh`). One that was meant to be soft teaches nothing, unless they all are */
export const learned = (arm: number, { speed }: Flick, fresh: boolean) => {
  const more = Math.log(speed / arm);
  return more < -0.7 && !fresh ? arm : Math.max(ARM.least, Math.min(ARM.most, arm * Math.exp(Math.max(-1, Math.min(1, more)) * (fresh ? 0.25 : 0.07))));
};
/** One that is nearly right is put some of the way right, by the ball */
export const helped = (by: Throw, cups: readonly Spot[], grip: number): Throw => {
  const ways = [...cups.map(c => throwAt(c)), ...cups.map(bounceAt).filter((t, i) => finish(fly(t), cups).into === i)];
  let best: Throw | undefined, near = 1;
  for (const way of ways) {
    const off = Math.hypot((way.hard - by.hard) / 0.06, (way.aside - by.aside) / 0.12);
    if (off < near) [near, best] = [off, way];
  }
  return best ? { hard: by.hard + (best.hard - by.hard) * grip, aside: by.aside + (best.aside - by.aside) * grip } : by;
};
