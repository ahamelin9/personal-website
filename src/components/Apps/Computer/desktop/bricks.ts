// Bricks: keep the ball up and clear the wall. The mouse or the arrow keys
// move the bat. Every level has its own wall (walls.ts), and some bricks drop
// something worth catching.
import { createLevels, pays, toGo, worth } from './levels';
import type { Ink, Pen } from './pen';
import { isGivenUp, type Host, type Program } from './program';
import { tockSound } from './sounds';
import { BRICK_INKS, freshWall, gridOf, isMaze, wallOf } from './walls';

export const ROOM = { w: 200, h: 146 };
const BAR = 14, BAT = { w: 34, wide: 54, h: 5, y: 134 };

type Prize = 'wide' | 'ball' | 'slow';
const PRIZES: Record<Prize, { letter: string; ink: Ink }> = { wide: { letter: 'W', ink: 'sky' }, ball: { letter: 'B', ink: 'yellow' }, slow: { letter: 'S', ink: 'lime' } };
const PRIZE = { w: 13, h: 11, falls: 45 };
/** Clearing a wall gives a life back, up to these (Alex) */
const LIVES = 3;
/** How long wide and slow last, in seconds */
const LASTS = 12;
/** A ball that meets this much steel and nothing else is turned a little, or it could go to and fro for ever */
const STUCK = 7;
/** What a small brick is worth. A big one is worth more the higher it is */
const SMALL = 15;
/** In a maze each brick makes a ball this much quicker, up to so many times what it was, until it comes out again */
const WILD = { each: 1.08, most: 3 };
/** With this few bricks left the steel gives way, or the last could take for ever. It flashes for so many seconds first, and says so: gone at once, it looked like a fault (Alex) */
const FEW = 5, FLASHES = 1.6;

/** `steel`: how often it has met that since it last did anything else */
interface Ball { x: number; y: number; vx: number; vy: number; steel?: number }
export interface BricksGame {
  bat: number;
  balls: Ball[];
  /** The hits each brick still takes, row by row from the top: 0 once it is gone, and no end of them for steel */
  wall: number[];
  /** On their way down */
  prizes: { x: number; y: number; kind: Prize }[];
  /** Seconds left of each */
  wide: number;
  slow: number;
  lives: number;
  /** One was just given back */
  mended: boolean;
  /** How often a ball has met steel */
  rang: number;
  /** Seconds until the steel goes, once only a few bricks are left; 0 when it has */
  giving?: number;
  score: number;
  level: number;
  /** `waiting` for a new game to begin, `ready` for the ball to be let go */
  state: 'waiting' | 'ready' | 'playing' | 'over';
}

/** In a maze it is no quicker than about level 3, as the way in is hard enough (Alex), and climbs a quarter as fast */
const speed = (level: number) => Math.min(285, 105 + (isMaze(level) ? 3 + (level - 4) / 4 : level) * 15);
export const batWidth = (game: BricksGame) => (game.wide > 0 ? BAT.wide : BAT.w);

const resting = (game: BricksGame): Ball => ({ x: game.bat + (batWidth(game) - gridOf(game.level).ball) / 2, y: BAT.y - gridOf(game.level).ball, vx: 0, vy: 0 });
/** One ball, sitting on the bat until it is let go */
const serve = (game: BricksGame) => {
  game.state = 'ready';
  game.mended = false;
  game.prizes = [];
  game.wide = game.slow = 0;
  game.balls = [resting(game)];
};

export const newBricks = (level = 1): BricksGame => {
  const game: BricksGame = { bat: (ROOM.w - BAT.w) / 2, balls: [], wall: freshWall(level), prizes: [], wide: 0, slow: 0, lives: LIVES, mended: false, rang: 0, score: 0, level, state: 'waiting' };
  game.balls = [resting(game)];
  return game;
};

export const moveBat = (game: BricksGame, x: number) => {
  game.bat = Math.min(ROOM.w - batWidth(game), Math.max(0, x));
  if (game.state === 'ready' || game.state === 'waiting') game.balls = [resting(game)];
};

export const launch = (game: BricksGame) => {
  if (game.state !== 'ready' && game.state !== 'waiting') return;
  game.state = 'playing';
  game.balls[0].vx = speed(game.level) * 0.5;
  game.balls[0].vy = -speed(game.level) * 0.866;
};

