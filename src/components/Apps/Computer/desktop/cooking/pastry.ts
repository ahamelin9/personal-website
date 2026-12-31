// Croissants and pretzels, and every line that is followed by hand in Cooking
// Alex (`trace` in moves.ts): the pastry goes along it, so what they drew is
// what is then baked. All measured from the middle. Pure but for the pen.
import type { Ink, Pen } from '../pen';
import { disc } from '../shapes';

export interface Dot { x: number; y: number }
/** How far it is from one dot of a line to the next */
export const GAP = 2;
/** A dot every so often along it, however it was given */
const even = (points: readonly Dot[]): Dot[] => {
  const dots = [points[0]];
  let left = GAP;
  for (let i = 1; i < points.length; i++) {
    let a = points[i - 1], far = Math.hypot(points[i].x - a.x, points[i].y - a.y);
    while (far >= left) {
      const part = left / far;
      a = { x: a.x + (points[i].x - a.x) * part, y: a.y + (points[i].y - a.y) * part };
      dots.push(a);
      far -= left;
      left = GAP;
    }
    left -= far;
  }
  return dots;
};
const along = (steps: number, at: (part: number) => Dot) => even(Array.from({ length: steps + 1 }, (_, i) => at(i / steps)));
/** Through each of them in turn, without a corner */
const smooth = (points: readonly (readonly [number, number])[]) => {
  const p = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))];
  return along((points.length - 1) * 12, part => {
    const at = part * (points.length - 1), i = Math.min(points.length - 2, Math.floor(at)), t = at - i;
    const [x, y] = ([0, 1] as const).map(k => {
      const [a, b, c, d] = [p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k]];
      return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
    });
    return { x, y };
  });
};
/** Up, over and down again */
const crescent = (dx: number) => along(40, part => {
  const a = Math.PI * (1.1 - part * 1.2);
  return { x: dx + Math.cos(a) * 24, y: 14 - Math.sin(a) * 26 };
});
/** Out to one side, along and back, over and over */
const zigzag = (dy: number) => even(Array.from({ length: 11 }, (_, i) => ({ x: -58 + i * 11.6, y: dy + (i === 0 || i === 10 ? 0 : i % 2 ? -13 : 13) })));
export const LINES: Record<string, readonly (readonly Dot[])[]> = {
  crescent: [-64, 0, 64].map(crescent),
  // From one end, round the bottom, and back over itself to the other
  pretzel: [smooth([[-32, 34], [-15, 15], [4, -4], [22, -26], [46, -40], [68, -26], [66, 4], [44, 28], [0, 38], [-44, 28], [-66, 4], [-68, -26], [-46, -40], [-22, -26], [-4, -4], [15, 15], [32, 34]])],
  mustard: [-27, 27].map(zigzag),
  // To and fro over a waffle, and down over the scoops
  syrup: [smooth([[-18, -34], [26, -28], [-40, -16], [46, -6], [-46, 5], [42, 15], [-34, 25], [16, 34]])],
  fudge: [smooth([[0, -48], [-15, -38], [15, -31], [-22, -21], [30, -11], [-42, -4], [42, 7], [-36, 15]])],
  swirl: [along(160, part => { const a = part * Math.PI * 2 * 2.6 - 0.6, r = 7 + part * 40; return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.84 }; })]
};

/** A line of pastry as thick as `thick` says, by how far along it is, up to `to` of it. Edged as it goes, so that it is seen to cross over itself */
export const rope = (pen: Pen, dots: readonly Dot[], x: number, y: number, thick: (part: number) => number, ink: Ink, edge: Ink, { to = 1, by = 1 } = {}) => {
  const every = by < 1 ? Math.round(1 / by) : 1, end = Math.floor((dots.length - 1) * to), put = (i: number, more: number, is: Ink) => {
    const d = dots[Math.min(end, i)];
    disc(pen, x + d.x * by, y + d.y * by, Math.max(1, thick(Math.min(end, i) / (dots.length - 1)) * by + more), is);
  };
  for (let i = 0; i <= end + every - 1; i += every) {
    put(i + every, 1, edge);
    put(i, 0, ink);
  }
};
const plump = (part: number) => 2.5 + 9.5 * Math.sin(Math.PI * part) ** 1.3;
/** One croissant: rolled up in layers, so with a line across it every so often */
export const croissant = (pen: Pen, dots: readonly Dot[], x: number, y: number, ink: Ink, edge: Ink, light: Ink, { to = 1, by = 1 } = {}) => {
  rope(pen, dots, x, y, plump, ink, edge, { to, by });
  const most = Math.floor((dots.length - 1) * to);
  for (let i = 7; i < most; i += 7) {
    const a = dots[i - 1], b = dots[Math.min(dots.length - 1, i + 1)], long = Math.hypot(b.x - a.x, b.y - a.y) || 1, r = plump(i / (dots.length - 1)) * by;
    for (let d = -r; d <= r; d++) {
      const X = Math.round(x + dots[i].x * by - ((b.y - a.y) / long) * d), Y = Math.round(y + dots[i].y * by + ((b.x - a.x) / long) * d);
      pen.rect(X, Y, 1, 1, edge);
      if (d < 0 && by > 0.6) pen.rect(X + 1, Y, 1, 1, light);
    }
  }
};
export const pretzel = (pen: Pen, x: number, y: number, ink: Ink, edge: Ink, { to = 1, by = 1 } = {}) => rope(pen, LINES.pretzel[0], x, y, part => 5 + 3 * Math.sin(Math.PI * part), ink, edge, { to, by });
/** Is this on one of them? */
export const isOn = (lines: readonly (readonly Dot[])[], r: number | ((part: number) => number)) => (x: number, y: number) =>
  lines.some(dots => dots.some((d, i) => Math.hypot(d.x - x, d.y - y) < (typeof r === 'number' ? r : r(i / (dots.length - 1)))));
export const isOnCroissant = isOn(LINES.crescent, plump);
export const isOnPretzel = isOn(LINES.pretzel, 7);
