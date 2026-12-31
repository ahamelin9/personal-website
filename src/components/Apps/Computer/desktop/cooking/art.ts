// How Cooking Alex's steps look: the food at each moment, and the tools, which
// get cleaner and finer as they are upgraded (Alex): as they were found, then
// steel, then trimmed with gold, then crystal. steps.ts says what is happening. Pure but for the pen.
import { glyph } from '../font';
import type { Ink, Pen } from '../pen';
import { disc, line } from '../shapes';
import { croissant, isOnCroissant, isOnPretzel, LINES, pretzel, rope } from './pastry';

/** By how good a tool is */
export const METAL: readonly { face: Ink; light: Ink; trim: Ink; grip: Ink }[] = [
  { face: 'slate', light: 'silver', trim: 'brown', grip: 'brown' },
  { face: 'silver', light: 'white', trim: 'black', grip: 'black' },
  { face: 'mist', light: 'white', trim: 'yellow', grip: 'red' },
  { face: 'sky', light: 'white', trim: 'pink', grip: 'purple' }
];

export const oval = (pen: Pen, x: number, y: number, rx: number, ry: number, ink: Ink) => {
  const rows = Math.round(ry * 2), top = Math.round(y - ry);
  for (let i = 0; i < rows; i++) {
    const far = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((i + 0.5 - ry) / ry) ** 2)));
    if (far) pen.rect(Math.round(x) - far, top + i, far * 2, 1, ink);
  }
};
/** With an edge one dot wide */
export const edged = (pen: Pen, x: number, y: number, rx: number, ry: number, ink: Ink, edge: Ink = 'black') => {
  oval(pen, x, y, rx, ry, edge);
  oval(pen, x, y, rx - 1, ry - 1, ink);
};
const ring = (pen: Pen, x: number, y: number, r: number, ink: Ink) => {
  const dots = Math.max(8, Math.round(r * 5));
  for (let i = 0; i < dots; i++) pen.rect(Math.round(x + Math.cos((i / dots) * Math.PI * 2) * r), Math.round(y + Math.sin((i / dots) * Math.PI * 2) * r), 1, 1, ink);
};
/** Round corners, its middle at x and its top at y */
export const slab = (pen: Pen, x: number, y: number, w: number, h: number, ink: Ink, edge: Ink = 'black') => {
  const left = Math.round(x - w / 2), top = Math.round(y);
  pen.rect(left + 1, top, w - 2, h, edge);
  pen.rect(left, top + 1, w, h - 2, edge);
  pen.rect(left + 1, top + 1, w - 2, h - 2, ink);
};
/** Everything that much bigger or smaller, from a corner. No lettering */
export const scaled = (pen: Pen, ox: number, oy: number, by: number): Pen => {
  const at = (n: number) => Math.round(n * by);
  const rect: Pen['rect'] = (x, y, w, h, ink) => pen.rect(ox + at(x), oy + at(y), Math.max(1, at(x + w) - at(x)), Math.max(1, at(y + h) - at(y)), ink);
  const it: Pen = {
    ...pen, rect,
    frame: (x, y, w, h, ink) => { rect(x, y, w, 1, ink); rect(x, y + h - 1, w, 1, ink); rect(x, y, 1, h, ink); rect(x + w - 1, y, 1, h, ink); },
    box: (x, y, w, h, face, sunken) => {
      rect(x, y, w, h, face);
      for (const [x1, y1, w1, h1, light] of [[x, y, w, 1, !sunken], [x, y, 1, h, !sunken], [x, y + h - 1, w, 1, sunken], [x + w - 1, y, 1, h, sunken]] as const) rect(x1, y1, w1, h1, light ? 'white' : 'slate');
    },
    text: () => {}, middle: () => {}, button: () => {}, picture: () => {},
    sprite: (rows, x, y, key) => rows.forEach((row, dy) => [...row].forEach((dot, dx) => { if (key[dot]) rect(x + dx, y + dy, 1, 1, key[dot]); })),
    within: (x, y, _w, _h, draw) => draw(scaled(pen, ox + at(x), oy + at(y), by))
  };
  return it;
};

/** Lettering that can be read on anything */
export const word = (pen: Pen, text: string, x: number, y: number, ink: Ink) => {
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) pen.middle(text, Math.round(x) + dx, Math.round(y) + dy, 'black', true);
  pen.middle(text, Math.round(x), Math.round(y), ink, true);
};
/** Where a needle is between 0 and 1, and where it ought to be */
export const gauge = (pen: Pen, x: number, y: number, w: number, at: number, from: number, to: number) => {
  const X = Math.round(x), Y = Math.round(y), of = (n: number) => X + Math.round(n * w), here = of(Math.min(1, Math.max(0, at)));
  pen.rect(X - 1, Y - 1, w + 2, 9, 'black');
  pen.rect(X, Y, w, 7, 'white');
  pen.rect(of(from), Y, of(to) - of(from), 7, 'lime');
  pen.rect(here - 2, Y - 2, 4, 11, 'black');
  pen.rect(here - 1, Y - 1, 2, 9, 'red');
};
export const bar = (pen: Pen, x: number, y: number, w: number, part: number) => {
  pen.rect(x - 1, y - 1, w + 2, 7, 'black');
  pen.rect(x, y, w, 5, 'white');
  pen.rect(x, y, Math.round(Math.min(1, part) * w), 5, 'purple');
};

/** From raw to burnt */
const toast = (done: number, raw: Ink): Ink => (done < 0.3 ? raw : done < 0.52 ? 'yellow' : done < 0.86 ? 'orange' : done < 1.05 ? 'brown' : 'black');

// ---- Cutting
export const CHOPPED = { from: 42, to: 198 };
export const board = (pen: Pen) => {
  pen.box(24, 58, 192, 88, 'orange');
  pen.frame(24, 58, 192, 88, 'black');
  for (const y of [70, 88, 117, 134]) pen.rect(30, y, 180, 1, 'brown');
};
interface Cut { half: (u: number) => number; skin: Ink; flesh: Ink; light?: Ink; edge?: Ink; more?: (pen: Pen) => void; /** By how many cuts there are to be */ columns?: (u: number, cuts: number) => Ink }
const round = (most: number, sharp = 2) => (u: number) => most * (1 - Math.abs(u * 2 - 1) ** sharp) ** (1 / sharp);
const CUTS: Record<string, Cut> = {
  tomato: { half: round(35, 2.6), skin: 'red', flesh: 'pink', light: 'white', more: pen => pen.sprite(['g..g..g', '.ggggg.', 'ggggggg', '.g.g.g.'], 37, 99, { g: 'green' }) },
  onion: { half: round(33, 2.2), skin: 'purple', flesh: 'white', light: 'pink' },
  potato: { half: round(27, 3), skin: 'yellow', flesh: 'white', light: 'white' },
  sandwich: { half: u => (u < 0.02 || u > 0.98 ? 30 : 32), skin: 'yellow', flesh: 'white', light: 'white', edge: 'brown' },
  chicken: { half: u => 18 + 12 * Math.sin(u * 2.6 + 0.4), skin: 'pink', flesh: 'white', light: 'white' },
  carrot: { half: u => (u < 0.03 ? 13 : 21 - u * 12), skin: 'orange', flesh: 'yellow', light: 'yellow', columns: u => (Math.round(u * 60) % 9 === 0 ? 'red' : 'orange'), more: pen => { for (const [dx, dy] of [[0, -9], [-4, -3], [-5, 4], [0, 9]]) for (const d of [0, 1, 2]) line(pen, 42, 100 + d, 32 + dx, 100 + dy + d, d === 1 ? 'lime' : 'green'); } },
  spam: { half: () => 27, skin: 'pink', flesh: 'red', light: 'white' },
  scallion: { half: u => (u < 0.1 ? 11 : 8), skin: 'green', flesh: 'lime', light: 'lime', columns: u => (u < 0.22 ? 'white' : u < 0.4 ? 'lime' : 'green') },
  sushi: { half: () => 22, skin: 'black', flesh: 'white', light: 'slate' },
  steak: { half: u => 24 + 6 * Math.sin(u * 5), skin: 'brown', flesh: 'pink', light: 'orange' },
  apple: { half: round(35, 2.4), skin: 'white', flesh: 'yellow', light: 'yellow' },
  chocolate: { half: () => 29, skin: 'brown', flesh: 'black', light: 'orange' },
  // A bone in the middle of each
  ribs: { half: u => 27 + 3 * Math.sin(u * 4), skin: 'red', flesh: 'pink', light: 'orange', columns: (u, cuts) => { const at = (u * (cuts + 1)) % 1; return at > 0.4 && at < 0.6 ? 'white' : at > 0.32 && at < 0.68 ? 'brown' : 'red'; } }
};
const FOOD_Y = 102;
export const fleshOf = (of: string) => CUTS[of].flesh;
/** `got`: where each cut fell, so far; undefined for one that was missed */
export const chopped = (pen: Pen, of: string, marks: readonly number[], got: readonly (number | undefined)[]) => {
  const { half, skin, flesh, light, edge = 'black', more, columns } = CUTS[of], { from, to } = CHOPPED, cuts = got.flatMap(x => (x === undefined ? [] : [Math.round(x)]));
  more?.(pen);
  for (let x = from; x < to; x++) {
    const h = Math.round(half((x - from + 0.5) / (to - from))), near = cuts.find(c => x >= c - 1 && x < c + 5);
    // Cut right through: the board shows, and then the inside
    if (!h || (near !== undefined && x < near + 2)) continue;
    pen.rect(x, FOOD_Y - h - 1, 1, h * 2 + 2, edge);
    if (x === from || x === to - 1) continue;
    pen.rect(x, FOOD_Y - h, 1, h * 2, near !== undefined ? flesh : columns?.((x - from) / (to - from), marks.length) ?? skin);
    if (light && near === undefined && h > 9) pen.rect(x, FOOD_Y - Math.round(h * 0.6), 1, 2, light);
  }
  marks.slice(got.length).forEach((x, i) => {
    for (let y = 66; y < 138; y += 6) {
      pen.rect(Math.round(x) - 1, y, 2, 3, i ? 'mist' : 'white');
      pen.rect(Math.round(x) + 1, y, 1, 3, 'black');
    }
  });
};
/** Seen from above, its edge at x */
export const knife = (pen: Pen, x: number, y: number, level: number) => {
  const { face, light, trim, grip } = METAL[level], X = Math.round(x), top = Math.round(y) - 40;
  pen.rect(X - 1, top + 2, 8, 46, 'black');
  pen.rect(X, top - 2, 5, 4, 'black');
  pen.rect(X, top + 3, 6, 44, face);
  pen.rect(X, top + 1, 4, 3, face);
  pen.rect(X, top + 3, 2, 44, light);
  // Nicked and spotted, until it is a better one
  if (!level) for (const [dx, dy] of [[4, 9], [3, 22], [4, 36]]) pen.rect(X + dx, top + dy, 2, 2, 'brown');
  pen.rect(X - 2, top + 48, 10, 3, trim === 'brown' ? 'slate' : trim);
  pen.rect(X - 1, top + 51, 8, 24, 'black');
  pen.rect(X, top + 51, 6, 23, grip);
  for (const dy of [56, 66]) pen.rect(X + 2, top + dy, 2, 2, level > 1 ? 'yellow' : 'silver');
};