const give = (game: BricksGame, kind: Prize) => {
  if (kind === 'slow') game.slow = LASTS;
  else if (kind === 'ball') {
    // The other way from the one that is there
    const [ball] = game.balls;
    game.balls.push({ ...ball, vx: -ball.vx || speed(game.level) * 0.5 });
  } else {
    const grows = BAT.wide - batWidth(game);
    game.wide = LASTS;
    moveBat(game, game.bat - grows / 2);
  }
};

/** The brick that a ball there would be in, or -1 */
const brickAt = (game: BricksGame, { x, y }: Ball) => {
  const { columns, top, w, h, ball } = gridOf(game.level), last = Math.min(columns - 1, Math.ceil((x + ball) / w) - 1), end = Math.min(game.wall.length / columns, Math.ceil((y + ball - top) / h));
  for (let row = Math.max(0, Math.floor((y - top) / h)); row < end; row++) {
    for (let column = Math.max(0, Math.floor(x / w)); column <= last; column++) if (game.wall[row * columns + column]) return row * columns + column;
  }
  return -1;
};
/** Moves one ball on by a step; false if it has got past the bat. `more`: balls that are let out as it goes */
const roll = (game: BricksGame, ball: Ball, h: number, chance: () => number, more: Ball[]) => {
  const grid = gridOf(game.level), BALL = grid.ball;
  // One way at a time, so it knows which face it met
  for (const way of ['x', 'y'] as const) {
    const v = way === 'x' ? 'vx' : 'vy';
    ball[way] += ball[v] * h;
    const hit = brickAt(game, ball);
    if (hit < 0) continue;
    const row = Math.floor(hit / grid.columns), steel = game.wall[hit] === Infinity;
    if (steel) game.rang++;
    else {
      game.wall[hit]--;
      game.score += worth(isMaze(game.level) ? SMALL : 10 * (game.wall.length / grid.columns - row), game.level);
      if (!game.wall[hit] && wallOf(game.level)[row][hit % grid.columns] === '*') more.push({ ...ball, vx: -ball.vx, steel: 0 });
      else if (!game.wall[hit] && !game.prizes.length && chance() < grid.luck) {
        const kinds = Object.keys(PRIZES) as Prize[];
        game.prizes.push({ x: (hit % grid.columns) * grid.w + (grid.w - PRIZE.w) / 2, y: grid.top + row * grid.h, kind: kinds[Math.floor(chance() * kinds.length)] });
      }
    }
    ball[way] -= ball[v] * h;
    ball[v] = -ball[v];
    ball.steel = steel ? (ball.steel ?? 0) + 1 : 0;
    if (!steel && isMaze(game.level) && Math.hypot(ball.vx, ball.vy) < speed(game.level) * WILD.most) {
      ball.vx *= WILD.each;
      ball.vy *= WILD.each;
    }
    if (ball.steel > STUCK) {
      const fast = Math.hypot(ball.vx, ball.vy), turned = Math.atan2(ball.vy, ball.vx) + (chance() - 0.5) * 0.8;
      Object.assign(ball, { vx: Math.cos(turned) * fast, vy: Math.sin(turned) * fast, steel: 0 });
    }
  }
  if (ball.x < 0 || ball.x > ROOM.w - BALL) {
    ball.x = Math.min(ROOM.w - BALL, Math.max(0, ball.x));
    ball.vx = -ball.vx;
  }
  if (ball.y < 0) {
    ball.y = 0;
    ball.vy = Math.abs(ball.vy);
  }
  const wide = batWidth(game), most = speed(game.level) / Math.hypot(ball.vx, ball.vy);
  if (most < 0.99 && ball.y > grid.top + (game.wall.length / grid.columns) * grid.h) {
    ball.vx *= most;
    ball.vy *= most;
  }
  if (ball.vy > 0 && ball.y + BALL >= BAT.y && ball.y < BAT.y + BAT.h && ball.x + BALL > game.bat && ball.x < game.bat + wide) {
    // Straight up from the middle of the bat, slanting more towards its ends
    const off = (ball.x + BALL / 2 - game.bat - wide / 2) / (wide / 2);
    const angle = Math.min(1, Math.max(-1, off)) * 1.05, fast = speed(game.level);
    ball.y = BAT.y - BALL;
    ball.steel = 0;
    ball.vx = Math.sin(angle) * fast;
    ball.vy = -Math.cos(angle) * fast;
  }
  return ball.y <= ROOM.h;
};

