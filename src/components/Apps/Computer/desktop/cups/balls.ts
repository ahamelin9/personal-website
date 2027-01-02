// The balls of Cups, which also help a little: what each costs, and how it is
// painted, a dot at a time, at any size. Pure but for the pen.
import { sells, type Ware } from '../hall/purse';
import type { Ink, Pen } from '../pen';

/** The ink at a dot, from -1 to 1 across and down, for a ball that has turned so far */
type Paint = (x: number, y: number, turned: number) => Ink;
/** `grip`: how much of the way a throw that is nearly right is put right */
export interface Ball extends Ware { grip: number; /** One in a row already */ warm?: true; /** Its edge, if not black */ edge?: Ink; paint: Paint; trail?: readonly Ink[] }

const near = (x: number, y: number, cx: number, cy: number, r: number) => Math.hypot(x - cx, y - cy) < r;
/** A dot as it lies on a ball that has turned */
const spun = (x: number, y: number, turned: number, by = 0.8): [number, number] => {
  const c = Math.cos(turned * by), s = Math.sin(turned * by);
  return [x * c + y * s, y * c - x * s];
};
/** Nine by nine, over its ink, as the first ones were drawn */
const art = (ink: Ink, rows: readonly string[], key: Record<string, Ink>): Paint => (x, y, turned) => {
  const [px, py] = spun(x, y, turned, Math.PI / 2), at = (n: number) => Math.max(0, Math.min(8, Math.floor((n + 1) * 4.5)));
  return key[rows[at(py)][at(px)]] ?? ink;
};
const HOLES = [[0, 0], [0.62, 0.08], [-0.58, 0.2], [0.2, 0.62], [-0.22, -0.6], [0.5, -0.52], [-0.42, 0.72]] as const;
/** A ghost: a round head, a skirt with points, and eyes */
const ghost = (x: number, y: number, cx: number, cy: number, size: number): Ink | undefined => {
  const dx = (x - cx) / size, dy = (y - cy) / size;
  if (near(dx, dy, -0.38, -0.1, 0.3) || near(dx, dy, 0.38, -0.1, 0.3)) return 'black';
  return dy < 0 ? (Math.hypot(dx, dy) < 1 ? 'white' : undefined) : Math.abs(dx) < 1 && dy < 1 - Math.abs(Math.sin(dx * 4.7)) * 0.4 ? 'white' : undefined;
};
/** Creases: the nearest of these says which way that bit of the paper faces */
const FOLDS: readonly (readonly [number, number, Ink])[] = [[-0.5, -0.5, 'white'], [0.25, -0.62, 'mist'], [0.72, -0.1, 'white'], [-0.1, -0.08, 'mist'], [-0.75, 0.15, 'silver'], [0.3, 0.3, 'white'], [-0.3, 0.55, 'white'], [0.55, 0.66, 'silver'], [0.05, 0.9, 'mist']];

