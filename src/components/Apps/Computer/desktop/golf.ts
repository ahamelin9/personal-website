// Mini Golf: nine holes, each its own puzzle. Press anywhere, pull back like a
// catapult and let go. The fewer strokes, the more points.
import { BAR, drawBar, drawWords } from './arcade';
import { createLevels } from './levels';
import { PARTY } from './cast';
import { drawParade, PARADE } from './opponents';
import { INKS, type Ink, type Pen } from './pen';
import { isGivenUp, type Host, type Program } from './program';
import { disc } from './shapes';

export const GREEN = { w: 240, h: 164 };
const BALL = 3, CUP = 5;
/** Dots a second at the hardest, how a pull turns into that, and the slowdown on grass and in sand */
const HARD = 330, PULL = 62, SLOWS = { grass: 62, sand: 330 }, DRAG = 0.55;
/** Slower than this it drops in; faster, it runs over the edge */
const DROPS = 165;

type Box = [x: number, y: number, w: number, h: number];
interface Hole {
  name: string;
  par: number;
  tee: [x: number, y: number];
  cup: [x: number, y: number];
  /** The grass, its corners in order. The ball stays inside */
  edge: readonly [x: number, y: number][];
  /** Blocks standing on it, by their corners */
  blocks?: readonly (readonly [x: number, y: number][])[];
  water?: readonly Box[];
  sand?: readonly Box[];
  /** Ground that slopes, and which way it rolls the ball, in dots a second a second */
  slopes?: readonly { box: Box; x: number; y: number }[];
  /** A block that slides to and fro: from there, that far, in so many seconds. It always leaves room for the ball at either end, or it would squeeze it into the wall */
  gates?: readonly { box: Box; x: number; y: number; every: number }[];
}
const box = (x: number, y: number, w: number, h: number): [number, number][] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export const HOLES: readonly Hole[] = [
  { name: 'A gentle start', par: 2, tee: [40, 82], cup: [200, 82], edge: box(20, 52, 200, 60), blocks: [box(112, 52, 10, 22)] },
  { name: 'Round the corner', par: 2, tee: [42, 134], cup: [198, 40], edge: [[22, 14], [220, 14], [220, 66], [84, 66], [84, 152], [22, 152]], blocks: [[[22, 14], [54, 14], [22, 46]]] },
  { name: 'Over the bridge', par: 3, tee: [34, 82], cup: [208, 82], edge: box(14, 22, 212, 120), water: [[100, 22, 34, 48], [100, 94, 34, 48]], blocks: [box(164, 62, 8, 40)] },
  { name: 'Sand trap', par: 3, tee: [38, 30], cup: [200, 132], edge: box(16, 12, 208, 140), sand: [[92, 12, 34, 86], [142, 74, 30, 78]], blocks: [box(60, 62, 8, 90)] },
  { name: 'The hill', par: 2, tee: [120, 144], cup: [120, 30], edge: box(52, 12, 136, 144), slopes: [{ box: [52, 58, 136, 44], x: 0, y: 130 }], blocks: [box(104, 46, 32, 6)] },
  { name: 'The gate', par: 3, tee: [32, 82], cup: [210, 82], edge: box(14, 40, 214, 84), blocks: [box(112, 40, 10, 20), box(112, 104, 10, 20)], gates: [{ box: [113, 68, 8, 16], x: 0, y: 12, every: 2.4 }] },
  { name: 'Zigzag', par: 4, tee: [32, 138], cup: [208, 138], edge: box(14, 14, 212, 138), blocks: [box(62, 48, 9, 104), box(112, 14, 9, 104), box(162, 48, 9, 104)] },
  { name: 'The island', par: 2, tee: [32, 82], cup: [172, 82], edge: box(14, 14, 212, 136), water: [[116, 14, 110, 36], [116, 114, 110, 36], [204, 50, 22, 64], [116, 50, 18, 20], [116, 94, 18, 20]] },
  { name: 'Everything', par: 5, tee: [32, 32], cup: [206, 34], edge: box(14, 12, 212, 142),
    blocks: [box(62, 12, 8, 88), box(116, 60, 8, 94), box(170, 12, 8, 92)], sand: [[70, 118, 46, 36]], water: [[124, 12, 46, 24]],
    slopes: [{ box: [178, 60, 48, 40], x: 0, y: 110 }], gates: [{ box: [22, 70, 20, 7], x: 12, y: 0, every: 2.6 }] }
];
export const holeOf = (level: number) => HOLES[Math.min(HOLES.length, level) - 1];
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
  /** Two players: whose turn it is, and the strokes each took at every hole so far */
  match?: { turn: 0 | 1; cards: [number[], number[]] };
}
/** With two, a hole is given up after so many, so that nobody waits for ever */
export const MOST = 9;
const enter = (level: number) => {
  const [x, y] = holeOf(level).tee;
  return { ball: { x, y, vx: 0, vy: 0 }, from: { x, y }, time: 0, strokes: 0, level, state: 'still' as const, wet: 0 };
};
export const newGolf = (level = 1): GolfGame => ({ ...enter(level), over: 0, score: 0 });
/** Two players from the first hole. Each plays a hole to its end, then the other does; they take it in turns to go first, as the second has seen the way */
export const newMatch = (): GolfGame => ({ ...newGolf(), match: { turn: 0, cards: [[], []] } });
export const totalOf = (card: readonly number[]) => card.reduce((sum, n) => sum + n, 0);
/** Whether both have played the hole */
export const bothIn = ({ level, match }: GolfGame) => !!match && match.cards.every(card => card.length >= level);
/** On from a hole that is done. True once it was the last */
export const nextHole = (game: GolfGame): boolean => {
  if (game.state !== 'in') return false;
  const { match } = game, turnsLeft = !!match && !bothIn(game);
  if (match) match.turn = turnsLeft ? (match.turn ? 0 : 1) : game.level % 2 ? 1 : 0;
  if (!turnsLeft && game.level >= HOLES.length) {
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
  if (game.state !== 'still' || part < 0.04) return false;
  Object.assign(game.ball, { vx, vy });
  game.from = { x: game.ball.x, y: game.ball.y };
  game.strokes++;
  game.state = 'rolling';
  return true;
};

const isIn = ([x, y, w, h]: Box, px: number, py: number) => px >= x && px < x + w && py >= y && py < y + h;
export const inside = (corners: readonly (readonly [number, number])[], x: number, y: number) => {
  let is = false;
  corners.forEach(([ax, ay], i) => {
    const [bx, by] = corners[(i + 1) % corners.length];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) is = !is;
  });
  return is;
};
/** Where a sliding block is */
const gateAt = ({ box: [x, y, w, h], x: far, y: down, every }: NonNullable<Hole['gates']>[number], time: number): Box => {
  const part = (1 - Math.cos((time / every) * Math.PI * 2)) / 2;
  return [x + far * part, y + down * part, w, h];
};