// ---- Bowls, eggs and stirring
export const bowl = (pen: Pen, x: number, y: number, r: number, level: number, inside: Ink) => {
  const { face, light, trim } = METAL[level];
  edged(pen, x, y, r + 7, r * 0.82 + 7, face);
  oval(pen, x, y, r + 5, r * 0.82 + 5, light);
  oval(pen, x, y, r + 3, r * 0.82 + 3, level > 1 ? trim : face);
  edged(pen, x, y, r + 1, r * 0.82 + 1, inside, 'slate');
  // A chip out of the rim, and a crack
  if (!level) {
    pen.rect(x + r + 1, y - 8, 6, 4, 'black');
    line(pen, x - r - 5, y + 2, x - r + 2, y + 9, 'black');
  }
};
export const egg = (pen: Pen, x: number, y: number) => {
  edged(pen, x, y, 10, 12, 'white');
  oval(pen, x - 3, y - 4, 2, 3, 'mist');
};
export const shells = (pen: Pen, x: number, y: number) => {
  const half = (dx: number, rows: readonly string[]) => scaled(pen, x + dx, y - 18, 2).sprite(rows, 0, 0, { k: 'black', w: 'white', m: 'mist' });
  half(-25, ['..kkkk...', '.kwwwwk..', 'kwmwwwwk.', 'kwwwwwwk.', 'kwwkwwkwk', '.kk.kk.k.']);
  half(7, ['...kkkk..', '..kwwwwk.', '.kwmwwwwk', '.kwwwwwwk', 'kwkwwkwwk', '.k.kk.kk.']);
  pen.rect(x - 2, y - 6, 4, 22, 'yellow');
};
export const yolk = (pen: Pen, x: number, y: number, bits: boolean) => {
  oval(pen, x, y, 12, 9, 'white');
  oval(pen, x, y, 6, 5, 'orange');
  oval(pen, x, y - 1, 5, 4, 'yellow');
  if (bits) for (const [dx, dy] of [[-8, -3], [7, 4], [2, -7]]) pen.rect(x + dx, y + dy, 3, 2, 'silver');
};
const spoon = (pen: Pen, x: number, y: number, level: number) => {
  const { face, light, grip } = METAL[level];
  for (const d of [-1, 0, 1, 2]) line(pen, x + d, y, x + 26 + d, y - 34, d === -1 || d === 2 ? 'black' : grip);
  edged(pen, x, y, 6, 7, face);
  oval(pen, x - 1, y - 1, 2, 4, light);
};
const MIXED: Record<string, { in: 'bowl' | 'pan'; from: Ink; to: Ink; bits: readonly Ink[] }> = {
  batter: { in: 'bowl', from: 'white', to: 'yellow', bits: ['yellow', 'orange', 'white'] },
  cornmeal: { in: 'bowl', from: 'mist', to: 'yellow', bits: ['white', 'orange', 'yellow'] },
  cheese: { in: 'bowl', from: 'mist', to: 'white', bits: ['yellow', 'mist', 'white'] },
  dough: { in: 'bowl', from: 'mist', to: 'orange', bits: ['orange', 'brown', 'white'] },
  sauce: { in: 'pan', from: 'orange', to: 'red', bits: ['red', 'green', 'orange'] },
  mince: { in: 'pan', from: 'pink', to: 'brown', bits: ['brown', 'pink', 'white'] },
  herbs: { in: 'pan', from: 'orange', to: 'yellow', bits: ['green', 'yellow', 'white'] },
  eggs: { in: 'pan', from: 'orange', to: 'yellow', bits: ['white', 'yellow', 'orange'] },
  melt: { in: 'pan', from: 'white', to: 'orange', bits: ['yellow', 'orange', 'white'] }
};
export const stirred = (pen: Pen, of: string, x: number, y: number, angle: number, part: number, level: number, things: number) => {
  if (of === 'meatball') {
    board(pen);
    const at = Math.min(things - 1, Math.floor(part * things)), mine = part * things - at;
    for (let i = 0; i < at; i++) {
      edged(pen, 50, 74 + i * 26, 12, 11, 'brown');
      oval(pen, 46, 70 + i * 26, 3, 2, 'orange');
    }
    // Rounder the longer it is rolled
    const squash = (1 - mine) * 9;
    edged(pen, x + Math.cos(angle) * 5, y + Math.sin(angle) * 4, 22 + squash * Math.abs(Math.cos(angle / 2)), 20 + squash * Math.abs(Math.sin(angle / 2)), 'brown');
    for (let i = 0; i < 5; i++) pen.rect(Math.round(x + Math.cos(angle + i * 1.3) * (6 + i * 2.4)), Math.round(y + Math.sin(angle + i * 1.3) * (6 + i * 2)), 3, 2, i % 2 ? 'red' : 'orange');
    return;
  }
  const { in: vessel, from, to, bits } = MIXED[of], ink = part < 0.5 ? from : to, squat = 0.82;
  if (vessel === 'bowl') bowl(pen, x, y, 50, level, ink);
  else {
    pan(pen, x, y, level);
    oval(pen, x, y, 52, 38, ink);
  }
  if (of === 'herbs') {
    edged(pen, x, y, 26, 17, 'brown');
    oval(pen, x - 4, y - 4, 16, 8, 'orange');
  }
  const wide = 1.25;
  // Streaks that go round with it, and fewer lumps the longer it goes on
  for (let i = 0; i < 26; i++) {
    const r = (9 + (i % 9) * 3.6) * wide, a = angle * (1.15 - r / 90) + i * 0.72;
    if (of !== 'mince' && of !== 'herbs' && i % 3 === 0 && i / 26 < part) continue;
    pen.rect(Math.round(x + Math.cos(a) * r) - 1, Math.round(y + Math.sin(a) * r * squat) - 1, i % 3 ? 4 : 5, 2, i % 2 ? (ink === from ? to : from) : bits[i % bits.length]);
  }
  spoon(pen, Math.round(x + Math.cos(angle) * 24 * wide), Math.round(y + Math.sin(angle) * 19 * wide), level);
};
export const splash = (pen: Pen, x: number, y: number, left: number) => {
  for (let i = 0; i < 9; i++) disc(pen, x + Math.cos(i * 0.7) * (58 + (0.7 - left) * 60), y + Math.sin(i * 0.7) * (46 + (0.7 - left) * 40), 2.5, i % 2 ? 'yellow' : 'white');
};

// ---- The pan, and what is in it
export const pan = (pen: Pen, x: number, y: number, level: number) => {
  const { face, light, trim, grip } = METAL[level];
  // Its handle, off to the right
  pen.rect(x + 76, y - 7, 44, 14, 'black');
  pen.rect(x + 78, y - 5, 42, 10, grip);
  if (level) pen.rect(x + 80, y - 4, 38, 2, level > 1 ? 'orange' : 'slate');
  edged(pen, x, y, 84, 56, face);
  oval(pen, x, y, 81, 53, level > 1 ? trim : light);
  oval(pen, x, y, 79, 51, 'slate');
  oval(pen, x, y, 76, 48, 'black');
  // Scratched, then clean, then shining
  if (!level) for (const [dx, dy] of [[-40, -20], [30, 22], [-10, 32], [44, -16], [-52, 14]]) line(pen, x + dx, y + dy, x + dx + 12, y + dy + 5, 'slate');
  else for (let i = 0; i < 12 * Math.min(2, level); i++) pen.rect(x - 58 + i * 2, y - 24 - Math.round(i * 0.7), 2, 2, 'slate');
};
/** Where each is, by how many there are */
export const PANNED: Record<number, [number, number][]> = { 1: [[120, 90]], 2: [[84, 90], [152, 90]], 3: [[78, 80], [162, 80], [120, 110]] };
export const panned = (pen: Pen, of: string, x: number, y: number, done: number, turning: number) => {
  // Seen edge on as it turns over
  const thin = turning < 1 ? 0.35 + 0.65 * Math.abs(Math.cos(turning * Math.PI)) : 1, X = Math.round(x);
  if (of === 'patty') {
    edged(pen, X, y, 21, 15 * thin, done < 0.3 ? 'red' : done < 1.05 ? 'brown' : 'black');
    if (done >= 0.3) for (const d of [-8, 0, 8]) pen.rect(X + d - 5, Math.round(y - 5 * thin), 2, Math.round(10 * thin), 'black');
  } else if (of === 'steak') {
    edged(pen, X - 6, y, 32, 19 * thin, done < 0.3 ? 'red' : done < 1.05 ? 'brown' : 'black');
    edged(pen, X + 22, y - 5 * thin, 16, 13 * thin, done < 0.3 ? 'red' : done < 1.05 ? 'brown' : 'black');
    oval(pen, X + 8, y - 1, 20, 11 * thin, done < 0.3 ? 'pink' : 'brown');
    if (done >= 0.3) for (const d of [-22, -10, 2, 14]) line(pen, X + d, y + 9 * thin, X + d + 9, y - 9 * thin, 'black');
    else pen.rect(X - 14, Math.round(y - 2), 18, 2, 'white');
  } else if (of === 'bacon') {
    // It shrinks and curls as it goes
    for (let i = 0; i < 44; i++) {
      const wave = Math.round(Math.sin(i / 4 + X) * (1 + Math.min(1, done) * 3)), h = Math.max(4, Math.round(15 * thin));
      pen.rect(X - 22 + i, Math.round(y) - (h >> 1) + wave - 1, 1, h + 2, 'brown');
      pen.rect(X - 22 + i, Math.round(y) - (h >> 1) + wave, 1, h, done < 0.3 ? 'pink' : done < 0.86 ? 'red' : 'black');
      pen.rect(X - 22 + i, Math.round(y) + wave - 1, 1, Math.max(1, Math.round(4 * thin)), done < 0.52 ? 'white' : 'orange');
    }
  } else if (of === 'spam') {
    slab(pen, X, y - 12 * thin, 38, Math.max(4, Math.round(24 * thin)), done < 0.3 ? 'pink' : toast(done, 'pink'));
    pen.rect(X - 14, Math.round(y - 7 * thin), 24, 2, done < 0.3 ? 'white' : 'pink');
  } else if (of === 'sandwich') {
    slab(pen, X, y - 25 * thin, 58, Math.max(6, Math.round(48 * thin)), toast(done, 'white'), 'brown');
    if (done >= 0.3) for (const d of [-14, 0, 14]) pen.rect(X - 20, Math.round(y + d * thin), 40, 2, 'brown');
    pen.rect(X - 27, Math.round(y + 22 * thin), 54, 3, 'yellow');
  } else if (of === 'donut') {
    edged(pen, X, y, 20, 16 * thin, toast(done, 'white'), 'brown');
    if (thin > 0.6) edged(pen, X, y, 7, 5 * thin, 'black', 'brown');
  } else {
    edged(pen, X, y, 22, 17 * thin, toast(done, 'yellow'), 'brown');
    oval(pen, X - 5, y - 4 * thin, 9, 5 * thin, done < 0.3 ? 'white' : done < 0.86 ? 'yellow' : 'orange');
  }
};
export const smoke = (pen: Pen, x: number, y: number, time: number) => {
  for (let i = 0; i < 3; i++) disc(pen, x + Math.sin(time + i * 2) * 5, y - i * 8 - ((time * 4) % 8), 3 + i, i % 2 ? 'silver' : 'slate');
};

