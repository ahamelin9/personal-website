// What Cups looks like from where whoever throws is standing, and the cups, which
// are for sale (hall/purse.ts): each a shape of its own, turned on a wheel, as one
// shape in many colours looked wrong for a trophy (Alex, 2027-01-02). The mouth is
// as wide and as high on all of them, so none is easier. balls.ts has the balls and
// tops.ts the tables. Pure but for the pen.
import { sells, type Ware } from '../hall/purse';
import type { Ink, Pen } from '../pen';
import { CUP, TABLE } from './flight';

// ---- Where they stand: the far end of the table is one dot to its measure, the near end 1.7
const AWAY = 286, EYE = 236;
export const MIDDLE = 128;
export const sizeAt = (z: number) => (AWAY + TABLE.long) / (AWAY + z);
/** On the screen, `far` being where the far end is */
export const see = (x: number, z: number, h: number, far: number) => {
  const s = sizeAt(z);
  return { x: MIDDLE + x * s, y: far + EYE * (s - 1) - h * s, s };
};
/** How far along the table a line across the screen is */
export const alongAt = (y: number, far: number) => (AWAY + TABLE.long) / ((y - far) / EYE + 1) - AWAY;
/** Where a spot has got to as the table turns about its middle */
export const turnedBy = (x: number, u: number, way: number) => {
  const c = Math.cos(way), s = Math.sin(way), along = u - TABLE.long / 2;
  return { x: x * c + along * s, z: along * c - x * s + TABLE.long / 2 };
};

const oval = (pen: Pen, x: number, y: number, rx: number, ry: number, ink: Ink) => {
  for (let dy = -Math.round(ry); dy <= Math.round(ry); dy++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
    if (half > 0) pen.rect(Math.round(x) - half, Math.round(y) + dy, half * 2, 1, ink);
  }
};

export interface Cup extends Ware {
  /** Its own ink, its rim's, and the ink where it is in the shade */
  ink: Ink;
  rim: Ink;
  /** How wide it is from its mouth, 0, to its foot, 1, as a part of its mouth */
  wide: (down: number) => number;
  /** The ink of a dot of its side, -1 to 1 across it */
  side: (across: number, down: number) => Ink;
  /** What stands out from it, before it is drawn or after: across as a part of its mouth, and down */
  behind?: (dot: (across: number, down: number, ink: Ink) => void) => void;
  front?: (dot: (across: number, down: number, ink: Ink) => void) => void;
}
const taper = (foot: number) => (down: number) => 1 - (1 - foot) * down;
/** Light down the left, shade down the right */
const lit = (ink: Ink, shade: Ink, light: Ink = 'white') => (across: number) => (across < -0.62 && across > -0.82 ? light : across > 0.72 ? shade : ink);
/** An ear: from so far down to so far, standing out by so much, on one side */
const ear = (dot: (across: number, down: number, ink: Ink) => void, side: number, from: number, to: number, start: number, out: number, ink: Ink) => {
  for (let i = 0; i <= 22; i++) {
    const a = (i / 22) * Math.PI;
    dot(side * (start + Math.sin(a) * out), from + ((1 - Math.cos(a)) / 2) * (to - from), ink);
  }
};
/** On its front: a heart, and a star, with the middle so far down */
const heart = (across: number, down: number, at: number) => {
  const x = across / 0.33, y = (at - down) / 0.17 + 0.1, r = x * x + y * y - 1;
  return r * r * r < x * x * y * y * y;
};
const star = (across: number, down: number, at: number) => {
  const x = across / 0.42, y = (down - at) / 0.2, tip = Math.abs((((Math.atan2(x, -y) / Math.PI) * 2.5 + 10.5) % 1) - 0.5) * 2;
  return Math.hypot(x, y) < 1 - tip * 0.58;
};

