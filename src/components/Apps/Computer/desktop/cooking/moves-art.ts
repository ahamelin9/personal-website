// How the four steps in moves.ts look: dough under a beat, a line to follow,
// a wok with its supper in the air, and crackers in a bag. Pure but for the pen.
import type { Ink, Pen } from '../pen';
import { disc, line } from '../shapes';
import { bar, bowl, dough, drizzle, edged, glass, METAL, oval, pin, placed, slab, tray } from './art';
import { croissant, pretzel, rope, type Dot } from './pastry';

export { bar };

// ---- In time
/** `hit`: 1 as it lands, and gone soon after */
export const beaten = (pen: Pen, of: string, part: number, hit: number, level: number) => {
  const x = 120, y = 82;
  pen.box(20, 30, 200, 90, 'orange');
  pen.frame(20, 30, 200, 90, 'black');
  for (let i = 0; i < 22; i++) pen.rect(26 + ((i * 53) % 186), 36 + ((i * 31) % 78), 3, 1, 'white');
  if (of === 'butter') {
    // It goes from a block to a sheet
    const w = Math.round(54 + part * 66 + hit * 4), h = Math.round(36 + part * 26 + hit * 3);
    slab(pen, x, y - h / 2, w, h, 'yellow', 'orange');
    pen.rect(x - (w >> 1) + 4, y - (h >> 1) + 3, w - 14, 2, 'white');
    for (let i = 0; i < part * 8; i++) pen.rect(x - (w >> 1) + 8 + ((i * 37) % Math.max(1, w - 24)), y - (h >> 1) + 8 + ((i * 17) % Math.max(1, h - 14)), 12, 1, 'orange');
    const up = Math.round((1 - hit) * 24);
    if (up > 6) for (let i = -50; i < 50; i += 4) pen.rect(x + i, y + 6, 2, 1, 'orange');
    pin(pen, x, y + 4 - up, false, level);
    return;
  }
  // Knocked flat, and up it comes again, smoother each time
  const rx = 44 + hit * 16, ry = 30 - hit * 8, Y = 74;
  oval(pen, x + 2, Y + 6, rx + 2, ry, 'brown');
  edged(pen, x, Y, rx, ry, 'mist', 'brown');
  oval(pen, x - 2, Y - 3, rx - 5, ry - 5, 'white');
  for (let i = 0; i < Math.round((1 - part) * 12); i++) disc(pen, x + Math.cos(i * 2.4) * (6 + i * 2.2), Y - 3 + Math.sin(i * 2.4) * (4 + i * 1.3), 2, 'mist');
  // Where the knuckles went in
  if (hit > 0) for (let i = 0; i < 4; i++) oval(pen, x - 27 + i * 18, Y - 5 + (i % 3 ? -3 : 0), 6, 4, 'silver');
};
const RING = 54;
/** `in`: how many seconds until it is in the ring */
export const lane = (pen: Pen, beats: readonly { in: number; score?: number }[], hit: number) => {
  slab(pen, 120, 126, 212, 30, 'white');
  pen.rect(17, 140, 206, 2, 'silver');
  disc(pen, RING, 141, 13, 'black');
  disc(pen, RING, 141, 12, hit > 0 ? 'yellow' : 'lime');
  disc(pen, RING, 141, 8.5, 'white');
  pen.within(16, 126, 208, 30, inside => {
    for (const { in: left, score } of beats) {
      const x = RING - 16 + left * 96;
      if (x > 220 || x < -10 || score) continue;
      disc(inside, x, 15, 8, 'black');
      disc(inside, x, 15, 7, score === undefined ? 'purple' : 'silver');
      if (score === undefined) inside.rect(Math.round(x) - 3, 10, 3, 2, 'white');
    }
  });
};

