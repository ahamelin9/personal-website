import { describe, expect, it } from 'vitest';
import { batWidth, createBricks, launch, moveBalls, moveBat, newBricks, ROOM } from './bricks';
import { BRICK_INKS, freshWall, gridOf, isMaze, WALL, WALLS } from './walls';
import { CARD, isRed, rankOf, suitOf, widestName } from './cards';
import { textWidth } from './font';
import { createInvaders } from './invaders';
import { choose, chooseByKey, createLevels, goalLine, openSelect, PAGE, short, targetAt, toGo, worth } from './levels';
import { isFair } from './fair';
import { BOARD, flagSquare, newMines, openSquare } from './mines';
import { typeKey } from './notepad';
import { createPacMan, isOpen, mazeOf, MAZES, newPacMan, SIZE, stepPacMan, turnPac, type PacGame, type Way } from './pacman';
import { blankPaper, fill, PAPER, stroke } from './paint';
import { createDisk, GONE, type Disk, type Host } from './program';
import { packDisk, unpackDisk } from './save';
import { createSkiing } from './skiing';
import { applesAt, createSnake, FIELD, isWall, moveSnake, newSnake, paceOf, pointsFor, SNAKE_LEVELS, turnSnake } from './snake';
import { homeSound, SOUNDS } from './sounds';
import { bestPlace, canMove, cardsAt, cardTop, clockText, createSolitaire, draw, finish, isEasy, isWon, lay, move, readGame, shuffle, wonText, type Place, type Table } from './solitaire';
import { createSwipes } from './swipe';
import { COLOURS, countOf, createTetris, keep, levelOf, newTetris, rowsToGo, shift, slam, squares, stepTetris, turn, WELL, type TetrisGame } from './tetris';

const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

describe('Snake', () => {
  it('eats, grows and scores', () => {
    const game = newSnake(1, () => 0);
    game.food = { x: 9, y: 8 };
    game.state = 'playing';
    moveSnake(game, () => 0);
    expect(game).toMatchObject({ score: 10, state: 'playing', prize: { x: 9, y: 8, points: 10 } });
    expect(game.body).toHaveLength(5);
  });
  it('never turns back into its own neck, and keeps two quick turns', () => {
    const game = newSnake(1, () => 0);
    turnSnake(game, { x: -1, y: 0 });
    expect(game.turns).toHaveLength(0);
    turnSnake(game, { x: 0, y: -1 });
    turnSnake(game, { x: 0, y: 1 });
    turnSnake(game, { x: -1, y: 0 });
    expect(game.turns).toEqual([{ x: 0, y: -1 }, { x: -1, y: 0 }]);
  });
  it('ends at the wall and on itself, but may follow its own tail', () => {
    const game = newSnake(1, () => 0);
    game.state = 'playing';
    for (let i = 0; i < FIELD.w; i++) moveSnake(game);
    expect(game.state).toBe('over');
    const ring = newSnake(1, () => 0);
    ring.body = [{ x: 5, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 6 }, { x: 5, y: 6 }];
    ring.state = 'playing';
    ring.going = { x: 0, y: 1 };
    moveSnake(ring);
    expect(ring.state).toBe('playing');
  });
  it('gives ten points for going straight to an apple, fewer for a long way round, and never none', () => {
    expect([12, 14, 15, 20, 38, 39, 500].map(steps => pointsFor(steps, 12))).toEqual([10, 10, 9, 8, 2, 1, 1]);
    // Level 2 has a shelf in the way of this one: round it is not a long way
    const game = newSnake(2, () => 0);
    expect(game.far).toBe(Math.abs(game.food.x - 8) + Math.abs(game.food.y - 8));
    game.state = 'playing';
    moveSnake(game);
    expect(game.steps).toBe(1);
  });
  it('gets quicker all the way, and never too quick for a finger', () => {
    let last = Infinity;
    for (let level = 1; level < 20; level++) for (const eaten of [0, applesAt(level) - 1]) {
      const pace = paceOf(level, eaten);
      expect(pace).toBeGreaterThanOrEqual(1 / 12);
      if (!eaten) {
        expect(pace).toBeLessThanOrEqual(last);
        last = pace;
      }
    }
    expect(paceOf(4, 13)).toBeGreaterThan(1 / 12);
  });
  it('asks for more apples at each new layout, and then no more', () => {
    expect([1, 2, 3, SNAKE_LEVELS, SNAKE_LEVELS + 1, 90].map(applesAt)).toEqual([8, 10, 12, 20, 20, 20]);
  });
  it('goes to a new level after enough apples, short again, and keeps the score', () => {
    const game = newSnake(1, seeded(5));
    game.state = 'playing';
    for (let i = 0; i < applesAt(1); i++) {
      game.food = { x: game.body[0].x + 1, y: 8 };
      moveSnake(game, seeded(i + 1));
    }
    expect(game).toMatchObject({ level: 2, score: 80, eaten: 0, state: 'ready' });
    expect(game.body).toHaveLength(4);
    // The last keys of the level before don't turn it
    turnSnake(game, { x: 0, y: 1 });
    expect(game).toMatchObject({ state: 'ready', turns: [] });
  });
  it.each(Array.from({ length: SNAKE_LEVELS }, (_, i) => i + 1))('has a level %i with a clear start, no dead ends, and every square in reach', level => {
    const near = ({ x, y }: { x: number; y: number }) => [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([dx, dy]) => ({ x: x + dx, y: y + dy })).filter(s => !isWall(level, s));
    for (let x = 0; x < FIELD.w; x++) expect(isWall(level, { x, y: 8 })).toBe(false);
    const seen = new Set(['5 8']), todo = [{ x: 5, y: 8 }];
    for (let spot = todo.pop(); spot; spot = todo.pop()) for (const s of near(spot)) if (!seen.has(`${s.x} ${s.y}`)) {
      seen.add(`${s.x} ${s.y}`);
      todo.push(s);
    }
    for (let y = 0; y < FIELD.h; y++) for (let x = 0; x < FIELD.w; x++) {
      if (isWall(level, { x, y })) continue;
      expect(seen.has(`${x} ${y}`), `${x} ${y}`).toBe(true);
      expect(near({ x, y }).length, `${x} ${y}`).toBeGreaterThan(1);
    }
    for (let i = 0; i < 40; i++) expect(isWall(level, newSnake(level, seeded(i + 1)).food)).toBe(false);
  });
});

