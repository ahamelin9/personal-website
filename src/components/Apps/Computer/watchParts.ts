// What a watch is put together from: hands, dials, markers, cases and bands.
// watches.ts picks one of each for a watch, and watchmaker.ts builds it, so any
// of these goes with any other. Everything is in the dial's own radius, facing
// z, with 12 up. Measured off photos of the real thing (Alex sent them, 2026-12-31).
import { BoxGeometry, BufferGeometry, PlaneGeometry, Shape, SplineCurve, Vector2 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { WATCH_COLOURS as W } from './palette';

export type Pen = CanvasRenderingContext2D;
/** The dial's radius on its canvas, in pixels */
export const R = 384;
type Point = [x: number, y: number];
/** Steel, by how it is finished, or a colour for what isn't steel */
export type Finish = 'mirror' | 'polished' | 'brushed' | 'groove' | 'bright' | 'lume' | { colour: string; rough: number };

const shape = (...points: Point[]) => new Shape(points.map(p => new Vector2(...p)));
/** The same on both sides of the middle, from the right side's points, going up */
const even = (...right: Point[]) => shape(...right, ...right.map(([x, y]): Point => [-x, y]).reverse());
/** Straight, or narrower towards its end */
export const stick = (from: number, to: number, wide: number, tip = wide) => even([wide / 2, from], [tip / 2, to]);
/** A smooth line through all of them */
const smooth = (points: Point[], steps = 40) => new SplineCurve(points.map(p => new Vector2(...p))).getPoints(steps).map((p): Point => [Math.max(0.002, p.x), p.y]);

// ---- Hands
export interface Hand {
  /** Its outline, pointing up from the middle */
  steel: Shape;
  /** The parts of it that glow */
  lume: Shape[];
}
export interface Seconds {
  long: number;
  wide: number;
  /** What balances it, behind the middle */
  tail: Shape;
  /** Written along it, too small to read but in the drawer */
  says?: string;
}
const EDGE = 0.013;
/** What is between `from` and `to` of a hand with this right side, in from its edge */
const pane = (side: Point[], from: number, to: number) => {
  const at = (y: number): Point => {
    const i = Math.max(1, side.findIndex(p => p[1] >= y)), [[ax, ay], [bx, by]] = [side[i - 1], side[i]];
    return [ax + ((bx - ax) * (y - ay)) / (by - ay || 1), y];
  };
  return even(...[at(from), ...side.filter(([, y]) => y > from && y < to), at(to)].map(([x, y]): Point => [Math.max(0.003, x - EDGE), y]));
};
/** A cathedral hour hand, like the window: a round leaf with a petal to each side, and a needle for its tip */
export const cathedralHour = (): Hand => {
  const right: Point[] = [[0.034, 0], [0.032, 0.25], ...smooth([[0.034, 0.275], [0.07, 0.31], [0.089, 0.365], [0.079, 0.42], [0.05, 0.47], [0.026, 0.52], [0.009, 0.565]]), [0.006, 0.6], [0.003, 0.7]];
  // Each petal, between the leaf's edge and the steel that crosses it
  const petal = (s: number) => shape(...smooth([[0.012, 0.292], [0.05, 0.312], [0.073, 0.365], [0.064, 0.413], [0.044, 0.44]], 20).map(([x, y]): Point => [x * s, y]), ...smooth([[0.034, 0.43], [0.009, 0.375], [0.007, 0.32]], 12).map(([x, y]): Point => [x * s, y]));
  return { steel: even(...right), lume: [pane(right, 0.09, 0.252), petal(1), petal(-1), even([0.004, 0.4], [0.034, 0.458], [0.014, 0.52], [0.003, 0.55])] };
};
/** …and its minute hand, which widens all the way to its needle */
export const cathedralMinute = (): Hand => {
  const right: Point[] = [[0.026, 0], [0.027, 0.18], [0.049, 0.61], [0.047, 0.635], [0.008, 0.7], [0.006, 0.74], [0.003, 0.93]];
  return { steel: even(...right), lume: [pane(right, 0.1, 0.19), pane(right, 0.202, 0.45), pane(right, 0.462, 0.675)] };
};
/** A stick, painted from `lit` on */
export const baton = (long: number, wide: number, lit: number): Hand => ({ steel: stick(-0.17, long, wide), lume: [stick(lit, long - 0.02, wide * 0.6)] });
/** A small leaf, and a plain end */
export const leafTail = () => even([0.004, -0.235], [0.026, -0.17], [0.016, -0.14], [0.012, 0]);
export const stickTail = () => stick(-0.25, 0, 0.036);

// ---- Dials
/** `count` times round the dial, 12 first and up */
const round = (c: Pen, count: number, draw: (i: number) => void) => {
  for (let i = 0; i < count; i++) {
    c.save();
    c.rotate((i / count) * Math.PI * 2);
    draw(i);
    c.restore();
  }
};
export interface Dial {
  /** The colours it comes in, the first of which it starts with */
  colours: readonly string[];
  /** What is printed on it. `lume`: only what glows, white on black */
  print: (c: Pen, colour: string, lume: boolean) => void;
  /** What stands up from it. Without them it is the print that glows */
  markers?: (put: (geometry: BufferGeometry, face: Finish) => void) => void;
  /** The colour of its paint by day, and what it glows like in the dark */
  paint: string;
  glow: string;
}
const letters = (c: Pen, high: number, weight: string) => {
  // A capital is about 0.72 of the size a font is set in
  c.font = `${weight} ${(R * high) / 0.72}px "Helvetica Neue", Arial, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
};
/** Numbers for the hours, wide and open, inside a fine scale with a number at each five minutes */
export const fieldDial: Dial = {
  colours: [W.black], paint: W.cream, glow: W.green,
  print: (c, colour, lume) => {
    if (!lume) {
      c.fillStyle = colour;
      c.fillRect(-R, -R, R * 2, R * 2);
      c.fillStyle = W.gold;
      // A line to each minute, but where its number goes, and four short ones between
      round(c, 300, i => {
        const short = i % 5 || i % 25 === 0;
        c.fillRect(short ? -0.9 : -1.4, -R * 0.965, short ? 1.8 : 2.8, R * (short ? 0.036 : 0.08));
      });
      letters(c, 0.056, '500');
      for (let n = 1; n <= 12; n++) {
        const low = n > 3 && n < 9;
        c.save();
        c.rotate((n / 12) * Math.PI * 2);
        c.translate(0, -R * 0.88);
        // The right way up at the bottom, too
        if (low) c.rotate(Math.PI);
        c.scale(1.15, 1);
        c.fillText(`${n * 5}`, 0, R * 0.028);
        c.restore();
      }
    }
    c.fillStyle = lume ? W.white : W.cream;
    const HIGH = 0.152;
    letters(c, HIGH, 'bold');
    const WIDER = 1.22, BAR = 0.034, SPACE = 0.028;
    for (let n = 1; n <= 12; n++) {
      const turn = (n / 12) * Math.PI * 2, far = R * (n === 10 ? 0.69 : 0.725), digits = [...`${n}`];
      const wide = digits.map(d => (d === '1' ? BAR : (c.measureText(d).width / R) * WIDER * 0.92));
      let x = -(wide.reduce((a, b) => a + b, 0) + SPACE * (digits.length - 1)) / 2;
      c.save();
      c.translate(Math.sin(turn) * far, -Math.cos(turn) * far);
      digits.forEach((d, i) => {
        // Its 1 is a bare stroke
        if (d === '1') c.fillRect(x * R, (-HIGH / 2) * R, BAR * R, HIGH * R);
        else {
          c.save();
          c.translate((x + wide[i] / 2) * R, (HIGH / 2) * R);
          c.scale(WIDER, 1);
          c.fillText(d, 0, 0);
          c.restore();
        }
        x += wide[i] + SPACE;
      });
      c.restore();
    }
  }
};
/** A framed stick to each hour, two at each quarter, with a square beyond it among the minutes. `dark`: the colours that are printed on in white */
export const batonDial = (colours: readonly string[], dark: readonly string[]): Dial => ({
  colours, paint: W.white, glow: W.blue,
  print: (c, colour, lume) => {
    if (lume) return;
    c.fillStyle = colour;
    c.fillRect(-R, -R, R * 2, R * 2);
    // Lacquer, a little deeper towards the edge
    const deep = c.createRadialGradient(0, 0, R * 0.35, 0, 0, R);
    deep.addColorStop(0, 'transparent');
    deep.addColorStop(1, W.ink);
    c.globalAlpha = 0.14;
    c.fillStyle = deep;
    c.fillRect(-R, -R, R * 2, R * 2);
    c.globalAlpha = 1;
    c.fillStyle = dark.includes(colour) ? W.white : W.ink;
    round(c, 60, i => (i % 5 ? c.fillRect(-R * 0.004, -R * 0.978, R * 0.008, R * 0.05) : c.fillRect(-R * 0.024, -R * 0.978, R * 0.048, R * 0.05)));
  },
  markers: put => {
    for (let i = 0; i < 12; i++) {
      const turn = (-i / 12) * Math.PI * 2, from = i % 3 ? 0.63 : 0.62, to = 0.89, mid = (from + to) / 2;
      for (const x of i % 3 ? [0] : [-0.043, 0.043]) {
        put(new RoundedBoxGeometry(0.08, to - from, 0.045, 1, 0.008).translate(x, mid, 0.0225).rotateZ(turn), 'bright');
        put(new PlaneGeometry(0.06, to - from - 0.024).translate(x, mid, 0.047).rotateZ(turn), 'lume');
      }
    }
  }
});

// ---- Cases
/** Rings, from the dial outwards: how far out and how high, in turn, each with a finish of its own */
export interface Case {
  rings: { points: Point[]; finish: Finish }[];
  /** How far out its side is, and how that is finished */
  out: number;
  side: Finish;
  /** The lug on the right at the top, seen from above, and how far up it leaves the case's side */
  lug: Shape;
  leaves: number;
  crown: { r: number; long: number; ridges: number };
  /** From one lug to the other across: what the band has to fit between */
  between: number;
}
/** A tool: brushed, with a sloping bezel that is polished, and lugs that the side sweeps out into */
export const fieldCase: Case = {
  rings: [
    { points: [[0.99, 0], [1, 0.05], [1.035, 0.115]], finish: 'groove' },
    { points: [[1.035, 0.115], [1.045, 0.128], [1.075, 0.128], [1.082, 0.118]], finish: 'brushed' },
    { points: [[1.082, 0.118], [1.18, 0.05], [1.184, 0.012]], finish: 'mirror' },
    { points: [[1.178, 0.014], [1.235, 0.008], [1.25, -0.008]], finish: 'brushed' }
  ],
  out: 1.25, side: 'brushed',
  lug: new Shape().moveTo(0.665, 0.8).lineTo(0.665, 1.53).lineTo(0.72, 1.53).quadraticCurveTo(0.81, 1.52, 0.835, 1.43).quadraticCurveTo(0.875, 1.02, 1.16, 0.47), leaves: 0.47,
  crown: { r: 0.205, long: 0.25, ridges: 16 }, between: 1.33
};
/** Smooth: a broad, domed bezel polished like a mirror, over lugs that run straight and flat to a square end */
export const domedCase: Case = {
  rings: [
    { points: [[0.99, 0], [1, 0.045], [1.05, 0.12]], finish: 'brushed' },
    { points: [[1.05, 0.12], [1.06, 0.145], [1.09, 0.168], [1.13, 0.175], [1.18, 0.162], [1.23, 0.125], [1.265, 0.07], [1.28, 0.005], [1.28, -0.02]], finish: 'mirror' }
  ],
  out: 1.285, side: 'polished',
  lug: shape([0.705, 0.8], [0.705, 1.515], [0.815, 1.515], [0.85, 1.475], [1.25, 0.3]), leaves: 0.3,
  crown: { r: 0.2, long: 0.17, ridges: 14 }, between: 1.41
};

// ---- Bands
/** A piece of a band: across, `wide` about `x`; along, `from` to `to`. `roll`: how round its edges are. `pad`: how much fuller it is in the middle */
export interface Slab { x?: number; wide: number; from: number; to: number; thick: number; up?: number; roll?: number; pad?: number; finish: Finish }
/** Lays one end of it, for a gap `between` the lugs. watchmaker.ts bends it over the cushion */
export type Band = (lay: (slab: Slab) => void, between: number) => void;
/** How far a band goes, from the edge of the dial, before it is out of sight */
export const LONG = 1.7;
/** Leather, padded, with a row of stitches down each side */
export const leather = (colour: string, thread: string): Band => (lay, between) => {
  const hide = { colour, rough: 0.55 }, cotton = { colour: thread, rough: 0.9 };
  lay({ wide: between - 0.02, from: 0.2, to: LONG, thick: 0.13, roll: 0.05, pad: 0.07, finish: hide });
  // Creased across, as leather is that has been bent
  for (const along of [0.33, 0.62, 0.98, 1.3]) lay({ wide: between * 0.6, from: along, to: along + 0.012, thick: 0.02, up: 0.121, roll: 0, finish: { colour: W.ink, rough: 0.9 } });
  for (const x of [-1, 1]) for (let along = 0.42; along < LONG; along += 0.085) lay({ x: x * (between / 2 - 0.115), wide: 0.034, from: along, to: along + 0.062, thick: 0.03, up: 0.084, roll: 0.01, finish: cotton });
};
/** Three flat, brushed links across, the middle one the widest, each rounded over where it meets the next. The middle row is a third of a link further on */
export const threeLinks: Band = (lay, between) => {
  const LINK = 0.565, GAP = 0.014, MIDDLE = between * 0.405, OUTER = (between - MIDDLE) / 2, FIRST = 0.52, ON = 0.18;
  const link = (x: number, wide: number, from: number, to: number) => lay({ x, wide: wide - GAP * 0.7, from, to: to - GAP, thick: 0.15, roll: 0.024, finish: 'brushed' });
  // The dark of the joints
  lay({ wide: between - 0.04, from: -0.1, to: LONG, thick: 0.08, up: -0.02, roll: 0, finish: 'groove' });
  for (const s of [-1, 1]) for (let along = FIRST - LINK; along < LONG; along += LINK) link(s * (MIDDLE + OUTER) / 2, OUTER, along, along + LINK);
  for (let along = FIRST + ON - LINK; along < LONG; along += LINK) link(0, MIDDLE, along, along + LINK);
};

/** `slab` as a flat box with rounded edges, x across, y along, z up: more of its corners are near its edges, where it bends most */
export const slabOf = ({ x = 0, wide, from, to, thick, up = 0, roll = 0, pad = 0 }: Slab) => {
  const ACROSS = pad ? 16 : 10, STEPS = to - from > 0.3 ? (pad ? 40 : 18) : 5, NEAR = 4;
  // The last of the near ones is just past the edge's curve, so what is between stays flat to look at
  const edge = (i: number) => (i < NEAR ? (roll * i) / (NEAR - 1) : roll * 1.3);
  const spread = (i: number, count: number, a: number, b: number) => {
    if (count < NEAR * 2 + 1 || !roll) return a + ((b - a) * i) / count;
    if (i <= NEAR) return a + edge(i);
    if (i >= count - NEAR) return b - edge(count - i);
    return a + edge(NEAR) + ((b - a - edge(NEAR) * 2) * (i - NEAR)) / (count - NEAR * 2);
  };
  const drop = (d: number) => (d < roll ? roll - Math.sqrt(roll * roll - (roll - d) ** 2) : 0);
  const g = new BoxGeometry(1, 1, 1, ACROSS, STEPS, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const px = spread(Math.round((p.getX(i) + 0.5) * ACROSS), ACROSS, -wide / 2, wide / 2), py = spread(Math.round((p.getY(i) + 0.5) * STEPS), STEPS, from, to);
    const full = pad * Math.min(1, Math.max(0, 1.25 - Math.abs(px) / (wide * 0.36)) * 2) * Math.min(1, (py - from) / 0.12);
    p.setXYZ(i, px + x, py, up + (p.getZ(i) > 0 ? thick / 2 + full - Math.max(drop(py - from), drop(to - py), drop(wide / 2 - Math.abs(px))) : -thick / 2));
  }
  return g;
};