// ---- Held, and let go of
export const heldAt = (of: string, i: number, many: number) => 120 + (of === 'broth' ? 0 : (i - (many - 1) / 2) * 66);
export const held = (pen: Pen, of: string, full: readonly number[], goals: readonly number[], right: number, at: number, going: boolean, level: number, dips: readonly number[], time: number) => {
  const { face, light, trim, grip } = METAL[level], many = full.length, X = (i: number) => Math.round(heldAt(of, i, many));
  if (of === 'batter') {
    pen.box(14, 52, 212, 92, face);
    pen.frame(14, 52, 212, 92, 'black');
    pen.box(20, 58, 200, 80, 'black', true);
    if (level) pen.rect(20, 56, 200, 2, level > 1 ? trim : light);
    else for (const x of [40, 98, 170]) line(pen, x, 128, x + 14, 134, 'slate');
    full.forEach((f, i) => {
      if (f > 0) edged(pen, X(i), 98, 6 + 30 * f, 6 + 28 * f, 'yellow', 'orange');
      if (i >= at) for (const r of [-right, right]) ring(pen, X(i), 98, 6 + 29 * (goals[i] + r), i === at ? 'lime' : 'slate');
    });
    if (at < many) {
      const x = X(at);
      if (going) pen.rect(x - 2, 58, 4, 40, 'yellow');
      for (const d of [0, 1, 2]) line(pen, x + 8 + d, 48, x + 36 + d, 28, grip);
      edged(pen, x, 48, 13, 9, face);
      oval(pen, x, 46, 10, 5, 'yellow');
    }
    return;
  }
  if (of === 'broth') {
    const top = 72, deep = 66, wide = (y: number) => 34 + 26 * Math.sqrt(1 - ((y - top) / deep) ** 2);
    for (let y = top; y < top + deep; y++) {
      const w = Math.round(wide(y)), wet = y >= top + deep * (1 - full[0]);
      pen.rect(120 - w - 3, y, (w + 3) * 2, 1, 'black');
      pen.rect(120 - w - 2, y, (w + 2) * 2, 1, 'red');
      pen.rect(120 - w, y, w * 2, 1, wet ? 'orange' : 'mist');
      if (y > top + 30 && (y + (y >> 2)) % 5 < 2) pen.rect(120 - w + 6, y, w * 2 - 12, 1, 'yellow');
    }
    const goal = Math.round(top + deep * (1 - goals[0])), near = Math.round(deep * right);
    pen.rect(62, goal - near, 116, 1, 'lime');
    pen.rect(62, goal + near, 116, 1, 'lime');
    pen.sprite(['xx..', 'xxxx', 'xx..'], 54, goal - 1, { x: 'lime' });
    pen.rect(96, 138, 48, 6, 'black');
    // The pot it comes from
    if (going) pen.rect(124, 46, 5, Math.max(4, Math.round(top + deep * (1 - full[0]) - 46)), 'orange');
    slab(pen, 158, 28, 54, 22, face);
    pen.rect(134, 30, 48, 3, light);
    pen.rect(126, 40, 10, 5, 'black');
    pen.rect(184, 34, 24, 6, grip);
    return;
  }
  if (of === 'marshmallow') {
    // Over a little fire, on a stick
    slab(pen, 120, 112, 170, 14, 'slate');
    pen.rect(40, 114, 160, 4, 'black');
    for (let i = 0; i < 19; i++) {
      const h = 10 + ((i * 7 + Math.floor(time * 13)) % 9);
      pen.rect(44 + i * 8, 116 - h, 5, h, 'orange');
      pen.rect(45 + i * 8, 116 - Math.round(h * 0.6), 3, Math.round(h * 0.6), 'yellow');
    }
    full.forEach((f, i) => {
      const x = X(i), y = (i < at ? 44 : 56) + Math.round(dips[i] * (i < at ? 34 : 24));
      for (const d of [0, 1, 2]) line(pen, x + d, y + 6, x + 46 + d, y - 26, d === 1 ? grip : 'black');
      slab(pen, x, y - 6, 28, 24, f < 0.35 ? 'white' : f < 0.55 ? 'yellow' : f < 0.92 ? 'orange' : 'black', 'brown');
      pen.rect(x - 10, y - 3, 4, 14, f < 0.92 ? 'white' : 'slate');
      if (i >= at) gauge(pen, x - 26, 136, 52, f, goals[i] - right, goals[i] + right);
    });
    return;
  }
  if (of === 'panini' || of === 'waffle') {
    full.forEach((f, i) => {
      const x = X(i), down = going && i === at, lid = (i < at ? 50 : 56) + Math.round(dips[i] * (i < at ? 24 : 18));
      slab(pen, x, 106, 60, 16, face);
      pen.rect(x - 28, 107, 56, 2, light);
      slab(pen, x, 88, 46, 18, toast(f, 'white'), 'brown');
      if (of === 'waffle') for (const d of [-16, -8, 0, 8, 16]) pen.rect(x + d - 1, 90, 2, 14, f < 0.52 ? 'orange' : 'brown');
      else {
        pen.rect(x - 22, 96, 44, 2, 'lime');
        pen.rect(x - 22, 98, 44, 2, 'red');
      }
      if (f > 0.4) for (const d of [-14, -4, 6, 16]) pen.rect(x + d, 89, 2, 6, 'brown');
      slab(pen, x, lid, 60, 14, face);
      pen.rect(x - 28, lid + 1, 56, 2, level > 1 ? trim : light);
      pen.rect(x - 8, lid - 6, 16, 6, 'black');
      pen.rect(x - 7, lid - 5, 14, 4, grip);
      if (down) for (const d of [-26, 26]) for (let j = 0; j < 4; j++) pen.rect(Math.round(x + d + Math.sin(time * 6 + j * 2) * 3), Math.round(74 - ((time * 26 + j * 6) % 24)), 2, 2, 'white');
      if (i >= at) gauge(pen, x - 26, 128, 52, f, goals[i] - right, goals[i] + right);
    });
    return;
  }
  // A basket in hot oil
  slab(pen, 120, 74, 196, 48, face);
  pen.rect(24, 76, 192, 3, level > 1 ? trim : light);
  pen.rect(28, 82, 184, 36, 'orange');
  for (let i = 0; i < 18; i++) pen.rect(32 + ((i * 47) % 176), 84 + ((i * 13 + Math.round(time * 5)) % 30), 3, 2, 'yellow');
  full.forEach((f, i) => {
    const x = X(i), down = dips[i] > 0.6, y = (i < at ? 52 : 60) + Math.round(dips[i] * (i < at ? 34 : 26));
    pen.rect(x + 22, y + 2, 26, 4, 'black');
    pen.rect(x + 24, y + 3, 24, 2, grip);
    slab(pen, x, y, 46, 26, 'mist');
    // On their sticks, which stay up out of it
    if (of === 'corndogs') for (const dx of [-12, 0, 12]) { pen.rect(x + dx - 2, y - 15, 4, 16, 'brown'); pen.rect(x + dx - 1, y - 14, 2, 15, 'yellow'); slab(pen, x + dx, y - 1, 11, 25, toast(f, 'yellow'), 'brown'); pen.rect(x + dx - 3, y + 2, 2, 14, f < 0.86 ? 'white' : 'orange'); }
    for (let j = 0; j < 9 && of !== 'corndogs'; j++) {
      if (of !== 'fries' && j > 7) continue;
      if (of === 'fries') pen.rect(x - 18 + j * 4, y - 7 + ((j * 5) % 7), 3, 20, toast(f, 'white'));
      else edged(pen, x - 14 + (j % 4) * 9, y + 4 + (j >> 2) * 7, 6, 5, toast(f, 'pink'), 'brown');
    }
    for (let j = 0; j < 8; j++) pen.rect(x - 21 + j * 6, y + 5, 1, 19, 'slate');
    for (const dy of [10, 17]) pen.rect(x - 22, y + dy, 44, 1, 'slate');
    if (down) {
      pen.rect(x - 23, y + 18, 46, 9, 'orange');
      for (let j = 0; j < 12; j++) disc(pen, x - 28 + ((j * 23) % 57), 114 - ((time * (22 + j) + j * 7) % 30), 1.5 + (j % 3) * 0.6, j % 3 ? 'yellow' : 'white');
    }
    if (i >= at) gauge(pen, x - 26, 132, 52, f, goals[i] - right, goals[i] + right);
  });
};

