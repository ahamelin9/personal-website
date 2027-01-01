// What Pool looks like: the balls, the cues and the cloths, which are for sale
// (a cue does a little more, the others only look), and the powers. The places
// are in places.ts. Nothing on a cloth is the colour of a ball. Pure but for the pen.
import { sells, type Ware } from '../hall/purse';
import type { Ink, Pen } from '../pen';
import type { Power } from './rules';
import { R, type Ball } from './table';

// ---- The balls: a round of nine dots, with a picture over its colour that turns as it rolls
const INK: readonly Ink[] = ['white', 'yellow', 'blue', 'red', 'purple', 'orange', 'lime', 'brown', 'black'];
export const inkOf = (n: number): Ink => INK[n > 8 ? n - 8 : n];
/** How far each row of a ball reaches from its middle column */
const ROUND = [1, 3, 3, 4, 4, 4, 3, 3, 1];
/** c is the ball's own colour, and a dot leaves it */
type Picture = readonly string[];
interface BallSet extends Ware { /** What the two kinds are called */ kinds: readonly [string, string]; low: Picture; high: Picture; eight: Picture }
const SPOT = ['.........', '.........', '.........', '...www...', '...www...', '...www...', '.........', '.........', '.........'];
export const BALLS: readonly BallSet[] = sells([
  {
    id: 'balls', name: 'Solids and stripes', says: 'The ones everybody knows', price: 0, kinds: ['Solids', 'Stripes'], low: SPOT, eight: SPOT,
    high: ['wwwwwwwww', 'wwwwwwwww', 'wwwwwwwww', '.........', '....w....', '.........', 'wwwwwwwww', 'wwwwwwwww', 'wwwwwwwww']
  },
  {
    id: 'balls-faces', name: 'Smiles and shades', says: 'They don\'t mind being hit', price: 80, kinds: ['Smiles', 'Shades'],
    low: ['.........', '.........', '..w...w..', '..k...k..', '.........', '.k.....k.', '..kkkkk..', '.........', '.........'],
    high: ['.........', '.........', '.........', 'kkkkkkkkk', '.kwk.kwk.', '.........', '...kkk...', '.........', '.........'],
    eight: ['.........', '.........', '.........', '..r...r..', '.........', '...www...', '..w...w..', '.........', '.........']
  },
  {
    id: 'balls-fruit', name: 'Whole and halves', says: 'Wash your hands after', price: 120, kinds: ['Whole', 'Halves'],
    low: ['....gg...', '...gg....', '.........', '..w......', '..w......', '.........', '.........', '.........', '.........'],
    high: ['.........', '..wwwww..', '.wwwwwww.', '.ww.w.ww.', '.wwwkwww.', '.ww.w.ww.', '.wwwwwww.', '..wwwww..', '.........'],
    eight: ['....gg...', '...gg....', '.........', '..s......', '..s......', '.........', '.........', '.........', '.........']
  },
  {
    id: 'balls-eyes', name: 'One eye and two', says: 'They watch you aim', price: 180, kinds: ['One eye', 'Two eyes'],
    low: ['.........', '...www...', '..wwwww..', '..wkkww..', '..wkkww..', '...www...', '.........', '..kkkkk..', '.........'],
    high: ['.........', '.........', '.www.www.', '.wkw.wkw.', '.www.www.', '.........', '..kwkwk..', '.........', '.........'],
    eight: ['.........', '.........', '.rr...rr.', '..rr.rr..', '.........', '.........', '..wkwkw..', '.........', '.........']
  },
  {
    id: 'balls-space', name: 'Moons and rings', says: 'A solar system and a black hole', price: 260, kinds: ['Moons', 'Rings'],
    low: ['.........', '..ss.....', '..ss..s..', '.........', '.....ss..', '.s...ss..', '.........', '...ss....', '.........'],
    high: ['.........', '.........', '.........', '......www', '...wwwww.', 'wwwww....', 'ww.......', '.........', '.........'],
    eight: ['...uuu...', '.uu...uu.', '.u.....u.', 'u...w...u', 'u.......u', 'u.......u', '.u.....u.', '.uu...uu.', '...uuu...']
  }
]);
export const ballsOf = (id: string) => BALLS.find(b => b.id === id) ?? BALLS[0];
const KEY: Record<string, Ink> = { w: 'white', k: 'black', r: 'red', g: 'green', s: 'silver', u: 'purple' };
const made = new Map<string, readonly string[]>();
/** One ball as rows of letters, turned so many quarters */
const rowsOf = (set: BallSet, n: number, turned: number) => {
  const name = `${set.id} ${n > 8 ? 9 : Math.min(n, 1)}${n === 8} ${turned}`, had = made.get(name);
  if (had) return had;
  const art = n === 0 ? undefined : n === 8 ? set.eight : n > 8 ? set.high : set.low;
  const rows = ROUND.map((far, y) => Array.from({ length: 9 }, (_, x) => {
    if (Math.abs(x - 4) > far) return '.';
    const [ax, ay] = [[x, y], [y, 8 - x], [8 - x, 8 - y], [8 - y, x]][turned], dot = art?.[ay][ax] ?? '.';
    return dot === '.' ? 'c' : dot;
  }).join(''));
  made.set(name, rows);
  return rows;
};
export const drawBall = (pen: Pen, id: string, { n, x, y, rolled = 0 }: Pick<Ball, 'n' | 'x' | 'y'> & { rolled?: number }, still = false) => {
  const left = Math.round(x - R), top = Math.round(y - R);
  pen.sprite(rowsOf(ballsOf(id), n, still ? 0 : Math.floor(rolled / 9) % 4), left, top, { ...KEY, c: inkOf(n) });
  // The light stays where it is
  pen.rect(left + 2, top + 1, 2, 1, n ? 'white' : 'mist');
  if (!n) pen.rect(left + 3, top + 7, 3, 1, 'silver');
};

