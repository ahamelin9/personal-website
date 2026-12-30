// Mini Golf: seven worlds of nine holes (courses.ts), each its own puzzle. Press
// anywhere, pull back like a catapult and let go. The fewer strokes, the more points.
import { BAR, drawBar, drawWords } from './arcade';
import { GREEN, HOLES, holeOf, NINE, numberOf, sizeOf, WORLDS, worldAt, type Box, type Grabber, type Hole, type Slider, type Spot, type World } from './courses';
import { textWidth } from './font';
import { createLevels } from './levels';
import { PARTY } from './cast';
import { drawParade, marches, PARADE } from './opponents';
import { INKS, type Ink, type Pen } from './pen';
import { DONE, isGivenUp, type Host, type Program } from './program';
import { disc, line } from './shapes';
import { tockSound } from './sounds';
import { SMALL } from './worldlist';
import { createWorlds } from './worlds';

const BALL = 3, CUP = 5;
/** Dots a second at the hardest, how a pull turns into that, and the slowdown on grass, in sand and on ice */
const HARD = 330, PULL = 62, SLOWS = { grass: 62, sand: 330, ice: 9 }, DRAG = 0.55;
/** Slower than this it drops in; faster, it runs over the edge */
const DROPS = 165;
/** How fast a launch pad sends it, and how hard; what a button knocks it away at, at the least */
const SENT = 270, SENDS = 1500, KNOCK = 185;
/** Seconds after which everything slows it more and more, so that it can't go round for ever */
const TIRES = 7;
/** Seconds a ball can lie before a ghost comes for it, how fast one comes and goes home, and how long it holds the ball before it throws it, and how hard */
const PATIENCE = 3.5, COMES = 26, HOMEWARD = 55, HOLDS = 0.6, THROWN = 165;

/** A hole's points: a hundred for par, fifty more for each stroke under it, less for each over, and always something */
export const pointsFor = (strokes: number, par: number) => (strokes === 1 ? 300 : Math.max(10, 100 + (par - strokes) * (strokes < par ? 50 : 25)));
export const nameFor = (strokes: number, par: number) => (strokes === 1 ? 'Hole in one!' : strokes <= par - 2 ? 'Eagle!' : strokes === par - 1 ? 'Birdie!' : strokes === par ? 'Par' : strokes === par + 1 ? 'Bogey' : 'In at last');

export interface GolfGame {
  ball: { x: number; y: number; vx: number; vy: number };
  /** Where it was hit from last, to go back to from the water */
  from: { x: number; y: number };
  time: number;
  strokes: number;
  /** Strokes over par, and points, so far */
  over: number;
  score: number;
  level: number;
  /** `in` the cup; `over` after the last one */
  state: 'still' | 'rolling' | 'in' | 'over';
  /** It has just gone in the water */
  wet: number;
  /** Seconds it has been rolling, and hardly moving */
  rolled: number;
  calm: number;
  /** It has just come out of a portal, or is on a launch pad */
  through?: boolean;
  sent?: boolean;
  /** Where its ghosts are, which of them is after the ball, how long the ball has lain there and been held, and how long ago it was thrown */
  ghosts: Spot[];
  hunter?: number;
  lain: number;
  held: number;
  thrown: number;
  /** How hard it just met a wall, up to 1, for the sound */
  knock: number;
  /** Two players: whose turn it is, and the strokes each took at every hole so far */
  match?: { turn: 0 | 1; cards: [number[], number[]] };
}
/** With two, a hole is given up after so many, so that nobody waits for ever */
export const MOST = 9;
const enter = (level: number) => {
  const [x, y] = holeOf(level).tee;
  return { ball: { x, y, vx: 0, vy: 0 }, from: { x, y }, time: 0, strokes: 0, level, state: 'still' as const, wet: 0, rolled: 0, calm: 0, through: false, sent: false, ghosts: [...(holeOf(level).ghosts ?? [])], hunter: undefined, lain: 0, held: 0, thrown: 0, knock: 0 };
};
export const newGolf = (level = 1): GolfGame => ({ ...enter(level), over: 0, score: 0 });
/** Two players, from the first hole of a world. Each plays a hole to its end, then the other does; they take it in turns to go first, as the second has seen the way */
export const newMatch = (level = 1): GolfGame => ({ ...newGolf(level - numberOf(level) + 1), match: { turn: 0, cards: [[], []] } });
export const totalOf = (card: readonly number[]) => card.reduce((sum, n) => sum + n, 0);
/** Whether both have played the hole */
export const bothIn = ({ level, match }: GolfGame) => !!match && match.cards.every(card => card.length >= numberOf(level));
/** On from a hole that is done. True once it was the last of its world */
export const nextHole = (game: GolfGame): boolean => {
  if (game.state !== 'in') return false;
  const { match } = game, turnsLeft = !!match && !bothIn(game);
  if (match) match.turn = turnsLeft ? (match.turn ? 0 : 1) : numberOf(game.level) % 2 ? 1 : 0;
  if (!turnsLeft && numberOf(game.level) === NINE) {
    game.state = 'over';
    return true;
  }
  Object.assign(game, enter(turnsLeft ? game.level : game.level + 1));
  return false;
};

/** A pull back by that much hits it the other way */
export const shotFor = (dx: number, dy: number) => {
  const far = Math.hypot(dx, dy), part = Math.min(1, Math.max(0, far - 3) / PULL);
  return far ? { vx: (-dx / far) * part * HARD, vy: (-dy / far) * part * HARD, part } : { vx: 0, vy: 0, part: 0 };
};
export const hit = (game: GolfGame, dx: number, dy: number) => {
  const { vx, vy, part } = shotFor(dx, dy);
  if (game.state !== 'still' || game.held || part < 0.04) return false;
  Object.assign(game.ball, { vx, vy });
  game.from = { x: game.ball.x, y: game.ball.y };
  game.strokes++;
  game.rolled = game.calm = 0;
  game.state = 'rolling';
  return true;
};

