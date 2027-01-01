// What Cups looks like: the balls (which also help a little), the cups and the
// tops of the table, all for sale (hall/purse.ts), and how any of it is drawn
// from where whoever throws is standing. Pure but for the pen.
import { sells, type Ware } from '../hall/purse';
import type { Ink, Pen } from '../pen';
import { CUP, TABLE } from './flight';

// ---- Where they stand: the far end of the table is one dot to its measure, the near end 1.7
const AWAY = 286, EYE = 236, MIDDLE = 128;
export const sizeAt = (z: number) => (AWAY + TABLE.long) / (AWAY + z);
/** On the screen, `far` being where the far end is */
export const see = (x: number, z: number, h: number, far: number) => {
  const s = sizeAt(z);
  return { x: MIDDLE + x * s, y: far + EYE * (s - 1) - h * s, s };
};
/** How far along the table a line across the screen is */
export const alongAt = (y: number, far: number) => (AWAY + TABLE.long) / ((y - far) / EYE + 1) - AWAY;

const oval = (pen: Pen, x: number, y: number, rx: number, ry: number, ink: Ink) => {
  for (let dy = -Math.round(ry); dy <= Math.round(ry); dy++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
    if (half > 0) pen.rect(Math.round(x) - half, Math.round(y) + dy, half * 2, 1, ink);
  }
};

// ---- The balls. `grip`: how much of the way a throw that is nearly right is put right
export interface Ball extends Ware { grip: number; /** One in a row already */ warm?: true; ink: Ink; /** Nine by nine, over its ink */ art: readonly string[]; key: Record<string, Ink>; trail?: readonly Ink[] }
const NONE = Array<string>(9).fill('.........');
export const THROWN: readonly Ball[] = sells<Ball>([
  { id: 'ball', name: 'Plain ball', says: 'Light, white and honest', price: 0, grip: 0.25, ink: 'white', art: NONE, key: {} },
  { id: 'ball-tennis', name: 'Fuzzy ball', says: 'A better grip, so a better aim', price: 60, grip: 0.33, ink: 'lime', art: ['.........', '..w......', '...w.....', '....w....', '....w....', '....w....', '...w.....', '..w......', '.........'], key: { w: 'white' } },
  { id: 'ball-hoop', name: 'Little hooper', says: 'Aims better still', price: 160, grip: 0.4, ink: 'orange', art: ['....k....', '.k..k..k.', '..k.k.k..', '..k.k.k..', 'kkkkkkkkk', '..k.k.k..', '..k.k.k..', '.k..k..k.', '....k....'], key: { k: 'black' } },
  { id: 'ball-eye', name: 'Eyeball', says: 'It can see the cups itself', price: 380, grip: 0.47, ink: 'white', art: ['.........', '.r.......', '...uuu...', '..uuuuu..', '..ukkku..', '..uukuu..', '...uuu...', '.......r.', '.........'], key: { u: 'blue', k: 'black', r: 'red' } },
  { id: 'ball-comet', name: 'Comet', says: 'Starts every game warmed up', price: 750, grip: 0.47, warm: true, ink: 'sky', art: ['.........', '...ww....', '..ww.....', '..w......', '......b..', '.....bb..', '....bb...', '.........', '.........'], key: { w: 'white', b: 'blue' }, trail: ['sky', 'white', 'blue'] },
  { id: 'ball-gold', name: 'Golden ball', says: 'The best aim, and warmed up', price: 1500, grip: 0.55, warm: true, ink: 'yellow', art: ['.........', '...ww....', '..w......', '....o....', '..ooooo..', '...ooo...', '...o.o...', '.........', '.........'], key: { w: 'white', o: 'orange' }, trail: ['yellow', 'orange', 'white'] }
]);
export const ballOf = (id: string) => THROWN.find(b => b.id === id) ?? THROWN[0];
/** So many dots across, turned so many quarters */
export const drawBall = (pen: Pen, { ink, art, key }: Ball, x: number, y: number, wide: number, turned = 0) => {
  const r = wide / 2, left = Math.round(x - r), top = Math.round(y - r), size = Math.round(wide), t = ((turned % 4) + 4) % 4;
  for (let dy = 0; dy < size; dy++) {
    const half = Math.sqrt(Math.max(0, r * r - (dy + 0.5 - r) ** 2)), from = Math.round(r - half), to = Math.round(r + half);
    if (to <= from) continue;
    pen.rect(left + from - 1, top + dy, to - from + 2, 1, 'black');
    for (let dx = from; dx < to;) {
      const at = (px: number) => {
        const ax = Math.min(8, Math.floor((px / size) * 9)), ay = Math.min(8, Math.floor((dy / size) * 9)), [cx, cy] = [[ax, ay], [ay, 8 - ax], [8 - ax, 8 - ay], [8 - ay, ax]][t];
        return key[art[cy][cx]] ?? ink;
      };
      const now = at(dx);
      let end = dx + 1;
      while (end < to && at(end) === now) end++;
      pen.rect(left + dx, top + dy, end - dx, 1, now);
      dx = end;
    }
  }
  pen.rect(left + Math.round(size * 0.3), top - 1, Math.round(size * 0.4), 1, 'black');
  pen.rect(left + Math.round(size * 0.3), top + size, Math.round(size * 0.4), 1, 'black');
};