// ---- The cues. `long`: how far the line shows where the ball that is hit will go
export interface Cue extends Ware { long: number; /** How much harder it can hit */ hard?: number; /** Begins every game with a power */ gift?: true; shaft: Ink; ring: Ink; butt: Ink; wrap: Ink }
export const CUES: readonly Cue[] = sells([
  { id: 'cue', name: 'House cue', says: 'A bit bent, but free', price: 0, long: 12, shaft: 'yellow', ring: 'black', butt: 'brown', wrap: 'black' },
  { id: 'cue-maple', name: 'Maple cue', says: 'A longer line to aim by', price: 60, long: 22, shaft: 'orange', ring: 'yellow', butt: 'red', wrap: 'brown' },
  { id: 'cue-candy', name: 'Candy cue', says: 'A longer line, and hits harder', price: 160, long: 24, hard: 1.18, shaft: 'white', ring: 'green', butt: 'red', wrap: 'white' },
  { id: 'cue-ice', name: 'Icicle', says: 'Cold, straight and a long line', price: 380, long: 40, shaft: 'mist', ring: 'blue', butt: 'sky', wrap: 'white' },
  { id: 'cue-bolt', name: 'Lightning', says: 'Starts each game with a power', price: 750, long: 40, hard: 1.1, gift: true, shaft: 'yellow', ring: 'white', butt: 'purple', wrap: 'yellow' },
  { id: 'cue-dragon', name: 'Golden Dragon', says: 'The longest line, and a power', price: 1500, long: 64, hard: 1.18, gift: true, shaft: 'yellow', ring: 'red', butt: 'green', wrap: 'yellow' }
]);
export const cueOf = (id: string) => CUES.find(c => c.id === id) ?? CUES[0];
const LENGTH = 84;
/** What colour it is so far from the tip */
const along = (cue: Cue, at: number): Ink => (at < 2 ? 'blue' : at < 5 ? 'white' : at < 46 ? cue.shaft : at < 49 ? cue.ring : at < 54 ? cue.butt : at < 70 ? (Math.floor(at / 2) % 2 ? cue.wrap : cue.butt) : at < 80 ? cue.butt : cue.ring);
/** On the table, its tip so far behind the middle of the white ball */
export const drawCue = (pen: Pen, cue: Cue, x: number, y: number, angle: number, back: number) => {
  const dx = -Math.cos(angle), dy = -Math.sin(angle);
  // Its shadow first
  for (const dark of [true, false]) for (let at = 0; at < LENGTH; at++) {
    const px = Math.round(x + dx * (back + at)), py = Math.round(y + dy * (back + at)), thick = at > 48 ? 3 : 2;
    pen.rect(px - 1 + (dark ? 1 : 0), py - 1 + (dark ? 2 : 0), thick, thick, dark ? 'black' : along(cue, at));
  }
};
/** Lying flat, as long as `long`, for the shop and for pulling back */
export const drawFlatCue = (pen: Pen, cue: Cue, x: number, y: number, long: number) => {
  for (let at = 0; at < long; at++) {
    const from = (at / long) * LENGTH, thick = from > 48 ? 6 : from > 20 ? 4 : 3;
    pen.rect(x + at, y - Math.floor(thick / 2) - 1, 1, thick + 2, 'black');
    pen.rect(x + at, y - Math.floor(thick / 2), 1, thick, along(cue, from));
    if (thick > 3) pen.rect(x + at, y - Math.floor(thick / 2), 1, 1, along(cue, from) === 'white' ? 'mist' : 'white');
  }
};