// ---- Along a line
const dog = (pen: Pen, x: number, y: number) => {
  pen.rect(x + 60, y - 3, 34, 6, 'brown');
  pen.rect(x + 60, y - 2, 33, 3, 'yellow');
  slab(pen, x, y - 18, 140, 36, 'brown', 'black');
  slab(pen, x, y - 16, 136, 31, 'orange', 'orange');
  pen.rect(x - 60, y - 13, 112, 2, 'yellow');
  for (let i = 0; i < 14; i++) pen.rect(x - 60 + ((i * 43) % 118), y - 8 + ((i * 11) % 20), 3, 1, 'brown');
};
const LAID: Record<string, { under: (pen: Pen, x: number, y: number, on: number, part: number) => void; draw: (pen: Pen, dots: readonly Dot[], x: number, y: number, to: number) => void }> = {
  crescent: {
    under: (pen, x, y, on, part) => {
      dough(pen, x, y, -1, -1);
      // What is still to roll: a long triangle each, and less of it as it is rolled
      [-64, 0, 64].forEach((dx, i) => { if (i >= on) for (let j = i === on ? Math.round(part * 62) : 0; j < 62; j++) { const w = Math.round(3 + j * 0.36); pen.rect(x + dx - w - 1, y - 30 + j, w * 2 + 2, 1, 'brown'); if (j && j < 61) pen.rect(x + dx - w, y - 30 + j, w * 2, 1, 'mist'); } });
    },
    draw: (pen, dots, x, y, to) => croissant(pen, dots, x, y, 'white', 'brown', 'mist', { to })
  },
  pretzel: { under: (pen, x, y) => dough(pen, x, y, -1, -1), draw: (pen, _dots, x, y, to) => pretzel(pen, x, y, 'white', 'brown', { to }) },
  mustard: {
    under: (pen, x, y) => { tray(pen, x, y); for (const dy of [-27, 27]) dog(pen, x - 8, y + dy); },
    draw: (pen, dots, x, y, to) => rope(pen, dots, x, y, () => 2.6, 'yellow', 'brown', { to })
  },
  syrup: { under: (pen, x, y) => placed(pen, 'waffles', x, y, [], false), draw: (pen, _dots, x, y, to) => drizzle(pen, 'syrup', x, y, to) },
  fudge: { under: glass, draw: (pen, _dots, x, y, to) => drizzle(pen, 'fudge', x, y, to) },
  swirl: {
    under: (pen, x, y) => { oval(pen, x + 2, y + 5, 68, 56, 'slate'); edged(pen, x, y, 66, 55, 'orange', 'brown'); edged(pen, x, y, 59, 49, 'white', 'yellow'); oval(pen, x - 14, y - 16, 30, 14, 'mist'); oval(pen, x - 13, y - 14, 30, 14, 'white'); },
    draw: (pen, dots, x, y, to) => rope(pen, dots, x, y, part => 2.4 + Math.sin(part * 40) * 0.6, 'red', 'pink', { to })
  }
};
/** `on`: which line, and `at` how far along it. What is ahead moves the way to go */
export const traced = (pen: Pen, of: string, x: number, y: number, lines: readonly (readonly Dot[])[], on: number, at: number, { hand, time, level }: { hand: Dot; time: number; level: number }) => {
  const { under, draw } = LAID[of], now = lines[on];
  under(pen, x, y, on, now ? at / now.length : 1);
  lines.forEach((dots, i) => { if (i < on || (i === on && at > 1)) draw(pen, dots, x, y, i < on ? 1 : at / (dots.length - 1)); });
  if (!now) return;
  const put = (d: Dot, size: number, ink: Ink) => pen.rect(Math.round(x + d.x - size / 2), Math.round(y + d.y - size / 2), size, size, ink);
  const from = at + 2 + (Math.floor(time * 12) % 6);
  for (let i = from; i < now.length; i += 6) { put(now[i], 6, 'white'); put(now[i], 4, 'purple'); }
  // Where to take hold of it
  const tip = now[at], grows = 6 + Math.sin(time * 8) * 1.2;
  for (const [r, ink] of [[3, 'black'], [2, 'white'], [0, 'purple']] as const) disc(pen, x + tip.x, y + tip.y, grows + r, ink);
  if (of === 'crescent' || of === 'pretzel') return;
  const X = Math.round(hand.x), Y = Math.round(hand.y), { face, light, trim, grip } = METAL[level];
  if (of !== 'swirl') {
    // A bottle, upside down, and behind the way it goes
    const [ink, shine]: [Ink, Ink] = of === 'mustard' ? ['yellow', 'white'] : of === 'syrup' ? ['red', 'pink'] : ['brown', 'orange'];
    for (let i = 0; i < 8; i++) pen.rect(X - 5 - i - 3, Y - 7 - i, 5 + (i >> 1), 1, i < 2 ? 'black' : level > 1 ? trim : 'red');
    slab(pen, X - 18, Y - 42, 20, 28, ink);
    pen.rect(X - 25, Y - 39, 3, 20, shine);
    pen.rect(X - 27, Y - 30, 18, 6, level ? face : 'white');
  } else {
    for (const d of [-1, 0, 1]) line(pen, X + 3 + d, Y - 3, X + 12 + d, Y - 14, d ? 'black' : light);
    for (const d of [-1, 0, 1, 2]) line(pen, X + 12 + d, Y - 14, X + 32 + d, Y - 38, d === -1 || d === 2 ? 'black' : grip);
  }
};

