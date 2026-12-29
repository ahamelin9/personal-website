// How a key and the view move, one step at a time. Pure, with tests
// (motion.test.ts); scene.ts calls these before each picture it draws.

/** A key: how far down it is (0 at rest, 1 all the way) and how fast it is going */
export interface KeyMotion {
  down: number;
  speed: number;
  held: boolean;
  /** How long since it was pressed, in seconds */
  since: number;
}

/** A tap shorter than this still goes down and comes back, or a quick one would hardly show */
export const SHORTEST_PRESS = 0.075;

/** A picture that took longer than this, in seconds, is a slow one; this many of them among the last few mean the device can't keep up */
const SLOW = 1 / 40, SLOW_ENOUGH = 12, LAST_FEW = 20;

/** Tells how sharply to draw while things move, as a share of full: less each time the pictures come too slowly, and it stays there. Still pictures are always sharp */
export const createSharpness = () => {
  let share = 1, slow: boolean[] = [];
  return {
    share: () => share,
    /** After each picture that follows straight on from another: how long since that one */
    took: (dt: number) => {
      slow = [...slow, dt > SLOW].slice(-LAST_FEW);
      if (share <= 0.5 || slow.filter(Boolean).length < SLOW_ENOUGH) return;
      share -= 0.25;
      slow = [];
    }
  };
};

const STEP = 1 / 480;

/**
 * Moves a key on by dt seconds; false once it has come to rest. Down is
 * quick and stops dead; up is a spring that goes a hair past the top, unless
 * the visitor asked for less motion.
 */
export const stepKey = (key: KeyMotion, dt: number, calm: boolean): boolean => {
  for (let left = dt; left > 1e-9; left -= STEP) {
    const h = Math.min(STEP, left);
    key.since += h;
    const goal = key.held || key.since < SHORTEST_PRESS ? 1 : 0;
    const stiffness = goal ? 9000 : 2200;
    const damping = goal ? 190 : calm ? 94 : 52;
    key.speed += (stiffness * (goal - key.down) - damping * key.speed) * h;
    key.down += key.speed * h;
    if (key.down > 1) { key.down = 1; key.speed = 0; }
  }
  const goal = key.held || key.since < SHORTEST_PRESS ? 1 : 0;
  if (Math.abs(key.down - goal) < 0.002 && Math.abs(key.speed) < 0.05) {
    key.down = goal;
    key.speed = 0;
    // Down but not held is a tap still waiting to come back up
    return goal === 1 && !key.held;
  }
  return true;
};

/** Eases a value towards its goal: the same path whatever the frame rate */
export const ease = (from: number, to: number, rate: number, dt: number) => {
  const next = to + (from - to) * Math.exp(-rate * dt);
  return Math.abs(next - to) < 1e-4 ? to : next;
};

/** The same direction as `angle`, within half a turn of `near`, so the view takes the short way round */
export const nearestTurn = (angle: number, near: number) => angle + Math.round((near - angle) / (Math.PI * 2)) * Math.PI * 2;