export const CUPS: readonly Cup[] = sells<Cup>([
  {
    id: 'cups', name: 'Party cups', says: 'The red ones from every party', price: 0, ink: 'red', rim: 'white', wide: taper(0.72),
    side: (a, d) => (Math.abs(d - 0.36) < 0.035 || Math.abs(d - 0.66) < 0.035 ? 'brown' : lit('red', 'brown', 'pink')(a))
  },
  {
    id: 'cups-ice', name: 'Ice cups', says: 'They keep a drink cold for hours', price: 40, ink: 'blue', rim: 'white', wide: taper(0.76),
    side: (a, d) => { const jag = Math.abs(((a * 2.5 + 10) % 1) - 0.5); return d < 0.26 + jag * 0.5 ? 'white' : d < 0.36 + jag * 0.5 ? 'sky' : lit('blue', 'black', 'sky')(a); }
  },
  {
    id: 'cups-coffee', name: 'Coffee to go', says: 'They spelled your name wrong', price: 60, ink: 'white', rim: 'white', wide: taper(0.7),
    side: (a, d) => (d > 0.26 && d < 0.78 ? (heart(a, d, 0.52) ? 'white' : a > 0.7 || d > 0.73 ? 'black' : (Math.round(a * 11) + 40) % 4 ? 'brown' : 'orange') : a > 0.66 ? 'silver' : 'white')
  },
  { id: 'cups-candy', name: 'Candy cups', says: 'Please do not lick them', price: 80, ink: 'pink', rim: 'white', wide: taper(0.72), side: (a, d) => ((((a + d * 1.1) * 1.7 + 10) % 1) < 0.5 ? 'white' : a > 0.7 ? 'purple' : 'pink') },
  {
    id: 'cups-mug', name: 'Mugs', says: 'Nobody washes up around here', price: 100, ink: 'teal', rim: 'mist', wide: d => (d > 0.88 ? 0.8 : 0.9),
    side: (a, d) => (heart(a, d, 0.48) ? 'white' : d > 0.9 ? 'slate' : lit('teal', 'slate', 'sky')(a)),
    behind: dot => { for (const [out, ink] of [[0.56, 'black'], [0.5, 'teal'], [0.44, 'teal'], [0.36, 'black']] as const) ear(dot, 1, 0.16, 0.8, 0.82, out, ink); }
  },
  {
    id: 'cups-nut', name: 'Coconuts', says: 'Fell right off the tree', price: 130, ink: 'brown', rim: 'white', wide: d => 1.08 * Math.sqrt(1 - Math.max(0, d * 0.96 - 0.18) ** 2),
    side: (a, d) => { const hair = Math.sin(a * 21 + Math.sin(d * 9) * 2) * Math.cos(d * 17 + a * 5); return hair > 0.55 ? 'orange' : hair < -0.6 || a > 0.78 ? 'black' : 'brown'; }
  },
  {
    id: 'cups-bucket', name: 'Buckets', says: 'Three gallons, but shrunk', price: 155, ink: 'silver', rim: 'white', wide: taper(0.74),
    side: (a, d) => (Math.abs(d - 0.2) < 0.035 || Math.abs(d - 0.8) < 0.035 ? 'slate' : a < -0.45 && a > -0.72 ? 'white' : a > 0.55 ? 'slate' : a > 0.1 && a < 0.3 ? 'mist' : 'silver'),
    // Its handle hangs down in front
    front: dot => {
      for (let i = 0; i <= 30; i++) { const a = -1 + i / 15; dot(a * 0.98, 0.1 + (1 - a * a) * 0.5, 'black'); }
      for (let i = -4; i <= 4; i++) for (const down of [0.58, 0.63]) dot(i * 0.07, down, 'red');
    }
  },
  {
    id: 'cups-pumpkin', name: 'Pumpkins', says: 'They grin as you miss', price: 190, ink: 'orange', rim: 'lime', wide: d => 0.84 + Math.sin(Math.min(1, d * 1.04) * Math.PI) * 0.26 - d * 0.16,
    side: (a, d) => {
      const e = Math.abs(a);
      // Lit from inside: two eyes, and a mouth with teeth
      if (d > 0.3 && d < 0.5 && Math.abs(e - 0.36) < (d - 0.28) * 0.85) return 'yellow';
      if (d > 0.6 && d < 0.8 - e * 0.12 && e < 0.58 && !(d < 0.68 && Math.abs(e - 0.2) < 0.1)) return 'yellow';
      return [0.15, 0.62, 0.9].some(rib => Math.abs(e - rib) < 0.045) ? 'brown' : a > 0.82 ? 'brown' : 'orange';
    }
  },
  {
    id: 'cups-gold', name: 'Trophies', says: 'Win one with every throw', price: 280, ink: 'yellow', rim: 'white',
    // A bowl, a stem, and something to stand on
    wide: d => (d < 0.56 ? Math.sqrt(Math.max(0.04, 1 - (d / 0.58) ** 2.6)) : d < 0.74 ? 0.2 + Math.max(0, 0.62 - d) * 2 : d < 0.82 ? 0.42 : 0.66),
    side: (a, d) => (d >= 0.82 ? (a < -0.7 ? 'orange' : 'brown') : star(a, d, 0.24) ? 'white' : a < -0.5 && a > -0.75 ? 'white' : a > 0.5 ? 'orange' : 'yellow'),
    behind: dot => { for (const side of [-1, 1]) for (const [out, ink] of [[0.4, 'black'], [0.33, 'orange'], [0.25, 'black']] as const) ear(dot, side, 0.08, 0.5, 0.72, out, ink); }
  }
]);
export const cupOf = (id: string) => CUPS.find(c => c.id === id) ?? CUPS[0];
/** Standing with the middle of its foot there, so many times its size. `deep`: how round its top looks from here */
export const drawCup = (pen: Pen, cup: Cup, drink: Ink, x: number, y: number, s: number, deep: number) => {
  const rx = CUP.r * s, ry = Math.max(1, rx * deep), high = CUP.high * s, top = y - high, rows = Math.max(1, Math.round(high)), left = Math.round(x), from = Math.round(top);
  const foot = Math.max(1, Math.round(rx * cup.wide(1) * deep)), all = rows + foot, size = Math.max(1, Math.round(s * 0.7));
  const dot = (across: number, down: number, ink: Ink) => pen.rect(Math.round(x + across * rx), Math.round(top + ry * 0.5 + down * high), size, size, ink);
  /** Round below as well: the last rows are the near side of its foot */
  const halfAt = (i: number) => Math.round(rx * cup.wide(Math.min(1, i / rows)) * (i <= rows ? 1 : Math.sqrt(Math.max(0, 1 - ((i - rows) / (foot + 0.5)) ** 2))));
  for (let i = -1; i <= all + 1; i++) {
    const half = Math.max(halfAt(Math.max(0, i - 1)), halfAt(Math.min(all, Math.max(0, i + 1))), i >= 0 && i <= all ? halfAt(i) + 1 : 0);
    if (half > 0) pen.rect(left - half, from + i, half * 2, 1, 'black');
  }
  oval(pen, x, top, rx + 1, ry + 1, 'black');
  cup.behind?.(dot);
  for (let i = 0; i <= all; i++) {
    const half = halfAt(i), down = Math.max(0, i - ry * 0.5) / (all - ry * 0.5);
    for (let dx = -half; dx < half;) {
      const ink = cup.side((dx + 0.5) / half, down);
      let end = dx + 1;
      while (end < half && cup.side((end + 0.5) / half, down) === ink) end++;
      pen.rect(left + dx, from + i, end - dx, 1, ink);
      dx = end;
    }
  }
  cup.front?.(dot);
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