// ---- Oven and stove
const BAKED: Record<string, (pen: Pen, x: number, y: number, done: number) => void> = {
  pizza: (pen, x, y, d) => {
    oval(pen, x, y, 34, 9 + d * 2, toast(d, 'white'));
    oval(pen, x, y - 1, 29, 7, d < 0.9 ? 'yellow' : 'brown');
    for (const [dx, dy] of [[-16, -1], [-4, 2], [8, -3], [18, 1]]) oval(pen, x + dx, y + dy, 4, 2, 'red');
  },
  cookies: (pen, x, y, d) => {
    for (const dx of [-24, 0, 24]) {
      oval(pen, x + dx, y + 3, 7 + d * 4, 5, toast(d, 'white'));
      for (const [ex, ey] of [[-5, 2], [0, 0], [3, 4], [-1, 5]]) pen.rect(x + dx + ex, y + ey, 2, 2, 'black');
    }
  },
  cupcakes: (pen, x, y, d) => {
    for (const dx of [-22, 0, 22]) {
      oval(pen, x + dx, y - 2 - d * 4, 9, 4 + d * 4, toast(d, 'yellow'));
      pen.rect(x + dx - 7, y - 1, 14, 10, 'pink');
      for (const e of [-4, 0, 4]) pen.rect(x + dx + e, y - 1, 1, 10, 'white');
    }
  },
  cake: (pen, x, y, d) => {
    const up = Math.round(d * 14);
    oval(pen, x, y - up, 28, 6, toast(d, 'yellow'));
    pen.rect(x - 28, y - up, 56, 4 + up, toast(d, 'yellow'));
    pen.rect(x - 30, y + 3, 60, 9, 'slate');
  },
  mac: (pen, x, y, d) => {
    pen.rect(x - 32, y - 2, 64, 13, 'blue');
    pen.rect(x - 32, y - 2, 64, 2, 'white');
    oval(pen, x, y - 2 - d * 2, 30, 5 + d * 2, toast(d, 'yellow'));
    for (let i = 0; i < 12; i++) pen.rect(x - 26 + ((i * 17) % 50), Math.round(y - 5 - d * 2 + ((i * 5) % 7)), 4, 2, i % 3 ? 'yellow' : 'white');
  },
  ribs: (pen, x, y, d) => {
    for (let i = 0; i < 7; i++) {
      pen.rect(x - 33 + i * 9, y - 9, 3, 6, 'white');
      pen.rect(x - 36 + i * 9, y - 5, 9, 13, 'black');
      pen.rect(x - 35 + i * 9, y - 5, 8, 12, d < 0.4 ? 'pink' : d < 0.6 ? 'red' : d < 1.05 ? 'brown' : 'black');
      pen.rect(x - 34 + i * 9, y - 3, 1, 7, d < 0.6 ? 'white' : 'orange');
    }
  },
  // They puff up as they go
  croissants: (pen, x, y, d) => { for (const dx of [-24, 0, 24]) croissant(pen, LINES.crescent[1], x + dx, y - 2 - d * 2, toast(d, 'white'), d < 0.4 ? 'silver' : d < 0.95 ? 'brown' : 'black', 'yellow', { by: 0.36 + d * 0.12 }); },
  pretzels: (pen, x, y, d) => { for (const dx of [-20, 20]) { pretzel(pen, x + dx, y - 1, d < 0.45 ? 'white' : d < 0.68 ? 'yellow' : d < 1.05 ? 'orange' : 'slate', 'black', { by: 0.26 }); for (const [ex, ey] of [[-10, -6], [8, -7], [-3, 8], [5, 7]]) pen.rect(x + dx + ex, y + ey, 1, 1, 'white'); } },
  cheesecake: (pen, x, y, d) => {
    const up = Math.round(d * 5);
    oval(pen, x, y - up, 31, 7, d < 0.86 ? 'white' : toast(d, 'white'));
    pen.rect(x - 31, y - up, 62, 7 + up, d < 0.5 ? 'white' : d < 0.95 ? 'yellow' : 'brown');
    for (const [rx, ry] of [[22, 4], [12, 2]]) for (let i = 0; i < 26; i++) pen.rect(Math.round(x + Math.cos(i / 4.1) * rx), Math.round(y - up + Math.sin(i / 4.1) * ry), 2, 1, 'red');
    pen.rect(x - 32, y + 5, 64, 6, 'orange');
    pen.rect(x - 33, y + 9, 66, 3, 'slate');
  },
  pie: (pen, x, y, d) => {
    oval(pen, x, y - d * 3, 32, 9 + d * 2, toast(d, 'white'));
    for (const dx of [-18, -6, 6, 18]) line(pen, x + dx - 4, y - 8, x + dx + 4, y + 4, 'red');
    pen.rect(x - 28, y + 5, 56, 6, 'silver');
  }
};
/** `into`: from 0, in the hands, to 1, shut in. `after` it is done it goes back the other way */
export const oven = (pen: Pen, of: string, at: number, from: number, wide: number, into: number, level: number) => {
  // The door is down while the tray goes by
  const open = Math.max(0, Math.min(1, into / 0.2, (1 - into) / 0.2)), out = 1 - Math.max(0, Math.min(1, (into - 0.2) / 0.6)), done = Math.min(1.1, (at / (from + wide / 2)) * 0.7);
  const { face, light, trim, grip } = METAL[level];
  slab(pen, 82, 32, 132, 120, level === 1 ? 'mist' : level ? 'white' : 'silver');
  pen.rect(18, 34, 128, 14, face);
  for (const x of [28, 44, 60]) edged(pen, x, 41, 5, 5, light);
  if (level > 1) pen.rect(18, 48, 128, 2, trim);
  if (!level) for (const [x, y, w] of [[22, 138, 9], [126, 58, 12], [30, 54, 7]]) pen.rect(x, y, w, 3, 'brown');
  pen.box(30, 70, 104, 62, 'black', true);
  pen.rect(34, 74, 96, 54, at > 0.02 ? 'brown' : 'black');
  pen.rect(34, 76, 96, 3, 'orange');
  pen.rect(34, 124, 96, 2, 'orange');
  pen.rect(34, 112, 96, 1, 'silver');
  if (!out) BAKED[of](pen, 82, 100, done);
  // Its door, hinged along the bottom, and the handle on it
  if (!open) {
    pen.rect(28, 58, 108, 6, 'black');
    pen.rect(30, 59, 104, 3, grip);
  } else {
    const fall = Math.round(open * 24);
    for (let i = 0; i < fall; i++) pen.rect(28 - (i >> 2), 132 + i, 108 + (i >> 2) * 2, 1, i < 2 || i === fall - 1 ? 'black' : i > fall - 6 ? grip : i % 8 < 2 ? 'slate' : 'brown');
  }
  if (out) {
    // Nearer, so bigger and lower, and held in a pair of mitts
    const by = 1 + out * 0.3, y = 100 + out * 26, near = scaled(pen, 82, Math.round(y), by);
    BAKED[of](near, 0, 0, done);
    near.rect(-40, 8, 80, 4, 'black');
    near.rect(-39, 9, 78, 2, light);
    for (const s of [-1, 1]) {
      const x = 82 + s * Math.round(42 * by), Y = Math.round(y + 6 * by);
      line(pen, x + s * 5, Y + 6, x + s * 26, Y + 60, 'black');
      for (let i = 0; i < 40; i++) pen.rect(x + Math.round(s * (4 + i * 0.4)) - 5, Y + 5 + i, 11, 1, i < 5 ? 'white' : 'pink');
      disc(pen, x, Y, 9, 'black');
      disc(pen, x, Y, 8, 'red');
      disc(pen, x - s * 7, Y - 3, 3.5, 'red');
      pen.rect(x - 3, Y - 3, 6, 2, 'yellow');
    }
  }
  // Its clock: the green is when it is done
  const x = 194, y = 92, spoke = (turn: number, r: number): [number, number] => [x + Math.sin(turn * Math.PI * 2) * r, y - Math.cos(turn * Math.PI * 2) * r];
  edged(pen, x, y, 38, 38, level > 1 ? 'yellow' : face);
  oval(pen, x, y, 33, 33, 'white');
  for (let t = from; t <= from + wide; t += 0.004) for (let r = 12; r < 32; r += 1.5) pen.rect(Math.round(spoke(t, r)[0]), Math.round(spoke(t, r)[1]), 2, 2, 'lime');
  for (let i = 0; i < 12; i++) pen.rect(Math.round(spoke(i / 12, 30)[0]), Math.round(spoke(i / 12, 30)[1]), 2, 2, 'slate');
  for (const d of [0, 1]) line(pen, x + d, y, spoke(at, 28)[0] + d, spoke(at, 28)[1], 'red');
  disc(pen, x, y, 3, 'black');
};
export const pot = (pen: Pen, of: string, x: number, y: number, heat: number, most: number, time: number, level: number, lit: boolean) => {
  const { face, light, trim, grip } = METAL[level];
  // The flame under it
  const high = lit ? 16 : 6;
  for (let i = -4; i <= 4; i++) {
    const h = high + ((i * 7 + Math.floor(time * 12)) % 3);
    pen.rect(x + i * 8 - 2, y + 50 - h, 5, h, lit ? 'orange' : 'blue');
    pen.rect(x + i * 8 - 1, y + 50 - Math.round(h * 0.6), 3, Math.round(h * 0.6), lit ? 'yellow' : 'sky');
  }
  pen.rect(x - 52, y + 50, 104, 4, 'black');
  for (const s of [-1, 1]) {
    pen.rect(s < 0 ? x - 58 : x + 46, y - 14, 12, 8, 'black');
    pen.rect(s < 0 ? x - 56 : x + 46, y - 12, 10, 4, grip);
  }
  slab(pen, x, y - 26, 96, 58, face);
  pen.rect(x - 46, y - 18, 3, 46, light);
  pen.rect(x + 34, y - 18, 8, 46, level ? light : face);
  if (level > 1) pen.rect(x - 47, y - 8, 94, 3, trim);
  if (!level) for (const [dx, dy, w] of [[-30, 14, 10], [16, 2, 8], [-8, 24, 14]]) pen.rect(x + dx, y + dy, w, 2, 'brown');
  edged(pen, x, y - 27, 50, 9, 'sky');
  for (let i = 0; i < 14; i++) line(pen, x - 40 + i * 6, y - 27 + Math.sin(time * 3 + i) * (1 + heat * 3), x - 34 + i * 6, y - 25 + Math.cos(time * 4 + i) * (1 + heat * 3), of === 'pasta' || of === 'macaroni' ? 'yellow' : 'white');
  for (let i = 0; i < Math.round(heat * 14); i++) disc(pen, x - 40 + ((i * 29) % 80), y - 28 - ((time * (14 + i) + i * 5) % (4 + heat * 10)), 1.5 + (i % 3) * 0.8, 'white');
  if (of === 'pretzels') for (const [i, dx] of [-24, 2, 27].entries()) pretzel(pen, x + dx, y - 29 + Math.sin(time * 3 + i * 2) * (1 + heat * 2), 'yellow', 'brown', { by: 0.17 });
  if (heat > most) for (const d of [-44, 44]) oval(pen, x + d, y - 14 + ((time * 20) % 10), 5, 9, 'white');
};

// ---- Dough
/** Less than nothing is only the floured board */
export const dough = (pen: Pen, x: number, y: number, tall: number, wide: number) => {
  pen.box(20, 34, 200, 112, 'orange');
  pen.frame(20, 34, 200, 112, 'black');
  for (let i = 0; i < 22; i++) pen.rect(26 + ((i * 53) % 186), 40 + ((i * 31) % 98), 3, 1, 'white');
  if (tall < 0) return;
  edged(pen, x, y, 28 + wide * 40, 26 + tall * 22, 'white', 'brown');
  oval(pen, x - 6, y - 6, 16 + wide * 26, 12 + tall * 14, 'mist');
};
export const pin = (pen: Pen, x: number, y: number, upright: boolean, level: number) => {
  const { trim, grip } = METAL[level], body: Ink = (['brown', 'orange', 'white', 'sky'] as const)[level];
  const part = (from: number, long: number, thick: number, ink: Ink) => (upright
    ? pen.rect(Math.round(x - thick / 2), Math.round(y + from), thick, long, ink) : pen.rect(Math.round(x + from), Math.round(y - thick / 2), long, thick, ink));
  part(-74, 148, 8, 'black');
  part(-73, 146, 6, grip);
  part(-54, 108, 18, 'black');
  part(-53, 106, 16, body);
  part(-53, 106, 4, level ? 'white' : 'orange');
  if (level) for (const at of [-53, 49]) part(at, 4, 16, trim === 'black' ? 'silver' : trim);
};
const POINTS = ['.....xx.....', '....xxxx....', '...xxxxxx...', '..xxxxxxxx..', '.xxxxxxxxxx.', 'xxxxxxxxxxxx', '...xxxxxx...', '...xxxxxx...', '...xxxxxx...', '...xxxxxx...', '...xxxxxx...', '...xxxxxx...'];
const turned = (rows: readonly string[]) => [...rows[0]].map((_, i) => rows.map(row => row[i]).join(''));
const POINTING = { Up: POINTS, Down: [...POINTS].reverse(), Left: turned(POINTS), Right: turned(POINTS).map(row => [...row].reverse().join('')) };
export const arrows = (pen: Pen, way: 'down' | 'across') => {
  const at: ['Up' | 'Down' | 'Left' | 'Right', number, number][] = way === 'down' ? [['Up', 34, 60], ['Down', 34, 104]] : [['Left', 72, 40], ['Right', 156, 40]];
  for (const [is, x, y] of at) {
    pen.sprite(POINTING[is], x + 1, y + 1, { x: 'black' });
    pen.sprite(POINTING[is], x, y, { x: 'purple' });
  }
};
export const bigArrow = (pen: Pen, way: 'Up' | 'Down' | 'Left' | 'Right', x: number, y: number, left: number) => {
  const by = scaled(pen, x - 18, y - 18, 3);
  for (const [dx, dy] of [[-0.7, 0], [0.7, 0], [0, -0.7], [0, 0.7]]) by.sprite(POINTING[way], dx, dy, { x: 'black' });
  by.sprite(POINTING[way], 0, 0, { x: 'yellow' });
  bar(pen, x - 24, y + 28, 48, left);
};