// ---- The cups, on both sides
export interface Cup extends Ware { ink: Ink; rim: Ink; band: Ink; /** Down it, or a face on it */ with?: 'stripes' | 'face' | 'handles' }
export const CUPS: readonly Cup[] = sells([
  { id: 'cups', name: 'Party cups', says: 'The red ones from every party', price: 0, ink: 'red', rim: 'white', band: 'red' },
  { id: 'cups-ice', name: 'Ice cups', says: 'They keep a drink cold for hours', price: 40, ink: 'blue', rim: 'white', band: 'sky' },
  { id: 'cups-candy', name: 'Candy cups', says: 'Please do not lick them', price: 80, ink: 'pink', rim: 'white', band: 'white', with: 'stripes' },
  { id: 'cups-nut', name: 'Coconuts', says: 'Fell right off the tree', price: 130, ink: 'brown', rim: 'orange', band: 'brown' },
  { id: 'cups-pumpkin', name: 'Pumpkins', says: 'They grin as you miss', price: 190, ink: 'orange', rim: 'green', band: 'orange', with: 'face' },
  { id: 'cups-gold', name: 'Trophies', says: 'Win one with every throw', price: 280, ink: 'yellow', rim: 'white', band: 'orange', with: 'handles' }
]);
export const cupOf = (id: string) => CUPS.find(c => c.id === id) ?? CUPS[0];
/** Standing with the middle of its foot there, so many times its size. `deep`: how round its top looks from here */
export const drawCup = (pen: Pen, cup: Cup, drink: Ink, x: number, y: number, s: number, deep: number) => {
  const rx = CUP.r * s, ry = Math.max(1, rx * deep), high = CUP.high * s, top = y - high, low = rx * 0.72, rows = Math.max(1, Math.round(high));
  // Two rounds and what is between them, a dot bigger in black first
  oval(pen, x, y, low + 1, low * deep + 1, 'black');
  oval(pen, x, top, rx + 1, ry + 1, 'black');
  const halfAt = (i: number) => Math.round(rx + (low - rx) * (i / rows)), left = Math.round(x), from = Math.round(top);
  if (cup.with === 'handles') for (const side of [-1, 1]) {
    const reach = Math.round(rx * 1.35);
    pen.rect(side < 0 ? left - reach : left + reach - 2, from + Math.round(high * 0.25), 2, Math.round(high * 0.4), 'orange');
    for (const at of [0.25, 0.62]) pen.rect(side < 0 ? left - reach : left + Math.round(rx * 0.8), from + Math.round(high * at), reach - Math.round(rx * 0.8), 2, 'orange');
  }
  for (let i = 0; i <= rows; i++) pen.rect(left - halfAt(i) - 1, from + i, halfAt(i) * 2 + 2, 1, 'black');
  oval(pen, x, y, low, low * deep, cup.ink);
  for (let i = 0; i <= rows; i++) {
    const half = halfAt(i), part = i / rows, ink = !cup.with && part > 0.5 && part < 0.72 ? cup.band : cup.ink;
    pen.rect(left - half, from + i, half * 2, 1, ink);
    if (cup.with === 'stripes') for (const c of [-0.62, 0, 0.62]) pen.rect(left + Math.round((c - 0.14) * half), from + i, Math.max(1, Math.round(half * 0.28)), 1, cup.band);
  }
  if (cup.with === 'face') {
    const eye = Math.max(1, Math.round(rx * 0.24)), row = from + Math.round(ry + high * 0.28);
    for (const side of [-1, 1]) pen.rect(left + side * Math.round(rx * 0.36) - (side < 0 ? eye - 1 : 0), row, eye, eye, 'black');
    pen.rect(left - Math.round(rx * 0.4), row + eye + 1, Math.round(rx * 0.8), Math.max(1, Math.round(eye * 0.8)), 'black');
  }
  // A light down its side
  pen.rect(left - Math.round(rx * 0.72), from + Math.round(ry * 0.7), 1, Math.round(high * 0.7), 'white');
  oval(pen, x, top, rx, ry, cup.rim);
  oval(pen, x, top + 0.5, rx - Math.max(1, s), Math.max(0.6, ry - Math.max(1, s)), 'black');
  oval(pen, x, top + Math.max(1, s), rx - Math.max(2, s * 1.6), Math.max(0.5, ry - Math.max(2, s * 1.6)), drink);
};
/** One of those left, in the line along the top */
export const drawSmall = (pen: Pen, { ink, rim }: Cup, x: number, y: number) => {
  pen.rect(x, y, 4, 1, rim);
  pen.rect(x, y + 1, 4, 2, ink);
  pen.rect(x + 1, y + 3, 2, 2, ink);
};

