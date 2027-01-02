// The ball in the hand, in Cups and in Trick Shots: it goes along with the finger,
// and is thrown by a flick or comes back (hand.ts has what makes a flick). Pure.
import { isGivenUp, type PointerKind } from '../program';
import { flicked, type Flick, type Touch } from './hand';

/** How far the ball goes along with the finger, and how long it takes to get from there on to its way */
const REACH = { across: 86, up: 84, down: 12 }, LIFT = 0.2;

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
    return from && to ? { x: Math.max(-REACH.across, Math.min(REACH.across, to.x - from.x)), y: Math.max(-REACH.up, Math.min(REACH.down, to.y - from.y)) } : { x: 0, y: 0 };
  };
  const part = (time: number) => Math.max(0, 1 - time / LIFT) ** 2;
  return {
    held: () => hold !== undefined,
    drop: () => { hold = undefined; },
    /** Lies still again at once */
    still: () => { lift.time = LIFT; },
    /** Beside where it lies, with the finger or on its way back */
    at: () => { const late = part(lift.time); return hold ? taken() : { x: lift.x * late, y: lift.y * late }; },
    /** And beside its way, so long after it was thrown */
    beside: (time: number) => { const late = part(time); return { x: lift.x * late, y: lift.y * late, late }; },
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