// ---- Gone over, all of it
interface Covered {
  inside: (x: number, y: number) => boolean;
  under: (pen: Pen, x: number, y: number) => void;
  dot: (pen: Pen, x: number, y: number, size: number, mixed: number) => void;
  /** `part`: how much of it is done */
  over?: (pen: Pen, x: number, y: number, part: number) => void;
  /** It comes off, not on */
  off?: true;
  scatter?: true;
  tool: 'ladle' | 'peeler' | 'shaker' | 'spreader';
}
const inOval = (rx: number, ry: number) => (x: number, y: number) => (x / rx) ** 2 + (y / ry) ** 2 < 1;
const inBox = (w: number, h: number) => (x: number, y: number) => Math.abs(x) < w && Math.abs(y) < h;
const inAny = (spots: readonly (readonly [number, number])[], r: number) => (x: number, y: number) => spots.some(([sx, sy]) => Math.hypot(x - sx, y - sy) < r);
const flat = (ink: Ink, other: Ink = ink, some = 0.12): Covered['dot'] => (pen, x, y, size, mixed) => pen.rect(x, y, size, size, mixed < some ? other : ink);
/** A pinch here and there */
const pinch = (inks: readonly Ink[], big = 2, every = 0.4): Covered['dot'] => (pen, x, y, _size, mixed) => {
  if (mixed < every) pen.rect(x + Math.floor(mixed * 7) % 3, y + Math.floor(mixed * 13) % 3, big, big, inks[Math.floor((mixed / every) * inks.length)]);
};
const TRAY: readonly (readonly [number, number])[] = [[-50, -24], [0, -24], [50, -24], [-50, 22], [0, 22], [50, 22]];
const PIECES: readonly (readonly [number, number])[] = [[-52, -18], [-12, -26], [34, -20], [-34, 20], [8, 16], [52, 20]];
const SCOOPS: readonly (readonly [number, number])[] = [[-24, 4], [24, 4], [0, -28]];
export const tray = (pen: Pen, x: number, y: number) => {
  slab(pen, x, y - 54, 172, 104, 'silver');
  pen.frame(x - 82, y - 50, 164, 96, 'slate');
};
/** A rack of ribs from above, 140 by 72 */
const rack = (pen: Pen, x: number, y: number, ink: Ink, edge: Ink) => {
  board(pen);
  for (let i = 0; i < 7; i++) pen.rect(x - 62 + i * 19, y - 42, 6, 84, 'white');
  slab(pen, x, y - 34, 140, 68, ink, edge);
  for (let i = 0; i < 7; i++) pen.rect(x - 60 + i * 19, y - 30, 2, 60, edge);
};
/** Three scoops in a glass */
export const glass = (pen: Pen, x: number, y: number) => { oval(pen, x, y + 42, 46, 12, 'slate'); pen.rect(x - 46, y + 19, 92, 23, 'slate'); pen.rect(x - 44, y + 20, 88, 22, 'sky'); oval(pen, x, y + 42, 44, 10, 'sky'); pen.rect(x - 44, y + 20, 88, 3, 'white'); SCOOPS.forEach(([dx, dy], i) => edged(pen, x + dx, y + dy, 26, 25, (['pink', 'white', 'lime'] as const)[i], 'slate')); };
const TIERS = [{ w: 52, from: 15, to: 45 }, { w: 37, from: -11, to: 15 }, { w: 23, from: -35, to: -11 }];
export const COVERED: Record<string, Covered> = {
  pizza: { inside: inOval(46, 44), under: (pen, x, y) => { edged(pen, x, y, 54, 51, 'orange', 'brown'); oval(pen, x, y, 48, 45, 'white'); }, dot: flat('red', 'orange'), tool: 'ladle' },
  potato: { inside: inOval(64, 37), under: (pen, x, y) => { board(pen); edged(pen, x, y, 67, 40, 'yellow', 'brown'); oval(pen, x - 14, y - 10, 30, 12, 'white'); }, dot: flat('brown', 'black', 0.06), off: true, tool: 'peeler' },
  apple: { inside: inOval(47, 43), under: (pen, x, y) => { board(pen); pen.rect(x - 2, y - 56, 4, 16, 'brown'); pen.sprite(['..ggg', '.gggg', 'gggg.'], x + 3, y - 54, { g: 'green' }); edged(pen, x, y, 50, 46, 'white', 'yellow'); oval(pen, x - 12, y - 12, 18, 14, 'yellow'); }, dot: flat('red', 'orange', 0.1), off: true, tool: 'peeler' },
  salt: { inside: inBox(66, 34), under: (pen, x, y) => { tray(pen, x, y); for (let i = 0; i < 34; i++) { const fx = x - 66 + ((i * 37) % 124), fy = y - 34 + ((i * 23) % 60); pen.rect(fx, fy, i % 2 ? 22 : 5, i % 2 ? 5 : 20, 'brown'); pen.rect(fx, fy, i % 2 ? 21 : 4, i % 2 ? 4 : 19, i % 3 ? 'yellow' : 'orange'); } }, dot: pinch(['white'], 2, 0.5), scatter: true, tool: 'shaker' },
  butter: { inside: inBox(44, 38), under: (pen, x, y) => { slab(pen, x, y - 45, 102, 90, 'orange', 'brown'); slab(pen, x, y - 41, 94, 82, 'white', 'mist'); }, dot: flat('yellow', 'white', 0.08), tool: 'spreader' },
  chips: { inside: inAny(TRAY, 18), under: (pen, x, y) => { tray(pen, x, y); for (const [dx, dy] of TRAY) edged(pen, x + dx, y + dy, 20, 18, 'orange', 'brown'); }, dot: pinch(['black', 'brown'], 3, 0.3), scatter: true, tool: 'shaker' },
  crumbs: { inside: inAny(PIECES, 17), under: (pen, x, y) => { tray(pen, x, y); for (const [dx, dy] of PIECES) edged(pen, x + dx, y + dy, 19, 18, 'pink', 'red'); }, dot: flat('orange', 'yellow', 0.35), tool: 'shaker' },
  glaze: { inside: (x, y) => inOval(48, 44)(x, y) && !inOval(17, 15)(x, y), under: (pen, x, y) => { edged(pen, x, y, 54, 49, 'orange', 'brown'); edged(pen, x, y, 13, 11, 'brown', 'brown'); }, dot: (pen, x, y, size, mixed) => { pen.rect(x, y, size, size, 'pink'); if (mixed < 0.16) pen.rect(x + 1, y + 1, 3, 1, (['white', 'yellow', 'sky', 'purple'] as const)[Math.floor(mixed * 25)]); }, tool: 'spreader' },
  frosting: { inside: (x, y) => y < 6 && y > -46 && Math.abs(x) < 44 * Math.sqrt(1 - ((y - 6) / 54) ** 2), under: (pen, x, y) => { for (let i = 0; i < 44; i++) { const w = 40 - Math.round(i * 0.28); pen.rect(x - w, y + 6 + i, w * 2, 1, 'purple'); } for (let i = -4; i <= 4; i++) line(pen, x + i * 9, y + 6, x + i * 6.6, y + 49, 'pink'); oval(pen, x, y - 4, 44, 26, 'orange'); }, dot: (pen, x, y, size, mixed) => pen.rect(x, y, size, size, (y >> 3) % 3 === 0 ? 'white' : mixed < 0.05 ? 'red' : 'pink'), over: (pen, x, y, part) => { if (part < 0.8) return; oval(pen, x, y - 50, 6, 6, 'red'); pen.rect(x - 2, y - 53, 2, 2, 'white'); }, tool: 'spreader' },
  rice: { inside: inBox(66, 34), under: (pen, x, y) => { pen.box(x - 82, y - 50, 164, 100, 'lime'); for (let i = 0; i < 20; i++) pen.rect(x - 81, y - 47 + i * 5, 162, 1, 'green'); pen.rect(x - 70, y - 40, 140, 80, 'black'); }, dot: flat('white', 'mist', 0.3), tool: 'spreader' },
  cheddar: { inside: inBox(64, 34), under: (pen, x, y) => { slab(pen, x, y - 46, 156, 92, 'blue', 'black'); slab(pen, x, y - 40, 144, 80, 'orange', 'white'); for (let i = 0; i < 60; i++) { const mx = x - 66 + ((i * 47) % 124), my = y - 36 + ((i * 29) % 68); pen.rect(mx, my, 7, 3, 'yellow'); pen.rect(mx + 5, my + 1, 2, 4, 'yellow'); } }, dot: pinch(['orange', 'white', 'brown'], 3, 0.5), scatter: true, tool: 'shaker' },
  rub: { inside: inBox(66, 32), under: (pen, x, y) => rack(pen, x, y, 'pink', 'red'), dot: pinch(['brown', 'red', 'orange'], 3, 0.6), scatter: true, tool: 'shaker' },
  bbq: { inside: inBox(66, 32), under: (pen, x, y) => rack(pen, x, y, 'brown', 'black'), dot: flat('red', 'orange', 0.12), tool: 'spreader' },
  wash: { inside: isOnCroissant, under: (pen, x, y) => { slab(pen, x, y - 44, 212, 86, 'silver'); pen.frame(x - 102, y - 40, 204, 78, 'slate'); for (const dots of LINES.crescent) croissant(pen, dots, x, y, 'white', 'brown', 'mist'); }, dot: flat('yellow', 'orange', 0.14), over: (pen, x, y) => { for (const dots of LINES.crescent) for (let i = 9; i < dots.length - 6; i += 8) for (let d = -7; d < 7; d++) { const a = dots[i - 1], b = dots[i + 1]; if (isOnCroissant(dots[i].x - (b.y - a.y) * d / 4, dots[i].y + (b.x - a.x) * d / 4)) pen.rect(Math.round(x + dots[i].x - (b.y - a.y) * d / 4), Math.round(y + dots[i].y + (b.x - a.x) * d / 4), 1, 2, 'brown'); } }, tool: 'spreader' },
  coarse: { inside: isOnPretzel, under: (pen, x, y) => { tray(pen, x, y); pretzel(pen, x, y, 'orange', 'brown'); }, dot: pinch(['white', 'white', 'mist'], 3, 0.6), scatter: true, tool: 'shaker' },
  pepper: { inside: inOval(64, 36), under: (pen, x, y) => { board(pen); edged(pen, x, y, 68, 40, 'white', 'black'); oval(pen, x + 2, y + 1, 62, 35, 'red'); oval(pen, x - 8, y - 6, 34, 14, 'pink'); }, dot: pinch(['black', 'white', 'black'], 2, 0.4), scatter: true, tool: 'shaker' },
  cake: { inside: inBox(52, 34), under: (pen, x, y) => { oval(pen, x, y + 38, 68, 9, 'mist'); slab(pen, x, y - 36, 108, 72, 'orange', 'brown'); pen.rect(x - 52, y - 3, 104, 5, 'pink'); for (let i = 0; i < 24; i++) pen.rect(x - 48 + ((i * 41) % 96), y - 32 + ((i * 17) % 62), 3, 2, 'yellow'); }, dot: flat('pink', 'white', 0.07), tool: 'spreader' },
  tiers: { inside: (x, y) => TIERS.some(t => y >= t.from && y < t.to && Math.abs(x) < t.w - 1), under: (pen, x, y) => { oval(pen, x, y + 46, 68, 8, 'mist'); for (const t of TIERS) slab(pen, x, y + t.from, t.w * 2, t.to - t.from, 'orange', 'brown'); }, dot: flat('white', 'mist', 0.12), over: (pen, x, y, part) => { for (const t of TIERS) if (part > 0.8) for (let i = -t.w + 3; i < t.w - 2; i += 6) disc(pen, x + i, y + t.to - 1, 2, 'pink'); }, tool: 'spreader' }
};
export const spreader = (pen: Pen, tool: Covered['tool'], x: number, y: number, level: number) => {
  const { face, light, grip, trim } = METAL[level], X = Math.round(x), Y = Math.round(y);
  if (tool === 'shaker') {
    slab(pen, X + 6, Y - 30, 18, 24, level ? light : 'mist');
    pen.rect(X - 2, Y - 8, 16, 5, level > 1 ? trim : face);
    for (const d of [0, 5, 10]) pen.rect(X + d, Y - 2, 1, 2, 'white');
    return;
  }
  for (const d of [-1, 0, 1, 2]) line(pen, X + 6 + d, Y - 6, X + 30 + d, Y - 32, d === -1 || d === 2 ? 'black' : grip);
  if (tool === 'ladle') edged(pen, X, Y, 9, 7, face);
  else {
    slab(pen, X + 1, Y - 5, tool === 'peeler' ? 16 : 20 + level * 3, 9, face);
    pen.rect(X - 6, Y - 3, 13, 2, light);
  }
};