const corners = ([x, y, w, h]: Box): Spot[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const isIn = ([x, y, w, h]: Box, px: number, py: number) => px >= x && px < x + w && py >= y && py < y + h;
export const inside = (corners: readonly (readonly [number, number])[], x: number, y: number) => {
  let is = false;
  corners.forEach(([ax, ay], i) => {
    const [bx, by] = corners[(i + 1) % corners.length];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) is = !is;
  });
  return is;
};
/** Where something that slides is */
const slid = ({ box: [x, y, w, h], x: far, y: down, every }: Slider, time: number): Box => {
  const part = (1 - Math.cos((time / every) * Math.PI * 2)) / 2;
  return [x + far * part, y + down * part, w, h];
};
/** The ends of a windmill's two sails, which are one line */
const sails = ({ x, y, long, every }: NonNullable<Hole['mills']>[number], time: number): [Spot, Spot] => {
  const turn = (time / every) * Math.PI * 2, dx = Math.cos(turn) * long, dy = Math.sin(turn) * long;
  return [[x - dx, y - dy], [x + dx, y + dy]];
};

/** Pushes the ball out along (nx, ny) by so much, and turns it back from what may be moving itself. How fast it struck it, or 0 */
const turnBack = (ball: GolfGame['ball'], nx: number, ny: number, by: number, vx = 0, vy = 0) => {
  const into = (ball.vx - vx) * nx + (ball.vy - vy) * ny;
  ball.x += nx * by;
  ball.y += ny * by;
  if (into >= 0) return 0;
  ball.vx -= 1.82 * into * nx;
  ball.vy -= 1.82 * into * ny;
  return into < -25 ? -into : 0;
};
/** Off a wall, or a sail that goes round (x, y) so fast */
const bounce = (ball: GolfGame['ball'], [ax, ay]: Spot, [bx, by]: Spot, round?: { x: number; y: number; every: number }) => {
  const ex = bx - ax, ey = by - ay, part = Math.min(1, Math.max(0, ((ball.x - ax) * ex + (ball.y - ay) * ey) / (ex * ex + ey * ey)));
  const px = ax + ex * part, py = ay + ey * part, dx = ball.x - px, dy = ball.y - py, far = Math.hypot(dx, dy);
  if (far >= BALL || !far) return 0;
  const fast = round ? (Math.PI * 2) / round.every : 0;
  return turnBack(ball, dx / far, dy / far, BALL - far, round && -(py - round.y) * fast, round && (px - round.x) * fast);
};

/** Whether a ball could be there: on the grass, and not in a block */
export const onGreen = ({ edge, blocks }: Hole, x: number, y: number) => inside(edge, x, y) && !blocks?.some(b => inside(b, x, y));
/** Whether anything in it goes by itself, with the ball lying still */
export const isMoving = ({ gates, tides, mills, ghosts }: Hole) => !!(gates ?? tides ?? mills ?? ghosts);
type Met = 'ghost' | 'thrown' | 'wall' | 'water' | 'cup' | 'button' | 'portal' | 'pad';
/** Says what it met, for the sounds */
export const stepGolf = (game: GolfGame, dt: number): Met | undefined => {
  const { state } = game, met = roll(game, dt);
  // Should anything ever push it through a wall, it is put back
  if (!onGreen(holeOf(game.level), game.ball.x, game.ball.y)) {
    Object.assign(game.ball, { ...game.from, vx: 0, vy: 0 });
    game.state = 'still';
  }
  if (game.match && state === 'rolling') {
    if (game.state === 'still' && game.strokes >= MOST) game.state = 'in';
    if (game.state === 'in') game.match.cards[game.match.turn].push(game.strokes);
  }
  return met;
};
/** Away from there, so far towards a place */
const toward = ([x, y]: Spot, to: { x: number; y: number }, by: number): Spot => {
  const dx = to.x - x, dy = to.y - y, far = Math.hypot(dx, dy);
  return far <= by ? [to.x, to.y] : [x + (dx / far) * by, y + (dy / far) * by];
};
/** A ghost wakes once the ball has lain too long, floats to it through anything, and throws it away from the cup. It costs no stroke,
 *  only the place it lay. None comes before the first stroke, so there is time to look */