describe('Bricks', () => {
  const never = () => 1;
  it('gives a life back for clearing a wall, never more than three', () => {
    for (const [before, after] of [[1, 2], [2, 3], [3, 3]]) {
      const game = newBricks();
      launch(game);
      Object.assign(game, { lives: before, wall: game.wall.map(() => 0) });
      moveBalls(game, 0.01, never);
      expect(game).toMatchObject({ level: 2, lives: after, mended: after > before, state: 'ready' });
    }
  });
  it('loses a life when the ball gets past, and ends after three', () => {
    const game = newBricks();
    for (let life = 2; life >= 0; life--) {
      launch(game);
      Object.assign(game.balls[0], { x: 5, y: ROOM.h - 1, vx: 0, vy: 100 });
      moveBalls(game, 0.1);
      expect(game.lives).toBe(life);
    }
    expect(game.state).toBe('over');
  });
  it('has walls that fit, above the writing', () => {
    WALLS.forEach((wall, i) => {
      const { columns, top, w, h } = gridOf(i + 1);
      expect(top + wall.length * h).toBeLessThanOrEqual(86);
      expect(columns * w).toBe(ROOM.w);
      for (const row of wall) {
        expect(row).toHaveLength(columns);
        for (const c of row) expect(c === '.' || c in BRICK_INKS, c).toBe(true);
      }
    });
  });
  const mazes = WALLS.map((_, i) => i + 1).filter(isMaze);
  it.each(mazes)('level %i has a way in to every brick past its steel, wider than the ball, and balls to let out', level => {
    const { columns, top, w, h, ball } = gridOf(level), wall = freshWall(level), wide = ROOM.w - ball + 1, high = 120;
    const steel = (x: number, y: number) => {
      for (const px of [x, x + ball - 1]) for (const py of [y, y + ball - 1]) if (wall[Math.floor((py - top) / h) * columns + Math.floor(px / w)] === Infinity && py >= top) return true;
      return false;
    };
    // Everywhere a ball can get to from over the bat, if only steel is in its way
    const seen = new Set([110 * wide + 100]), next = [...seen], met = new Set<number>();
    while (next.length) {
      const at = next.pop()!, x = at % wide, y = Math.floor(at / wide);
      for (const px of [x, x + ball - 1]) for (const py of [y, y + ball - 1]) if (py >= top) met.add(Math.floor((py - top) / h) * columns + Math.floor(px / w));
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        const to = ny * wide + nx;
        if (nx < 0 || ny < 0 || nx >= wide || ny >= high || seen.has(to) || steel(nx, ny)) continue;
        seen.add(to);
        next.push(to);
      }
    }
    expect(wall.flatMap((hits, i) => (hits > 0 && hits < Infinity && !met.has(i) ? [i] : []))).toEqual([]);
    expect(WALLS[level - 1].join('').split('*').length - 1).toBeGreaterThanOrEqual(3);
  });
  it('never breaks steel, which flashes and then gives way once five bricks are left', () => {
    const game = newBricks(mazes[0]), at = game.wall.indexOf(Infinity), { columns, top, w, h } = gridOf(game.level);
    launch(game);
    const hit = () => {
      game.balls = [{ x: (at % columns) * w + 2, y: top + (Math.floor(at / columns) + 1) * h + 1, vx: 0, vy: -200 }];
      moveBalls(game, 0.016, never);
    };
    for (let i = 1; i <= 20; i++) hit();
    expect(game).toMatchObject({ rang: 20, score: 0 });
    expect(game.giving).toBeUndefined();
    expect(game.wall[at]).toBe(Infinity);
    let left = 6;
    game.wall = game.wall.map(hits => (hits === Infinity || (hits && left-- > 0) ? hits : 0));
    hit();
    expect(game.giving).toBeUndefined();
    game.wall[game.wall.indexOf(1)] = 0;
    hit();
    expect(game.giving).toBeGreaterThan(1);
    expect(game.wall).toContain(Infinity);
    for (let i = 0; i < 100; i++) hit();
    expect(game.giving).toBe(0);
    expect(game.wall).not.toContain(Infinity);
  });
  it('lets out the ball that is locked in a brick, and slows a wild one as it comes out', () => {
    const game = newBricks(mazes[0]), at = WALLS[mazes[0] - 1].join('').indexOf('*'), { columns, top, w, h } = gridOf(game.level);
    launch(game);
    game.wall = game.wall.map((hits, i) => (i === at + columns ? 0 : hits));
    game.balls = [{ x: (at % columns) * w + 2, y: top + (Math.floor(at / columns) + 1) * h + 1, vx: 10, vy: -300 }];
    moveBalls(game, 0.016, never);
    expect(game.wall[at]).toBe(0);
    expect(game.balls).toHaveLength(2);
    game.balls = [{ x: 10, y: 100, vx: 0, vy: 380 }];
    moveBalls(game, 0.008, never);
    // About as quick as level 3, however far on the maze is
    expect(game.balls[0].vy).toBeCloseTo(150);
  });
  it('is worth a fifth more on each level', () => {
    expect([1, 2, 3, 6, 11].map(level => worth(10, level))).toEqual([10, 12, 14, 20, 30]);
    const first = (level: number) => {
      const game = newBricks(level);
      launch(game);
      game.wall = game.wall.map((_, i) => (i === 40 || i === 0 ? 1 : 0));
      game.balls = [{ x: 8, y: WALL.top + 5 * WALL.h + 1, vx: 0, vy: -200 }];
      moveBalls(game, 0.016, never);
      return game.score / (game.wall.length / WALL.columns - 4);
    };
    expect([first(1), first(5)]).toEqual([10, 18]);
  });
  it.each(WALLS.map((_, i) => i + 1))('level %i can be cleared by a bat that follows the ball, which stays in the room', level => {
    const game = newBricks(level), chance = seeded(7);
    for (let i = 0; i < 60 * 900 && game.level === level; i++) {
      launch(game);
      const next = game.balls.reduce((low, b) => (b.y > low.y ? b : low));
      moveBat(game, next.x + 2.5 - batWidth(game) / 2 + (chance() - 0.5) * 24);
      moveBalls(game, 1 / 60, chance);
      for (const ball of game.balls) {
        expect(ball.x).toBeGreaterThanOrEqual(0);
        expect(ball.x).toBeLessThanOrEqual(ROOM.w - gridOf(game.level).ball);
      }
    }
    expect(game).toMatchObject({ level: level + 1, state: 'ready', prizes: [] });
  });
  it('takes two hits to break silver', () => {
    const game = newBricks(5), at = 6 * WALL.columns;
    expect(game.wall[at]).toBe(2);
    launch(game);
    for (const left of [1, 0]) {
      game.balls = [{ x: 8, y: WALL.top + 7 * WALL.h + 1, vx: 0, vy: -200 }];
      moveBalls(game, 0.016, never);
      expect(game.wall[at]).toBe(left);
    }
  });
  it('gives what is caught: a wider bat for a while, another ball, a slower one', () => {
    const game = newBricks();
    const drop = (kind: 'wide' | 'ball' | 'slow') => {
      game.balls = [{ x: 100, y: 100, vx: 0, vy: 0.001 }];
      game.prizes = [{ x: game.bat + 5, y: 125, kind }];
      moveBalls(game, 0.1, never);
      expect(game.prizes).toHaveLength(0);
    };
    launch(game);
    const narrow = batWidth(game);
    drop('wide');
    expect(batWidth(game)).toBeGreaterThan(narrow);
    drop('slow');
    expect(game.slow).toBeGreaterThan(0);
    drop('ball');
    expect(game.balls).toHaveLength(2);
    // One lost of two is no life lost
    game.balls[0].y = ROOM.h + 1;
    moveBalls(game, 0.01, never);
    expect(game).toMatchObject({ lives: 3, state: 'playing' });
    moveBalls(game, 13, never);
    expect(game).toMatchObject({ wide: 0, slow: 0 });
    expect(batWidth(game)).toBe(narrow);
    // Missed, it is gone
    game.prizes = [{ x: game.bat > 90 ? 0 : 180, y: 140, kind: 'wide' }];
    moveBalls(game, 1, never);
    expect(game).toMatchObject({ prizes: [], wide: 0 });
  });
});