// ---- The cloths: a place has its own, and one that is bought goes along to all of them
export interface Cloth extends Ware { ink: Ink; /** For what is drawn on it */ line: Ink; /** Here and there on it, out of the way */ dots?: { rows: readonly string[]; ink: Ink } }
export const CLOTHS: readonly Cloth[] = sells([
  { id: 'cloth', name: 'The table\'s own', says: 'Each place has another', price: 0, ink: 'mist', line: 'black' },
  { id: 'cloth-green', name: 'Evergreen', says: 'Home, wherever you play', price: 40, ink: 'green', line: 'white' },
  { id: 'cloth-pink', name: 'Bubblegum', says: 'Nothing sticks to it, honest', price: 60, ink: 'pink', line: 'black' },
  { id: 'cloth-sea', name: 'Ocean', says: 'With a bit of a swell', price: 110, ink: 'teal', line: 'white', dots: { rows: ['.xx...', 'x..x.x', '....x.'], ink: 'sky' } },
  { id: 'cloth-night', name: 'Night sky', says: 'Make a wish, then a pot', price: 170, ink: 'slate', line: 'white', dots: { rows: ['.x.', 'xxx', '.x.'], ink: 'silver' } },
  { id: 'cloth-clover', name: 'Lucky clover', says: 'Four leaves on every one', price: 240, ink: 'green', line: 'white', dots: { rows: ['xx.xx', 'xx.xx', '..x..', 'xx.xx', 'xx.xx'], ink: 'teal' } }
]);
/** Where the dots of a cloth are: none near the middle line, where most of it happens */
const STREWN = [[24, 14], [66, 30], [104, 12], [150, 24], [196, 12], [222, 40], [40, 92], [84, 80], [132, 96], [176, 84], [212, 94], [14, 54]] as const;
const SAMPLE = [[5, 4], [25, 8], [46, 3], [12, 20], [36, 25], [57, 18], [4, 34], [22, 37], [50, 35]] as const;
/** `small`: a piece of it, for the shop */
export const drawCloth = (pen: Pen, { ink, dots }: Pick<Cloth, 'ink' | 'dots'>, x: number, y: number, w: number, h: number, small = false) => {
  pen.rect(x, y, w, h, ink);
  if (dots) for (const [dx, dy] of small ? SAMPLE : STREWN) if (dx + 6 < w && dy + 5 < h) pen.sprite(dots.rows, x + dx, y + dy, { x: dots.ink });
};

// ---- The powers
export const GIFTS: Record<Power, { name: string; says: string; rows: readonly string[] }> = {
  ghost: { name: 'Ghost ball', says: 'Goes through all but yours', rows: ['..kkkk...', '.kwwwwk..', 'kwwwwwwk.', 'kwkwwkwk.', 'kwkwwkwk.', 'kwwwwwwk.', 'kwwkwwwk.', 'kwwwwwwk.', 'kwkwwkwk.'] },
  magnet: { name: 'Magnet', says: 'Pockets pull yours in', rows: ['rrr...rrr', 'rrr...rrr', 'rrr...rrr', 'rrr...rrr', 'rrrr.rrrr', '.rrrrrrr.', '..rrrrr..', '.........', 'ww.....ww'] },
  heavy: { name: 'Heavy ball', says: 'Knocks right through the lot', rows: ['.....o.y.', '....y.o..', '..kkk....', '.kkkkkk..', 'kkwkkkkk.', 'kkkkkkkk.', 'kkkkkkkk.', '.kkkkkk..', '..kkkk...'] },
  again: { name: 'Second try', says: 'Miss, and still go again', rows: ['..uuuu...', '.uu..uu..', 'uu....u.u', 'uu....uuu', 'uu...uuuu', 'uu.......', '.uu..uu..', '..uuuu...', '.........'] },
  look: { name: 'Long look', says: 'See where it will all go', rows: ['.........', '..kkkkk..', '.kwwwwwk.', 'kwwuuuwwk', 'kwwukuwwk', 'kwwuuuwwk', '.kwwwwwk.', '..kkkkk..', '.........'] }
};
export const GIFT_KEY: Record<string, Ink> = { w: 'white', k: 'black', r: 'red', o: 'orange', y: 'yellow', u: 'blue' };