export const THROWN: readonly Ball[] = sells<Ball>([
  { id: 'ball', name: 'Plain ball', says: 'Light, white and honest', price: 0, grip: 0.25, paint: (x, y) => (x + y > 0.85 ? 'silver' : x + y > 0.5 ? 'mist' : 'white') },
  {
    // For the tossing of paper on the first phones with games (Alex)
    id: 'ball-paper', name: 'Crumpled paper', says: 'Straight from the office bin', price: 30, grip: 0.29,
    paint: (x, y, turned) => {
      const [px, py] = spun(x, y, turned), [first, second] = FOLDS.map(([fx, fy, ink]) => ({ far: Math.hypot(px - fx, py - fy), ink })).sort((a, b) => a.far - b.far);
      return second.far - first.far < 0.07 ? 'slate' : first.ink;
    }
  },
  { id: 'ball-tennis', name: 'Fuzzy ball', says: 'A better grip, so a better aim', price: 60, grip: 0.33, paint: art('lime', ['.........', '..w......', '...w.....', '....w....', '....w....', '....w....', '...w.....', '..w......', '.........'], { w: 'white' }) },
  {
    id: 'ball-pickle', name: 'Pickleball', says: 'Full of holes, like their excuses', price: 100, grip: 0.36,
    paint: (x, y, turned) => {
      const [px, py] = spun(x, y, turned);
      return HOLES.some(([hx, hy]) => near(px, py, hx, hy, 0.17)) ? 'green' : x + y > 0.8 ? 'lime' : near(x, y, -0.45, -0.5, 0.16) ? 'white' : 'yellow';
    }
  },
  { id: 'ball-hoop', name: 'Little hooper', says: 'Aims better still', price: 160, grip: 0.4, paint: art('orange', ['....k....', '.k..k..k.', '..k.k.k..', '..k.k.k..', 'kkkkkkkkk', '..k.k.k..', '..k.k.k..', '.k..k..k.', '....k....'], { k: 'black' }) },
  {
    id: 'ball-pearl', name: 'Pearl', says: 'An oyster is looking for it', price: 260, grip: 0.43, edge: 'slate',
    // It shines from one side however it turns
    paint: (x, y) => {
      const lit = Math.hypot(x + 0.38, y + 0.42);
      // A rosy band between the light and the shade
      return lit < 0.24 ? 'white' : lit < 0.62 ? 'mist' : lit < 0.72 ? 'white' : lit < 1.02 ? 'pink' : lit < 1.16 ? 'mist' : 'silver';
    }
  },
  {
    id: 'ball-eye', name: 'Eyeball', says: 'It can see the cups itself', price: 380, grip: 0.47,
    // It doesn't turn over as it flies, but looks all round
    paint: (x, y, turned) => {
      const cx = turned ? Math.cos(turned * 0.9) * 0.3 : 0, cy = turned ? Math.sin(turned * 0.9) * 0.3 : -0.14, far = Math.hypot(x - cx, y - cy), round = Math.atan2(y - cy, x - cx);
      if (near(x, y, cx - 0.17, cy - 0.19, 0.14)) return 'white';
      if (far < 0.25) return 'black';
      if (far < 0.47) return Math.sin(round * 9) > 0.45 ? 'blue' : 'sky';
      if (far < 0.58) return 'blue';
      // Red at its edge, where it is tired
      const out = Math.hypot(x, y), vein = Math.abs(Math.sin(Math.atan2(y, x) * 2.5 + Math.sin(out * 9) * 0.35));
      return out > 0.68 && vein < 0.13 ? 'red' : out > 0.86 && x + y > 0.2 ? 'pink' : 'white';
    }
  },
  { id: 'ball-comet', name: 'Comet', says: 'Starts every game warmed up', price: 750, grip: 0.47, warm: true, paint: art('sky', ['.........', '...ww....', '..ww.....', '..w......', '......b..', '.....bb..', '....bb...', '.........', '.........'], { w: 'white', b: 'blue' }), trail: ['sky', 'white', 'blue'] },
  {
    // A bowling ball with souls in it (Alex, from a cartoon they like). This one is our own
    id: 'ball-soul', name: 'Soul ball', says: 'They only want to help', price: 1100, grip: 0.51, warm: true, edge: 'purple',
    paint: (x, y, turned) => {
      const go = turned * 0.5, out = Math.hypot(x, y);
      if (near(x, y, -0.5, -0.56, 0.13)) return 'white';
      if (out > 0.86) return 'teal';
      // One large enough to be seen in the hand, and two behind it
      for (const [far, at, size] of [[0.12, 1.2, 0.5], [0.6, 3.5, 0.24], [0.62, 5.6, 0.22]]) {
        const ink = ghost(x, y, Math.cos(at + go) * far, Math.sin(at + go) * far, size);
        if (ink) return ink;
      }
      return Math.sin(Math.atan2(y, x) * 3 + out * 8 - go * 2) > 0.55 ? 'teal' : 'black';
    },
    trail: ['teal', 'white', 'lime']
  },
  { id: 'ball-gold', name: 'Golden ball', says: 'The best aim, and warmed up', price: 1500, grip: 0.55, warm: true, paint: art('yellow', ['.........', '...ww....', '..w......', '....o....', '..ooooo..', '...ooo...', '...o.o...', '.........', '.........'], { w: 'white', o: 'orange' }), trail: ['yellow', 'orange', 'white'] }
]);
export const ballOf = (id: string) => THROWN.find(b => b.id === id) ?? THROWN[0];
/** So many dots across */
export const drawBall = (pen: Pen, { paint, edge = 'black' }: Ball, x: number, y: number, wide: number, turned = 0) => {
  const r = wide / 2, left = Math.round(x - r), top = Math.round(y - r), size = Math.round(wide);
  for (let dy = 0; dy < size; dy++) {
    const half = Math.sqrt(Math.max(0, r * r - (dy + 0.5 - r) ** 2)), from = Math.round(r - half), to = Math.round(r + half);
    if (to <= from) continue;
    pen.rect(left + from - 1, top + dy, to - from + 2, 1, edge);
    const at = (dx: number) => paint(((dx + 0.5) / size) * 2 - 1, ((dy + 0.5) / size) * 2 - 1, turned);
    for (let dx = from, now = at(from); dx < to;) {
      let end = dx + 1, next: Ink | undefined;
      while (end < to && (next = at(end)) === now) end++;
      pen.rect(left + dx, top + dy, end - dx, 1, now);
      dx = end;
      if (next) now = next;
    }
  }
  pen.rect(left + Math.round(size * 0.3), top - 1, Math.round(size * 0.4), 1, edge);
  pen.rect(left + Math.round(size * 0.3), top + size, Math.round(size * 0.4), 1, edge);
};
