// Bricks: keep the ball up and clear the wall. The mouse or the arrow keys move the bat.
import type { Ink } from './pen';
import type { Host, Program } from './program';

export const ROOM = { w: 200, h: 146 };
const BAR = 14, BAT = { w: 34, h: 5, y: 134 }, BALL = 5;
export const WALL = { columns: 10, rows: 5, top: 16, w: 20, h: 9 };
const ROW_INKS: Ink[] = ['red', 'orange', 'yellow', 'lime', 'sky'];

export interface BricksGame {
  bat: number;
  ball: { x: number; y: number; vx: number; vy: number };
  /** One for each brick still there, row by row from the top */
  wall: boolean[];
  lives: number;
  score: number;
  level: number;
  state: 'ready' | 'playing' | 'over';
}

const fullWall = () => Array<boolean>(WALL.columns * WALL.rows).fill(true);
const speed = (level: number) => 105 + level * 15;

/** The ball sits on the bat until it is let go */
const serve = (game: BricksGame) => {
  game.state = 'ready';
  game.ball = { x: game.bat + (BAT.w - BALL) / 2, y: BAT.y - BALL, vx: 0, vy: 0 };
};

export const newBricks = (): BricksGame => {
  const game: BricksGame = { bat: (ROOM.w - BAT.w) / 2, ball: { x: 0, y: 0, vx: 0, vy: 0 }, wall: fullWall(), lives: 3, score: 0, level: 1, state: 'ready' };
  serve(game);
  return game;
};

export const moveBat = (game: BricksGame, x: number) => {
  game.bat = Math.min(ROOM.w - BAT.w, Math.max(0, x));
  if (game.state === 'ready') serve(game);
};

export const launch = (game: BricksGame) => {
  if (game.state !== 'ready') return;
  game.state = 'playing';
  game.ball.vx = speed(game.level) * 0.5;
  game.ball.vy = -speed(game.level) * 0.866;
};

/** Moves the ball in steps shorter than a brick, so it can't pass through one */
export const moveBall = (game: BricksGame, dt: number) => {
  const { ball } = game;
  for (let left = dt; left > 1e-9 && game.state === 'playing'; left -= 0.008) {
    const h = Math.min(0.008, left);
    // One way at a time, so it knows which face it met
    for (const way of ['x', 'y'] as const) {
      const v = way === 'x' ? 'vx' : 'vy';
      ball[way] += ball[v] * h;
      const hit = game.wall.findIndex((there, i) => {
        const bx = (i % WALL.columns) * WALL.w, by = WALL.top + Math.floor(i / WALL.columns) * WALL.h;
        return there && ball.x + BALL > bx && ball.x < bx + WALL.w && ball.y + BALL > by && ball.y < by + WALL.h;
      });
      if (hit < 0) continue;
      game.wall[hit] = false;
      game.score += 10 * (WALL.rows - Math.floor(hit / WALL.columns));
      ball[way] -= ball[v] * h;
      ball[v] = -ball[v];
    }
    if (ball.x < 0 || ball.x > ROOM.w - BALL) {
      ball.x = Math.min(ROOM.w - BALL, Math.max(0, ball.x));
      ball.vx = -ball.vx;
    }
    if (ball.y < 0) {
      ball.y = 0;
      ball.vy = Math.abs(ball.vy);
    }
    if (ball.vy > 0 && ball.y + BALL >= BAT.y && ball.y < BAT.y + BAT.h && ball.x + BALL > game.bat && ball.x < game.bat + BAT.w) {
      // Straight up from the middle of the bat, slanting more towards its ends
      const off = (ball.x + BALL / 2 - game.bat - BAT.w / 2) / (BAT.w / 2);
      const angle = Math.min(1, Math.max(-1, off)) * 1.05, fast = speed(game.level);
      ball.y = BAT.y - BALL;
      ball.vx = Math.sin(angle) * fast;
      ball.vy = -Math.cos(angle) * fast;
    }
    if (ball.y > ROOM.h) {
      game.lives--;
      if (game.lives) serve(game);
      else game.state = 'over';
    } else if (!game.wall.includes(true)) {
      game.level++;
      game.wall = fullWall();
      serve(game);
    }
  }
};

const LEFT = ['ArrowLeft', 'a'], RIGHT = ['ArrowRight', 'd'];

export const createBricks = ({ disk, held, play, finger }: Host): Program => {
  let game = newBricks();
  const go = () => {
    if (game.state === 'over') game = newBricks();
    else launch(game);
  };
  return {
    width: ROOM.w,
    height: ROOM.h + BAR,
    fresh: () => { game = newBricks(); },
    loud: true,
    playing: () => game.state === 'playing',
    pad: { ways: ['Left', 'Right'], acts: [{ label: 'Go', key: ' ' }] },
    key: key => {
      if (key === ' ' || key === 'Enter') go();
      // A nudge for a tap; held, it goes on in step
      if (LEFT.includes(key)) moveBat(game, game.bat - 6);
      if (RIGHT.includes(key)) moveBat(game, game.bat + 6);
    },
    pointer: (kind, x) => {
      moveBat(game, x - BAT.w / 2);
      if (kind === 'down') go();
    },
    step: dt => {
      const way = Number(RIGHT.some(k => held.has(k))) - Number(LEFT.some(k => held.has(k)));
      if (!way && game.state !== 'playing') return 'rest';
      if (way) moveBat(game, game.bat + way * 230 * dt);
      const { score, lives, level, ball: { vy } } = game;
      moveBall(game, dt);
      if (game.level > level) play('level');
      else if (game.score > score) play('brick');
      else if (game.lives < lives) play(game.lives ? 'miss' : 'over');
      else if (vy > 0 && game.ball.vy < 0) play('bat');
      disk.best.bricks = Math.max(disk.best.bricks, game.score);
      return 'changed';
    },
    draw: pen => {
      pen.rect(0, 0, ROOM.w, BAR, 'mist');
      pen.text(`Score ${game.score}`, 4, 4, 'black');
      pen.text(`Best ${disk.best.bricks}`, 76, 4, 'slate');
      for (let i = 0; i < game.lives; i++) pen.rect(ROOM.w - 9 - i * 8, 5, BALL, BALL, 'red');
      pen.within(0, BAR, ROOM.w, ROOM.h, room => {
        room.rect(0, 0, ROOM.w, ROOM.h, 'black');
        game.wall.forEach((there, i) => {
          if (!there) return;
          const row = Math.floor(i / WALL.columns);
          room.rect((i % WALL.columns) * WALL.w, WALL.top + row * WALL.h, WALL.w - 1, WALL.h - 1, ROW_INKS[row]);
        });
        room.box(Math.round(game.bat), BAT.y, BAT.w, BAT.h, 'silver');
        room.rect(Math.round(game.ball.x), Math.round(game.ball.y), BALL, BALL, 'white');
        if (game.state === 'playing') return;
        room.middle(game.state === 'over' ? 'Game over' : `Level ${game.level}`, ROOM.w / 2, 80, 'white', true);
        room.middle(`${finger ? 'Tap' : 'Click or press space'} to ${game.state === 'over' ? 'play again' : 'start'}`, ROOM.w / 2, 96, 'silver');
      });
    }
  };
};