describe('Pac-Man', () => {
  const WAYS: Way[] = [{ x: 0, y: -1 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 0 }];
  /** The first step to the nearest dot */
  const toDot = (game: PacGame): Way => {
    const seen = new Set([`${game.pac.x} ${game.pac.y}`]);
    let edge = WAYS.map(way => ({ x: game.pac.x, y: game.pac.y, first: way, way }));
    while (edge.length) {
      const next: typeof edge = [];
      for (const { x, y, first, way } of edge) {
        const nx = (x + way.x + SIZE.w) % SIZE.w, ny = y + way.y;
        if (!isOpen(mazeOf(game.level), nx, ny) || seen.has(`${nx} ${ny}`)) continue;
        seen.add(`${nx} ${ny}`);
        if (game.dots[ny * SIZE.w + nx]) return first;
        for (const w of WAYS) next.push({ x: nx, y: ny, first, way: w });
      }
      edge = next;
    }
    return { x: 0, y: 0 };
  };
  const playing = (level = 1) => {
    const game = newPacMan(level);
    turnPac(game, { x: -1, y: 0 });
    while (game.state !== 'playing') stepPacMan(game, 0.05);
    return game;
  };

  it('still takes a corner he has only just passed, and not one well behind him', () => {
    // Every corner there is with a wall across from it one square on
    const maze = mazeOf(1);
    let corners = 0;
    for (let y = 1; y < SIZE.h - 1; y++) for (let x = 2; x < SIZE.w - 3; x++) for (const down of [1, -1]) {
      if (!isOpen(maze, x, y) || !isOpen(maze, x + 1, y) || !isOpen(maze, x, y + down) || isOpen(maze, x + 1, y + down)) continue;
      corners++;
      for (const [gone, turns] of [[0.6, true], [0.9, false]] as const) {
        const game = playing();
        Object.assign(game, { ghosts: [], pac: { x, y, way: { x: 1, y: 0 }, gone }, want: { x: 1, y: 0 } });
        turnPac(game, { x: 0, y: down });
        expect(game.pac.way).toEqual(turns ? { x: 0, y: down } : { x: 1, y: 0 });
        stepPacMan(game, 0.07);
        if (turns) expect([game.pac.x, game.pac.y]).toEqual([x, y + down]);
      }
    }
    expect(corners).toBeGreaterThan(10);
  });
  it.each(MAZES.map((_, i) => i + 1))('has a maze %i the same both ways, without dead ends, whose every dot can be reached', level => {
    const maze = mazeOf(level);
    expect(maze).toHaveLength(SIZE.h);
    expect([...maze.join('')].filter(c => c === 'o')).toHaveLength(4);
    maze.forEach((row, y) => {
      expect(row).toHaveLength(SIZE.w);
      expect([...row].reverse().join('')).toBe(row);
      for (let x = 0; x < SIZE.w; x++) {
        if (!isOpen(maze, x, y)) continue;
        expect(WAYS.filter(w => isOpen(maze, x + w.x, y + w.y)).length, `${x} ${y}`).toBeGreaterThan(1);
        // Nor a wide open square, which looks like a room
        expect([[1, 0], [0, 1], [1, 1]].every(([dx, dy]) => x + dx < SIZE.w && isOpen(maze, x + dx, y + dy)), `${x} ${y}`).toBe(false);
      }
    });
    const game = playing(level);
    // Enough for both fruits
    expect(game.dots.filter(Boolean).length).toBeGreaterThan(120);
    for (let i = 0; i < 6000 && game.state === 'playing'; i++) {
      for (const ghost of game.ghosts) Object.assign(ghost, { mood: 'home', x: 9, y: 9, gone: 0 });
      game.clock = 0;
      // A quarter of a square at a time, so it stops at every one to look
      if (!game.pac.gone) turnPac(game, toDot(game));
      stepPacMan(game, 1 / 28 / (1 + 0.6 * Math.min(1.5, 0.25 * (level - 1)) / 7));
    }
    expect(game.state).toBe('cleared');
    for (let i = 0; i < 40; i++) stepPacMan(game, 0.05);
    expect(game.level).toBe(level + 1);
    expect(game.dots.some(Boolean)).toBe(true);
  });
  it.each(MAZES.map((_, i) => i + 1))('is caught every time in maze %i by ghosts that all come out, and never leave it', level => {
    const game = playing(level), maze = mazeOf(level), chance = seeded(3), out = new Set<string>();
    // Enough lives that one of them lasts until the fourth ghost is due
    game.lives = 60;
    for (let i = 0; i < 100000 && game.state !== 'over'; i++) {
      if (i % 9 === 0) turnPac(game, WAYS[Math.floor(chance() * 4)]);
      stepPacMan(game, 0.04, chance);
      for (const g of game.ghosts) {
        if (g.mood === 'out') out.add(g.name);
        expect(isOpen(maze, g.x, g.y, true)).toBe(true);
      }
      expect(isOpen(maze, game.pac.x, game.pac.y)).toBe(true);
    }
    expect(game).toMatchObject({ state: 'over', lives: 0 });
    expect(out.size).toBe(4);
  });
  it('gives one more life at five thousand points, once', () => {
    const game = playing(), [red] = game.ghosts;
    const catchRed = () => {
      Object.assign(red, { x: game.pac.x, y: game.pac.y, gone: 0, scared: true, mood: 'out' });
      Object.assign(game, { scare: 5, streak: 0 });
      stepPacMan(game, 0.001);
    };
    game.score = 4700;
    catchRed();
    expect(game.lives).toBe(3);
    catchRed();
    expect(game).toMatchObject({ score: 5100, lives: 4 });
    catchRed();
    expect(game.lives).toBe(4);
  });
  it('eats a scared ghost, which goes home and comes back out unafraid', () => {
    const game = playing(), [red] = game.ghosts, before = game.score;
    Object.assign(red, { x: game.pac.x, y: game.pac.y, gone: 0, scared: true });
    game.scare = 5;
    stepPacMan(game, 0.01);
    expect(game.score - before).toBeGreaterThanOrEqual(200);
    expect(red.mood).toBe('eyes');
    for (let i = 0; i < 200 && red.mood !== 'out'; i++) {
      game.pac = { x: 1, y: 19, way: { x: 0, y: 0 }, gone: 0 };
      game.want = { x: 0, y: 0 };
      stepPacMan(game, 0.02);
    }
    expect(red).toMatchObject({ mood: 'out', scared: false });
  });
});

