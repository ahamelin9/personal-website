// Round and slanted things for the small desktop's pen, which draws only
// boxes: rows of dots, worked out here. Pure.
import type { Ink, Pen } from './pen';

/** How far a round thing reaches either side of its middle, a number for each row from its top */
export const chords = (r: number) => Array.from({ length: Math.round(r * 2) }, (_, i) => Math.round(Math.sqrt(Math.max(0, r * r - (i + 0.5 - r) ** 2))));
const CHORDS = new Map<number, number[]>();
const chordsOf = (r: number) => {
  let list = CHORDS.get(r);
  if (!list) CHORDS.set(r, (list = chords(r)));
  return list;
};
/** Filled, round x and y */
export const disc = (pen: Pen, x: number, y: number, r: number, ink: Ink) => {
  const left = Math.round(x), top = Math.round(y - r);
  chordsOf(r).forEach((far, i) => { if (far) pen.rect(left - far, top + i, far * 2, 1, ink); });
};

/** A line one dot thick */
export const line = (pen: Pen, x0: number, y0: number, x1: number, y1: number, ink: Ink) => {
  let [x, y] = [Math.round(x0), Math.round(y0)];
  const ex = Math.round(x1), ey = Math.round(y1), dx = Math.abs(ex - x), dy = Math.abs(ey - y), sx = Math.sign(ex - x), sy = Math.sign(ey - y);
  for (let off = dx - dy, n = Math.max(dx, dy); n >= 0; n--) {
    pen.rect(x, y, 1, 1, ink);
    const twice = off * 2;
    if (twice > -dy) {
      off -= dy;
      x += sx;
    }
    if (twice < dx) {
      off += dx;
      y += sy;
    }
  }
};