const haunt = (game: GolfGame, hole: Hole, dt: number): Met | undefined => {
  const { ball } = game;
  game.thrown = Math.max(0, game.thrown - dt);
  const lies = game.state === 'still' && game.strokes > 0;
  if (!lies) {
    game.hunter = undefined;
    game.lain = game.held = 0;
  } else game.lain += dt;
  // New lists: a copy of a game shares them
  game.ghosts = game.ghosts.map((at, i) => i === game.hunter ? toward(at, ball, COMES * dt) : toward(at, { x: hole.ghosts![i][0], y: hole.ghosts![i][1] }, HOMEWARD * dt));
  if (!lies) return undefined;
  const farFrom = ([x, y]: Spot) => Math.hypot(x - ball.x, y - ball.y);
  if (game.hunter === undefined) {
    if (game.lain < PATIENCE) return undefined;
    game.hunter = game.ghosts.reduce((best, at, i) => (farFrom(at) < farFrom(game.ghosts[best]) ? i : best), 0);
    return 'ghost';
  }
  if (farFrom(game.ghosts[game.hunter]) > 1) return undefined;
  game.held += dt;
  if (game.held < HOLDS) return undefined;
  // Any way but near the cup's
  const [cx, cy] = hole.cup, way = Math.atan2(ball.y - cy, ball.x - cx) + Math.sin(game.time * 97) * 1.1;
  game.from = { x: ball.x, y: ball.y };
  Object.assign(ball, { vx: Math.cos(way) * THROWN, vy: Math.sin(way) * THROWN });
  game.state = 'rolling';
  game.hunter = undefined;
  game.rolled = game.calm = game.lain = game.held = 0;
  game.thrown = 1.2;
  return 'thrown';
};
const roll = (game: GolfGame, dt: number): Met | undefined => {
  game.time += dt;
  game.wet = Math.max(0, game.wet - dt);
  const { ball } = game, hole = holeOf(game.level), world = WORLDS[worldAt(game.level)];
  let met: Met | undefined;
  const struck = (fast: number) => {
    if (!fast) return;
    met = 'wall';
    game.knock = Math.max(game.knock, fast / HARD);
  };
  game.knock = 0;
  if (game.state === 'in' || game.state === 'over') return undefined;
  if (hole.ghosts) met = haunt(game, hole, dt);
  const tides = (hole.tides ?? []).map(tide => slid(tide, game.time)), isWet = (x: number, y: number) => tides.some(t => isIn(t, x, y));
  /** Back where it was hit from, and the stroke counts. If the tide is in there too, back to the start */
  const lose = () => {
    const [x, y] = hole.tee;
    if (isWet(game.from.x, game.from.y)) game.from = { x, y };
    Object.assign(ball, { ...game.from, vx: 0, vy: 0 });
    game.state = 'still';
    game.wet = 1.2;
    return 'water' as const;
  };
  // The tide has come in to a ball lying there
  if (game.state === 'still' && isWet(ball.x, ball.y)) return lose();
  const walls = [hole.edge, ...(hole.blocks ?? []), ...(hole.gates ?? []).map(gate => corners(slid(gate, game.time)))];
  const turning = (hole.mills ?? []).map(mill => ({ mill, ends: sails(mill, game.time) }));
  if (game.state === 'rolling') game.rolled += dt;
  const tired = 1 + Math.max(0, game.rolled - TIRES) * 1.5;
  // Steps shorter than the ball, so it can't go through a wall
  const steps = Math.max(1, Math.ceil((Math.hypot(ball.vx, ball.vy) * dt) / 1.5)), h = dt / steps;
  for (let n = 0; n < steps; n++) {
    const slope = hole.slopes?.find(s => isIn(s.box, ball.x, ball.y)), pad = hole.boosts?.find(b => isIn(b.box, ball.x, ball.y));
    const slows = hole.sand?.some(s => isIn(s, ball.x, ball.y)) ? SLOWS.sand : hole.ice?.some(s => isIn(s, ball.x, ball.y)) ? SLOWS.ice : SLOWS.grass * world.slows;
    let pulled = 0;
    if (game.state === 'rolling') {
      ball.vx += (slope?.x ?? 0) * h;
      ball.vy += (slope?.y ?? 0) * h;
      for (const { x, y, pull } of hole.planets ?? []) {
        const dx = x - ball.x, dy = y - ball.y, far = Math.max(8, Math.hypot(dx, dy)), by = pull * (30 / far) ** 2;
        ball.vx += (dx / far) * by * h;
        ball.vy += (dy / far) * by * h;
        pulled += by;
      }
      if (pad && ball.vx * pad.x + ball.vy * pad.y < SENT) {
        ball.vx += pad.x * SENDS * h;
        ball.vy += pad.y * SENDS * h;
        if (!game.sent) met = 'pad';
      }
      game.sent = !!pad;
      const pace = Math.hypot(ball.vx, ball.vy), slower = Math.max(0, pace - (slows + pace * (slows === SLOWS.ice ? DRAG / 4 : DRAG)) * tired * h);
      if (pace) {
        ball.vx *= slower / pace;
        ball.vy *= slower / pace;
      }
      ball.x += ball.vx * h;
      ball.y += ball.vy * h;
    }
    // What moves can push a ball lying still
    for (const corners of walls) for (let i = 0; i < corners.length; i++) struck(bounce(ball, corners[i], corners[(i + 1) % corners.length]));
    for (const { mill, ends: [a, b] } of turning) struck(bounce(ball, a, b, mill));
    for (const { x, y, r, hole: swallows } of hole.planets ?? []) {
      const dx = ball.x - x, dy = ball.y - y, far = Math.hypot(dx, dy) || 1;
      if (swallows && far < r) return lose();
      if (!swallows && far < r + BALL) struck(turnBack(ball, dx / far, dy / far, r + BALL - far));
    }
    if (game.state !== 'rolling') {
      if (Math.hypot(ball.vx, ball.vy) > 4) {
        game.state = 'rolling';
        game.rolled = game.calm = 0;
      }
      continue;
    }
    for (const { x, y, r } of hole.bumpers ?? []) {
      const dx = ball.x - x, dy = ball.y - y, far = Math.hypot(dx, dy) || 1, nx = dx / far, ny = dy / far;
      if (far >= r + BALL) continue;
      turnBack(ball, nx, ny, r + BALL - far);
      const out = ball.vx * nx + ball.vy * ny, more = Math.max(0, KNOCK / tired - out);
      ball.vx += nx * more;
      ball.vy += ny * more;
      met = 'button';
    }
    const ends = (hole.portals ?? []).flatMap(([a, b]) => [[a, b], [b, a]] as const), near = ends.find(([[x, y]]) => Math.hypot(ball.x - x, ball.y - y) < (game.through ? 11 : 6));
    if (near && !game.through) {
      [ball.x, ball.y] = near[1];
      met = 'portal';
    }
    game.through = !!near;
    const pace = Math.hypot(ball.vx, ball.vy), [cx, cy] = hole.cup, far = Math.hypot(ball.x - cx, ball.y - cy);
    if (far < CUP && pace < DROPS) {
      Object.assign(ball, { x: cx, y: cy, vx: 0, vy: 0 });
      game.state = 'in';
      game.score += pointsFor(game.strokes, hole.par);
      game.over += game.strokes - hole.par;
      return 'cup';
    }
    if (hole.water?.some(w => isIn(w, ball.x, ball.y)) || isWet(ball.x, ball.y)) return lose();
    // On a slope, or drawn to a planet, it only rests against something
    game.calm = pace < 14 ? game.calm + h : 0;
    if ((pace < 5 && !slope && !pad && pulled < slows) || game.calm > 0.6) {
      ball.vx = ball.vy = 0;
      game.state = 'still';
      return met;
    }
  }
  return met;
};