/** A silver one counts as one until it is gone, and steel not at all */
export const bricksLeft = (game: BricksGame) => game.wall.reduce((sum, hits) => sum + Number(hits > 0 && hits < Infinity), 0);

/** Moves everything in steps shorter than a brick, so a ball can't pass through one */
export const moveBalls = (game: BricksGame, dt: number, chance: () => number = Math.random) => {
  for (let left = dt; left > 1e-9 && game.state === 'playing'; left -= 0.008) {
    const h = Math.min(0.008, left);
    const more: Ball[] = [];
    game.balls = [...game.balls.filter(ball => roll(game, ball, game.slow > 0 ? h * 0.65 : h, chance, more)), ...more];
    if (isMaze(game.level) && game.giving === undefined && bricksLeft(game) <= FEW) game.giving = FLASHES;
    if (game.giving && (game.giving = Math.max(0, game.giving - h)) === 0) game.wall = game.wall.map(hits => (hits === Infinity ? 0 : hits));
    if (!bricksLeft(game)) {
      game.level++;
      game.wall = freshWall(game.level);
      game.giving = undefined;
      serve(game);
      game.mended = game.lives < LIVES;
      if (game.mended) game.lives++;
      return;
    }
    if (!game.balls.length) {
      game.lives--;
      serve(game);
      if (!game.lives) game.state = 'over';
      return;
    }
    game.slow = Math.max(0, game.slow - h);
    if (game.wide && (game.wide = Math.max(0, game.wide - h)) === 0) game.bat += (BAT.wide - BAT.w) / 2;
    for (const prize of game.prizes) {
      prize.y += PRIZE.falls * h;
      if (prize.y + PRIZE.h < BAT.y || prize.y > BAT.y + BAT.h || prize.x + PRIZE.w < game.bat || prize.x > game.bat + batWidth(game)) continue;
      give(game, prize.kind);
      prize.y = Infinity;
    }
    game.prizes = game.prizes.filter(prize => prize.y < ROOM.h);
  }
};

const LEFT = ['ArrowLeft', 'a'], RIGHT = ['ArrowRight', 'd'];

/** The steel is lit, on its way out */
const isFlash = (game: BricksGame) => !!game.giving && Math.floor(game.giving * 6) % 2 === 1;
const drawWall = (pen: Pen, game: BricksGame) => {
  const inks = wallOf(game.level).join(''), { columns, top, w, h } = gridOf(game.level);
  game.wall.forEach((hits, i) => {
    if (!hits) return;
    const x = (i % columns) * w, y = top + Math.floor(i / columns) * h, ink = BRICK_INKS[inks[i]];
    if (hits === Infinity) {
      // One piece with what is beside it, and light along its top
      pen.rect(x, y, w, h, isFlash(game) ? 'white' : ink);
      if (game.wall[i - columns] !== Infinity) pen.rect(x, y, w, 1, 'silver');
      return;
    }
    pen.rect(x, y, w - 1, h - 1, ink);
    if (inks[i] === '*') pen.rect(x + 2, y + 1, 3, 3, 'red');
    if (inks[i] !== '#') return;
    // Silver shines until its first hit, which cracks it
    if (hits === 2) pen.rect(x + 2, y + 2, w - 5, 1, 'white');
    else pen.sprite(['..x......', '...x..x..', '....xx.x.', '...x....x', '..x......'], x + 5, y + 1, { x: 'black' });
  });
};

/** A level's wall, three dots to a big brick, and one across to a small one */
const drawSmall = (pen: Pen, level: number) => {
  pen.rect(0, 0, 30, 21, 'black');
  const small = isMaze(level), at = (y: number) => Math.round(y * 1.6) + 1;
  wallOf(level).forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '.') return;
    if (small) pen.rect(x + 2, at(y), 1, at(y + 1) - at(y), BRICK_INKS[c]);
    else pen.rect(x * 3, y * 3, 2, 2, BRICK_INKS[c]);
  }));
};