// ---- Put where each goes
interface Spot { x: number; y: number }
const spiral = (n: number, rx: number, ry: number, random: () => number): Spot[] => {
  const from = random() * 6;
  return Array.from({ length: n }, (_, i) => {
    // Every other one from the outside, so the next is never close by
    const j = (i * 3) % n, k = n % 3 ? j : i, r = Math.sqrt((k + 0.6) / n);
    return { x: Math.round(Math.cos(from + k * 2.4) * r * rx), y: Math.round(Math.sin(from + k * 2.4) * r * ry) };
  });
};
export const spotsFor = (of: string, n: number, random: () => number): Spot[] => {
  if (of === 'pizza') return spiral(n, 40, 38, random);
  if (of === 'ramen' || of === 'waffles' || of === 'omelette') return spiral(n, 40, 30, random);
  if (of === 'burrito') return spiral(n, 44, 18, random);
  if (of === 'cookies') return TRAY.slice(0, n).map(([x, y]) => ({ x, y }));
  if (of === 'donuts') return ([[-46, -18], [40, -22], [-4, 4], [-44, 26], [44, 24]] as const).slice(0, n).map(([x, y]) => ({ x, y }));
  if (of === 'tacos') return [[-58, 0], [0, 0], [58, 0], [-54, -4], [4, -4], [62, -4]].slice(0, n).map(([x, y]) => ({ x: x + Math.round((random() - 0.5) * 16), y }));
  if (of === 'sushi') return Array.from({ length: n }, (_, i) => ({ x: Math.round(-52 + (104 * ((i * 2) % n + (n % 2 ? 0 : i * 2 >= n ? 1 : 0))) / Math.max(1, n - 1)), y: 0 }));
  return ([[0, -46], [-28, -12], [26, -14], [-8, -24], [14, 6], [-20, 12]] as const).slice(0, n).map(([x, y]) => ({ x, y }));
};
const thing = (pen: Pen, of: string, i: number, x: number, y: number) => {
  const X = Math.round(x), Y = Math.round(y), kind = i % 3;
  if (of === 'pizza') {
    if (kind === 0) { edged(pen, X, Y, 8, 8, 'red', 'brown'); pen.rect(X - 3, Y - 2, 2, 2, 'orange'); pen.rect(X + 1, Y + 2, 2, 2, 'orange'); }
    else if (kind === 1) scaled(pen, X - 8, Y - 6, 1.7).sprite(['..kkkkk..', '.kwwwwwk.', 'kwwwwwwwk', 'kwwwwwwwk', '.kkkwkkk.', '...kwk...', '...kkk...'], 0, 0, { k: 'brown', w: 'white' });
    else scaled(pen, X - 8, Y - 5, 1.8).sprite(['..gg.....', '.ggggg...', 'gggglggg.', '.ggglllgg', '..ggggg..'], 0, 0, { g: 'green', l: 'lime' });
  } else if (of === 'tacos') {
    for (let j = 0; j < 7; j++) pen.rect(X - 10 + j * 3, Y - 18 + ((j * 5 + i * 3) % 6), 4, 4, kind === 0 ? 'brown' : kind === 1 ? 'lime' : j % 2 ? 'red' : 'yellow');
  } else if (of === 'cookies') { edged(pen, X, Y, 15, 13, 'orange', 'brown'); oval(pen, X - 4, Y - 4, 5, 3, 'yellow'); }
  else if (of === 'donuts') { edged(pen, X, Y, 17, 15, 'mist', 'brown'); edged(pen, X, Y, 6, 5, 'orange', 'brown'); }
  else if (of === 'ramen') {
    if (kind === 0) { edged(pen, X, Y, 10, 8, 'white', 'silver'); oval(pen, X, Y, 5, 4, 'orange'); }
    else if (kind === 1) { pen.rect(X - 8, Y - 7, 15, 13, 'black'); pen.rect(X - 6, Y - 5, 5, 2, 'green'); }
    else { edged(pen, X, Y, 11, 8, 'pink', 'brown'); oval(pen, X, Y, 6, 3, 'white'); }
  } else if (of === 'waffles') {
    if (kind === 0) { edged(pen, X, Y, 8, 8, 'red', 'brown'); pen.rect(X - 4, Y - 9, 8, 3, 'green'); for (const [dx, dy] of [[-3, -2], [2, 0], [-1, 3]]) pen.rect(X + dx, Y + dy, 1, 2, 'yellow'); }
    else if (kind === 1) { for (const [dx, dy] of [[-5, 1], [5, 0], [0, -4]]) { edged(pen, X + dx, Y + dy, 5, 5, 'blue', 'black'); pen.rect(X + dx - 1, Y + dy - 2, 2, 1, 'sky'); } }
    else { slab(pen, X, Y - 7, 15, 13, 'yellow', 'orange'); pen.rect(X - 5, Y - 5, 8, 2, 'white'); }
  } else if (of === 'omelette' || of === 'burrito') {
    if (kind === 0) { for (const [dx, dy] of [[-6, -3], [3, 1], [-3, 5]]) slab(pen, X + dx, Y + dy - 3, 9, 7, of === 'burrito' ? 'yellow' : 'pink', of === 'burrito' ? 'orange' : 'red'); }
    else if (kind === 1) for (const [dx, dy] of [[-7, 2], [0, -4], [6, 3], [-1, 5]]) pen.rect(X + dx, Y + dy, 5, 3, dx % 2 ? 'lime' : 'green');
    else for (const [dx, dy] of [[-8, -4], [0, 0], [-6, 4]]) { pen.rect(X + dx, Y + dy, 10, 3, of === 'burrito' ? 'red' : 'orange'); pen.rect(X + dx + 1, Y + dy, 6, 1, of === 'burrito' ? 'white' : 'yellow'); }
  } else if (of === 'sushi') { slab(pen, X, Y - 6, 24, 12, (['orange', 'green', 'pink'] as const)[kind], 'black'); pen.rect(X - 9, Y - 3, 18, 2, (['yellow', 'lime', 'white'] as const)[kind]); }
  else if (i === 0) { oval(pen, X, Y, 7, 7, 'red'); pen.rect(X - 3, Y - 3, 2, 2, 'white'); line(pen, X, Y - 6, X + 4, Y - 13, 'green'); }
  else if (kind === 1) { slab(pen, X, Y - 14, 8, 24, 'orange', 'brown'); pen.rect(X - 2, Y - 10, 4, 1, 'brown'); pen.rect(X - 2, Y - 4, 4, 1, 'brown'); }
  else for (let j = 0; j < 9; j++) pen.rect(X - 10 + (j % 3) * 7 + ((j * 3) % 4), Y - 7 + Math.floor(j / 3) * 6 + (j % 2) * 2, j % 2 ? 4 : 2, j % 2 ? 2 : 4, (['yellow', 'red', 'sky', 'white', 'purple', 'orange'] as const)[j % 6]);
};
const tortilla = (pen: Pen, x: number, y: number, rx: number, ry: number) => {
  board(pen);
  edged(pen, x, y, rx, ry, 'white', 'brown');
  for (let i = 0; i < 16; i++) oval(pen, x + Math.cos(i * 2.4) * i * (rx / 18), y + Math.sin(i * 2.4) * i * (ry / 18), 3, 2, i % 3 ? 'mist' : 'orange');
};
/** Syrup or fudge, along the line it was drawn (pastry.ts) */
export const drizzle = (pen: Pen, of: 'syrup' | 'fudge', x: number, y: number, to = 1) => rope(pen, LINES[of][0], x, y, part => 3 + Math.sin(part * 34) * 0.7, of === 'syrup' ? 'red' : 'brown', of === 'syrup' ? 'brown' : 'black', { to });
export const placed = (pen: Pen, of: string, x: number, y: number, put: readonly (Spot | undefined)[], drizzled = true) => {
  if (of === 'pizza') { edged(pen, x, y, 58, 55, 'orange', 'brown'); oval(pen, x, y, 51, 48, 'red'); oval(pen, x, y, 47, 44, 'yellow'); for (let i = 0; i < 12; i++) oval(pen, x + Math.cos(i * 2.4) * i * 3.4, y + Math.sin(i * 2.4) * i * 3.2, 5, 3, 'white'); }
  else if (of === 'tacos') { for (const dx of [-58, 0, 58]) { oval(pen, x + dx, y + 8, 27, 26, 'brown'); oval(pen, x + dx, y + 8, 25, 24, 'orange'); } }
  else if (of === 'cookies') tray(pen, x, y);
  else if (of === 'donuts') dough(pen, x, y, 1, 1);
  else if (of === 'ramen') { edged(pen, x, y, 64, 50, 'red'); oval(pen, x, y, 60, 46, 'white'); oval(pen, x, y, 56, 42, 'orange'); for (let i = 0; i < 16; i++) line(pen, x - 44 + i * 5, y + 8 + Math.sin(i) * 14, x - 30 + i * 4, y + 16 + Math.cos(i * 1.3) * 12, 'yellow'); }
  else if (of === 'waffles') { edged(pen, x, y, 66, 52, 'white', 'silver'); edged(pen, x, y, 56, 44, 'orange', 'brown'); for (let i = -3; i <= 3; i++) { const h = Math.round(42 * Math.sqrt(1 - ((i * 14) / 56) ** 2)), w = Math.round(54 * Math.sqrt(1 - ((i * 12) / 45) ** 2)); pen.rect(x + i * 14 - 1, y - h, 3, h * 2, 'brown'); pen.rect(x - w, y + i * 12 - 1, w * 2, 3, 'brown'); } if (drizzled) drizzle(pen, 'syrup', x, y); }
  else if (of === 'omelette') { edged(pen, x, y, 66, 52, 'white', 'silver'); edged(pen, x, y, 56, 43, 'yellow', 'orange'); for (let i = 0; i < 14; i++) oval(pen, x + Math.cos(i * 2.4) * i * 3.2, y + Math.sin(i * 2.4) * i * 2.4, 4, 2, i % 2 ? 'orange' : 'white'); }
  else if (of === 'burrito') tortilla(pen, x, y, 60, 50);
  else if (of === 'sushi') { COVERED.rice.under(pen, x, y); pen.rect(x - 68, y - 36, 136, 64, 'white'); for (let i = 0; i < 40; i++) pen.rect(x - 66 + ((i * 47) % 130), y - 34 + ((i * 19) % 60), 3, 1, 'mist'); }
  else { glass(pen, x, y); drizzle(pen, 'fudge', x, y); }
  put.forEach((at, i) => { if (at) thing(pen, of, i, x + at.x, y + at.y); });
  // The front of each shell is over what is in it
  if (of === 'tacos') for (const dx of [-58, 0, 58]) { for (let i = 0; i < 26; i++) { const w = Math.round(25 * Math.sqrt(1 - (i / 26) ** 2)); pen.rect(x + dx - w, y + 8 + i, w * 2, 1, i > 23 ? 'brown' : 'yellow'); } pen.rect(x + dx - 27, y + 7, 54, 1, 'brown'); }
};
/** Where the next one goes, and how long is left to put it there */
export const target = (pen: Pen, of: string, x: number, y: number, i: number, left: number) => {
  pen.box(199, 29, 36, 34, 'mist');
  thing(pen, of, i, 217, of === 'tacos' ? 61 : 46);
  const Y = of === 'tacos' ? y - 14 : y;
  for (const [r, ink] of [[11, 'black'], [10, 'white'], [9, 'purple'], [11 + left * 14, 'purple'], [12 + left * 14, 'white']] as const) ring(pen, x, Y, r, ink);
  pen.rect(x - 1, Y - 1, 3, 3, 'purple');
};

