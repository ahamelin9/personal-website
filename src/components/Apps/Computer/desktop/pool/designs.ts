// What a table of Pool looks like, the wood round it and the cloth on it: the
// five places' own, and those for sale, which go along to all of them. At first
// these were plain colours, and Alex found them boring (2027-01-02), so each is
// painted dot by dot, once, and some have something moving. No cloth is the
// colour of a ball, and what is drawn on one is faint. Pure but for the pen.
import { sells, type Ware } from '../hall/purse';
import { INKS, type Ink, type Pen } from '../pen';
import { TABLE } from './table';

/** How wide the wood is, and the table with it */
export const RAIL = 9, WHOLE = { w: TABLE.w + RAIL * 2, h: TABLE.h + RAIL * 2 };
/** The wood at a dot: how far along its side, how far in from the outer edge (0 to 8), and how long that side is */
type Wood = (along: number, deep: number, long: number) => Ink;
export interface Look {
  /** The cloth, and what is drawn on it to aim by */
  ink: Ink;
  line: Ink;
  wood: Wood;
  /** The marks along the wood */
  mark: Ink;
  /** What is on the cloth at a dot, if not the cloth */
  cloth?: (x: number, y: number, w: number, h: number) => Ink | undefined;
  /** What moves, on the cloth and on the wood, from the table's own corner */
  moves?: (pen: Pen, time: number) => void;
}
export interface Design extends Ware { look?: Look }

/** The same for the same numbers, from 0 up to 1 */
const chance = (a: number, b: number) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
/** Streaks along the wood, about so many of them out of 1 */
const grain = (along: number, deep: number, much: number, long = 17) => chance(Math.floor((along + deep * 41) / long), deep) < much;
const mod = (n: number, by: number) => ((n % by) + by) % by;
/** A picture over and over, every other row moved along by half */
const strewn = (rows: readonly string[], everyX: number, everyY: number, key: Record<string, Ink>) => (x: number, y: number): Ink | undefined => {
  const row = Math.floor(y / everyY), px = mod(x + (row % 2) * Math.floor(everyX / 2), everyX) - Math.floor((everyX - rows[0].length) / 2), py = mod(y, everyY) - Math.floor((everyY - rows.length) / 2);
  return key[rows[py]?.[px] ?? '.'];
};
/** Crossed lines, as on the cloth of a grand hotel */
const lattice = (every: number, ink: Ink) => (x: number, y: number): Ink | undefined => (mod(x + y, every) === 0 || mod(x - y, every) === 0 ? ink : mod(x, every) === Math.floor(every / 2) && mod(y, every) === 0 ? ink : undefined);
const FLAKE = ['..x..', 'x.x.x', '.xxx.', 'x.x.x', '..x..'], CLOVER = ['xx.xx', 'xx.xx', '..x..', 'xx.xx', 'xx.xx'];

