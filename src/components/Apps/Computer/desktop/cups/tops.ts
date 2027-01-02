// The top of the table in Cups: a place has its own, and one that is bought goes
// along to all of them. Each is painted once, flat, and then seen from wherever
// whoever throws is standing, or from anywhere on the way round it, as the table
// turns between two people (Alex, 2027-01-02). Pure but for the pen.
import { sells, type Ware } from '../hall/purse';
import { INKS, type Ink, type Pen } from '../pen';
import { disc } from '../shapes';
import { TABLE } from './flight';
import { alongAt, MIDDLE, see, sizeAt, turnedBy } from './looks';

const { half: HALF, long: LONG } = TABLE;
/** A spot of the table, for what moves on it: where that is on the screen */
type Place = (x: number, u: number) => { x: number; y: number; s: number };
export interface Look {
  ink: Ink;
  line: Ink;
  edge: Ink;
  /** What is on it there, if not its ink: across from its middle, and along from the near end */
  paint?: (x: number, u: number) => Ink | undefined;
  moves?: (pen: Pen, place: Place, time: number) => void;
}
export interface Top extends Ware, Look {}

/** The same for the same numbers, from 0 up to 1 */
const chance = (a: number, b: number) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
/** Smooth hills of it, and smaller ones on those */
const hills = (x: number, y: number) => {
  const ix = Math.floor(x), iy = Math.floor(y), ease = (n: number) => n * n * (3 - 2 * n), fx = ease(x - ix), fy = ease(y - iy), row = (at: number) => chance(ix, at) * (1 - fx) + chance(ix + 1, at) * fx;
  return row(iy) * (1 - fy) + row(iy + 1) * fy;
};
const rough = (x: number, y: number) => hills(x, y) * 0.55 + hills(x * 2.1 + 9, y * 2.1) * 0.3 + hills(x * 4.3, y * 4.3 + 5) * 0.15;
/** Between two inks, more of one the more there is */
const mixed = (x: number, u: number, much: number) => much > [0.2, 0.7, 0.95, 0.45][(Math.floor(x * 1.4) & 1) + (Math.floor(u * 0.9) & 1) * 2];

export const planks = (ink: Ink) => (x: number) => (Math.abs(((x + HALF) % 20) - 0.6) < 0.6 && x > -HALF + 5 ? ink : undefined);
export const checks = (ink: Ink) => (x: number, u: number) => ((Math.floor((x + HALF) / (HALF / 3)) + Math.floor(u / 20)) % 2 ? ink : undefined);

/** Clouds from above, each some puffs: where, and how large */
const PUFFS = [[-30, 24, 15], [26, 52, 17], [-22, 88, 16], [34, 112, 13], [-4, 140, 16], [-38, 158, 12], [32, 176, 16], [-16, 196, 11], [6, 10, 11]].flatMap(([x, u, r], n) =>
  [[0, 0, 1], [-0.85, 0.18, 0.66], [0.85, 0.14, 0.72], [-0.3, 0.6, 0.68], [0.42, 0.5, 0.6]].map(([dx, du, part], i) => ({ x: x + dx * r, u: u + du * r * 1.5, r: r * part * (0.9 + chance(n, i) * 0.2) })));
