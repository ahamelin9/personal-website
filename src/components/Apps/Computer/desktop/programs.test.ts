import { describe, expect, it } from 'vitest';
import { launch, moveBall, moveBat, newBricks, ROOM } from './bricks';
import { BOARD, flagSquare, newMines, openSquare } from './mines';
import { typeKey } from './notepad';
import { createPacMan, isOpen, MAZE, newPacMan, SIZE, stepPacMan, turnPac, type PacGame, type Way } from './pacman';
import { blankPaper, fill, PAPER, stroke } from './paint';
import { createDisk } from './program';
import { createSnake, FIELD, moveSnake, newSnake, turnSnake } from './snake';
import { createSwipes } from './swipe';
import { keep, newTetris, shift, slam, squares, stepTetris, turn, WELL } from './tetris';

const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

describe('Snake', () => {
  it('eats, grows and scores', () => {
    const game = newSnake(() => 0);
    game.food = { x: 9, y: 8 };
    game.state = 'playing';
    moveSnake(game, () => 0);
    expect(game).toMatchObject({ score: 1, state: 'playing' });
    expect(game.body).toHaveLength(5);
  });
  it('never turns back into its own neck, and keeps two quick turns', () => {
    const game = newSnake(() => 0);
    turnSnake(game, { x: -1, y: 0 });
    expect(game.turns).toHaveLength(0);
    turnSnake(game, { x: 0, y: -1 });
    turnSnake(game, { x: 0, y: 1 });
    turnSnake(game, { x: -1, y: 0 });
    expect(game.turns).toEqual([{ x: 0, y: -1 }, { x: -1, y: 0 }]);
  });
  it('ends at the wall and on itself, but may follow its own tail', () => {
    const game = newSnake(() => 0);
    game.state = 'playing';
    for (let i = 0; i < FIELD.w; i++) moveSnake(game);
    expect(game.state).toBe('over');
    const ring = newSnake(() => 0);
    ring.body = [{ x: 5, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 6 }, { x: 5, y: 6 }];
    ring.state = 'playing';
    ring.going = { x: 0, y: 1 };
    moveSnake(ring);
    expect(ring.state).toBe('playing');
  });
});

describe('Bricks', () => {
  it('loses a life when the ball gets past, and ends after three', () => {
    const game = newBricks();
    for (let life = 2; life >= 0; life--) {
      launch(game);
      Object.assign(game.ball, { x: 5, y: ROOM.h - 1, vx: 0, vy: 100 });
      moveBall(game, 0.1);
      expect(game.lives).toBe(life);
    }
    expect(game.state).toBe('over');
  });
  it('can be cleared by a bat that follows the ball, which stays in the room', () => {
    const game = newBricks(), chance = seeded(7);
    for (let i = 0; i < 60 * 600 && game.level === 1; i++) {
      launch(game);
      moveBat(game, game.ball.x - 14 + (chance() - 0.5) * 24);
      moveBall(game, 1 / 60);
      expect(game.ball.x).toBeGreaterThanOrEqual(0);
      expect(game.ball.x).toBeLessThanOrEqual(ROOM.w - 5);
    }
    expect(game).toMatchObject({ level: 2, lives: 3 });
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
        if (!isOpen(nx, ny) || seen.has(`${nx} ${ny}`)) continue;
        seen.add(`${nx} ${ny}`);
        if (game.dots[ny * SIZE.w + nx]) return first;
        for (const w of WAYS) next.push({ x: nx, y: ny, first, way: w });
      }
      edge = next;
    }
    return { x: 0, y: 0 };
  };
  const playing = () => {
    const game = newPacMan();
    turnPac(game, { x: -1, y: 0 });
    while (game.state !== 'playing') stepPacMan(game, 0.05);
    return game;
  };

  it('has a maze the same both ways, whose every dot can be reached', () => {
    for (const row of MAZE) {
      expect(row).toHaveLength(SIZE.w);
      expect([...row].reverse().join('')).toBe(row);
    }
    const game = playing();
    for (let i = 0; i < 6000 && game.state === 'playing'; i++) {
      for (const ghost of game.ghosts) Object.assign(ghost, { mood: 'home', x: 9, y: 9, gone: 0 });
      game.clock = 0;
      // A quarter of a square at a time, so it stops at every one to look
      if (!game.pac.gone) turnPac(game, toDot(game));
      stepPacMan(game, 1 / 28);
    }
    expect(game.state).toBe('cleared');
    for (let i = 0; i < 40; i++) stepPacMan(game, 0.05);
    expect(game.level).toBe(2);
    expect(game.dots.some(Boolean)).toBe(true);
  });
  it('is caught three times by ghosts that all come out, and never leave the maze', () => {
    const game = playing(), chance = seeded(3), out = new Set<string>();
    for (let i = 0; i < 20000 && game.state !== 'over'; i++) {
      if (i % 9 === 0) turnPac(game, WAYS[Math.floor(chance() * 4)]);
      stepPacMan(game, 0.04, chance);
      for (const g of game.ghosts) {
        if (g.mood === 'out') out.add(g.name);
        expect(isOpen(g.x, g.y, true)).toBe(true);
      }
      expect(isOpen(game.pac.x, game.pac.y)).toBe(true);
    }
    expect(game).toMatchObject({ state: 'over', lives: 0 });
    expect(out.size).toBe(4);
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
    const game = newTetris(seeded(seed));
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
    expect(swipes('move', 65, 40)).toEqual(up);
    expect(swipes('up', 65, 40)).toBeUndefined();
  });
  it('sees a flick that was never seen to move, and tells a tap from a swipe', () => {
    const swipes = createSwipes();
    swipes('down', 50, 50);
    expect(swipes('up', 80, 45)).toEqual(right);
    swipes('down', 50, 50);
    swipes('move', 53, 48);
    expect(swipes('up', 53, 48)).toBe('tap');
    // A mouse passing over, with nothing pressed
    expect(swipes('move', 90, 90)).toBeUndefined();
  });
});

describe('Snake and Pac-Man under a finger', () => {
  const host = (finger: boolean) => ({ disk: createDisk(), held: new Set<string>(), play: () => {}, finger });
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