export const createBricks = ({ disk, held, play, finger, pick }: Host): Program => {
  const levels = createLevels(disk, 'bricks', ROOM.w / 2, BAR + 103, pick);
  let game = newBricks(levels.begin());
  const fresh = () => { game = newBricks(levels.begin()); };
  const go = () => {
    if (game.state === 'over') fresh();
    else {
      if (game.state === 'waiting') play('goBricks');
      launch(game);
    }
  };
  return {
    width: ROOM.w,
    height: ROOM.h + BAR,
    fresh,
    levels: {
      ...levels,
      start: level => {
        levels.startAt(level);
        fresh();
      },
      pays,
      goal: level => (isMaze(level) ? 'get in and break it all' : 'break every brick'),
      picture: { w: 30, h: 21, draw: drawSmall }
    },
    loud: true,
    follows: () => game.state === 'playing' || game.state === 'ready',
    steers: true,
    playing: () => game.state === 'playing',
    pad: { ways: ['Left', 'Right'], acts: [{ label: 'Go', key: ' ' }] },
    key: key => {
      if (key === ' ' || key === 'Enter') go();
      // A nudge for a tap; held, it goes on in step
      if (LEFT.includes(key)) moveBat(game, game.bat - 6);
      if (RIGHT.includes(key)) moveBat(game, game.bat + 6);
    },
    pointer: (kind, x, y) => {
      if (kind === 'down' && game.state === 'waiting' && levels.press(x, y)) return;
      if (isGivenUp(x, y)) return;
      moveBat(game, x - batWidth(game) / 2);
      if (kind === 'down') go();
    },
    step: dt => {
      const way = Number(RIGHT.some(k => held.has(k))) - Number(LEFT.some(k => held.has(k)));
      if (!way && game.state !== 'playing') return 'rest';
      if (way) moveBat(game, game.bat + way * 230 * dt);
      const { score, lives, level, wide, slow, balls, rang, giving } = game, falling = balls.map(b => b.vy > 0), many = balls.length;
      moveBalls(game, dt);
      if (game.level > level) {
        levels.reach(game.level, game.score);
        play('level');
      } else if (game.lives < lives) play(game.lives ? 'miss' : levels.ended(game.score));
      else if (giving === undefined && game.giving) play('creak');
      else if (giving && !game.giving) play('crumble');
      else if (game.wide > wide || game.slow > slow || game.balls.length > many) play('cherry');
      else if (game.score > score) play('brick');
      else if (game.rang > rang) play(tockSound(0.3));
      else if (balls.some((b, i) => falling[i] && b.vy < 0)) play('bat');
      levels.score(game.score);
      return 'changed';
    },
    draw: pen => {
      pen.rect(0, 0, ROOM.w, BAR, 'mist');
      pen.text(`Score ${game.score}`, 4, 4, 'black');
      if (game.state === 'playing' || game.state === 'ready') pen.text(toGo(bricksLeft(game)), 66, 4, 'black');
      else pen.text(`Best ${disk.best.bricks}`, 66, 4, 'slate');
      pen.text(`Level ${game.level}`, 126, 4, 'black');
      for (let i = 0; i < game.lives; i++) pen.rect(ROOM.w - 9 - i * 8, 5, 5, 5, 'red');
      pen.within(0, BAR, ROOM.w, ROOM.h, room => {
        room.rect(0, 0, ROOM.w, ROOM.h, 'black');
        drawWall(room, game);
        for (const { x, y, kind } of game.prizes) {
          room.box(Math.round(x), Math.round(y), PRIZE.w, PRIZE.h, PRIZES[kind].ink);
          room.middle(PRIZES[kind].letter, Math.round(x) + PRIZE.w / 2, Math.round(y) + 2, 'black');
        }
        // Both blink as they run out
        const size = gridOf(game.level).ball, lit = (left: number) => left > 2 || (left > 0 && Math.floor(left * 6) % 2 === 1);
        room.box(Math.round(game.bat), BAT.y, batWidth(game), BAT.h, lit(game.wide) ? 'sky' : 'silver');
        for (const ball of game.balls) room.rect(Math.round(ball.x), Math.round(ball.y), size, size, lit(game.slow) ? 'lime' : 'white');
        if (game.giving && game.state === 'playing') room.middle('The steel gives way!', ROOM.w / 2, 96, 'white', true);
        if (game.state === 'playing') return;
        const start = `${finger ? 'Tap' : 'Click or press space'} to ${game.state === 'over' ? 'play again' : 'start'}`;
        if (game.state !== 'waiting') room.middle(game.state === 'over' ? levels.overText() : `Level ${game.level}${isMaze(game.level) ? ': get inside!' : ''}`, ROOM.w / 2, 88, 'white', true);
        room.middle(start, ROOM.w / 2, game.state === 'waiting' ? 90 : 104, 'silver');
        if (game.mended) room.middle('One life back', ROOM.w / 2, 117, 'red', true);
      });
      if (game.state === 'waiting') levels.draw(pen);
    }
  };
};