/** Pushes the ball out of a wall it touches, and turns it back. True if it did */
const bounce = (ball: GolfGame['ball'], [ax, ay]: readonly [number, number], [bx, by]: readonly [number, number]) => {
  const ex = bx - ax, ey = by - ay, part = Math.min(1, Math.max(0, ((ball.x - ax) * ex + (ball.y - ay) * ey) / (ex * ex + ey * ey)));
  const dx = ball.x - ax - ex * part, dy = ball.y - ay - ey * part, far = Math.hypot(dx, dy);
  if (far >= BALL || !far) return false;
  const nx = dx / far, ny = dy / far, into = ball.vx * nx + ball.vy * ny;
  ball.x += nx * (BALL - far);
  ball.y += ny * (BALL - far);
  if (into >= 0) return false;
  ball.vx -= 1.82 * into * nx;
  ball.vy -= 1.82 * into * ny;
  return into < -25;
};

/** Whether a ball could be there: on the grass, and not in a block */
export const onGreen = ({ edge, blocks }: Hole, x: number, y: number) => inside(edge, x, y) && !blocks?.some(b => inside(b, x, y));
/** Says what it met, for the sounds */
export const stepGolf = (game: GolfGame, dt: number): 'wall' | 'water' | 'cup' | undefined => {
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
const roll = (game: GolfGame, dt: number): 'wall' | 'water' | 'cup' | undefined => {
  game.time += dt;
  game.wet = Math.max(0, game.wet - dt);
  const { ball } = game, hole = holeOf(game.level);
  let met: 'wall' | undefined;
  if (game.state === 'in' || game.state === 'over') return undefined;
  const walls = [hole.edge, ...(hole.blocks ?? []), ...(hole.gates ?? []).map(gate => box(...gateAt(gate, game.time)))];
  // Steps shorter than the ball, so it can't go through a wall
  const steps = Math.max(1, Math.ceil((Math.hypot(ball.vx, ball.vy) * dt) / 1.5)), h = dt / steps;
  for (let n = 0; n < steps; n++) {
    const slope = hole.slopes?.find(s => isIn(s.box, ball.x, ball.y)), sand = hole.sand?.some(s => isIn(s, ball.x, ball.y));
    if (game.state === 'rolling') {
      ball.vx += (slope?.x ?? 0) * h;
      ball.vy += (slope?.y ?? 0) * h;
      const pace = Math.hypot(ball.vx, ball.vy), slower = Math.max(0, pace - ((sand ? SLOWS.sand : SLOWS.grass) + pace * DRAG) * h);
      if (pace) {
        ball.vx *= slower / pace;
        ball.vy *= slower / pace;
      }
      ball.x += ball.vx * h;
      ball.y += ball.vy * h;
    }
    // A block that slides can push a ball lying still
    for (const corners of walls) for (let i = 0; i < corners.length; i++) if (bounce(ball, corners[i], corners[(i + 1) % corners.length])) met = 'wall';
    if (game.state !== 'rolling') {
      if (Math.hypot(ball.vx, ball.vy) > 4) game.state = 'rolling';
      continue;
    }
    const pace = Math.hypot(ball.vx, ball.vy), [cx, cy] = hole.cup, far = Math.hypot(ball.x - cx, ball.y - cy);
    if (far < CUP && pace < DROPS) {
      Object.assign(ball, { x: cx, y: cy, vx: 0, vy: 0 });
      game.state = 'in';
      game.score += pointsFor(game.strokes, hole.par);
      game.over += game.strokes - hole.par;
      return 'cup';
    }
    if (hole.water?.some(w => isIn(w, ball.x, ball.y))) {
      // Back where it was hit from, and the stroke counts
      Object.assign(ball, { ...game.from, vx: 0, vy: 0 });
      game.state = 'still';
      game.wet = 1.2;
      return 'water';
    }
    // On a slope it never comes to rest
    if (pace < 5 && !slope) {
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
const dotsOf = (level: number) => {
  let dots = drawn.get(level);
  if (dots) return dots;
  dots = new Uint8Array(GREEN.w * GREEN.h);
  const hole = holeOf(level), within = (x: number, y: number) => onGreen(hole, x + 0.5, y + 0.5);
  for (let y = 0; y < GREEN.h; y++) for (let x = 0; x < GREEN.w; x++) {
    let is: Ink = 'brown';
    if (within(x, y)) {
      is = (Math.floor(x / 12) + Math.floor(y / 12)) % 2 ? 'lime' : 'green';
      const slope = hole.slopes?.find(s => isIn(s.box, x, y));
      if (hole.water?.some(w => isIn(w, x, y))) is = (x + (y % 8 < 4 ? 0 : 5)) % 10 < 4 && y % 4 === 1 ? 'white' : 'sky';
      else if (hole.sand?.some(s => isIn(s, x, y))) is = (x * 7 + y * 13) % 23 === 0 ? 'orange' : 'yellow';
      else if (slope) {
        // Arrows the way it rolls
        const along = slope.y ? (y - slope.box[1]) : (x - slope.box[0]), across = slope.y ? x : y, v = Math.abs((across % 18) - 9);
        is = (along + v) % 14 < 2 && v < 6 ? 'white' : 'teal';
      } else if (is === 'lime') is = 'green';
      // Mown in squares, faintly
      else if ((x + y) % 2 && (x % 6 === 0)) is = 'lime';
    } else if (within(x - 1, y) || within(x + 1, y) || within(x, y - 1) || within(x, y + 1)) is = 'black';
    else if (within(x - 3, y) || within(x + 3, y) || within(x, y - 3) || within(x, y + 3)) is = 'orange';
    dots[y * GREEN.w + x] = ink(is);
  }
  drawn.set(level, dots);
  return dots;
};
const drawSmall = (pen: Pen, level: number) => {
  const dots = dotsOf(level), hole = holeOf(level), by = GREEN.w / 26;
  for (let y = 0; y < 18; y++) for (let x = 0; x < 26; x++) {
    const is = INKS[dots[Math.floor((y + 0.5) * by) * GREEN.w + Math.floor((x + 0.5) * by)]];
    // Black round the green, so that in grey, still locked, it stands out too
    pen.rect(x, y, 1, 1, is === 'brown' || is === 'orange' ? 'black' : is === 'lime' ? 'green' : is);
  }
  pen.rect(Math.floor(hole.tee[0] / by), Math.floor(hole.tee[1] / by), 1, 1, 'white');
  pen.rect(Math.floor(hole.cup[0] / by) - 1, Math.floor(hole.cup[1] / by) - 1, 2, 2, 'red');
};

/** The strokes at every hole, a row for each player, and their totals */
const drawCard = (pen: Pen, { match, level }: GolfGame, head: string, ...rest: string[]) => {
  const x = 8, y = 34, w = GREEN.w - 16, totals = match!.cards.map(totalOf);
  pen.box(x, y, w, 66 + rest.length * 12, 'mist');
  pen.middle(head, GREEN.w / 2, y + 6, 'black', true);
  const across = (i: number) => x + 64 + i * 15;
  HOLES.forEach((_, i) => pen.middle(`${i + 1}`, across(i), y + 21, i === level - 1 ? 'purple' : 'slate'));
  pen.middle('All', x + w - 14, y + 21, 'slate');
  match!.cards.forEach((card, player) => {
    const top = y + 34 + player * 14;
    disc(pen, x + 9, top + 3, BALL, PLAYERS[player]);
    pen.text(`Player ${player + 1}`, x + 15, top, 'black');
    card.forEach((n, i) => pen.middle(`${n}`, across(i), top, n < HOLES[i].par ? 'green' : 'black', n < HOLES[i].par));
    pen.middle(`${totals[player]}`, x + w - 14, top, 'black', true);
  });
  rest.forEach((text, i) => pen.middle(text, GREEN.w / 2, y + 63 + i * 12, 'slate'));
};
/** The colours of their balls */
const PLAYERS = ['sky', 'orange'] as const;
/** The button beside the one for the levels, before the first stroke */
const MODE = { x: GREEN.w / 2 + 4, y: BAR + 138, w: 84, h: 17 };
/** A thumb slips as it lifts: a pull is taken as it was so many milliseconds before, if it has moved no more than so many dots since */
const SLIP = { before: 70, far: 9 };

export const createGolf = ({ disk, play, finger, pick }: Host): Program => {
  const levels = createLevels(disk, 'golf', GREEN.w / 2 - 46, BAR + 138, pick);
  let game = newGolf(levels.begin()), pull: { x: number; y: number; dx: number; dy: number } | undefined, begun = false, turned = 0, power = 0.5;
  /** Where the pull was, and when */
  let trail: { time: number; dx: number; dy: number }[] = [];
  /** Matches won by each since 2 players was chosen */
  let won: [number, number] = [0, 0];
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
    if (on) game = newMatch();
  };
  const strike = (dx: number, dy: number) => {
    if (!hit(game, dx, dy)) return;
    begun = true;
    play('putt');
  };
  const go = () => {
    if (game.state === 'over') {
      const again = !!game.match;
      fresh();
      if (again) game = newMatch();
    } else if (game.state === 'in') {
      if (!nextHole(game) || !game.match) return;
      const [a, b] = game.match.cards.map(totalOf);
      tied = 0;
      if (a !== b) won[a < b ? 0 : 1]++;
      play('four');
    }
  };
  /** How far back a pull by the keys is */
  const byKeys = () => ({ dx: -Math.cos(turned) * (3 + power * PULL), dy: -Math.sin(turned) * (3 + power * PULL) });
  let keys = false;
  return {
    width: GREEN.w,
    height: GREEN.h + BAR,
    fresh,
    levels: {
      ...levels,
      last: HOLES.length,
      start: level => {
        levels.startAt(level);
        fresh();
      },
      goal: level => `get it in (par ${holeOf(level).par})`,
      picture: { w: 26, h: 18, draw: drawSmall }
    },
    loud: true,
    key: key => {
      if (key === ' ' || key === 'Enter') {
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
        tied += dt;
        return 'changed';
      }
      const gates = !!holeOf(game.level).gates;
      if (game.state === 'over' || game.state === 'in' || (game.state === 'still' && !gates && !game.wet)) return 'rest';
      const met = stepGolf(game, dt);
      if (met === 'water') play('splash');
      else if (met === 'wall') play('land');
      else if (met === 'cup') {
        play('cup');
        levels.reach(Math.min(HOLES.length, game.level + 1));
        if (!game.match) levels.score(game.score);
      }
      return 'changed';
    },
    draw: pen => {
      const hole = holeOf(game.level), { ball } = game;
      const { match } = game, player = (match?.turn ?? 0) + 1;
      drawBar(pen, GREEN.w, match ? { score: `Player ${player}`, said: `Strokes ${game.strokes}   Par ${hole.par}`, level: game.level } : { score: `Score ${game.score}`, said: begun ? `Strokes ${game.strokes}   Par ${hole.par}` : `Par ${hole.par}   Best ${disk.best.golf}`, level: game.level });
      pen.within(0, BAR, GREEN.w, GREEN.h, pen => {
        pen.picture(dotsOf(game.level), GREEN.w, GREEN.h, 0, 0, true);
        for (const gate of hole.gates ?? []) {
          const [x, y, w, h] = gateAt(gate, game.time);
          pen.box(Math.round(x), Math.round(y), w, h, 'red');
        }
        const [cx, cy] = hole.cup;
        disc(pen, cx, cy, CUP, 'black');
        const aim = pull ?? (keys && game.state === 'still' ? byKeys() : undefined);
        if (aim && game.state === 'still') {
          const { vx, vy, part } = shotFor(aim.dx, aim.dy), far = Math.hypot(vx, vy);
          // Dots the way it will go: more of them, and redder, the harder it is
          if (far) for (let i = 1; i <= 3 + part * 9; i++) pen.rect(Math.round(ball.x + (vx / far) * i * 8) - 1, Math.round(ball.y + (vy / far) * i * 8) - 1, 2, 2, part > 0.75 ? 'red' : part > 0.4 ? 'yellow' : 'white');
          if (pull && far) for (let i = 1; i < 4; i++) pen.rect(Math.round(ball.x + (aim.dx * i) / 5), Math.round(ball.y + (aim.dy * i) / 5), 1, 1, 'black');
        }
        if (game.state !== 'in' && game.state !== 'over') {
          disc(pen, ball.x + 1, ball.y + 1, BALL, 'black');
          disc(pen, ball.x, ball.y, BALL, match ? PLAYERS[match.turn] : 'white');
        }
        pen.rect(cx, cy - 20, 1, 20, 'white');
        pen.sprite(['xxx....', 'xxxxx..', 'xxxxxxx', 'xxxxx..', 'xxx....'], cx + 1, cy - 20, { x: 'red' });
        if (game.wet) pen.middle('Splash!', ball.x, ball.y - 16, 'white', true);
        const on = finger ? 'Tap to go on' : 'Click to go on', again = finger ? 'Tap to play again' : 'Click to play again';
        const said = game.strokes >= MOST ? `${MOST} strokes is the most` : `${nameFor(game.strokes, hole.par)}${game.strokes === 1 ? '' : ` ${game.strokes} strokes`}`;
        if (match && game.state === 'over') {
          const [a, b] = match.cards.map(totalOf);
          drawCard(pen, game, a === b ? 'It\'s a tie!' : `Player ${a < b ? 1 : 2} wins!`, `Games won: ${won[0]} to ${won[1]}`, again);
          if (a === b) drawParade(pen, PARTY, tied, GREEN.w, GREEN.h - 20);
        } else if (match && game.state === 'in') {
          if (bothIn(game)) drawCard(pen, game, `Hole ${game.level}`, on);
          else drawWords(pen, GREEN.w / 2, 54, said, `Now Player ${3 - player}`, on);
        } else if (match && !game.strokes && !pull) pen.middle(begun || keys ? `Player ${player} to play` : `Player ${player}: pull back, and let go`, GREEN.w / 2, 3, 'white', true);
        else if (game.state === 'in') drawWords(pen, GREEN.w / 2, 60, nameFor(game.strokes, hole.par), `+${pointsFor(game.strokes, hole.par)} points`, on);
        else if (game.state === 'over') drawWords(pen, GREEN.w / 2, 54, 'All nine played', `${game.score} points, ${game.over ? `${Math.abs(game.over)} ${game.over > 0 ? 'over' : 'under'} par` : 'level with par'}`, again);
        else if (!begun && !pull && !keys) pen.middle(finger ? 'Pull back anywhere, and let go' : 'Press, pull back and let go', GREEN.w / 2, 3, 'white', true);
      });
      if (begun || pull || keys || game.state !== 'still') return;
      levels.draw(pen);
      pen.button(match ? '1 player' : '2 players', MODE.x, MODE.y, MODE.w, MODE.h);
    }
  };
};
