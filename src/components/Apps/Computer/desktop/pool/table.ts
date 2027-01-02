// How the balls of Pool roll: sixteen of them on a table of 238 by 112 dots,
// off the cushions and one another and into six pockets. It goes in steps of
// the same size whoever asks, so a shot worked out ahead (brain.ts, or the long
// look) goes just as it does on the table. Pure.

export const TABLE = { w: 238, h: 112 }, R = 4.5;
/** Dots a second at the hardest, what each step is, and how they slow */
export const HARD = 430;
const STEP = 1 / 400, SLOWS = 62, DRAG = 0.34, STILL = 3;
/** What is left of a knock: off a cushion, and off another ball */
export const CUSHION = 0.78;
const KNOCK = 0.95;
/** How much of its pace the white ball keeps past the first ball it meets with spin, or comes back with */
const SPIN = 0.42;

/** `n`: 0 is the white ball, 1 to 7 the one kind, 8 the black one, 9 to 15 the other kind */
export interface Ball { n: number; x: number; y: number; vx: number; vy: number; in?: true; /** How far it has rolled, for its picture */ rolled: number }
export interface Shot { /** Which way, and how hard, up to 1 */ angle: number; hard: number; /** 1 rolls on after the ball it hits, -1 comes back */ spin?: number }
/** What is different about one shot (rules.ts, POWERS) */
export interface Gift {
  /** How many balls the white one weighs */
  weight?: number;
}
export type Knock = { is: 'ball' | 'rail'; hard: number } | { is: 'in'; n: number; pocket: number };
export interface Roll {
  balls: Ball[];
  gift: Gift;
  spin: number;
  /** The first ball the white one met, and what has gone in, in order */
  first?: number;
  /** The white one met a cushion before any ball */
  cushion?: true;
  potted: number[];
  /** The pocket each of those went in */
  into: number[];
  time: number;
  /** Time not yet stepped through */
  over: number;
}

export interface Pocket { x: number; y: number; /** What is within so far of it has gone in */ r: number; /** Where to aim at it */ aim: { x: number; y: number }; side?: true }
const MOUTH = 11, SIDE = 8.5, { w: TW, h: TH } = TABLE;
export const POCKETS: readonly Pocket[] = [
  ...([[0, 0], [1, 0], [0, 1], [1, 1]] as const).map(([a, b]) => ({ x: a ? TW + 1 : -1, y: b ? TH + 1 : -1, r: 8.5, aim: { x: a ? TW - 2.5 : 2.5, y: b ? TH - 2.5 : 2.5 } })),
  ...[0, 1].map(b => ({ x: TW / 2, y: b ? TH + 4 : -4, r: 8, aim: { x: TW / 2, y: b ? TH - 0.5 : 0.5 }, side: true as const }))
];
/** The cushions: along each side, short of the pockets */
const RAILS = [
  ...[0, TH].flatMap(y => [[MOUTH, y, TW / 2 - SIDE, y], [TW / 2 + SIDE, y, TW - MOUTH, y]]),
  ...[0, TW].map(x => [x, MOUTH, x, TH - MOUTH])
] as const;

/** Where the white ball starts, and the one that stands at the top of the rack */
export const HEAD = { x: TW * 0.25, y: TH / 2 }, FOOT = { x: TW * 0.7, y: TH / 2 };
const ball = (n: number, x: number, y: number): Ball => ({ n, x, y, vx: 0, vy: 0, rolled: 0 });
/** Nine-ball's: nine in a diamond, the 1 in front and the 9 in the middle, and the rest not there */
export const rackNine = (random: () => number): Ball[] => {
  const rest = [2, 3, 4, 5, 6, 7, 8], list: Ball[] = [ball(0, HEAD.x, HEAD.y)];
  [1, 2, 3, 2, 1].forEach((many, row) => {
    for (let i = 0; i < many; i++) {
      const n = !row ? 1 : row === 2 && i === 1 ? 9 : rest.splice(Math.floor(random() * rest.length), 1)[0];
      list.push(ball(n, FOOT.x + row * (R * Math.sqrt(3) + 0.15) + random() * 0.1, FOOT.y + (i - (many - 1) / 2) * (R * 2 + 0.2) + random() * 0.1));
    }
  });
  for (let n = 10; n < 16; n++) list.push({ ...ball(n, 0, 0), in: true });
  return list.sort((a, b) => a.n - b.n);
};
/** All of them set up: the black one in the middle, and one of each kind in the far corners */
export const rack = (random: () => number): Ball[] => {
  const mix = (list: number[]) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };
  const ones = mix([1, 2, 3, 4, 5, 6, 7]), others = mix([9, 10, 11, 12, 13, 14, 15]), flip = random() < 0.5;
  const corners = flip ? [ones.pop()!, others.pop()!] : [others.pop()!, ones.pop()!], rest = mix([...ones, ...others]);
  const list: Ball[] = [ball(0, HEAD.x, HEAD.y)];
  for (let row = 0; row < 5; row++) for (let i = 0; i <= row; i++) {
    const n = row === 2 && i === 1 ? 8 : row === 4 && i === 0 ? corners[0] : row === 4 && i === 4 ? corners[1] : rest.pop()!;
    // A hair apart, and none quite where it should be, so that no two breaks are the same
    list.push(ball(n, FOOT.x + row * (R * Math.sqrt(3) + 0.15) + random() * 0.1, FOOT.y + (i - row / 2) * (R * 2 + 0.2) + random() * 0.1));
  }
  return list.sort((a, b) => a.n - b.n);
};

