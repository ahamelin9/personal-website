// Where things are in Trick Shots, and where that is on the screen: you stand in a
// place and look straight ahead, and it is as wide as the whole window. `x` is
// across from the middle, `h` up from the ground and `z` away from you, in the
// same measure as the table of Cups, so a cup is as large. Pure.
export const VIEW = { w: 256, h: 202 };
/** Across, and how high you look from, which is where the sky meets the sea */
export const LEVEL = { x: 128, y: 70 };
const EYE = 66, FAR = 300;
/** How large things are so far away: dots for each of its measure */
export const sizeAt = (z: number) => FAR / z;
export const awayAt = (size: number) => FAR / size;
export interface Point { x: number; h: number; z: number }
export const see = ({ x, h, z }: Point) => {
  const s = sizeAt(z);
  return { x: LEVEL.x + x * s, y: LEVEL.y + (EYE - h) * s, s };
};
/** What is seen at a dot, if it is so large */
export const from = (x: number, y: number, s: number): Point => ({ x: (x - LEVEL.x) / s, h: EYE - (y - LEVEL.y) / s, z: awayAt(s) });
/** The line of the ground so far away, and how large things are on a line of the ground */
export const groundAt = (z: number) => LEVEL.y + EYE * sizeAt(z);
export const sizeOn = (y: number) => Math.max(0.01, (y - LEVEL.y) / EYE);