describe('Tetris', () => {
  const start = (seed = 1) => {
    const game = newTetris(1, seeded(seed));
    game.state = 'playing';
    return game;
  };
  it('gives all seven pieces before any comes again', () => {
    const game = start();
    expect(new Set([game.piece.id, ...game.queue.slice(0, 6)]).size).toBe(7);
  });
  it('clears a full row, scores it and drops the rest', () => {
    const game = start();
    for (let x = 0; x < WELL.w; x++) if (x < 3 || x > 6) game.well[19][x] = 'j';
    game.well[18][0] = 'l';
    game.piece = { id: 'i', x: 3, y: 0, turns: 0 };
    slam(game);
    expect(game).toMatchObject({ state: 'clearing', full: [19] });
    for (let i = 0; i < 10; i++) stepTetris(game, 0.05);
    expect(game).toMatchObject({ state: 'playing', lines: 1 });
    expect(game.score).toBeGreaterThanOrEqual(100);
    expect(game.well).toHaveLength(WELL.h);
    expect(game.well[19].map(Boolean)).toEqual([true, ...Array(9).fill(false)]);
  });
  it('keeps every piece whole and in the well, however it is moved', () => {
    const chance = seeded(7), game = start(7);
    for (let i = 0; i < 4000 && game.state !== 'over'; i++) {
      const move = Math.floor(chance() * 5);
      if (move < 2) shift(game, move ? 1 : -1);
      else if (move === 2) turn(game);
      else if (move === 3) turn(game, 3);
      else keep(game, chance);
      stepTetris(game, 0.05, chance);
      const cells = squares(game.piece);
      expect(cells).toHaveLength(4);
      for (const s of cells) expect(s.x >= 0 && s.x < WELL.w && s.y < WELL.h).toBe(true);
    }
  });
  it('ends when it is full to the top', () => {
    const game = start();
    for (let i = 0; i < 40 && game.state === 'playing'; i++) slam(game);
    expect(game.state).toBe('over');
  });
});

describe('Tetris levels', () => {
  it('begins at the level picked, and goes up every ten rows', () => {
    const game = newTetris(4, seeded(1));
    expect(levelOf(game)).toBe(4);
    game.lines = 10;
    expect(levelOf(game)).toBe(5);
  });
  it('counts down the rows to the next level, in the room there is', () => {
    const game = newTetris(1, seeded(1));
    expect(rowsToGo(game)).toBe(10);
    game.lines = 19;
    expect(rowsToGo(game)).toBe(1);
    for (const rows of [1, 10]) expect(textWidth(toGo(rows, 'row'), false)).toBeLessThanOrEqual(64);
  });
  it('begins with messy rows from the third level, never a full one, and adds none on the way up', () => {
    const messy = (game: TetrisGame) => game.well.filter(row => row.some(Boolean)).length;
    for (let seed = 1; seed <= 40; seed++) {
      expect([1, 2, 3, 4, 8, 30].map(level => messy(newTetris(level, seeded(seed))))).toEqual([0, 0, 2, 3, 5, 5]);
      expect(newTetris(30, seeded(seed)).well.some(row => row.every(Boolean))).toBe(false);
    }
    const game = newTetris(2, seeded(1));
    Object.assign(game, { state: 'clearing', full: [19], lines: 9 });
    stepTetris(game, 0.4);
    expect([levelOf(game), messy(game)]).toEqual([3, 0]);
  });
  it('stops at a new level and counts down, and nothing moves until it is done', () => {
    const game = newTetris(1, seeded(1)), counts: number[] = [];
    Object.assign(game, { state: 'clearing', full: [19], lines: 9 });
    stepTetris(game, 0.4);
    const { piece } = game;
    let seconds = 0;
    for (; game.state === 'level'; seconds += 0.05) {
      if (counts.at(-1) !== countOf(game)) counts.push(countOf(game));
      shift(game, 1);
      turn(game);
      slam(game);
      keep(game);
      expect(game.piece).toEqual(piece);
      stepTetris(game, 0.05);
    }
    expect(counts).toEqual([3, 2, 1]);
    expect(seconds).toBeCloseTo(3, 0);
    expect(shift(game, 1)).toBe(true);
    // Rows inside a level don't stop it
    Object.assign(game, { state: 'clearing', full: [19], lines: 11 });
    stepTetris(game, 0.4);
    expect(game.state).toBe('playing');
  });
  it('never gives two pieces the same colour', () => {
    for (const set of COLOURS) expect(new Set(set).size).toBe(7);
  });
});