// ---- Up in the air
/** The top of the wok, where things are caught */
export const RIM = 114;
const HIGH = 80;
const bit = (pen: Pen, kind: number, x: number, y: number, turn: number) => {
  const X = Math.round(x), Y = Math.round(y), over = turn % 2 === 0;
  if (kind % 5 === 1) { edged(pen, X, Y, over ? 10 : 8, over ? 7 : 9, 'yellow', 'orange'); pen.rect(X - 3, Y - 2, 4, 2, 'white'); }
  else if (kind % 5 === 2) { slab(pen, X, Y - 7, 15, 14, 'pink', 'brown'); pen.rect(X - 5, Y - 4, 8, 2, 'white'); }
  else if (kind % 5 === 3) { edged(pen, X, Y, 8, over ? 8 : 5, 'orange', 'brown'); oval(pen, X, Y, 3, over ? 3 : 2, 'yellow'); }
  else if (kind % 5 === 4) for (const [dx, dy] of [[-7, -4], [1, -1], [-4, 4]]) { slab(pen, X + dx + 3, Y + dy - 2, over ? 9 : 7, 6, 'lime', 'green'); pen.rect(X + dx + 2, Y + dy, 2, 2, 'white'); }
  else for (const [dx, dy] of [[-6, -3], [2, -5], [6, 1], [-2, 2], [-7, 4], [3, 6]]) { pen.rect(X + dx - 1, Y + dy - 1, over ? 7 : 4, over ? 4 : 7, 'slate'); pen.rect(X + dx, Y + dy, over ? 5 : 2, over ? 2 : 5, 'white'); }
};
/** Pizza dough, wider the more it has been thrown, tipping this way and that as it spins */
const sheet = (pen: Pen, x: number, y: number, wide: number, tip: number) => {
  const ry = 4 + Math.abs(tip) * wide * 0.5;
  oval(pen, x, y + 3, wide, ry, 'brown');
  edged(pen, x, y, wide, ry, 'mist', 'brown');
  if (ry > 6) { oval(pen, x, y - 1, wide - 3, ry - 3, 'white'); for (const [dx, dy] of [[-0.4, -0.2], [0.3, 0.3], [0.1, -0.4]]) pen.rect(Math.round(x + dx * wide), Math.round(y + dy * ry), 5, 1, 'silver'); }
};
const spun = (pen: Pen, x: number, up: readonly { from: number; to: number; part: number }[], got: number, level: number, jolt: number) => {
  const X = Math.round(x), wide = 22 + got * 2.5, body: Ink = (['brown', 'orange', 'white', 'sky'] as const)[level], y = RIM + 2 - Math.round(jolt * 6);
  for (const { to, part } of up) { const r = 8 + part * 12; oval(pen, to, 147, r + 1, 4, 'white'); oval(pen, to, 147, r, 3, 'black'); }
  // On a baker's peel
  pen.rect(X - 5, y + 6, 10, 48, 'black');
  pen.rect(X - 4, y + 6, 8, 47, level > 1 ? METAL[level].grip : 'orange');
  slab(pen, X, y, 64, 9, body);
  pen.rect(X - 29, y + 2, 56, 1, level ? 'white' : 'orange');
  if (!up.length) sheet(pen, X, y - 3, wide, 0.1);
  for (const { from, to, part } of up) sheet(pen, from + (to - from) * part, RIM - 4 - 4 * HIGH * 0.9 * part * (1 - part), wide, Math.sin(part * 11) * 0.8);
};
export const tossed = (pen: Pen, of: string, x: number, up: readonly { from: number; to: number; part: number; kind: number }[], got: number, { level, time, jolt }: { level: number; time: number; jolt: number }) => {
  if (of === 'dough') { spun(pen, x, up, got, level, jolt); return; }
  const { face, light, trim, grip } = METAL[level], X = Math.round(x), rim = RIM - Math.round(jolt * 4);
  // Where each will be, growing as it falls
  for (const { to, part } of up) { const r = 5 + part * 10; oval(pen, to, 141, r + 1, 4, 'white'); oval(pen, to, 141, r, 3, 'black'); }
  for (let i = -3; i <= 3; i++) { const h = 7 + ((i * 7 + Math.floor(time * 13)) % 4); pen.rect(X + i * 8 - 2, 142 - h, 5, h, 'orange'); pen.rect(X + i * 8 - 1, 142 - (h >> 1), 3, h >> 1, 'yellow'); }
  pen.rect(X + 32, rim + 1, 32, 9, 'black');
  pen.rect(X + 34, rim + 3, 29, 5, grip);
  // More in it, the more was caught
  const full = 5 + Math.min(9, got) * 0.7;
  oval(pen, X, rim, 32, full + 1, 'slate');
  oval(pen, X, rim, 31, full, 'white');
  for (let i = 0; i < 10 + got * 2; i++) { const dx = ((i * 23) % 52) - 26, dy = -Math.round(((i * 7) % 10) / 10 * full * Math.sqrt(1 - (dx / 31) ** 2)); pen.rect(X + dx, rim + dy, 4, 2, (['mist', 'yellow', 'orange', 'mist', 'lime', 'pink'] as const)[i % 6]); }
  for (let i = 0; i < 23; i++) {
    const w = Math.round(38 * Math.sqrt(1 - (i / 23.5) ** 2));
    pen.rect(X - w - 1, rim + i, w * 2 + 2, 1, 'black');
    pen.rect(X - w, rim + i, w * 2, 1, i < 3 ? (level > 1 ? trim : light) : face);
    if (i > 4 && i < 16) pen.rect(X - w + 5, rim + i, 4, 1, light);
  }
  for (const { from, to, part, kind } of up) bit(pen, kind, from + (to - from) * part, RIM - 4 - 4 * HIGH * part * (1 - part), Math.floor(part * 7));
};