// ---- Piled up. Each is drawn with its middle at x and its top at y
interface Layer { h: number; draw: (pen: Pen, x: number, y: number) => void }
const layer = (w: number, h: number, ink: Ink, light?: Ink, edge: Ink = 'black'): Layer => ({ h, draw: (pen, x, y) => {
  slab(pen, x, y, w, h, ink, edge);
  if (light) pen.rect(Math.round(x - w / 2) + 4, Math.round(y) + 1, w - 14, 1, light);
} });
const LEAF: Layer = { h: 5, draw: (pen, x, y) => { for (let i = 0; i < 12; i++) disc(pen, x - 33 + i * 6, y + 3 + (i % 2), 3.5, i % 3 ? 'lime' : 'green'); } };
const SLICED: Layer = { h: 5, draw: (pen, x, y) => { for (const dx of [-17, 17]) slab(pen, x + dx, y, 32, 6, 'red', 'brown'); } };
const CHEESE: Layer = { h: 4, draw: (pen, x, y) => { const X = Math.round(x), Y = Math.round(y); pen.rect(X - 34, Y, 68, 4, 'yellow'); for (const [dx, w] of [[-26, 9], [2, 12], [22, 7]]) for (let i = 0; i < 4; i++) pen.rect(X + dx + i, Y + 4 + i, Math.max(1, w - i * 2), 1, 'yellow'); } };
const scoop = (ink: Ink, light: Ink): Layer => ({ h: 19, draw: (pen, x, y) => { edged(pen, x, y + 13, 19, 14, ink, 'slate'); oval(pen, x - 6, y + 7, 5, 3, light); for (let i = 0; i < 6; i++) disc(pen, x - 15 + i * 6, y + 22, 3, ink); } });
const tier = (w: number, h: number): Layer => ({ h, draw: (pen, x, y) => { slab(pen, x, y, w, h, 'white', 'silver'); for (let i = -w / 2 + 4; i < w / 2 - 2; i += 6) disc(pen, x + i, y + h - 2, 2, 'pink'); pen.rect(Math.round(x - w / 2) + 3, Math.round(y) + 4, w - 6, 1, 'mist'); } });
/** The two on top, 18 wide */
const couple = (pen: Pen, x: number, y: number) => pen.sprite([
  '..kkk....bbb..', '.kkkkk..bbbbb.', '.kpppk..bpppb.', '..ppp...bpppb.', '...p...wwwpwb.', '.kkwkk.wwwwww.', 'kkkwkkkpwwwww.', 'kkkrkkkpwwwww.', '.kkkkk.rwwwww.', '.kkkkk.wwwwwww', '.kk.kk.wwwwwww', '.kk.kk.wwwwwww'
], Math.round(x) - 7, Math.round(y), { k: 'black', b: 'brown', p: 'pink', w: 'white', r: 'red' });
export const STACKED: Record<string, readonly Layer[]> = {
  burger: [layer(68, 12, 'orange', 'yellow', 'brown'), layer(70, 10, 'brown', 'slate'), CHEESE, SLICED, LEAF, { h: 20, draw: (pen, x, y) => {
    for (let i = 0; i < 20; i++) {
      const w = Math.round(35 * Math.sqrt(1 - ((19 - i) / 20) ** 2 * 0.92));
      pen.rect(Math.round(x) - w, Math.round(y) + i, w * 2, 1, 'brown');
      if (i && i < 19) pen.rect(Math.round(x) - w + 1, Math.round(y) + i, w * 2 - 2, 1, 'orange');
    }
    for (const [dx, dy] of [[-18, 9], [-6, 4], [7, 6], [19, 10], [-1, 11]]) pen.rect(Math.round(x) + dx, Math.round(y) + dy, 3, 2, 'white');
  } }],
  pancakes: [...Array.from({ length: 5 }, () => layer(74, 10, 'orange', 'yellow', 'brown')), { h: 8, draw: (pen, x, y) => { slab(pen, x, y, 18, 8, 'yellow', 'orange'); pen.rect(Math.round(x) - 6, Math.round(y) + 1, 8, 2, 'white'); } }],
  cheese: [layer(76, 11, 'white', 'mist', 'brown'), CHEESE, CHEESE, layer(76, 11, 'white', 'mist', 'brown')],
  panini: [layer(80, 11, 'orange', 'yellow', 'brown'), layer(74, 5, 'pink', 'white', 'red'), CHEESE, SLICED, LEAF, layer(80, 13, 'orange', 'yellow', 'brown')],
  musubi: [{ h: 24, draw: (pen, x, y) => { slab(pen, x, y, 66, 24, 'white', 'silver'); for (let i = 0; i < 24; i++) pen.rect(Math.round(x) - 30 + ((i * 23) % 58), Math.round(y) + 3 + ((i * 7) % 18), 3, 1, 'mist'); } }, layer(64, 7, 'yellow', 'white', 'orange'), layer(66, 11, 'pink', 'white', 'brown')],
  smores: [layer(74, 9, 'orange', 'yellow', 'brown'), layer(64, 7, 'brown', 'orange', 'black'), { h: 15, draw: (pen, x, y) => { slab(pen, x, y, 62, 15, 'white', 'brown'); for (const dx of [-22, 14]) oval(pen, x + dx, y + 4, 8, 3, 'orange'); oval(pen, x + 8, y + 15, 6, 4, 'white'); } }, layer(74, 9, 'orange', 'yellow', 'brown')],
  sundae: [scoop('pink', 'white'), scoop('white', 'mist'), scoop('brown', 'orange')],
  wedding: [tier(104, 30), tier(74, 26), tier(46, 24), { h: 13, draw: couple }]
};
export const standing = (pen: Pen, of: string, x: number, y: number) => {
  if (of === 'sundae') {
    for (let i = 0; i < 12; i++) pen.rect(x - 26 + i, y - 2 + i, 52 - i * 2, 1, i ? 'sky' : 'white');
    pen.rect(x - 3, y + 10, 6, 5, 'sky');
    pen.rect(x - 14, y + 15, 28, 3, 'sky');
    return;
  }
  oval(pen, x, y + 3, 62, 7, 'slate');
  oval(pen, x, y + 1, 62, 7, 'white');
  oval(pen, x, y + 1, 50, 4, 'mist');
};