describe('Picking a level', () => {
  const host = (reached: number): Host => {
    const disk = createDisk();
    for (const game of Object.values(disk.levels)) game.reached = reached;
    return { disk, held: new Set<string>(), play: () => {}, finger: false, pick: () => {} };
  };
  const GAMES = [['Snake', createSnake, 'ArrowUp'], ['Bricks', createBricks, ' '], ['Pac-Man', createPacMan, 'ArrowLeft'], ['Tetris', createTetris, 'ArrowLeft'],
    ['Space Invaders', createInvaders, ' '], ['Skiing', createSkiing, ' ']] as const;
  it.each(GAMES)('%s starts from the level select only at a level that has been reached', (_, create, start) => {
    const { disk, ...rest } = host(3), game = create({ disk, ...rest }), levels = game.levels!, select = openSelect(levels);
    // However far anyone has got, it opens at level 1
    expect(select).toEqual({ page: 0, marked: 1 });
    expect(choose(levels, select, 4)).toBe(false);
    expect(select).toMatchObject({ marked: 4, refused: true });
    expect(levels.at()).toBe(1);
    expect(choose(levels, select, 2)).toBe(true);
    expect(levels.at()).toBe(2);
    expect(game.playing!()).toBe(false);
    game.key!(start);
    expect(game.playing!()).toBe(true);
    // Starting again lower loses nothing
    expect(Object.values(disk.levels)).toContainEqual({ reached: 3 });
  });
  it.each(GAMES)('%s has room for the whole grid, and for a picture in each tile', (_, create) => {
    const game = create(host(10)), levels = game.levels!, { width, height } = game, found = new Map<unknown, number>();
    for (let x = 0; x < width; x++) for (let y = 0; y < height; y++) {
      const target = targetAt(levels, { page: 0, marked: 1 }, width, height, x, y);
      if (target !== undefined) found.set(target, (found.get(target) ?? 0) + 1);
    }
    expect(textWidth(goalLine(levels, 88), false)).toBeLessThanOrEqual(width - 6);
    expect([...found.keys()].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 'after', 'back'].sort());
    for (let level = 1; level <= PAGE; level++) expect(found.get(level)).toBeGreaterThanOrEqual((levels.picture.w + 2) * (levels.picture.h + 24));
  });
  it('turns to the next page only once the last level on this one is reached, and works by keys', () => {
    const nine = createBricks(host(9)).levels!, ten = createBricks(host(10)).levels!, select = openSelect(ten);
    ten.start(10);
    select.marked = ten.at();
    expect(targetAt(nine, openSelect(nine), 200, 156, 190, 150)).toBeUndefined();
    expect(targetAt(ten, select, 200, 156, 190, 150)).toBe('after');
    expect(chooseByKey(ten, select, 'ArrowRight')).toBe(false);
    expect(select).toMatchObject({ page: 1, marked: 11 });
    expect(chooseByKey(ten, select, ' ')).toBe(false);
    expect(select.refused).toBe(true);
    chooseByKey(ten, select, 'ArrowUp');
    expect(select).toMatchObject({ page: 0, marked: 6, refused: false });
    chooseByKey(ten, select, 'ArrowUp');
    chooseByKey(ten, select, 'ArrowUp');
    expect(select.marked).toBe(1);
    expect(chooseByKey(ten, select, 'Enter')).toBe(true);
    expect(ten.at()).toBe(1);
  });
  it('keeps for each level the most points earned on it, not the whole game\'s', () => {
    const { disk, ...rest } = host(4), levels = createLevels(disk, 'pacman', 0, 0, rest.pick);
    levels.startAt(3);
    levels.begin();
    levels.score(500);
    // The last of level 3 comes as level 4 begins
    levels.reach(4, 600);
    levels.score(600);
    levels.score(900);
    expect([1, 2, 3, 4].map(levels.bestOn)).toEqual([0, 0, 600, 300]);
    expect(levels.best()).toBe(900);
    levels.startAt(4);
    levels.begin();
    levels.score(700);
    levels.startAt(3);
    levels.begin();
    levels.score(200);
    expect(disk.bests.pacman).toEqual([0, 0, 600, 700]);
    expect(disk.best.pacman).toBe(900);
  });
  it('counts down what is left of a level while it is played, and shows the best score otherwise', () => {
    const start = { Snake: [createSnake, 'ArrowUp', '8 apples to go'], Bricks: [createBricks, ' ', '50 to go'], 'Pac-Man': [createPacMan, 'ArrowLeft', `${newPacMan(1).dots.filter(Boolean).length} to go`], Tetris: [createTetris, 'ArrowLeft', '10 rows to go'] } as const;
    for (const [create, key, left] of Object.values(start)) {
      const game = create(host(1)), said = () => {
        const list: string[] = [], nothing = () => {};
        const pen: Parameters<typeof game.draw>[0] = { rect: nothing, frame: nothing, box: nothing, button: nothing, sprite: nothing, picture: nothing, text: t => { list.push(t); }, middle: t => { list.push(t); }, within: (_x, _y, _w, _h, paint) => paint(pen) };
        game.draw(pen);
        return list;
      };
      expect(said()).toContain('Best 0');
      game.key!(key);
      expect(said()).toContain(left);
    }
    expect(toGo(1, 'apple')).toBe('1 apple to go');
    // Beside a long score, and clear of Pac-Man's lives
    expect(textWidth('Score 12480', false) + 4).toBeLessThan(66);
    expect(textWidth(toGo(188), false)).toBeLessThanOrEqual(54);
    expect(textWidth(toGo(70), false)).toBeLessThan(58);
  });
  it('has room for a score in the narrowest tile', () => {
    for (const points of [99999, 999999, 88000000]) expect(textWidth(short(points), false)).toBeLessThanOrEqual(30);
  });
  it('starts again at the level picked, not the one it was lost on', () => {
    const levels = createLevels(host(1).disk, 'snake', 0, 0, () => {});
    expect(levels.begin()).toBe(1);
    levels.reach(2);
    levels.reach(3);
    expect([levels.at(), levels.begin(), levels.at(), levels.reached()]).toEqual([3, 1, 1, 3]);
    levels.startAt(2);
    levels.begin();
    levels.reach(3);
    expect(levels.begin()).toBe(2);
  });
  it('stays at the level picked after a game over', () => {
    const bricks = createBricks(host(4));
    bricks.levels!.start(4);
    for (let life = 0; life < 3; life++) {
      bricks.key!(' ');
      bricks.pointer!('move', 0, 0, false);
      for (let i = 0; i < 600 && bricks.playing!(); i++) bricks.step!(0.05);
    }
    bricks.key!(' ');
    expect(bricks.playing!()).toBe(false);
    expect([bricks.levels!.at(), bricks.levels!.reached()]).toEqual([4, 4]);
  });
});