// ---- Drawing: each hole is worked out once, dot by dot
const drawn = new Map<number, Uint8Array>();
const ink = (name: Ink) => INKS.indexOf(name);
/** What the ends of a portal are ringed with, a pair at a time */
const RINGS = ['purple', 'orange'] as const;
const dotsOf = (level: number) => {
  let dots = drawn.get(level);
  if (dots) return dots;
  const hole = holeOf(level), size = sizeOf(hole);
  dots = new Uint8Array(size.w * size.h);
  const world = WORLDS[worldAt(level)], within = (x: number, y: number) => onGreen(hole, x + 0.5, y + 0.5);
  const at = (x: number, y: number): Ink => {
    if (!within(x, y)) {
      if (within(x - 1, y) || within(x + 1, y) || within(x, y - 1) || within(x, y + 1)) return 'black';
      if (within(x - 3, y) || within(x + 3, y) || within(x, y - 3) || within(x, y + 3)) return world.rim;
      return inside(hole.edge, x + 0.5, y + 0.5) ? world.block : world.outside;
    }
    if (hole.water?.some(w => isIn(w, x, y))) return world.wet[(x + (y % 8 < 4 ? 0 : 5)) % 10 < 4 && y % 4 === 1 ? 1 : 0];
    if (hole.sand?.some(s => isIn(s, x, y))) return world.sand[(x * 7 + y * 13) % 23 ? 0 : 1];
    if (hole.ice?.some(s => isIn(s, x, y))) return (x + y) % 19 < 2 && (x * 3 + y) % 28 < 15 ? 'white' : 'sky';
    /** Arrows that way */
    const arrows = (box: Box, dx: number, dy: number) => {
      const along = dy ? (y - box[1]) * Math.sign(dy) : (x - box[0]) * Math.sign(dx), across = dy ? x - box[0] - box[2] / 2 : y - box[1] - box[3] / 2, v = Math.abs((((across + 9) % 18) + 18) % 18 - 9);
      return (((along + v) % 14) + 14) % 14 < 2 && v < 6;
    };
    const slope = hole.slopes?.find(s => isIn(s.box, x, y)), pad = hole.boosts?.find(b => isIn(b.box, x, y));
    if (slope) return world.slope[arrows(slope.box, slope.x, slope.y) ? 1 : 0];
    if (pad) return arrows(pad.box, pad.x, pad.y) ? 'black' : 'yellow';
    // Mown in squares, faintly; stars, in space
    if (world.fleck === 'white' && world.ground === 'blue') return Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 < 0.005 ? world.fleck : world.ground;
    return !((Math.floor(x / 12) + Math.floor(y / 12)) % 2) && (x + y) % 2 && x % 6 === 0 ? world.fleck : world.ground;
  };
  for (let y = 0; y < size.h; y++) for (let x = 0; x < size.w; x++) dots[y * size.w + x] = ink(at(x, y));
  const spot = (x: number, y: number, r: number, is: Ink) => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.hypot(dx, dy) < r + 0.3 && within(x + dx, y + dy)) dots![(y + dy) * size.w + x + dx] = ink(is);
  };
  for (const { x, y, r } of hole.bumpers ?? []) {
    spot(x, y, r, 'black');
    spot(x, y, r - 1, 'red');
    spot(x, y, r - 4, 'yellow');
  }
  (hole.portals ?? []).forEach((ends, i) => {
    for (const [x, y] of ends) {
      spot(x, y, 8, 'white');
      spot(x, y, 7, RINGS[i % 2]);
      spot(x, y, 4, 'black');
      spot(x, y, 1, 'white');
    }
  });
  for (const { x, y, r, hole: swallows } of hole.planets ?? []) {
    // How far out it draws a ball hardest
    for (let a = 0; a < 48; a += swallows ? 1 : 2) spot(Math.round(x + Math.cos(a / 48 * Math.PI * 2) * (r + 9)), Math.round(y + Math.sin(a / 48 * Math.PI * 2) * (r + 9)), 0, swallows ? 'purple' : 'sky');
    spot(x, y, r, swallows ? 'purple' : 'orange');
    spot(x, y, r - 2, swallows ? 'black' : 'orange');
    if (!swallows) for (const [dx, dy, size] of [[-0.35, -0.3, 0.25], [0.35, 0.1, 0.3], [-0.2, 0.5, 0.2]]) spot(Math.round(x + dx * r), Math.round(y + dy * r), Math.max(1, Math.round(size * r)), 'brown');
  }
  drawn.set(level, dots);
  return dots;
};
/** All of a hole, 36 by 25 */
const drawSmall = (pen: Pen, level: number) => {
  const dots = dotsOf(level), hole = holeOf(level), { outside, rim, ground, fleck, aim } = WORLDS[worldAt(level)], size = sizeOf(hole), by = size.w / SMALL.w;
  for (let y = 0; y < SMALL.h; y++) for (let x = 0; x < SMALL.w; x++) {
    const px = Math.floor((x + 0.5) * by), py = Math.floor((y + 0.5) * by), is = INKS[dots[Math.min(size.h - 1, py) * size.w + px]];
    // Black round the ground, so that in grey, still locked, it stands out too
    pen.rect(x, y, 1, 1, onGreen(hole, px, py) ? (is === fleck && !hole.sand?.some(s => isIn(s, px, py)) ? ground : is) : is === outside || is === rim ? 'black' : is);
  }
  pen.rect(Math.floor(hole.tee[0] / by), Math.floor(hole.tee[1] / by), 1, 1, aim);
  pen.rect(Math.floor(hole.cup[0] / by) - 1, Math.floor(hole.cup[1] / by) - 1, 2, 2, 'red');
};
/** What moves by itself, as it is now */
const drawMoving = (pen: Pen, { gates, tides, mills, edge }: Hole, world: World, time: number) => {
  const xs = edge.map(p => p[0]), ys = edge.map(p => p[1]), left = Math.min(...xs), top = Math.min(...ys);
  if (tides) pen.within(left, top, Math.max(...xs) - left, Math.max(...ys) - top, pen => {
    for (const tide of tides) {
      const [x, y, w, h] = slid(tide, time).map(Math.round), px = x - left, py = y - top;
      pen.rect(px, py, w, h, world.wet[0]);
      pen.frame(px, py, w, h, world.wet[1]);
      for (let i = 6; i < h - 2; i += 8) for (let k = 4 + (i % 16 ? 6 : 0); k < w - 6; k += 13) pen.rect(px + k, py + i, 5, 1, world.wet[1]);
    }
  });
  for (const gate of gates ?? []) {
    const [x, y, w, h] = slid(gate, time);
    pen.rect(Math.round(x) - 1, Math.round(y) - 1, w + 2, h + 2, 'black');
    pen.box(Math.round(x), Math.round(y), w, h, world.gate);
    // At the haunted one they are pumpkins
    if (world.ghost === 'ghost') pen.sprite(['kk..kk', 'k....k', '......', 'k.kk.k', '.k..k.'], Math.round(x) + Math.floor(w / 2) - 3, Math.round(y) + Math.floor(h / 2) - 2, { k: 'black' });
  }
  for (const mill of mills ?? []) {
    const [[ax, ay], [bx, by]] = sails(mill, time);
    for (const [dx, dy, is] of [[0, 1, 'black'], [1, 0, 'black'], [0, -1, 'yellow'], [0, 0, 'yellow']] as const) line(pen, ax + dx, ay + dy, bx + dx, by + dy, is);
    disc(pen, mill.x, mill.y, 4, 'black');
    disc(pen, mill.x, mill.y, 3, 'red');
  }
};