export const OWN: Record<'basement' | 'diner' | 'ship' | 'lodge' | 'penthouse', Look> = {
  // Old oak, knocked about, on a cloth that is a little worn
  basement: {
    ink: 'green', line: 'white', mark: 'yellow',
    wood: (s, t) => (t === 0 ? 'orange' : t === 8 ? 'black' : grain(s, t, 0.16) ? 'black' : grain(s, t + 20, 0.2) ? 'orange' : 'brown'),
    cloth: (x, y, w, h) => (x === Math.floor(w / 4) || Math.hypot(x - Math.floor(w / 4), y - Math.floor(h / 2)) < 1.5 || Math.hypot(x - Math.floor(w * 0.7), y - Math.floor(h / 2)) < 1.5 || chance(x, y) < 0.006 ? 'teal' : undefined)
  },
  // Chrome with ribs, and checks round the edge
  diner: {
    ink: 'pink', line: 'black', mark: 'red',
    wood: (_, t) => (['slate', 'white', 'mist', 'silver', 'slate', 'white', 'silver', 'silver', 'black'] as const)[t],
    cloth: (x, y, w, h) => { const far = Math.min(x, y, w - 1 - x, h - 1 - y); return far < 6 && (Math.floor(x / 3) + Math.floor(y / 3)) % 2 ? 'white' : undefined; }
  },
  // Planks with nails, and a compass
  ship: {
    ink: 'teal', line: 'white', mark: 'white',
    wood: (s, t) => (t === 0 ? 'yellow' : t === 8 || mod(s, 30) === 0 ? 'brown' : (t === 2 || t === 6) && mod(s, 30) === 3 ? 'black' : grain(s, t, 0.2, 9) ? 'brown' : 'orange'),
    cloth: (x, y, w, h) => {
      const dx = Math.abs(x - w / 2 + 0.5), dy = Math.abs(y - h / 2 + 0.5), far = Math.hypot(dx, dy), big = Math.min(40, h * 0.4);
      const point = Math.min(dx, dy) * 5 + Math.max(dx, dy) < big || Math.abs(dx - dy) * 3.2 + (dx + dy) * 0.9 < big * 0.72;
      return Math.abs(far - big * 0.72) < 0.5 || Math.abs(far - big * 0.8) < 0.5 || (point && (Math.round(x) + Math.round(y)) % 2) ? 'sky' : undefined;
    }
  },
  // Logs with their bark on, and snow
  lodge: {
    ink: 'sky', line: 'black', mark: 'white',
    wood: (s, t) => (t === 4 || t === 8 || t === 0 ? 'black' : t === 1 || t === 5 ? 'orange' : Math.hypot(mod(s, 37) - 18, (t % 4) - 2) < 1.5 ? 'black' : grain(s, t, 0.25, 7) ? 'black' : 'brown'),
    cloth: strewn(FLAKE, 34, 19, { x: 'mist' })
  },
  // Black lacquer with a thread of gold
  penthouse: {
    ink: 'slate', line: 'white', mark: 'yellow',
    wood: (_, t) => (t === 1 || t === 7 ? 'yellow' : t === 2 ? 'slate' : 'black'),
    cloth: (x, y, w, h) => { const far = Math.min(x, y, w - 1 - x, h - 1 - y), corner = Math.min(x, w - 1 - x) < 14 && Math.min(y, h - 1 - y) < 14; return corner ? undefined : far === 8 || far === 10 ? 'silver' : undefined; }
  }
};

/** Bulbs all round the wood, one after another */
const BULBS = Array.from({ length: 62 }, (_, i) => {
  const { w, h } = WHOLE, at = (i / 62) * (w + h) * 2;
  return at < w ? [at, 3] : at < w + h ? [w - 5, at - w] : at < w * 2 + h ? [w * 2 + h - at, h - 5] : [3, (w + h) * 2 - at];
}).map(([x, y]) => [Math.round(x), Math.round(y)] as const);
const FISH = ['.xx...x', 'xxxx.xx', 'xxxxxx.', 'xxxx.xx', '.xx...x'], BACK = FISH.map(row => [...row].reverse().join(''));
const STARS = [[24, 20], [58, 34], [86, 18], [122, 30], [41, 78], [76, 92], [110, 74], [151, 88], [188, 70], [214, 92], [170, 22], [206, 34]] as const;
const LINED = [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7], [8, 9], [10, 11]].map(([a, b]) => [STARS[a], STARS[b]] as const);
/** Dots on the way from one to another */
const between = (x: number, y: number, [ax, ay]: readonly [number, number], [bx, by]: readonly [number, number]) => {
  const dx = bx - ax, dy = by - ay, long = Math.hypot(dx, dy), part = ((x - ax) * dx + (y - ay) * dy) / long;
  return part > 4 && part < long - 4 && Math.floor(part) % 4 === 0 && Math.abs((x - ax) * dy - (y - ay) * dx) / long < 0.6;
};
const cracked = (x: number, y: number) => Math.abs(Math.sin(x * 0.11 + Math.sin(y * 0.13) * 2.2) + Math.sin(y * 0.16 - Math.sin(x * 0.07) * 1.7)) < 0.045;
/** Where the cracks of the lava are, to glow one after another */
const HOT = Array.from({ length: 1800 }, (_, i) => [Math.floor(chance(i, 1) * TABLE.w), Math.floor(chance(i, 2) * TABLE.h)] as const).filter(([x, y]) => cracked(x, y));