const clouds = (x: number, u: number): Ink | undefined => {
  let over = false, shade = true;
  for (const puff of PUFFS) {
    const dx = x - puff.x, du = (u - puff.u) / 1.6, far = Math.hypot(dx, du);
    if (far > puff.r) continue;
    over = true;
    // Grey where it turns away underneath, unless another puff is on top of it
    if (du > -puff.r * 0.35 || far < puff.r * 0.6) shade = false;
  }
  return over ? (shade ? 'mist' : 'white') : rough(x / 30 + 3, u / 46) > 0.6 && mixed(x, u, 0.3) ? 'white' : undefined;
};
const star = (x: number, u: number, often: number): Ink | undefined => {
  const cx = Math.floor(x / 4), cu = Math.floor(u / 6);
  if (chance(cx, cu + 50) > often) return undefined;
  return Math.hypot(x - (cx + 0.5) * 4, (u - (cu + 0.5) * 6) / 1.8) < 0.9 ? (chance(cu, cx) < 0.25 ? 'yellow' : 'white') : undefined;
};
const nebula = (x: number, u: number): Ink | undefined => {
  const px = x / 24 + 4, pu = u / 42, much = rough(px + rough(pu, px) * 1.6, pu + rough(px + 7, pu) * 1.4), cool = rough(px * 0.8 + 20, pu * 0.8 + 3);
  const light = star(x, u, 0.05);
  if (light) return light;
  // From the dark outwards: a veil, a glow, and the hot middle of it
  if (much > 0.66) return mixed(x, u, (much - 0.66) * 14) ? 'white' : 'pink';
  if (much > 0.56) return mixed(x, u, (much - 0.56) * 11) ? 'pink' : cool > 0.52 ? 'blue' : 'purple';
  if (much > 0.42) return mixed(x, u, (much - 0.42) * 9) ? (cool > 0.52 ? 'blue' : 'purple') : 'black';
  return undefined;
};
/** Round the sun, the nearest first: how far, how large, how quick, and where each begins. They look round from where you stand */
const PLANETS: readonly { far: number; r: number; quick: number; from: number; ink: Ink; on?: Ink; ring?: Ink }[] = [
  { far: 14, r: 1.7, quick: 0.5, from: 1, ink: 'silver' }, { far: 20, r: 2.6, quick: 0.36, from: 4, ink: 'orange' }, { far: 26.5, r: 2.8, quick: 0.28, from: 2.4, ink: 'sky', on: 'green' },
  { far: 32, r: 2.1, quick: 0.22, from: 5.4, ink: 'red' }, { far: 38, r: 4.6, quick: 0.13, from: 0.4, ink: 'yellow', on: 'brown' }, { far: 45, r: 3.7, quick: 0.09, from: 3.4, ink: 'orange', ring: 'mist' }
];
const DEEP = 2.05;
const orbits = (x: number, u: number): Ink | undefined => {
  const far = Math.hypot(x, (u - LONG / 2) / DEEP);
  if (PLANETS.some(p => Math.abs(far - p.far) < 0.45)) return 'slate';
  return star(x, u, 0.045) ?? (rough(x / 26, u / 40 + 9) > 0.6 && mixed(x, u, 0.3) ? 'purple' : undefined);
};
const planets = (pen: Pen, place: Place, time: number) => {
  const sun = place(0, LONG / 2), glow = Math.sin(time * 1.6) * 0.6;
  disc(pen, sun.x, sun.y, (9.4 + glow) * sun.s, 'orange');
  disc(pen, sun.x, sun.y, 8 * sun.s, 'yellow');
  disc(pen, sun.x - 2 * sun.s, sun.y - 2.4 * sun.s, 2.6 * sun.s, 'white');
  for (const { far, r, quick, from, ink, on, ring } of PLANETS) {
    const a = from + time * quick, { x, y, s } = place(Math.cos(a) * far, LONG / 2 + Math.sin(a) * far * DEEP), wide = Math.round(r * s);
    disc(pen, x, y, r * s + 1, 'black');
    disc(pen, x, y, r * s, ink);
    if (on) for (const dy of r > 4 ? [-0.45, 0.3] : [0]) pen.rect(Math.round(x - wide * 0.7), Math.round(y + dy * r * s), Math.round(wide * 1.3), Math.max(1, Math.round(s * 0.9)), on);
    if (ring) pen.rect(Math.round(x) - wide - 4, Math.round(y), wide * 2 + 8, 1, ring);
  }
};

export const TOPS: readonly Top[] = sells<Top>([
  { id: 'top', name: 'The place\'s own', says: 'Each place has another', price: 0, ink: 'mist', line: 'white', edge: 'slate' },
  { id: 'top-green', name: 'Table tennis', says: 'Somebody took the net', price: 40, ink: 'green', line: 'white', edge: 'black', paint: (x, u) => (Math.abs(x) < 0.9 || Math.abs(u - 100) < 1.8 ? 'white' : undefined) },
  { id: 'top-picnic', name: 'Picnic cloth', says: 'Ants not included', price: 80, ink: 'white', line: 'red', edge: 'red', paint: checks('pink') },
  { id: 'top-pool', name: 'Cloud nine', says: 'Please throw softly up here', price: 130, ink: 'sky', line: 'white', edge: 'blue', paint: clouds },
  { id: 'top-disco', name: 'Dance floor', says: 'For a ball, naturally', price: 190, ink: 'purple', line: 'yellow', edge: 'black', paint: checks('pink') },
  { id: 'top-space', name: 'Solar system', says: 'Ours, and not to scale', price: 280, ink: 'black', line: 'sky', edge: 'purple', paint: orbits, moves: planets },
  { id: 'top-nebula', name: 'Nebula', says: 'Where the stars are made', price: 420, ink: 'black', line: 'pink', edge: 'purple', paint: nebula }
]);

