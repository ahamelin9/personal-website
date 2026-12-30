import type { PointerKind } from './program';

/** How far a finger goes, in dots, before it is a swipe and not a tap: more than a finger rolls, and little enough for a quick turn */
const FAR = 10;

/** One way across or down, or a tap where the finger landed */
export type Swiped = { x: number; y: number } | 'tap' | undefined;

/**
 * Reads what a finger does on a game as swipes and taps. It says which way as
 * soon as the finger has gone far enough, without waiting for it to lift, and
 * starts again from there: one finger that stays down can turn many times.
 * With `once` it can't: a swipe is one step, however long it is.
 */
export const createSwipes = (once = false) => {
  let from: { x: number; y: number } | undefined, swiped = false;
  return (kind: PointerKind, x: number, y: number): Swiped => {
    if (kind === 'down') {
      from = { x, y };
      swiped = false;
      return undefined;
    }
    if (!from) return undefined;
    const dx = x - from.x, dy = y - from.y;
    const far = Math.max(Math.abs(dx), Math.abs(dy)) >= FAR;
    if (kind === 'up') from = undefined;
    // A quick one can lift before it was ever seen to move
    if (!far) return kind === 'up' && !swiped ? 'tap' : undefined;
    swiped = true;
    if (kind === 'move') from = once ? undefined : { x, y };
    return Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
  };
};
