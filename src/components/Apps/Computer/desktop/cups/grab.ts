// The ball in the hand, in Cups and in Trick Shots: it goes along with the finger,
// and is thrown by a flick or comes back (hand.ts has what makes a flick). Pure.
import { isGivenUp, type PointerKind } from '../program';
import { flicked, type Flick, type Touch } from './hand';

/** The ball goes along with the finger less and less, never so far as `reach`, and it takes so long to come back if it isn't thrown */
const REACH = 60, DOWN = 12, LIFT = 0.2;

/**
 * How much of its climb up the screen a ball has still to go, from 1 to 0 at the top, by when and how far down it is.
 * It is let go of up by the finger, and what it is off by goes as it climbs: when that went in a fifth of a second
 * it came back down first, and round, in a little loop (Alex, 2027-01-02). `y` and `step` are of a copy thrown ahead.
 */
export const climbOf = (copy: { time: number }, y: () => number, step: () => void) => {
  const from = y();
  let top = from, at = 0;
  for (let i = 0; i < 400; i++) {
    step();
    if (y() >= top) break;
    top = y();
    at = copy.time;
  }
  return (time: number, now: number) => (time < at ? Math.max(0, Math.min(1, (now - top) / (from - top))) : 0);
};

/** When the finger really was there, not when a busy phone got round to saying so, which would make a flick quicker or slower than it was */
export const touched = () => ((globalThis as { event?: Event }).event?.timeStamp || performance.now()) / 1000;

interface Grab {
  now: () => number;
  flick: (flick: Flick) => void;
  /** Taken somewhere and put down again: no throw, but it may have been meant for one */
  weak: () => void;
}
export const createGrab = ({ now, flick, weak }: Grab) => {
  let hold: Touch[] | undefined;
  /** Where it was let go of, beside where it lies in the hand, and how long ago */
  let lift = { x: 0, y: 0, time: LIFT };
  const taken = () => {
    const [from, to] = [hold?.[0], hold?.at(-1)];
    if (!from || !to) return { x: 0, y: 0 };
    const x = to.x - from.x, y = to.y - from.y, part = REACH / (REACH + Math.hypot(x, y));
    return { x: x * part, y: Math.min(DOWN, y * part) };
  };
  const part = (time: number) => Math.max(0, 1 - time / LIFT) ** 2;
  return {
    held: () => hold !== undefined,
    drop: () => { hold = undefined; },
    /** Lies still again at once */
    still: () => { lift.time = LIFT; },
    /** Beside where it lies, with the finger or on its way back */
    at: () => { const late = part(lift.time); return hold ? taken() : { x: lift.x * late, y: lift.y * late }; },
    /** And beside its way, with so much of its climb to go */
    beside: (late: number) => ({ x: lift.x * late, y: lift.y * late, late }),
    step: (dt: number) => { lift.time += dt; },
    down: (x: number, y: number) => { hold = [{ x, y, t: now() }]; },
    /** `mine`: whether it may still be thrown */
    move: (kind: PointerKind, x: number, y: number, mine: boolean) => {
      if (!hold) return;
      if (!mine || isGivenUp(x, y)) {
        hold = undefined;
        lift.time = LIFT;
        return;
      }
      const last = hold.at(-1)!;
      // Letting go is not moving
      if (x !== last.x || y !== last.y) hold = [...hold.slice(-40), { x, y, t: now() }];
      if (kind !== 'up') return;
      const moved = taken(), made = flicked(hold, now());
      hold = undefined;
      lift = { ...moved, time: 0 };
      if (made) flick(made);
      else if (moved.y < -14) weak();
    }
  };
};