// ---- Flat, two dots to its measure, once
const FINE = 2, FLAT = new WeakMap<Look, Uint8Array>();
const flat = (look: Look) => {
  let dots = FLAT.get(look);
  if (dots) return dots;
  const w = HALF * 2 * FINE, h = LONG * FINE, no = (ink: Ink) => INKS.indexOf(ink), [ink, line, edge] = [no(look.ink), no(look.line), no(look.edge)];
  dots = new Uint8Array(w * h);
  for (let i = 0; i < dots.length; i++) {
    const x = ((i % w) + 0.5) / FINE - HALF, u = (Math.floor(i / w) + 0.5) / FINE, side = HALF - Math.abs(x), end = Math.min(u, LONG - u), on = look.paint?.(x, u);
    dots[i] = side < 1.3 || end < 1.5 ? edge : (side > 2.8 && side < 4.2 && end > 4.5) || (end > 4.5 && end < 7 && side > 2.8) ? line : on ? no(on) : ink;
  }
  FLAT.set(look, dots);
  return dots;
};
const KEPT = new WeakMap<Look, Map<string, Uint8Array>>();
/** From one line of the screen to another, with the floor round it. `way`: how far it has turned */
export const drawTop = (pen: Pen, look: Look, far: number, bottom: number, { way = 0, floor, bits = floor, time = 0 }: { way?: number; floor: Ink; bits?: Ink; time?: number }) => {
  const from = Math.round(far), high = bottom - from, wide = MIDDLE * 2, still = Math.abs(Math.sin(way)) < 1e-6, key = `${from} ${bottom} ${Math.round(way * 1000)} ${floor} ${bits}`;
  let mine = KEPT.get(look);
  if (!mine) KEPT.set(look, (mine = new Map()));
  let dots = mine.get(key);
  if (!dots) {
    const face = flat(look), ground = INKS.indexOf(floor), edge = INKS.indexOf(look.edge), c = Math.cos(way), s = Math.sin(way), w = HALF * 2 * FINE;
    dots = new Uint8Array(wide * high).fill(ground);
    const bit = INKS.indexOf(bits!), under = new Uint8Array(wide);
    for (let i = 0; i < 26; i++) {
      const y = 3 + ((i * i * 5) % 150), x = (((i * 83 + Math.round((way / Math.PI) * wide)) % wide) + wide) % wide;
      if (y < high) for (let n = 0; n < 3 && x + n < wide; n++) dots[y * wide + x + n] = bit;
    }
    for (let y = 0; y < high; y++) {
      const z = alongAt(y, 0), size = sizeAt(z);
      for (let px = 0; px < wide; px++) {
        // Back from where it is seen to where that is on the table
        const wx = (px + 0.5 - MIDDLE) / size, wz = z - LONG / 2, x = wx * c - wz * s, u = wx * s + wz * c + LONG / 2, at = y * wide + px;
        if (Math.abs(x) < HALF && u >= 0 && u < LONG) dots[at] = face[Math.floor(u * FINE) * w + Math.floor((x + HALF) * FINE)];
        // How thick it is, under whatever is nearest
        else if (under[px]) dots[at] = edge;
        under[px] = Math.abs(x) < HALF && u >= 0 && u < LONG ? 5 : Math.max(0, under[px] - 1);
      }
    }
    if (still) {
      if (mine.size > 30) mine.clear();
      mine.set(key, dots);
    }
  }
  pen.picture(dots, wide, high, 0, from, still);
  look.moves?.(pen, (x, u) => { const p = turnedBy(x, u, way); return see(p.x, p.z, 0, far); }, time);
};
/** All of it, small and lying on its side, as the shop has it */
export const drawSample = (pen: Pen, look: Look, x: number, y: number, w: number, h: number, time = 0) => {
  const face = flat(look), wide = HALF * 2 * FINE, key = `sample ${w} ${h}`;
  let mine = KEPT.get(look);
  if (!mine) KEPT.set(look, (mine = new Map()));
  let dots = mine.get(key);
  if (!dots) {
    dots = new Uint8Array(w * h);
    for (let i = 0; i < dots.length; i++) dots[i] = face[Math.floor((((i % w) + 0.5) / w) * LONG * FINE) * wide + Math.floor(((Math.floor(i / w) + 0.5) / h) * wide)];
    mine.set(key, dots);
  }
  pen.picture(dots, w, h, x, y, true);
  pen.frame(x - 1, y - 1, w + 2, h + 2, 'black');
  look.moves?.(pen, (px, u) => ({ x: x + (u / LONG) * w, y: y + (px / HALF + 1) * (h / 2), s: h / 100 }), time);
};