export const roll = (balls: readonly Ball[], { angle, hard, spin = 0 }: Shot, gift: Gift = {}): Roll => ({
  balls: balls.map(b => (b.n ? { ...b, vx: 0, vy: 0 } : { ...b, vx: Math.cos(angle) * hard * HARD, vy: Math.sin(angle) * hard * HARD })),
  gift, spin, potted: [], into: [], time: 0, over: 0
});
export const isStill = ({ balls }: Roll) => balls.every(b => b.in || (!b.vx && !b.vy));

const bounce = (b: Ball, [ax, ay, bx, by]: readonly number[]) => {
  const px = Math.min(bx, Math.max(ax, b.x)), py = Math.min(by, Math.max(ay, b.y)), dx = b.x - px, dy = b.y - py, far = Math.hypot(dx, dy);
  if (far >= R || !far) return 0;
  const nx = dx / far, ny = dy / far, into = b.vx * nx + b.vy * ny;
  b.x += nx * (R - far);
  b.y += ny * (R - far);
  if (into >= 0) return 0;
  b.vx -= (1 + CUSHION) * into * nx;
  b.vy -= (1 + CUSHION) * into * ny;
  return -into;
};
const collide = (r: Roll, a: Ball, b: Ball) => {
  const dx = b.x - a.x, dy = b.y - a.y, near = dx * dx + dy * dy;
  if (near >= 4 * R * R || !near) return 0;
  const white = !a.n ? a : !b.n ? b : undefined, other = white === a ? b : a;
  const far = Math.sqrt(near), nx = dx / far, ny = dy / far, into = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  const wa = !a.n ? r.gift.weight ?? 1 : 1, wb = !b.n ? r.gift.weight ?? 1 : 1, all = wa + wb, apart = 2 * R - far;
  a.x -= nx * apart * (wb / all);
  a.y -= ny * apart * (wb / all);
  b.x += nx * apart * (wa / all);
  b.y += ny * apart * (wa / all);
  if (into <= 0) return 0;
  const was = white ? { vx: white.vx, vy: white.vy } : undefined, push = ((1 + KNOCK) * into) / all;
  a.vx -= push * wb * nx;
  a.vy -= push * wb * ny;
  b.vx += push * wa * nx;
  b.vy += push * wa * ny;
  if (white && was && r.first === undefined) {
    r.first = other.n;
    white.vx += was.vx * r.spin * SPIN;
    white.vy += was.vy * r.spin * SPIN;
  }
  return into;
};