export const DESIGNS: readonly Design[] = sells<Design>([
  { id: 'cloth', name: 'The place\'s own', says: 'Each place has another', price: 0 },
  {
    id: 'cloth-green', name: 'Maple', says: 'Pale wood, and a champion\'s blue', price: 40,
    look: {
      ink: 'sky', line: 'black', mark: 'brown',
      wood: (s, t) => (t === 0 ? 'white' : t === 8 ? 'brown' : grain(s, t, 0.3, 23) ? 'orange' : Math.hypot(mod(s, 71) - 30, (t - 4) * 1.6) < 3.4 && Math.hypot(mod(s, 71) - 30, (t - 4) * 1.6) > 2 ? 'orange' : 'yellow'),
      cloth: (x, y) => (x % 4 === 0 && y % 4 === (x % 8 ? 2 : 0) ? 'teal' : undefined)
    }
  },
  {
    id: 'cloth-pink', name: 'Bubblegum', says: 'Nothing sticks to it, honest', price: 60,
    look: {
      ink: 'pink', line: 'black', mark: 'black',
      wood: (s, t) => (t === 8 ? 'purple' : mod(s + t, 14) < 7 ? (t < 2 ? 'white' : 'red') : t > 6 ? 'pink' : 'white'),
      cloth: strewn(['..xx...', '.x..x..', 'x....x.', 'x....x.', '.x..x.x', '..xx...'], 31, 23, { x: 'mist' })
    }
  },
  {
    id: 'cloth-sea', name: 'Lagoon', says: 'The fish stay out of the way', price: 110,
    look: {
      ink: 'teal', line: 'white', mark: 'pink',
      wood: (s, t) => (t === 8 ? 'white' : t === 7 && chance(s, 3) < 0.5 ? 'white' : chance(s, t) < 0.16 ? 'orange' : chance(t, s) < 0.05 ? 'white' : 'yellow'),
      cloth: (x, y) => (Math.abs(mod(y, 16) - 8 - Math.sin(x * 0.21 + Math.floor(y / 16) * 2) * 2) < 0.5 && mod(x + Math.floor(y / 16) * 29, 58) < 22 ? 'sky' : undefined),
      moves: (pen, time) => [[14, 30, 1], [9, 68, -1], [18, 96, 1], [11, 14, -1]].forEach(([fast, y, way], i) => {
        const x = mod(time * fast * way + i * 90, TABLE.w + 20) - 10;
        pen.within(RAIL, RAIL, TABLE.w, TABLE.h, pen => pen.sprite(way > 0 ? BACK : FISH, Math.round(x), y + Math.round(Math.sin(time + i) * 3), { x: 'sky' }));
      })
    }
  },
  {
    id: 'cloth-night', name: 'Night sky', says: 'Make a wish, then a pot', price: 170,
    look: {
      ink: 'slate', line: 'white', mark: 'yellow',
      wood: (s, t) => (t === 8 ? 'silver' : chance(s, t) < 0.05 ? 'white' : chance(t + 9, s) < 0.07 ? 'blue' : chance(t, s + 3) < 0.05 ? 'purple' : 'black'),
      cloth: (x, y) => (LINED.some(([a, b]) => between(x, y, a, b)) ? 'silver' : undefined),
      moves: (pen, time) => {
        STARS.forEach(([x, y], i) => pen.sprite(Math.floor(time * 1.5 + i * 1.7) % 4 ? ['.x.', 'xxx', '.x.'] : ['x.x', '.x.', 'x.x'], RAIL + x - 1, RAIL + y - 1, { x: 'silver' }));
        // One falls now and then
        const part = mod(time, 7);
        if (part < 0.7) for (let i = 0; i < 9; i++) pen.rect(RAIL + Math.round(210 - part * 190 + i * 2), RAIL + Math.round(8 + part * 90 - i), 2, 1, i < 3 ? 'mist' : 'silver');
      }
    }
  },
  {
    id: 'cloth-clover', name: 'Pot of gold', says: 'Four leaves, and bars of it', price: 240,
    look: {
      ink: 'green', line: 'white', mark: 'white',
      wood: (s, t) => (t === 8 || mod(s, 16) === 0 ? 'brown' : t === 0 || mod(s, 16) === 1 ? 'white' : t === 7 || mod(s, 16) === 15 ? 'orange' : 'yellow'),
      cloth: strewn(CLOVER, 26, 17, { x: 'teal' }),
      moves: (pen, time) => {
        // It shines as you walk past
        const at = mod(time * 60, 420);
        for (const y of [0, WHOLE.h - RAIL]) for (let t = 1; t < 7; t++) if (at - t < WHOLE.w) pen.rect(Math.round(at - t), y + t, 3, 1, 'white');
      }
    }
  },
  {
    id: 'table-mahogany', name: 'Mahogany', says: 'Brass corners and deep red wood', price: 320,
    look: {
      ink: 'teal', line: 'white', mark: 'yellow',
      wood: (s, t, long) => (s < 15 || s >= long - 15 ? (t === 0 ? 'white' : t === 8 || t === 7 ? 'orange' : 'yellow') : t === 7 ? 'yellow' : t === 8 ? 'black' : grain(s, t, 0.22, 21) ? 'black' : (s + t) % 2 ? 'red' : 'brown'),
      cloth: lattice(22, 'green')
    }
  },
  {
    id: 'table-walnut', name: 'Walnut', says: 'Dark wood and the family tartan', price: 430,
    look: {
      ink: 'green', line: 'white', mark: 'white',
      wood: (s, t) => (t === 8 ? 'silver' : Math.abs(mod(s, 24) - 12) + Math.abs(t - 4) < 3 ? 'silver' : t === 4 ? 'silver' : grain(s, t, 0.3, 19) ? 'black' : (s + t) % 2 ? 'brown' : 'black'),
      cloth: (x, y) => { const a = mod(x, 28), b = mod(y, 28); return a === 21 || b === 21 ? 'silver' : (a < 10 && b < 10) || ((a < 10 || b < 10) && mod(x + y, 4) < 2) ? 'teal' : undefined; }
    }
  },
  {
    id: 'table-marble', name: 'Marble', says: 'It took nine people to carry', price: 600,
    look: {
      ink: 'sky', line: 'black', mark: 'orange',
      wood: (s, t) => (t === 0 || t === 7 ? 'yellow' : t === 8 ? 'orange' : Math.abs(Math.sin(s * 0.09 + t * 0.55 + Math.sin(s * 0.031) * 4)) < 0.09 ? 'slate' : Math.abs(Math.sin(s * 0.06 - t * 0.4)) < 0.2 ? 'silver' : chance(Math.floor(s / 5), t) < 0.3 ? 'mist' : 'white'),
      // A border like an old temple's
      cloth: (x, y, w, h) => {
        const far = Math.min(x, y, w - 1 - x, h - 1 - y), s = far === y || far === h - 1 - y ? x : y;
        return far === 7 || far === 15 || (far > 8 && far < 14 && ['xxxxxx.', '.....x.', '.xxx.x.', '.x...x.', '.xxxxx.'][far - 9][mod(s, 7)] === 'x') ? 'mist' : undefined;
      }
    }
  },
  {
    id: 'table-lava', name: 'Volcano', says: 'Mind your sleeves', price: 850,
    look: {
      ink: 'slate', line: 'white', mark: 'yellow',
      wood: (s, t) => { const hot = Math.abs(Math.sin(s * 0.13 + Math.sin(t * 0.9) * 1.6)); return t === 8 ? 'orange' : hot < 0.1 ? 'yellow' : hot < 0.24 ? 'orange' : hot < 0.34 ? 'red' : chance(Math.floor(s / 3), Math.floor(t / 2)) < 0.35 ? 'slate' : 'black'; },
      cloth: (x, y) => (cracked(x, y) ? 'black' : undefined),
      moves: (pen, time) => HOT.forEach(([x, y], i) => { const glow = Math.sin(time * 1.3 + x * 0.05 + i); if (glow > 0.2) pen.rect(RAIL + x, RAIL + y, 1, 1, glow > 0.85 ? 'orange' : 'red'); })
    }
  },
  {
    id: 'table-neon', name: 'Arcade', says: 'All the lights, all night long', price: 1150,
    look: {
      ink: 'slate', line: 'white', mark: 'black',
      wood: (_, t) => (t === 0 ? 'purple' : t === 8 ? 'pink' : 'black'),
      cloth: (x, y) => (mod(x, 17) === 0 || mod(y, 16) === 0 ? 'purple' : undefined),
      moves: (pen, time) => BULBS.forEach(([x, y], i) => pen.rect(x, y, 2, 2, (['pink', 'yellow', 'lime', 'sky', 'slate', 'slate'] as const)[mod(i - Math.floor(time * 7), 6)]))
    }
  },
  {
    id: 'table-royal', name: 'Ebony and gold', says: 'By appointment to the king', price: 1500,
    look: {
      ink: 'green', line: 'white', mark: 'red',
      wood: (s, t, long) => { const d = Math.abs(mod(s, 20) - 10) + Math.abs(t - 4) * 1.5; return s < 12 || s >= long - 12 ? (t === 0 ? 'white' : (s + t) % 5 ? 'yellow' : 'orange') : t === 0 || t === 8 ? 'yellow' : d < 2 ? 'red' : d < 5 ? 'yellow' : t === 1 || t === 7 ? 'orange' : 'black'; },
      cloth: strewn(['x..x..x', 'xx.x.xx', 'xxxxxxx', 'xxxxxxx', '.......', 'xxxxxxx'], 32, 22, { x: 'teal' }),
      moves: (pen, time) => {
        const i = Math.floor(time * 1.5) % 12, x = 24 + ((i * 7) % 12) * 18, y = i % 2 ? 2 : WHOLE.h - 7;
        pen.sprite(['..x..', '..x..', 'xxxxx', '..x..', '..x..'], x, y, { x: 'white' });
      }
    }
  }
]);
/** The one in use, or the place's own */
export const lookOf = (id: string, own: Look): Look => DESIGNS.find(d => d.id === id)?.look ?? own;