/** All of a big hole in the corner its cup isn't in, with the ball on it */
const drawMap = (pen: Pen, { level, ball }: GolfGame, { ball: ink, aim }: World) => {
  const hole = holeOf(level), { w, h } = sizeOf(hole), x = GREEN.w - SMALL.w - 4, y = hole.cup[1] < h / 2 ? GREEN.h - SMALL.h - 4 : 4;
  pen.frame(x - 1, y - 1, SMALL.w + 2, SMALL.h + 2, aim);
  pen.within(x, y, SMALL.w, SMALL.h, pen => {
    drawSmall(pen, level);
    pen.rect(Math.round((ball.x / w) * SMALL.w) - 1, Math.round((ball.y / h) * SMALL.h) - 1, 3, 3, 'black');
    pen.rect(Math.round((ball.x / w) * SMALL.w) - 1, Math.round((ball.y / h) * SMALL.h) - 1, 2, 2, ink);
  });
};

/** What comes for the ball in each world */
const GRABBERS: Record<Grabber, { rows: readonly string[]; key: Record<string, Ink> }> = {
  ghost: { rows: ['...kkkkk...', '..kwwwwwk..', '.kwwwwwwwk.', '.kwkwwwkwk.', '.kwkwwwkwk.', '.kwwwwwwwk.', 'kwwwkkkwwwk', 'kwwwwwwwwwk', '.kwwwwwwwk.', '.kwwkwkwwk.', '..kk.k.kk..'], key: { k: 'black', w: 'white' } },
  crab: { rows: ['rr.......rr', 'r.rr...rr.r', 'rrr.k.k.rrr', '.r..k.k..r.', '.rrrrrrrrr.', '..rrrrrrr..', '..rrwwwrr..', '.r.rrrrr.r.', 'r..r...r..r'], key: { k: 'black', r: 'red', w: 'white' } },
  robot: { rows: ['.....r.....', '.....k.....', '..kkkkkkk..', '..ksssssk..', '..ksbsbsk..', '..ksssssk..', '..kskkksk..', 'kkkkkkkkkkk', 'k.klllllk.k', 'r.klllllk.r', '..kk...kk..'], key: { k: 'black', s: 'silver', b: 'blue', r: 'red', l: 'lime' } },
  alien: { rows: ['.k.......k.', '..k.....k..', '...kkkkk...', '..klllllk..', '.klllllllk.', '.klkklkklk.', '.klkklkklk.', '..klllllk..', '...klllk...', '..kllkllk..', '..kk...kk..'], key: { k: 'black', l: 'lime' } }
};
const drawGhosts = (pen: Pen, game: GolfGame, { ghost }: World) => {
  if (!ghost) return;
  const { rows, key } = GRABBERS[ghost];
  game.ghosts.forEach(([x, y], i) => {
    const after = i === game.hunter, up = Math.round(Math.sin(game.time * (after ? 7 : 2.5) + i * 2) * (after ? 1.4 : 1)), left = Math.round(x) - 5, top = Math.round(y) - 7 + up - (game.held ? 4 : 0) * Number(after);
    pen.sprite(rows, left, top, key);
    if (after && !game.held) pen.sprite(['kkk', 'kyk', 'kyk', 'kyk', 'kkk', 'kyk', 'kkk'], left + 4, top - 9, { k: 'black', y: 'yellow' });
  });
};