// ---- To crumbs
const mashed = (pen: Pen, x: number, y: number, things: readonly { x: number; y: number; part: number; shook: number }[], { hand, fell, level }: { hand: Dot; fell: number; level: number }) => {
  bowl(pen, x, y, 52, level, 'green');
  things.forEach((it, i) => {
    if (it.part >= 1) { for (let j = 0; j < 9; j++) oval(pen, it.x + Math.cos(j * 2.4 + i) * j * 1.7, it.y + Math.sin(j * 2.4 + i) * j * 1.2, 5, 3, j % 3 ? 'lime' : 'yellow'); return; }
    const wide = 11 + it.part * 5 + it.shook * 2, high = 10 - it.part * 4;
    edged(pen, it.x, it.y, wide, high, 'lime', 'green');
    oval(pen, it.x - 2, it.y - 2, wide - 6, Math.max(1, high - 5), 'yellow');
  });
  const { face, light, grip } = METAL[level], hx = Math.round(hand.x), hy = Math.round(hand.y - (1 - fell) * 16);
  slab(pen, hx, hy - 6, 34, 12, face);
  pen.rect(hx - 14, hy - 5, 28, 1, light);
  for (const d of [-10, -3, 4]) pen.rect(hx + d, hy - 2, 5, 4, 'black');
  for (const d of [-1, 0, 1, 2]) line(pen, hx + 4 + d, hy - 7, hx + 24 + d, hy - 40, d === -1 || d === 2 ? 'black' : grip);
};
export const crushed = (pen: Pen, of: string, x: number, y: number, things: readonly { x: number; y: number; part: number; shook: number }[], { hand, fell, level }: { hand: Dot; fell: number; level: number }) => {
  if (of === 'avocado') { mashed(pen, x, y, things, { hand, fell, level }); return; }
  // A bag with a zip, so that none of it flies about
  pen.box(24, 32, 192, 112, 'orange');
  pen.frame(24, 32, 192, 112, 'black');
  slab(pen, x, y - 52, 176, 100, 'mist', 'slate');
  slab(pen, x, y - 46, 168, 90, 'white', 'silver');
  pen.rect(x - 86, y - 50, 172, 5, 'sky');
  pen.rect(x - 86, y - 48, 172, 1, 'blue');
  things.forEach((it, i) => {
    const X = it.x + (it.shook > 0 ? (Math.floor(it.shook * 12) % 2 ? 2 : -2) : 0), Y = it.y;
    if (it.part >= 1) { for (let j = 0; j < 26; j++) pen.rect(Math.round(X + Math.cos(j * 2.4 + i) * j * 0.75), Math.round(Y + Math.sin(j * 2.4 + i) * j * 0.5), 1 + (j % 3), 1 + (j % 2), (['orange', 'brown', 'yellow', 'orange'] as const)[j % 4]); return; }
    if (it.part > 0.4) { for (const [dx, dy, w, h] of [[-9, -7, 12, 9], [6, -6, 11, 12], [-7, 6, 14, 8], [8, 8, 8, 7]]) { slab(pen, X + dx, Y + dy - (h >> 1), w, h, 'orange', 'brown'); pen.rect(X + dx - 1, Y + dy, 2, 1, 'brown'); } return; }
    slab(pen, X, Y - 13, 30, 26, 'orange', 'brown');
    pen.rect(X - 12, Y - 11, 24, 1, 'yellow');
    pen.rect(X, Y - 12, 1, 24, 'brown');
    for (const dx of [-8, 7]) for (const dy of [-6, 0, 6]) pen.rect(X + dx, Y + dy, 2, 1, 'brown');
    if (it.part > 0) { line(pen, X - 14, Y - 4, X - 2, Y + 3, 'black'); line(pen, X - 2, Y + 3, X + 13, Y - 2, 'black'); line(pen, X - 2, Y + 3, X + 3, Y + 12, 'black'); }
  });
  // The mallet, lifted when it isn't coming down
  const { trim, grip } = METAL[level], up = Math.round((1 - fell) * 14), hx = Math.round(hand.x), hy = Math.round(hand.y) - up;
  for (const d of [-2, -1, 0, 1, 2]) line(pen, hx + 8, hy + d - 4, hx + 46, hy + d - 26, Math.abs(d) === 2 ? 'black' : grip);
  slab(pen, hx, hy - 14, 24, 24, (['brown', 'orange', 'white', 'sky'] as const)[level]);
  pen.rect(hx - 9, hy - 12, 4, 20, level > 1 ? trim : level ? 'yellow' : 'orange');
};
