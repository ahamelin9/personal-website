// For painting a whole picture a dot at a time, once: the places of Trick Shots
// and the tabletops. There are sixteen inks, so a fade is two of them mixed in a
// pattern, as it was on computers this old. Pure.
import { glyph } from '../font';
import { INKS, type Ink } from '../pen';

/** An ink, or what it is at each dot; nothing there leaves what was under it */
export type Fill = Ink | ((x: number, y: number) => Ink | undefined);

/** The same for the same numbers, from 0 up to 1 */
export const chance = (a: number, b = 0) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
/** Smooth hills of it, and smaller ones on those */
export const hills = (x: number, y = 0) => {
  const ix = Math.floor(x), iy = Math.floor(y), ease = (n: number) => n * n * (3 - 2 * n), fx = ease(x - ix), fy = ease(y - iy), row = (at: number) => chance(ix, at) * (1 - fx) + chance(ix + 1, at) * fx;
  return row(iy) * (1 - fy) + row(iy + 1) * fy;
};
export const rough = (x: number, y = 0) => hills(x, y) * 0.55 + hills(x * 2.1 + 9, y * 2.1) * 0.3 + hills(x * 4.3, y * 4.3 + 5) * 0.15;

const WEAVE = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Whether this dot has the second of two inks, when there is so much of that, from 0 to 1 */
export const mixed = (x: number, y: number, much: number) => much * 16 > WEAVE[(y & 3) * 4 + (x & 3)] + 0.5;
/** From the first of them to the last, `part` of the way */
export const blend = (inks: readonly Ink[], part: number, x: number, y: number) => {
  const at = Math.max(0, Math.min(0.9999, part)) * (inks.length - 1), i = Math.floor(at);
  return inks[mixed(x, y, at - i) ? i + 1 : i];
};
/** Downwards from one line to another */
export const down = (from: number, to: number, ...inks: Ink[]): Fill => (x, y) => blend(inks, (y - from) / (to - from), x, y);
export const across = (from: number, to: number, ...inks: Ink[]): Fill => (x, y) => blend(inks, (x - from) / (to - from), x, y);
export const mix = (a: Ink, b: Ink, much: number): Fill => (x, y) => (mixed(x, y, much) ? b : a);
/** Like a ball: light from the upper left, or from where it is said */
export const round = (cx: number, cy: number, r: number, inks: readonly Ink[], lx = -0.5, ly = -0.6, tall = r): Fill => (x, y) => blend(inks, Math.hypot((x - cx) / r - lx, (y - cy) / tall - ly) / 1.7, x, y);

export type Sheet = ReturnType<typeof createSheet>;
export const createSheet = (w: number, h: number) => {
  const dots = new Uint8Array(w * h), no = new Map(INKS.map((ink, i) => [ink, i]));
  const dot = (x: number, y: number, fill: Fill) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const ink = typeof fill === 'string' ? fill : fill(x, y);
    if (ink) dots[y * w + x] = no.get(ink)!;
  };
  const row = (from: number, to: number, y: number, fill: Fill) => {
    if (y < 0 || y >= h) return;
    const a = Math.max(0, from), b = Math.min(w, to);
    if (typeof fill !== 'string') for (let x = a; x < b; x++) dot(x, y, fill);
    else if (b > a) dots.fill(no.get(fill)!, y * w + a, y * w + b);
  };
  const sheet = {
    w, h, dots, dot,
    rect: (x: number, y: number, wide: number, high: number, fill: Fill) => { for (let i = 0; i < Math.round(high); i++) row(Math.round(x), Math.round(x + wide), Math.round(y) + i, fill); },
    oval: (cx: number, cy: number, rx: number, ry: number, fill: Fill) => {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
        const half = rx * Math.sqrt(Math.max(0, 1 - ((y + 0.5 - cy) / ry) ** 2));
        row(Math.round(cx - half), Math.round(cx + half), y, fill);
      }
    },
    /** Corners one after another */
    poly: (corners: readonly (readonly [number, number])[], fill: Fill) => {
      const ys = corners.map(c => c[1]);
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(h - 1, Math.ceil(Math.max(...ys))); y++) {
        const cuts: number[] = [];
        corners.forEach(([x0, y0], i) => {
          const [x1, y1] = corners[(i + 1) % corners.length], at = y + 0.5;
          if (y0 <= at !== y1 <= at) cuts.push(x0 + ((at - y0) / (y1 - y0)) * (x1 - x0));
        });
        cuts.sort((a, b) => a - b);
        for (let i = 0; i + 1 < cuts.length; i += 2) row(Math.round(cuts[i]), Math.round(cuts[i + 1]), y, fill);
      }
    },
    line: (x0: number, y0: number, x1: number, y1: number, fill: Fill, thick = 1) => {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let i = 0; i <= n; i++) sheet.rect(Math.round(x0 + ((x1 - x0) * i) / n - (thick - 1) / 2), Math.round(y0 + ((y1 - y0) * i) / n - (thick - 1) / 2), thick, thick, fill);
    },
    /** Everything under an edge, down to a line: hills, a shore, tree tops. `deep`: how far under the edge a dot is */
    ridge: (edge: (x: number) => number, to: number, fill: Ink | ((x: number, y: number, deep: number) => Ink | undefined), from = 0, until = w) => {
      for (let x = Math.max(0, from); x < Math.min(w, until); x++) {
        const top = Math.round(edge(x));
        for (let y = Math.max(0, top); y < to; y++) dot(x, y, typeof fill === 'string' ? fill : (x, y) => fill(x, y, y - top));
      }
    },
    sprite: (rows: readonly string[], x: number, y: number, key: Record<string, Ink>, size = 1) => rows.forEach((line, dy) => [...line].forEach((c, dx) => { if (key[c]) sheet.rect(x + dx * size, y + dy * size, size, size, key[c]); })),
    text: (text: string, x: number, y: number, ink: Ink, bold = false) => {
      for (const letter of text) {
        const { width, runs } = glyph(letter, bold);
        for (const [dx, dy, long] of runs) sheet.rect(x + dx, y + dy, long + (bold ? 1 : 0), 1, ink);
        x += width + (bold ? 2 : 1);
      }
    },
    /** All of it so large, each dot the one that is there: for a postcard. `as`: in other inks */
    small: (sw: number, sh: number, as?: Partial<Record<Ink, Ink>>) => {
      const into = new Uint8Array(sw * sh), other = INKS.map(ink => no.get(as?.[ink] ?? ink)!);
      for (let i = 0; i < into.length; i++) into[i] = other[dots[Math.floor((Math.floor(i / sw) + 0.5) * (h / sh)) * w + Math.floor(((i % sw) + 0.5) * (w / sw))]];
      return into;
    }
  };
  return sheet;
};