/** The strokes at every hole, a row for each player, and their totals */
const drawCard = (pen: Pen, { match, level }: GolfGame, head: string, ...rest: string[]) => {
  const x = 8, y = 34, w = GREEN.w - 16, totals = match!.cards.map(totalOf);
  pen.box(x, y, w, 66 + rest.length * 12, 'mist');
  pen.middle(head, GREEN.w / 2, y + 6, 'black', true);
  const across = (i: number) => x + 64 + i * 15;
  const { holes } = WORLDS[worldAt(level)];
  holes.forEach((_, i) => pen.middle(`${i + 1}`, across(i), y + 21, i === numberOf(level) - 1 ? 'purple' : 'slate'));
  pen.middle('All', x + w - 14, y + 21, 'slate');
  match!.cards.forEach((card, player) => {
    const top = y + 34 + player * 14;
    disc(pen, x + 9, top + 3, BALL, PLAYERS[player]);
    pen.text(`Player ${player + 1}`, x + 15, top, 'black');
    card.forEach((n, i) => pen.middle(`${n}`, across(i), top, n < holes[i].par ? 'green' : 'black', n < holes[i].par));
    pen.middle(`${totals[player]}`, x + w - 14, top, 'black', true);
  });
  rest.forEach((text, i) => pen.middle(text, GREEN.w / 2, y + 63 + i * 12, 'slate'));
};
/** The colours of their balls */
const PLAYERS = ['sky', 'orange'] as const;
/** The button beside the one for the levels, before the first stroke */
const MODE = { x: GREEN.w / 2 + 4, y: BAR + 138, w: 84, h: 17 };
/** The look over a hole that is bigger than the window, from its cup back to the ball, in seconds: held at first, then on its way */
const LOOK = { waits: 0.9, takes: 2.2 };
/** A thumb slips as it lifts: a pull is taken as it was so many milliseconds before, if it has moved no more than so many dots since */
const SLIP = { before: 70, far: 9 };

/** The tune of each world, as a round there begins */
export const TUNES = ['park', 'beach', 'snow', 'volcano', 'haunted', 'toys', 'space'] as const;