describe('Solitaire', () => {
  const all = (t: Table) => [...t.pack, ...t.waste, ...t.homes.flatMap((n, suit) => Array.from({ length: n }, (_, i) => suit * 13 + i)), ...t.columns.flatMap(c => [...c.down, ...c.up])].sort((a, b) => a - b);
  const whole = Array.from({ length: 52 }, (_, i) => i);
  const column = (i: number, from = 0): Place => ({ at: 'column', column: i, from });
  const [spade, heart] = [0, 13];
  const empty = (): Table => ({ pack: [], waste: [], homes: [0, 0, 0, 0], columns: Array.from({ length: 7 }, () => ({ down: [], up: [] })) });

  it('deals 28 cards into seven columns, only the last of each open', () => {
    const t = lay(shuffle(seeded(4)));
    expect(t.columns.map(c => [c.down.length, c.up.length])).toEqual([0, 1, 2, 3, 4, 5, 6].map(n => [n, 1]));
    expect(t.pack).toHaveLength(24);
    expect(all(t)).toEqual(whole);
  });
  it('goes through the pack one at a time, and round again in the same order', () => {
    const t = lay(shuffle(seeded(4))), order = [...t.pack].reverse();
    for (const card of order) {
      draw(t);
      expect(t.waste.at(-1)).toBe(card);
    }
    draw(t);
    expect(t).toMatchObject({ waste: [], pack: [...order].reverse() });
  });
  it('builds down in turns of red and black, and only a king on nothing', () => {
    const t = empty();
    t.columns[0].up = [heart + 11];
    t.columns[1] = { down: [spade + 1], up: [spade + 10, heart + 9] };
    t.columns[2].up = [spade + 11];
    expect(canMove(t, column(1), column(2))).toBe(false);
    expect(canMove(t, column(1), column(3))).toBe(false);
    expect(move(t, column(1), column(0))).toBe(true);
    expect(t.columns[0].up).toEqual([heart + 11, spade + 10, heart + 9]);
    expect(t.columns[1]).toEqual({ down: [], up: [spade + 1] });
    t.waste = [spade + 12];
    expect(move(t, { at: 'waste' }, column(3))).toBe(true);
    expect(bestPlace(t, column(3))).toBeUndefined();
  });
  it('sends a suit home from its ace up, and lets a card come back', () => {
    const t = empty();
    t.waste = [heart + 1, heart];
    t.columns[0].up = [spade + 2];
    expect(bestPlace(t, { at: 'waste' })).toEqual({ at: 'home', suit: 1 });
    expect(move(t, { at: 'waste' }, { at: 'home', suit: 0 })).toBe(false);
    expect(move(t, { at: 'waste' }, { at: 'home', suit: 1 })).toBe(true);
    expect(move(t, { at: 'waste' }, { at: 'home', suit: 1 })).toBe(true);
    expect(move(t, { at: 'home', suit: 1 }, column(0))).toBe(true);
    expect(t.homes).toEqual([0, 1, 0, 0]);
  });
  it('never loses a card whatever is done, and can be won by a simple player', () => {
    let won = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const t = lay(shuffle(seeded(seed)));
      for (let idle = 0; idle < 60 && !isWon(t) && !isEasy(t);) {
        const places: Place[] = [{ at: 'waste' }, ...t.columns.flatMap((c, i): Place[] => (c.up.length ? [column(i, c.up.length - 1), column(i)] : []))];
        const from = places.find(p => {
          const to = bestPlace(t, p);
          // On to another column only if that turns a card over, or uses one of the pack's
          return to && (to.at === 'home' || p.at === 'waste' || (p.at === 'column' && !p.from && t.columns[p.column].down.length));
        });
        if (from) {
          move(t, from, bestPlace(t, from)!);
          idle = 0;
        } else {
          draw(t);
          idle++;
        }
        for (const c of t.columns) c.up.forEach((card, i) => {
          if (i) expect(isRed(card) !== isRed(c.up[i - 1]) && rankOf(card) === rankOf(c.up[i - 1]) - 1).toBe(true);
        });
      }
      expect(all(t)).toEqual(whole);
      if (!isEasy(t) && !isWon(t)) continue;
      won++;
      // With every card open it finishes by itself
      for (let i = 0; i < 2000 && !isWon(t); i++) finish(t);
      expect(isWon(t)).toBe(true);
    }
    expect(won).toBeGreaterThan(5);
  });
  it('fits the longest column there can be, and every name on its card', () => {
    const longest = { down: Array(6).fill(0) as number[], up: Array.from({ length: 13 }, (_, i) => i) };
    expect(cardTop(longest, 12) + CARD.h).toBeLessThanOrEqual(200);
    expect(cardTop(longest, 1) - cardTop(longest, 0)).toBeGreaterThanOrEqual(7);
    expect(3 + widestName()).toBeLessThan(CARD.w - 10);
    expect([suitOf(51), rankOf(51), cardsAt(empty(), { at: 'home', suit: 0 })]).toEqual([3, 13, []]);
  });
  it('goes up a note for each card of a suit that goes home', () => {
    const names = Array.from({ length: 13 }, (_, i) => homeSound(i + 1)), pitches = names.map(name => SOUNDS[name].find(n => n.wave !== 'noise')!.from);
    expect(new Set(names).size).toBe(13);
    expect(pitches).toEqual([...pitches].sort((a, b) => a - b));
    const disk = createDisk(), heard: string[] = [];
    // All home but the last two of a suit: it plays itself out
    disk.solitaire = { order: Array.from({ length: 52 }, (_, i) => i), table: { pack: [], waste: [], homes: [13, 13, 13, 10], columns: [[49], [50], [51], [], [], [], []].map(up => ({ down: [], up })) } };
    const game = createSolitaire({ disk, held: new Set<string>(), play: name => heard.push(name), finger: false, pick: () => {} });
    for (let i = 0; i < 40; i++) game.step!(0.05);
    expect(heard.filter(name => name.startsWith('home'))).toEqual(['home-11', 'home-12', 'home-13']);
  });
  it('turns the pack with a tap, and Undo turns it back', () => {
    const heard: string[] = [];
    const game = createSolitaire({ disk: createDisk(), held: new Set<string>(), play: name => heard.push(name), finger: false, pick: () => {} });
    const seen = () => {
      let faces = 0;
      const nothing = () => {};
      const pen: Parameters<typeof game.draw>[0] = { rect: nothing, frame: nothing, box: nothing, text: nothing, middle: nothing, button: nothing, sprite: nothing, picture: () => { faces++; }, within: (_x, _y, _w, _h, paint) => paint(pen) };
      game.draw(pen);
      return faces;
    };
    const before = seen();
    game.pointer!('down', 10.3, 10.3, false);
    game.pointer!('up', 10.3, 10.3, false);
    expect(seen()).toBe(before + 1);
    game.pointer!('down', 85, 20, false);
    game.pointer!('up', 85, 20, false);
    expect(seen()).toBe(before);
    expect(heard).toEqual(['turn', 'turn']);
  });

  const playOn = (disk: Disk) => {
    const game = createSolitaire({ disk, held: new Set<string>(), play: () => {}, finger: true, pick: () => {} });
    const tap = (x: number, y: number) => {
      game.pointer!('down', x, y, false);
      game.pointer!('up', x, y, false);
    };
    return { game, tap, next: () => tap(10, 10), fresh: () => tap(90, 35), pick: (i: number) => tap(128, 95 + i * 22) };
  };
  it('goes on with a game after its window closes and the page loads again', () => {
    const disk = createDisk(), { next } = playOn(disk);
    expect(disk.solitaire).toBeUndefined();
    next();
    next();
    const kept = structuredClone(disk.solitaire!), again = unpackDisk(packDisk(disk));
    expect(kept.table.waste).toHaveLength(2);
    expect(again.solitaire).toEqual(kept);
    playOn(again).next();
    expect(again.solitaire!.table.waste.slice(0, 2)).toEqual(kept.table.waste);
  });
  it('asks before New ends a game: new cards, the same again, or neither', () => {
    const disk = createDisk(), { next, fresh, pick, tap } = playOn(disk);
    next();
    const { order } = disk.solitaire!, kept = () => disk.solitaire;
    fresh();
    pick(2);
    expect(kept()?.table.waste).toHaveLength(1);
    fresh();
    tap(10, 190);
    expect(kept()?.table.waste).toHaveLength(1);
    fresh();
    pick(1);
    expect(kept()).toBeUndefined();
    next();
    expect(kept()).toMatchObject({ order, table: { waste: [lay(order).pack.at(-1)] } });
    fresh();
    pick(0);
    next();
    expect(kept()!.order).not.toEqual(order);
    // Nothing to lose yet, so it doesn't ask
    fresh();
    pick(0);
    fresh();
    next();
    expect(kept()!.table.waste).toHaveLength(1);
  });
  it('times the cards from the first move, dealt again or not, and stops when nobody is there', () => {
    const disk = createDisk(), { game, next, fresh, pick } = playOn(disk);
    game.step!(5);
    next();
    expect(disk.solitaire!.time).toBe(0);
    expect(game.step!(20)).toBe('busy');
    expect(disk.solitaire!.time).toBe(20);
    expect(unpackDisk(packDisk(disk)).solitaire!.time).toBe(20);
    fresh();
    pick(1);
    next();
    expect(disk.solitaire!.time).toBe(20);
    game.step!(50);
    expect(game.step!(20)).toBe('rest');
    expect(disk.solitaire!.time).toBe(70);
    fresh();
    pick(0);
    next();
    expect(disk.solitaire!.time).toBe(0);
  });
  it('keeps the fastest win, but not of a game that was never timed', () => {
    const order = Array.from({ length: 52 }, (_, i) => i);
    const nearly = () => ({ order, table: { pack: [], waste: [], homes: [13, 13, 13, 12], columns: [{ down: [], up: [51] }, ...Array.from({ length: 6 }, () => ({ down: [], up: [] }))] } });
    const disk = createDisk(), winIn = (time?: number) => {
      disk.solitaire = { ...nearly(), ...(time === undefined ? {} : { time }) };
      const { game } = playOn(disk);
      for (let i = 0; i < 5; i++) game.step!(0.2);
      return disk.best.solitaire;
    };
    expect([winIn(), winIn(300.7), winIn(400), winIn(250)]).toEqual([undefined, 300, 300, 250]);
    expect(disk.wins).toBe(4);
    expect([clockText(9), clockText(605.9)]).toEqual(['0:09', '10:05']);
    for (const text of [wonText(5999, true, 5999), wonText(5999, false, 5998), wonText(undefined, false, 5999)]) expect(textWidth(text, false), text).toBeLessThan(134);
  });
  it('puts a card back that is dropped with only its edge over a pile it fits', () => {
    const order = Array.from({ length: 52 }, (_, i) => i), disk = createDisk();
    // A red queen in the first column, and a black king in the third
    const columns = [[24], [0], [12], [], [], [], []].map(up => ({ down: [] as number[], up }));
    columns[6] = { down: [1, 2], up: [3] };
    disk.solitaire = { order, table: { pack: order.filter(c => ![24, 0, 12, 1, 2, 3].includes(c)), waste: [], homes: [0, 0, 0, 0], columns } };
    const { game } = playOn(disk), dragTo = (x: number) => {
      game.pointer!('down', 14, 60, false);
      game.pointer!('move', x, 70, false);
      game.pointer!('up', x, 70, false);
    };
    // Over the second column, and a little over the third
    dragTo(14 + 36 + 9);
    expect(disk.solitaire.table.columns[0].up).toEqual([24]);
    dragTo(14 + 72 - 15);
    expect(disk.solitaire.table.columns[2].up).toEqual([12, 24]);
  });
  it('drops a kept game with a card missing, twice over, or where it can not be', () => {
    const order = shuffle(seeded(2)), good = { order, table: lay(order) };
    expect(readGame(good)).toEqual(good);
    const spoil = (act: (t: Table) => void) => {
      const bad = structuredClone(good);
      act(bad.table);
      return readGame(bad);
    };
    expect(spoil(t => { t.pack.pop(); })).toBeUndefined();
    expect(spoil(t => { t.pack[0] = t.pack[1]; })).toBeUndefined();
    expect(spoil(t => { t.columns[3].up.push(t.columns[3].down.pop()!, ...t.columns[2].up.splice(0)); })).toBeUndefined();
    expect(spoil(t => { t.homes[0] = 1e9; })).toBeUndefined();
    for (const odd of [undefined, null, 7, {}, { order }, { order: [], table: good.table }]) expect(readGame(odd)).toBeUndefined();
  });
});