/** One step of it, and what was struck */
const step = (r: Roll, heard: Knock[]) => {
  const { balls } = r;
  for (const b of balls) {
    if (b.in || (!b.vx && !b.vy)) continue;
    b.x += b.vx * STEP;
    b.y += b.vy * STEP;
    const fast = Math.hypot(b.vx, b.vy), left = Math.max(0, fast - (SLOWS + fast * DRAG) * STEP);
    b.rolled += fast * STEP;
    if (left < STILL) b.vx = b.vy = 0;
    else {
      b.vx *= left / fast;
      b.vy *= left / fast;
    }
    if (b.x < 12 || b.y < 12 || b.x > TW - 12 || b.y > TH - 12) {
      const pocket = POCKETS.findIndex(p => Math.hypot(p.x - b.x, p.y - b.y) < p.r);
      const out = b.x < -2 || b.y < -2 || b.x > TW + 2 || b.y > TH + 2;
      if (pocket >= 0 || out) {
        b.in = true;
        b.vx = b.vy = 0;
        const near = pocket >= 0 ? pocket : POCKETS.reduce((best, p, i) => (Math.hypot(p.x - b.x, p.y - b.y) < Math.hypot(POCKETS[best].x - b.x, POCKETS[best].y - b.y) ? i : best), 0);
        r.potted.push(b.n);
        r.into.push(near);
        heard.push({ is: 'in', n: b.n, pocket: near });
        continue;
      }
      for (const rail of RAILS) {
        const hard = bounce(b, rail);
        if (hard && !b.n && r.first === undefined) r.cushion = true;
        if (hard > 12) heard.push({ is: 'rail', hard });
      }
    }
  }
  for (let i = 0; i < balls.length; i++) {
    const a = balls[i];
    if (a.in) continue;
    for (let j = i + 1; j < balls.length; j++) {
      const b = balls[j];
      // Two that lie still can't meet
      if (b.in || (!a.vx && !a.vy && !b.vx && !b.vy)) continue;
      const hard = collide(r, a, b);
      if (hard > 6) heard.push({ is: 'ball', hard });
    }
  }
  r.time += STEP;
};
/** Seconds after which the last of them is stopped, if it ever came to that */
const LONGEST = 14;
/** On by so long, or until they all lie still. Returns what was heard */
export const move = (r: Roll, dt: number): Knock[] => {
  const heard: Knock[] = [];
  for (r.over += dt; r.over >= STEP && !isStill(r); r.over -= STEP) {
    step(r, heard);
    if (r.time > LONGEST) for (const b of r.balls) b.vx = b.vy = 0;
  }
  return heard;
};
/** The whole of it at once, for working out a shot. `seen` is told of every few steps */
export const finish = (r: Roll, seen?: (r: Roll) => void): Roll => {
  const heard: Knock[] = [];
  for (let n = 0; !isStill(r) && r.time < LONGEST; n++) {
    step(r, heard);
    if (seen && n % 8 === 0) seen(r);
  }
  for (const b of r.balls) b.vx = b.vy = 0;
  return r;
};

/** What the white ball meets first going that way in a straight line: a ball, or a cushion, and where it is then */
export const sightline = (balls: readonly Ball[], angle: number) => {
  const white = balls[0], dx = Math.cos(angle), dy = Math.sin(angle);
  let far = Math.min(...[dx > 0 ? (TW - R - white.x) / dx : dx < 0 ? (R - white.x) / dx : Infinity, dy > 0 ? (TH - R - white.y) / dy : dy < 0 ? (R - white.y) / dy : Infinity].map(f => Math.max(0, f)));
  let meets: Ball | undefined;
  for (const b of balls) {
    if (!b.n || b.in) continue;
    const ox = b.x - white.x, oy = b.y - white.y, along = ox * dx + oy * dy, off = Math.abs(ox * dy - oy * dx);
    if (along <= 0 || off >= 2 * R) continue;
    const at = Math.max(0, along - Math.sqrt(4 * R * R - off * off));
    if (at < far) [far, meets] = [at, b];
  }
  return { x: white.x + dx * far, y: white.y + dy * far, far, meets };
};
/** Whether the white ball can be put down there */
export const isFree = (balls: readonly Ball[], x: number, y: number) =>
  x >= R + 1 && y >= R + 1 && x <= TW - R - 1 && y <= TH - R - 1 && balls.every(b => !b.n || b.in || Math.hypot(b.x - x, b.y - y) > 2 * R + 0.5);
/** The nearest place to that where it can */
export const nearestFree = (balls: readonly Ball[], x: number, y: number) => {
  for (let far = 0; far < 120; far += 2) for (let i = 0; i < (far ? 16 : 1); i++) {
    const px = Math.min(TW - R - 1, Math.max(R + 1, x + Math.cos((i / 8) * Math.PI) * far)), py = Math.min(TH - R - 1, Math.max(R + 1, y + Math.sin((i / 8) * Math.PI) * far));
    if (isFree(balls, px, py)) return { x: px, y: py };
  }
  return HEAD;
};
