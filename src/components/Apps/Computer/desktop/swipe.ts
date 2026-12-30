import { isGivenUp, type PointerKind } from './program';

/** How far a finger goes, in dots, before it is a swipe and not a tap: more than a finger rolls, and little enough for a quick turn */
const FAR = 10;
/** To turn again without lifting it has to go further, and twice as far that way as the other: a thumb swings round, and the end of a swipe isn't a new one */
const AGAIN = 16;
/** One that lifts sooner was still a flick that way, where a tap means something else entirely */
const FLICK = 4;

/** One way across or down, or a tap where the finger landed */
export type Swiped = { x: number; y: number } | 'tap' | undefined;

/**
 * Reads what a finger does on a game as swipes and taps. It says which way as
 * soon as the finger has gone far enough, without waiting for it to lift, and
 * starts again from there: one finger that stays down can turn many times.
 * With `once` it can't: a swipe is one step, however long it is.
 */
export const createSwipes = (once = false) => {
  let from: { x: number; y: number } | undefined, last: { x: number; y: number } | undefined;
  return (kind: PointerKind, x: number, y: number): Swiped => {
    if (kind === 'down') {
      from = { x, y };
      last = undefined;
      return undefined;
    }
    if (!from) return undefined;
    if (kind === 'up' && isGivenUp(x, y)) {
      from = undefined;
      return undefined;
    }
    const dx = x - from.x, dy = y - from.y, across = Math.abs(dx), down = Math.abs(dy);
    const far = Math.max(across, down), way = across > down ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
    if (kind === 'up') from = undefined;
    if (last && (last.x !== way.x || last.y !== way.y)) {
      if (far < AGAIN || far < Math.min(across, down) * 2) return undefined;
    // A quick one can lift before it was ever seen to move
    } else if (far < (kind === 'up' && !once ? FLICK : FAR)) return kind === 'up' && !last ? 'tap' : undefined;
    last = way;
    if (kind === 'move') from = once ? undefined : { x, y };
    return way;
  };
};