describe('Mines', () => {
  it('never loses on the first square, and lays the right number', () => {
    for (let at = 0; at < BOARD.w * BOARD.h; at++) {
      const game = newMines();
      openSquare(game, at, seeded(at + 1));
      expect(game.state).not.toBe('lost');
      expect(game.squares.filter(s => s.mine)).toHaveLength(BOARD.mines);
      expect(game.squares[at].near).toBe(0);
    }
  });
  it('never needs a guess: every board can be worked out from its first square', () => {
    const around = (at: number) => [-1, 0, 1].flatMap(dy => [-1, 0, 1].map(dx => ({ x: (at % BOARD.w) + dx, y: Math.floor(at / BOARD.w) + dy })))
      .filter(s => s.x >= 0 && s.y >= 0 && s.x < BOARD.w && s.y < BOARD.h).map(s => s.y * BOARD.w + s.x).filter(i => i !== at);
    for (let n = 0; n < 200; n++) {
      const at = (n * 7) % (BOARD.w * BOARD.h), game = newMines();
      openSquare(game, at, seeded(n + 1));
      expect(isFair(game.squares.map(s => s.mine), at, around), `${n}`).toBe(true);
    }
    // In one row, the last mine could be in any of the squares behind the first
    const row = (at: number) => [at - 1, at + 1].filter(i => i >= 0 && i < 7);
    expect(isFair([false, false, false, true, false, true, false], 0, row)).toBe(false);
    expect(isFair([false, false, false, false, false, false, true], 0, row)).toBe(true);
  });
  it('is won by opening every safe square, and lost on a mine', () => {
    const game = newMines();
    openSquare(game, 0, seeded(3));
    const mine = game.squares.findIndex(s => s.mine);
    flagSquare(game, mine);
    openSquare(game, mine);
    expect(game.state).toBe('playing');
    game.squares.forEach((s, i) => { if (!s.mine) openSquare(game, i); });
    expect(game.state).toBe('won');
    const other = newMines();
    openSquare(other, 0, seeded(3));
    openSquare(other, other.squares.findIndex(s => s.mine));
    expect(other.state).toBe('lost');
  });
});

