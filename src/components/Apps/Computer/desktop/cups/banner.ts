// A banner right across Cups: whose turn it is, and where Trick Shots has got to.
import { glyph, textWidth } from '../font';
import type { Ink, Pen } from '../pen';

const W = 256, MIDDLE = W / 2;
/** Seconds it is there for */
export const BANNER = 1.9;
/** Twice as large as anything else that is written */
const large = (pen: Pen, text: string, x: number, y: number, ink: Ink) => {
  for (const letter of text) {
    const { width, runs } = glyph(letter, true);
    for (const [dx, dy, long] of runs) pen.rect(x + dx * 2, y + dy * 2, (long + 1) * 2, 2, ink);
    x += (width + 2) * 2;
  }
};
export const drawBanner = (pen: Pen, { time, name, says, ink, edge }: { time: number; name: string; says: string; ink: Ink; edge: Ink }, y = 57) => {
  if (time < 0 || time > BANNER) return;
  const opens = Math.min(1, time / 0.16, (BANNER - time) / 0.16), high = Math.round(21 * opens), ease = (n: number) => 1 - (1 - Math.max(0, Math.min(1, n))) ** 3;
  pen.rect(0, y - high - 2, W, high * 2 + 4, 'black');
  pen.rect(0, y - high, W, high * 2, ink);
  if (high < 21) return;
  for (let x = -40 + Math.floor((time * 30) % 20); x < W; x += 20) for (const at of [y - 20, y + 16]) pen.rect(x, at, 10, 4, edge);
  const wide = textWidth(name, true) * 2, x = Math.round(MIDDLE - wide / 2 - (1 - ease((time - 0.12) / 0.3)) * W);
  for (const [dx, ink] of [[2, 'black'], [0, 'white']] as const) large(pen, name, x + dx, y - 13 + dx, ink);
  pen.middle(says, MIDDLE + (1 - ease((time - 0.24) / 0.3)) * W, y + 5, 'white');
};