// ---- Folded and wrapped, so much of it
export const folded = (pen: Pen, of: string, x: number, y: number, part: number) => {
  if (of === 'twirl') {
    edged(pen, x, y + 6, 74, 50, 'white', 'slate');
    oval(pen, x, y + 6, 60, 39, 'mist');
    const r = 18 + part * 30;
    oval(pen, x, y + 2, r + 2, (r + 2) * 0.72, 'orange');
    oval(pen, x, y + 2, r, r * 0.72, 'yellow');
    for (let i = 4; i < r; i += 5) for (let a = 0; a < 40; a++) pen.rect(Math.round(x + Math.cos(a / 6.4) * i), Math.round(y + 2 + Math.sin(a / 6.4) * i * 0.72), 2, 1, 'orange');
    if (part >= 1) { oval(pen, x, y - 4, 26, 14, 'red'); for (const dx of [-14, 2, 15]) edged(pen, x + dx, y - 8 + Math.abs(dx) / 3, 9, 8, 'brown'); }
  } else if (of === 'omelette') {
    edged(pen, x, y + 4, 74, 52, 'white', 'silver');
    // The far side comes over the near one
    const top = Math.round(-42 + part * 40);
    for (let i = top; i < 42; i++) {
      const w = Math.round(58 * Math.sqrt(1 - (i / 43) ** 2));
      pen.rect(x - w - 1, y + i, w * 2 + 2, 1, 'orange');
      pen.rect(x - w, y + i, w * 2, 1, 'yellow');
    }
    if (part < 0.95) for (let i = 0; i < 14; i++) { const dy = -20 + ((i * 17) % 48); if (dy > top + 4) pen.rect(x - 38 + ((i * 29) % 74), y + dy, 7, 4, (['pink', 'green', 'orange'] as const)[i % 3]); }
    if (part > 0) {
      const over = Math.round(part * 38);
      for (let i = 0; i < over; i++) {
        const w = Math.round(58 * Math.sqrt(1 - ((top + i * 0.9) / 43) ** 2) || 20);
        pen.rect(x - w, y + top + i, w * 2, 1, i < 2 || i > over - 3 ? 'orange' : 'yellow');
      }
      for (const [dx, dy] of [[-24, 8], [6, 14], [22, 6]]) if (dy < over - 4) oval(pen, x + dx, y + top + dy, 7, 2, 'orange');
    }
  } else if (of === 'butter') {
    // A sheet of dough over the butter, and smaller and thicker with every fold
    dough(pen, x, y, -1, -1);
    const folds = part * 5, w = Math.round(150 - Math.min(folds, 2) * 26 - Math.max(0, folds - 2) * 6), h = Math.round(84 - Math.min(folds, 1) * 10 - Math.max(0, folds - 2) * 7), thick = Math.round(2 + folds * 2.4);
    slab(pen, x, y - h / 2 + 2, w, h + thick, 'mist', 'brown');
    for (let i = 3; i < thick; i += 3) pen.rect(x - (w >> 1) + 2, y + (h >> 1) + i - 1, w - 4, 1, 'yellow');
    slab(pen, x, y - h / 2, w, h, 'white', 'brown');
    if (folds < 1) slab(pen, x - Math.round(folds * 10), y - 24, 92 - Math.round(folds * 40), 48, 'yellow', 'orange');
    else for (let i = 1; i < 4; i++) pen.rect(x - (w >> 1) + Math.round((w * i) / 4), y - (h >> 1) + 3, 1, h - 6, 'mist');
  } else if (of === 'burrito') {
    // Its sides in first, and then rolled up from the near one
    const sides = Math.min(1, part / 0.4), rolled = Math.max(0, (part - 0.4) / 0.6), wide = Math.round(60 - sides * 16);
    if (rolled < 1) {
      tortilla(pen, x, y, 60, Math.round(50 - rolled * 26));
      for (let i = 0; i < 16; i++) pen.rect(x - 34 + ((i * 23) % 64), y - 12 + ((i * 7) % 24), 7, 4, (['yellow', 'red', 'green', 'yellow'] as const)[i % 4]);
      if (sides > 0) for (const s of [-1, 1]) for (let i = -30; i < 30; i++) { const w = Math.round(sides * 26 * Math.sqrt(1 - (i / 32) ** 2)); pen.rect(s < 0 ? x - wide : x + wide - w, y + i, w, 1, 'mist'); pen.rect(s < 0 ? x - wide + w : x + wide - w, y + i, 1, 1, 'brown'); }
    } else board(pen);
    if (rolled > 0) {
      const high = Math.round(16 + rolled * 24), top = Math.round(34 - rolled * 54);
      slab(pen, x, y + top, wide * 2 + 4, high, 'white', 'brown');
      pen.rect(x - wide + 2, y + top + high - 7, wide * 2 - 4, 5, 'mist');
      for (const [dx, dy] of [[-28, 6], [-6, 12], [18, 5], [30, 14]]) if (dy < high - 8) oval(pen, x + dx, y + top + dy, 6, 2, 'orange');
    }
  } else if (of === 'nori') {
    slab(pen, x, y - 30, 124, 30, 'pink', 'brown');
    pen.rect(x - 54, y - 26, 84, 2, 'white');
    slab(pen, x, y, 124, 42, 'white', 'silver');
    for (let i = 0; i < 40; i++) pen.rect(x - 56 + ((i * 37) % 112), y + 4 + ((i * 11) % 34), 3, 1, 'mist');
    pen.rect(x - 22, y + 46 - Math.round(part * 82), 44, Math.round(part * 82), 'black');
    for (let i = 0; i < part * 8; i++) pen.rect(x - 18 + ((i * 13) % 34), y + 40 - i * 9, 4, 1, 'green');
  } else if (of === 'sushi') {
    COVERED.rice.under(pen, x, y);
    // It comes up from the near side
    const at = Math.round(38 - part * 60), high = 14 + Math.round(part * 14);
    pen.rect(x - 68, y - 36, 136, Math.max(0, at + 36), 'white');
    if (part < 0.9) (['orange', 'green', 'pink'] as const).forEach((ink, i) => { if (-14 + i * 7 < at - 4) pen.rect(x - 64, y - 14 + i * 7, 128, 6, ink); });
    pen.rect(x - 82, y + at, 164, Math.max(0, 50 - at), 'lime');
    slab(pen, x, y + at - high / 2, 140, high, 'black');
    pen.rect(x - 66, y + at - Math.round(high / 2) + 3, 132, 2, 'slate');
    for (const s of [-1, 1]) { oval(pen, x + s * 70, y + at, 4, high / 2, 'white'); oval(pen, x + s * 70, y + at, 2, high / 4, 'orange'); }
  } else {
    edged(pen, x, y, 64, 52, 'orange', 'brown');
    oval(pen, x, y, 55, 44, 'red');
    for (let i = 0; i < 16; i++) oval(pen, x + Math.cos(i * 2.4) * i * 3, y + Math.sin(i * 2.4) * i * 2.4, 6, 4, i % 2 ? 'orange' : 'yellow');
    const strips = Math.round(part * 8);
    for (let i = 0; i < strips; i++) {
      const at = -36 + (i >> 1) * 24, far = Math.round((i % 2 ? 44 : 55) * Math.sqrt(1 - (at / (i % 2 ? 55 : 44)) ** 2) || 20);
      if (i % 2) { pen.rect(x + at - 5, y - far, 10, far * 2, 'brown'); pen.rect(x + at - 4, y - far, 8, far * 2, 'yellow'); }
      else { pen.rect(x - far, y + at - 5, far * 2, 10, 'brown'); pen.rect(x - far, y + at - 4, far * 2, 8, 'yellow'); }
    }
  }
};

// ---- Cakes to decorate
const flower = (ink: Ink, middle: Ink) => (pen: Pen, x: number, y: number) => {
  for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) disc(pen, x + dx, y + dy, 2.5, ink);
  disc(pen, x, y, 1.5, middle);
};
const heart = (ink: Ink) => (pen: Pen, x: number, y: number) => pen.sprite(['.xx.xx.', 'xwxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'], x - 3, y - 3, { x: ink, w: 'white' });
const star = (pen: Pen, x: number, y: number) => pen.sprite(['....y....', '...yyy...', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '.yyy.yyy.', '.y.....y.'], x - 4, y - 3, { y: 'yellow' });
type Draws = (pen: Pen, x: number, y: number) => void;
export const TREATS: Record<'birthday' | 'wedding', readonly Draws[]> = {
  birthday: [
    (pen, x, y) => { pen.rect(x - 2, y - 5, 4, 14, 'sky'); for (const d of [-3, 1, 5]) pen.rect(x - 2, y + d, 4, 2, 'white'); pen.sprite(['.y.', 'yoy', 'yoy', '.y.'], x - 1, y - 10, { y: 'yellow', o: 'orange' }); },
    (pen, x, y) => { pen.sprite(['.gg.gg.', '..ggg..', '.rrrrr.', 'rryrryr', 'rrrrrrr', '.ryrrr.', '..rrr..', '...r...'], x - 3, y - 4, { g: 'green', r: 'red', y: 'yellow' }); },
    star, heart('purple'), flower('white', 'yellow'),
    (pen, x, y) => { for (const [dx, dy, ink] of [[-4, -3, 'blue'], [2, -4, 'yellow'], [-1, 0, 'white'], [4, 1, 'lime'], [-5, 3, 'orange'], [1, 4, 'purple']] as const) pen.rect(x + dx, y + dy, 3, 1, ink); }
  ],
  wedding: [flower('pink', 'yellow'), flower('red', 'orange'), heart('red'), star,
    (pen, x, y) => { disc(pen, x, y, 3, 'silver'); disc(pen, x, y, 2, 'white'); },
    (pen, x, y) => { pen.sprite(['..gg....', '.glgg...', 'gglggg..', '.gglggg.', '..ggglgg', '....gg..'], x - 4, y - 3, { g: 'green', l: 'lime' }); }]
};
/** A cake with whatever was put on it: 120 wide, from 56 above its middle to 50 below */
export const finished = (pen: Pen, is: 'birthday' | 'wedding', x: number, y: number, made: readonly { is: number; x: number; y: number }[]) => {
  oval(pen, x, y + 45, 66, 8, 'slate');
  oval(pen, x, y + 43, 66, 8, 'white');
  if (is === 'wedding') {
    [[104, 14, 30], [74, -12, 26], [46, -36, 24]].forEach(([w, top, h]) => tier(w, h).draw(pen, x, y + top));
    couple(pen, x, y - 48);
  } else {
    slab(pen, x, y - 4, 110, 46, 'pink', 'red');
    slab(pen, x, y - 38, 78, 35, 'white', 'silver');
    for (let i = -50; i <= 50; i += 10) disc(pen, x + i, y - 1, 5, 'white');
    for (let i = -34; i <= 34; i += 9) disc(pen, x + i, y - 35, 4, 'pink');
  }
  for (const m of made) TREATS[is][m.is](pen, x + m.x, y + m.y);
};
/** The colours of a rainbow, for "Perfect!" */
export const RAINBOW: readonly Ink[] = ['red', 'orange', 'yellow', 'lime', 'sky', 'purple'];
/** A word in every colour, going along it, by its middle */
export const rainbow = (pen: Pen, text: string, x: number, y: number, time: number) => big(pen, text, x, y, 1, i => RAINBOW[(i + Math.floor(time * 8)) % RAINBOW.length]);
/** Lettering so many times as big, its middle at x. `ink` may be by the letter */
export const big = (pen: Pen, text: string, x: number, y: number, by: number, ink: Ink | ((i: number) => Ink), edge: Ink | undefined = 'black', lift: (i: number) => number = () => 0) => {
  const letters = [...text].map(letter => glyph(letter, true)), wide = letters.reduce((sum, g) => sum + g.width + 2, -2);
  const left = Math.round(x - (wide * by) / 2);
  for (const under of edge ? [true, false] : [false]) {
    let at = left;
    letters.forEach(({ width, runs }, i) => {
      for (const [dx, dy, long] of runs) {
        const X = at + dx * by, Y = Math.round(y - lift(i)) + dy * by;
        if (under) pen.rect(X - 1, Y - 1, (long + 1) * by + 2, by + 2, edge!);
        else pen.rect(X, Y, (long + 1) * by, by, typeof ink === 'function' ? ink(i) : ink);
      }
      at += (width + 2) * by;
    });
  }
};
const STAR = ['....x....', '....x....', '...xxx...', 'xxxxxxxxx', '.xxxxxxx.', '..xxxxx..', '..xxxxx..', '.xxx.xxx.', '.x.....x.'];
/** A star of a mark, got or not, its corner at x, y */
export const mark = (pen: Pen, x: number, y: number, got: boolean, by = 1) => {
  const it = scaled(pen, x, y, by);
  if (by > 1) for (const [dx, dy] of [[-0.5, 0], [0.5, 0], [0, -0.5], [0, 0.5]]) it.sprite(STAR, dx, dy, { x: 'black' });
  it.sprite(STAR, 0, 0, { x: got ? 'yellow' : 'silver' });
  if (got) it.rect(3, 4, 1, 1, 'white');
};
/** In greys, for what isn't theirs yet */
const GREY: Partial<Record<Ink, Ink>> = { black: 'slate', brown: 'slate', purple: 'slate', blue: 'slate', red: 'slate', green: 'slate', orange: 'silver', teal: 'silver', lime: 'silver', pink: 'silver', sky: 'silver', yellow: 'mist', white: 'white' };
export const faded = (pen: Pen): Pen => {
  const grey = (ink: Ink) => GREY[ink] ?? ink;
  return { ...pen, rect: (x, y, w, h, ink) => pen.rect(x, y, w, h, grey(ink)), sprite: (rows, x, y, key) => pen.sprite(rows, x, y, Object.fromEntries(Object.entries(key).map(([dot, ink]) => [dot, grey(ink)]))) };
};