// ---- The top of the table: a place has its own, and one that is bought goes along to all of them
export interface Top extends Ware { ink: Ink; line: Ink; edge: Ink; with?: 'planks' | 'checks' | 'lanes' | 'stars' | 'waves'; other?: Ink }
export const TOPS: readonly Top[] = sells([
  { id: 'top', name: 'The place\'s own', says: 'Each place has another', price: 0, ink: 'mist', line: 'white', edge: 'slate' },
  { id: 'top-green', name: 'Table tennis', says: 'Somebody took the net', price: 40, ink: 'green', line: 'white', edge: 'black', with: 'lanes', other: 'white' },
  { id: 'top-picnic', name: 'Picnic cloth', says: 'Ants not included', price: 80, ink: 'white', line: 'red', edge: 'red', with: 'checks', other: 'pink' },
  { id: 'top-pool', name: 'Poolside', says: 'No running, and no diving', price: 130, ink: 'sky', line: 'white', edge: 'blue', with: 'waves', other: 'white' },
  { id: 'top-disco', name: 'Dance floor', says: 'For a ball, naturally', price: 190, ink: 'purple', line: 'yellow', edge: 'black', with: 'checks', other: 'pink' },
  { id: 'top-space', name: 'Deep space', says: 'Nobody hears you miss', price: 280, ink: 'black', line: 'sky', edge: 'purple', with: 'stars', other: 'yellow' }
]);
export type Look = Pick<Top, 'ink' | 'line' | 'edge' | 'with' | 'other'>;
const STARS = [[-38, 20], [-12, 34], [24, 26], [40, 60], [-30, 74], [6, 88], [-44, 110], [32, 104], [-16, 128], [44, 138], [-36, 158], [12, 160], [-4, 52], [20, 128], [-24, 184], [36, 182]] as const;
/** From one line of the screen to another */
export const drawTop = (pen: Pen, look: Look, far: number, bottom: number) => {
  const { ink, line, edge, other = line } = look, near = Math.round(see(0, 0, 0, far).y), end = Math.min(bottom, near);
  for (let y = Math.round(far); y < end; y++) {
    const u = alongAt(y, far), s = sizeAt(u), half = TABLE.half * s, left = Math.round(MIDDLE - half), wide = Math.round(half * 2);
    pen.rect(left, y, wide, 1, ink);
    if (look.with === 'checks') {
      const odd = Math.floor(u / 20) % 2, one = (TABLE.half * 2 * s) / 6;
      for (let i = odd; i < 6; i += 2) pen.rect(Math.round(MIDDLE - half + i * one), y, Math.round(one), 1, other);
    } else if (look.with === 'planks') for (let i = 1; i < 5; i++) pen.rect(Math.round(MIDDLE - half + (i * half * 2) / 5), y, 1, 1, other);
    else if (look.with === 'waves' && Math.floor(u / 11) % 2) {
      for (let i = 0; i < 5; i++) pen.rect(Math.round(MIDDLE + (-40 + i * 20 + Math.sin(u * 0.55 + i) * 4) * s), y, Math.round(5 * s), 1, other);
    } else if (look.with === 'lanes') pen.rect(MIDDLE - 1, y, 2, 1, other);
    // The line round it, and its edge
    const rim = Math.max(1, Math.round(s * 1.4));
    pen.rect(left + rim * 2, y, rim, 1, line);
    pen.rect(left + wide - rim * 3, y, rim, 1, line);
    pen.rect(left, y, rim, 1, edge);
    pen.rect(left + wide - rim, y, rim, 1, edge);
  }
  for (const u of look.with === 'lanes' ? [194, 100] : [194]) {
    const { y, s } = see(0, u, 0, far);
    if (y < bottom) pen.rect(Math.round(MIDDLE - TABLE.half * s + 4 * s), Math.round(y), Math.round(TABLE.half * 2 * s - 8 * s), Math.max(1, Math.round(s * (u === 100 ? 2 : 1))), line);
  }
  if (look.with === 'stars') for (const [x, u] of STARS) {
    const at = see(x, u, 0, far);
    if (at.y < bottom) pen.rect(Math.round(at.x), Math.round(at.y), Math.round(at.s), 1, other);
  }
  if (near < bottom) pen.rect(Math.round(MIDDLE - TABLE.half * sizeAt(0)), near, Math.round(TABLE.half * 2 * sizeAt(0)), 6, edge);
};