const painted = new Map<string, WeakMap<Look, Uint8Array>>();
/** All of a table that stays as it is, painted once. `rail`: how much of its size the wood takes, less for a small one */
const paint = (look: Look, w: number, h: number, rail: number) => {
  const name = `${w} ${h} ${rail}`, had = painted.get(name)?.get(look);
  if (had) return had;
  const dots = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const deep = Math.min(x, y, w - 1 - x, h - 1 - y), flat = deep === y || deep === h - 1 - y;
    const ink = deep < rail ? look.wood(flat ? x : y, rail === RAIL ? deep : Math.round((deep / (rail - 1)) * 8), flat ? w : h) : look.cloth?.(x - rail, y - rail, w - rail * 2, h - rail * 2) ?? look.ink;
    dots[y * w + x] = INKS.indexOf(ink);
  }
  if (!painted.has(name)) painted.set(name, new WeakMap());
  painted.get(name)!.set(look, dots);
  return dots;
};
/** The whole table but for its pockets */
export const drawDesign = (pen: Pen, look: Look, x: number, y: number, time: number) => {
  pen.picture(paint(look, WHOLE.w, WHOLE.h, RAIL), WHOLE.w, WHOLE.h, x, y, true);
  if (look.moves) pen.within(x, y, WHOLE.w, WHOLE.h, pen => look.moves!(pen, time));
  // The marks along the wood
  for (let i = 1; i < 8; i++) if (i !== 4) for (const dy of [3, WHOLE.h - 5]) pen.rect(x + RAIL + Math.round((TABLE.w / 8) * i), y + dy, 2, 2, look.mark);
  for (let i = 1; i < 4; i++) for (const dx of [3, WHOLE.w - 5]) pen.rect(x + dx, y + RAIL + Math.round((TABLE.h / 4) * i), 2, 2, look.mark);
};
/** A corner's worth of it, for the shop */
export const drawSample = (pen: Pen, look: Look, x: number, y: number, w: number, h: number) => pen.picture(paint(look, w, h, 6), w, h, x, y, true);