export const createGolf = ({ disk, play, finger, pick }: Host): Program => {
  const levels = createLevels(disk, 'golf', GREEN.w / 2 - 46, BAR + 138, pick, () => 'Worlds');
  let game = newGolf(levels.begin()), pull: { x: number; y: number; dx: number; dy: number } | undefined, begun = false, turned = 0, power = 0.5;
  /** Where the pull was, and when */
  let trail: { time: number; dx: number; dy: number }[] = [];
  /** Matches won by each since 2 players was chosen */
  let won: [number, number] = [0, 0];
  /** This round is the best yet in its world */
  let newBest = false;
  /** The corner of what shows, for a hole bigger than the window, and how far the look over it has got */
  const eye = { x: 0, y: 0 };
  let look = Infinity, seen = 0;
  /** What puts a place in the middle, as far as the hole goes */
  const round = (x: number, y: number) => {
    const { w, h } = sizeOf(holeOf(game.level));
    return { x: Math.min(w - GREEN.w, Math.max(0, x - GREEN.w / 2)), y: Math.min(h - GREEN.h, Math.max(0, y - GREEN.h / 2)) };
  };
  /** Follows the ball, and leans the way it is about to go. True while it moves */
  const follow = (dt: number) => {
    const hole = holeOf(game.level), { ball } = game;
    if (!hole.size) {
      seen = game.level;
      eye.x = eye.y = 0;
      return false;
    }
    // Once each time the hole is come to, not for each player
    if (seen !== game.level) {
      seen = game.level;
      look = 0;
    }
    const from = round(...hole.cup);
    if (look < LOOK.waits + LOOK.takes) {
      look += dt;
      const part = Math.min(1, Math.max(0, look - LOOK.waits) / LOOK.takes), eased = part * part * (3 - 2 * part), to = round(ball.x, ball.y);
      Object.assign(eye, { x: from.x + (to.x - from.x) * eased, y: from.y + (to.y - from.y) * eased });
      return true;
    }
    const aim = game.state === 'still' ? pull ?? (keys ? byKeys() : undefined) : undefined, { vx, vy } = aim ? shotFor(aim.dx, aim.dy) : { vx: 0, vy: 0 };
    const to = round(ball.x + (vx / HARD) * 90, ball.y + (vy / HARD) * 60), dx = to.x - eye.x, dy = to.y - eye.y;
    if (Math.hypot(dx, dy) < 0.5) return false;
    const part = Math.min(1, dt * 7);
    eye.x += dx * part;
    eye.y += dy * part;
    return true;
  };
  /** Seconds since a tie, for the parade */
  let tied = 0;
  const isTie = () => game.state === 'over' && !!game.match && totalOf(game.match.cards[0]) === totalOf(game.match.cards[1]);
  const fresh = () => {
    game = newGolf(levels.begin());
    pull = undefined;
    begun = false;
  };
  const twoPlayers = (on: boolean) => {
    fresh();
    won = [0, 0];
    if (on) game = newMatch(game.level);
  };
  const sing = () => play(TUNES[worldAt(game.level)]);
  const strike = (dx: number, dy: number) => {
    if (!hit(game, dx, dy)) return;
    begun = true;
    play('putt');
  };
  const go = () => {
    if (game.state === 'over') {
      const again = game.match && game.level;
      // On to the next world, and round to the first
      if (!again) levels.startAt((game.level % HOLES.length) + 1);
      fresh();
      if (again) game = newMatch(again);
      sing();
    } else if (game.state === 'in') {
      if (!nextHole(game)) return;
      if (!game.match) {
        play(newBest ? 'best' : 'four');
        return;
      }
      const [a, b] = game.match.cards.map(totalOf);
      tied = 0;
      // A tie has its parade, and that its tune
      if (a === b) return;
      won[a < b ? 0 : 1]++;
      play('four');
    }
  };
  /** Whether it was still looking over the hole, which any press cuts short */
  const looking = () => {
    const was = !!holeOf(game.level).size && look < LOOK.waits + LOOK.takes;
    if (was) look = Infinity;
    return was;
  };
  /** How far back a pull by the keys is */
  const byKeys = () => ({ dx: -Math.cos(turned) * (3 + power * PULL), dy: -Math.sin(turned) * (3 + power * PULL) });
  let keys = false;
  return {
    width: GREEN.w,
    height: GREEN.h + BAR,
    fresh,
    worlds: () => createWorlds(disk, GREEN.h + BAR, game.level, level => {
      levels.startAt(level);
      fresh();
      sing();
    }, drawSmall),
    loud: true,
    key: key => {
      if (key === ' ' || key === 'Enter') {
        if (looking()) return;
        if (game.state !== 'still') go();
        else if (keys) {
          const { dx, dy } = byKeys();
          strike(dx, dy);
        } else keys = true;
        return;
      }
      if (!begun && game.state === 'still' && (key === '1' || key === '2')) {
        twoPlayers(key === '2');
        return;
      }
      const plain = key.length === 1 ? key.toLowerCase() : key;
      const before = keys;
      if (plain === 'ArrowLeft' || plain === 'a') turned -= Math.PI / 24;
      else if (plain === 'ArrowRight' || plain === 'd') turned += Math.PI / 24;
      else if (plain === 'ArrowUp' || plain === 'w') power = Math.min(1, power + 0.05);
      else if (plain === 'ArrowDown' || plain === 's') power = Math.max(0.05, power - 0.05);
      else return;
      keys = true;
      if (!before) turned = 0;
    },
    pointer: (kind, x, y) => {
      if (kind === 'down') {
        keys = false;
        // The press may be a pull already
        looking();
        if (!begun && game.state === 'still') {
          if (levels.press(x, y)) return;
          if (x >= MODE.x && x < MODE.x + MODE.w && y >= MODE.y && y < MODE.y + MODE.h) {
            twoPlayers(!game.match);
            play('click');
            return;
          }
        }
        trail = [];
        if (game.state === 'still') pull = { x, y, dx: 0, dy: 0 };
        else go();
        return;
      }
      if (!pull) return;
      // Given up, not let go of: it once went off at full power
      if (kind === 'up' && isGivenUp(x, y)) {
        pull = undefined;
        return;
      }
      Object.assign(pull, { dx: x - pull.x, dy: y - pull.y });
      const time = performance.now();
      if (kind !== 'up') {
        trail.push({ time, dx: pull.dx, dy: pull.dy });
        return;
      }
      const steady = finger ? trail.findLast(at => at.time < time - SLIP.before && Math.hypot(at.dx - pull!.dx, at.dy - pull!.dy) < SLIP.far) : undefined;
      const { dx, dy } = steady ?? pull;
      pull = undefined;
      strike(dx, dy);
    },
    step: dt => {
      if (isTie() && tied < PARADE) {
        if (marches(tied, dt)) play('parade');
        tied += dt;
        return 'changed';
      }
      const moves = isMoving(holeOf(game.level)), followed = follow(dt);
      if (game.state === 'over' || game.state === 'in' || (game.state === 'still' && !moves && !game.wet)) return followed ? 'changed' : 'rest';
      const met = stepGolf(game, dt);
      if (met === 'water') play('splash');
      else if (met === 'wall') play(tockSound(game.knock));
      else if (met === 'button') play('boing');
      else if (met === 'portal') play('warp');
      else if (met === 'pad') play('launch');
      else if (met === 'ghost') play('ghost');
      else if (met === 'thrown') play('thrown');
      else if (met === 'cup') {
        play(game.strokes === 1 ? 'ace' : 'cup');
        const { shots, best, bests: { golf } } = disk, world = worldAt(game.level);
        while (shots.length < game.level) shots.push(0);
        shots[game.level - 1] = Math.min(shots[game.level - 1] || DONE, game.strokes);
        if (!game.match) {
          while (golf.length <= world) golf.push(0);
          newBest = game.score > golf[world];
          golf[world] = Math.max(golf[world], game.score);
          best.golf = Math.max(best.golf, game.score);
        }
      }
      return 'changed';
    },
    draw: pen => {
      const hole = holeOf(game.level), world = WORLDS[worldAt(game.level)], { ball, match } = game, player = (match?.turn ?? 0) + 1;
      drawBar(pen, GREEN.w, match ? { score: `Player ${player}`, said: `Strokes ${game.strokes}   Par ${hole.par}`, unit: 'Hole', level: numberOf(game.level) } : { score: `Score ${game.score}`, said: begun ? `Strokes ${game.strokes}   Par ${hole.par}` : `Par ${hole.par}   Best ${disk.bests.golf[worldAt(game.level)] ?? 0}`, unit: 'Hole', level: numberOf(game.level) });
      pen.within(0, BAR, GREEN.w, GREEN.h, pen => {
        const overlay = pen, size = sizeOf(hole);
        pen.within(-Math.round(eye.x), -Math.round(eye.y), size.w, size.h, pen => {
          pen.picture(dotsOf(game.level), size.w, size.h, 0, 0, true);
          drawMoving(pen, hole, world, game.time);
          const [cx, cy] = hole.cup;
          disc(pen, cx, cy, CUP + 1, world.ground === 'slate' ? 'white' : world.ground);
          disc(pen, cx, cy, CUP, 'black');
          const aim = pull ?? (keys && game.state === 'still' ? byKeys() : undefined);
          if (aim && game.state === 'still') {
            const { vx, vy, part } = shotFor(aim.dx, aim.dy), far = Math.hypot(vx, vy);
            // Dots the way it will go: more of them, and redder, the harder it is
            if (far) for (let i = 1; i <= 3 + part * 9; i++) pen.rect(Math.round(ball.x + (vx / far) * i * 8) - 1, Math.round(ball.y + (vy / far) * i * 8) - 1, 2, 2, part > 0.75 ? 'red' : part > 0.4 ? 'orange' : world.aim);
            if (pull && far) for (let i = 1; i < 4; i++) pen.rect(Math.round(ball.x + (aim.dx * i) / 5), Math.round(ball.y + (aim.dy * i) / 5), 1, 1, 'black');
          }
          pen.rect(cx, cy - 20, 1, 20, world.aim);
          pen.sprite(['xxx....', 'xxxxx..', 'xxxxxxx', 'xxxxx..', 'xxx....'], cx + 1, cy - 20, { x: 'red' });
          drawGhosts(pen, game, world);
          if (game.state !== 'in' && game.state !== 'over') {
            // Held, it is over the ghost's head, to be seen
            const up = game.held ? 14 : 0;
            disc(pen, ball.x + 0.5, ball.y + 0.5 - up, BALL + 1, 'black');
            disc(pen, ball.x, ball.y - up, BALL, match ? PLAYERS[match.turn] : world.ball);
          }
          if (game.wet) pen.middle(world.lost, ball.x, ball.y - 16, world.aim, true);
          else if (game.thrown) pen.middle(world.caught!, game.from.x, game.from.y - 18, world.aim, true);
        });
        /** A line at the top, on black where the ground may be behind it */
        const top = (text: string) => {
          const wide = textWidth(text, true), middle = hole.size ? (GREEN.w - SMALL.w - 6) / 2 : GREEN.w / 2;
          if (hole.size) overlay.rect(Math.round(middle - wide / 2) - 4, 0, wide + 8, 13, 'black');
          overlay.middle(text, middle, 3, 'white', true);
        };
        if (hole.size && (begun || pull) && game.state !== 'in' && game.state !== 'over') drawMap(overlay, game, world);
        const on = finger ? 'Tap to go on' : 'Click to go on', again = finger ? 'Tap to play again' : 'Click to play again';
        const said = game.strokes >= MOST ? `${MOST} strokes is the most` : `${nameFor(game.strokes, hole.par)}${game.strokes === 1 ? '' : ` ${game.strokes} strokes`}`;
        if (match && game.state === 'over') {
          const [a, b] = match.cards.map(totalOf);
          drawCard(pen, game, a === b ? 'It\'s a tie!' : `Player ${a < b ? 1 : 2} wins!`, `Games won: ${won[0]} to ${won[1]}`, again);
          if (a === b) drawParade(pen, PARTY, tied, GREEN.w, GREEN.h - 20);
        } else if (match && game.state === 'in') {
          if (bothIn(game)) drawCard(pen, game, `Hole ${numberOf(game.level)}`, on);
          else drawWords(pen, GREEN.w / 2, 54, said, `Now Player ${3 - player}`, on);
        } else if (match && !game.strokes && !pull) top(begun || keys ? `Player ${player} to play` : `Player ${player}: pull back, and let go`);
        else if (game.state === 'in') drawWords(pen, GREEN.w / 2, 60, nameFor(game.strokes, hole.par), `+${pointsFor(game.strokes, hole.par)} points`, on);
        else if (game.state === 'over') drawWords(pen, GREEN.w / 2, 46, `${world.name}: all nine played`, `${game.score} points, ${game.over ? `${Math.abs(game.over)} ${game.over > 0 ? 'over' : 'under'} par` : 'level with par'}`, newBest ? 'Your best round here yet!' : `Best round here: ${disk.bests.golf[worldAt(game.level)]}`, `${finger ? 'Tap' : 'Click'} for ${WORLDS[(worldAt(game.level) + 1) % WORLDS.length].name}`);
        else if (!begun && !pull && !keys) top(finger ? 'Pull back anywhere, and let go' : 'Press, pull back and let go');
        // The hole's name, until it is hit
        else if (!match && !game.strokes && !pull) top(`${numberOf(game.level)}. ${hole.name}`);
      });
      if (begun || pull || keys || game.state !== 'still') return;
      levels.draw(pen);
      pen.button(match ? '1 player' : '2 players', MODE.x, MODE.y, MODE.w, MODE.h);
    }
  };
};