describe('Swipes', () => {
  const right = { x: 1, y: 0 }, up = { x: 0, y: -1 };
  it('says which way before the finger lifts, and turns again without lifting', () => {
    const swipes = createSwipes();
    expect(swipes('down', 50, 50)).toBeUndefined();
    expect(swipes('move', 55, 51)).toBeUndefined();
    expect(swipes('move', 63, 53)).toEqual(right);
    expect(swipes('move', 65, 36)).toEqual(up);
    expect(swipes('up', 65, 36)).toBeUndefined();
  });
  it('is one step for each touch if it is asked to be, however long the swipe', () => {
    const swipes = createSwipes(true);
    swipes('down', 50, 50);
    expect([60, 75, 90, 120].map(x => swipes('move', x, 50))).toEqual([right, undefined, undefined, undefined]);
    // Nor is it a tap as well
    expect(swipes('up', 130, 50)).toBeUndefined();
    swipes('down', 50, 50);
    expect(swipes('up', 51, 50)).toBe('tap');
  });
  it('takes the end of a swipe that swings round for part of it, not for another', () => {
    const swipes = createSwipes(), arc = [[50, 100], [51, 88], [53, 76], [57, 65], [64, 56], [73, 50], [80, 47]];
    const seen = arc.map(([x, y], i) => swipes(i ? 'move' : 'down', x, y)).filter(Boolean);
    expect(seen.length).toBeGreaterThan(0);
    for (const way of seen) expect(way).toEqual(up);
  });
  it('takes no notice of a press that is given up', () => {
    for (const once of [false, true]) {
      const swipes = createSwipes(once);
      swipes('down', 50, 50);
      expect(swipes('up', GONE - 20, GONE - 30)).toBeUndefined();
      expect(swipes('up', 50, 50)).toBeUndefined();
    }
  });
  it('takes a very short flick for a swipe and not a tap, unless a tap is a step too', () => {
    for (const [once, way] of [[false, up], [true, 'tap']] as const) {
      const swipes = createSwipes(once);
      swipes('down', 50, 50);
      expect(swipes('up', 51, 44)).toEqual(way);
    }
  });
  it('sees a flick that was never seen to move, and tells a tap from a swipe', () => {
    const swipes = createSwipes();
    swipes('down', 50, 50);
    expect(swipes('up', 80, 45)).toEqual(right);
    swipes('down', 50, 50);
    swipes('move', 52, 48);
    expect(swipes('up', 52, 48)).toBe('tap');
    // A mouse passing over, with nothing pressed
    expect(swipes('move', 90, 90)).toBeUndefined();
  });
});

describe('Snake and Pac-Man under a finger', () => {
  const host = (finger: boolean) => ({ disk: createDisk(), held: new Set<string>(), play: () => {}, finger, pick: () => {} });
  it.each([['Snake', createSnake], ['Pac-Man', createPacMan]] as const)('%s starts with a swipe, and not as the finger lands', (_, create) => {
    const game = create(host(true));
    game.pointer!('down', 100, 60, false);
    expect(game.playing!()).toBe(false);
    game.pointer!('move', 100, 90, false);
    expect(game.playing!()).toBe(true);
  });
  it.each([['Snake', createSnake], ['Pac-Man', createPacMan]] as const)('%s starts with a tap, or at once with a mouse', (_, create) => {
    const tapped = create(host(true));
    tapped.pointer!('down', 100, 20, false);
    tapped.pointer!('up', 100, 20, false);
    expect(tapped.playing!()).toBe(true);
    const clicked = create(host(false));
    clicked.pointer!('down', 100, 20, false);
    expect(clicked.playing!()).toBe(true);
  });
});

describe('Paint', () => {
  it('draws a line without gaps, and nothing off the paper', () => {
    const paper = blankPaper();
    stroke(paper, 0, 0, 50, 20, 1, 0);
    for (let x = 0; x <= 50; x++) expect([...Array(PAPER.h).keys()].some(y => paper[y * PAPER.w + x] === 0), `${x}`).toBe(true);
    const before = paper.slice();
    stroke(paper, -30, -30, -20, -20, 4, 5);
    expect(paper).toEqual(before);
  });
  it('fills up to a line and no further', () => {
    const paper = blankPaper();
    stroke(paper, 40, 0, 40, PAPER.h - 1, 1, 0);
    fill(paper, 5, 5, 9);
    expect(paper.filter(d => d === 9)).toHaveLength(40 * PAPER.h);
    expect(paper[60]).toBe(4);
  });
  it('fills from a press between two dots, as nearly every press is', () => {
    const paper = blankPaper();
    stroke(paper, 40, 0, 40, PAPER.h - 1, 1, 0);
    fill(paper, 5.3, 5.8, 9);
    expect(paper.filter(d => d === 9)).toHaveLength(40 * PAPER.h);
    fill(paper, -0.4, 5.8, 3);
    expect(paper).not.toContain(3);
  });
});

describe('Note Pad', () => {
  it('types, moves and deletes where the caret is', () => {
    let w = { text: '', at: 0 };
    for (const key of ['c', 't', 'ArrowLeft', 'a', 'ArrowRight', 'Enter', 'x', 'ArrowUp', 'Backspace']) w = typeKey(w, key);
    expect(w).toEqual({ text: 'at\nx', at: 0 });
    expect(typeKey(w, 'Delete').text).toBe('t\nx');
    expect(typeKey(w, 'End').at).toBe(2);
    expect(typeKey(w, 'Shift')).toBe(w);
  });
});
