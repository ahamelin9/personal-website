// Snake: eat, grow, and don't bite yourself or a wall. Enough apples and it is
// on to the next level, with other walls and a short snake again.
import { textWidth } from './font';
import { createLevels, toGo } from './levels';
import type { Pen } from './pen';
import type { Host, Program } from './program';
import { createSwipes } from './swipe';

export const FIELD = { w: 24, h: 16 };
const CELL = 8, BAR = 14;
/** Apples to a level: two more each time, until the walls have all been seen (Alex) */
export const applesAt = (level: number) => Math.min(20, 6 + level * 2);
/** Seconds to look at a new level before it goes on by itself */
const LOOK = 1.6;

export interface Spot { x: number; y: number }
/** The walls of each level, then round again: x, y, width, height. The row the snake starts along stays clear */
const WALLS: [x: number, y: number, w: number, h: number][][] = [
  [],
  // Two shelves
  [[5, 4, 14, 1], [5, 11, 14, 1]],
  // Four corners
  [[4, 3, 4, 1], [4, 4, 1, 2], [16, 3, 4, 1], [19, 4, 1, 2], [4, 12, 4, 1], [4, 10, 1, 2], [16, 12, 4, 1], [19, 10, 1, 2]],
  // Teeth
  [[7, 0, 1, 5], [16, 0, 1, 5], [7, 11, 1, 5], [16, 11, 1, 5], [11, 3, 2, 3], [11, 10, 2, 3]],
  // Four rooms
  [[12, 0, 1, 6], [12, 11, 1, 5], [0, 4, 8, 1], [17, 4, 7, 1], [0, 12, 8, 1], [17, 12, 7, 1]],
  // Stones
  [[3, 3, 2, 2], [8, 3, 2, 2], [14, 3, 2, 2], [19, 3, 2, 2], [3, 11, 2, 2], [8, 11, 2, 2], [14, 11, 2, 2], [19, 11, 2, 2], [20, 7, 2, 2]],
  // A box in a box
  [[3, 2, 8, 1], [13, 2, 8, 1], [3, 13, 8, 1], [13, 13, 8, 1], [3, 3, 1, 3], [20, 3, 1, 3], [3, 10, 1, 3], [20, 10, 1, 3], [7, 5, 10, 1], [7, 10, 10, 1]]
];
export const SNAKE_LEVELS = WALLS.length;
const wallsOf = (level: number) => WALLS[(level - 1) % WALLS.length];
export const isWall = (level: number, { x, y }: Spot) =>
  x < 0 || y < 0 || x >= FIELD.w || y >= FIELD.h || wallsOf(level).some(([wx, wy, w, h]) => x >= wx && x < wx + w && y >= wy && y < wy + h);

export interface SnakeGame {
  /** Head first */
  body: Spot[];
  going: Spot;
  /** Turns asked for and not made yet: two quick keys make a tight corner */
  turns: Spot[];
  food: Spot;
  score: number;
  level: number;
  /** Apples eaten in this level */
  eaten: number;
  /** `waiting` for a new game to begin, `ready` for a new level to */
  state: 'waiting' | 'ready' | 'playing' | 'over';
}

type Chance = () => number;
const same = (a: Spot, b: Spot) => a.x === b.x && a.y === b.y;

const placeFood = (level: number, body: Spot[], chance: Chance): Spot => {
  const free: Spot[] = [];
  for (let y = 0; y < FIELD.h; y++) for (let x = 0; x < FIELD.w; x++) if (!isWall(level, { x, y }) && !body.some(s => same(s, { x, y }))) free.push({ x, y });
  return free[Math.floor(chance() * free.length)];
};

const enter = (level: number, chance: Chance) => {
  const body = [8, 7, 6, 5].map(x => ({ x, y: 8 }));
  return { body, going: { x: 1, y: 0 }, turns: [], food: placeFood(level, body, chance), level, eaten: 0 };
};
export const newSnake = (level = 1, chance: Chance = Math.random): SnakeGame => ({ ...enter(level, chance), score: 0, state: 'waiting' });

export const turnSnake = (game: SnakeGame, to: Spot) => {
  // Nothing before a new level begins: the last keys of the one before would turn it
  if (game.state === 'over' || game.state === 'ready') return;
  const from = game.turns.at(-1) ?? game.going;
  game.state = 'playing';
  // Never straight back into its own neck
  const back = from.x + to.x === 0 && from.y + to.y === 0;
  if (game.turns.length < 2 && !back && !same(from, to)) game.turns.push(to);
};

/** One square forward */
export const moveSnake = (game: SnakeGame, chance: Chance = Math.random) => {
  if (game.state !== 'playing') return;
  game.going = game.turns.shift() ?? game.going;
  const head = { x: game.body[0].x + game.going.x, y: game.body[0].y + game.going.y };
  const eats = same(head, game.food);
  // The tail moves out of the way as the head arrives, unless it is growing
  const rest = eats ? game.body : game.body.slice(0, -1);
  if (isWall(game.level, head) || rest.some(s => same(s, head))) {
    game.state = 'over';
    return;
  }
  game.body = [head, ...rest];
  if (!eats) return;
  game.score++;
  if (++game.eaten < applesAt(game.level)) game.food = placeFood(game.level, game.body, chance);
  else Object.assign(game, enter(game.level + 1, chance), { state: 'ready' });
};

const DIRECTIONS: Record<string, Spot> = {
  ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 },
  w: { x: 0, y: -1 }, s: { x: 0, y: 1 }, a: { x: -1, y: 0 }, d: { x: 1, y: 0 }
};

/** A level's walls, a dot to a square */
const drawSmall = (pen: Pen, level: number) => {
  pen.rect(0, 0, FIELD.w, FIELD.h, 'black');
  for (const [x, y, w, h] of wallsOf(level)) pen.rect(x, y, w, h, 'silver');
  pen.rect(5, 8, 4, 1, 'lime');
};

export const createSnake = ({ disk, play, finger, pick }: Host): Program => {
  const w = FIELD.w * CELL + 2, h = FIELD.h * CELL + 2;
  const levels = createLevels(disk, 'snake', w / 2, BAR + 75, pick);
  let game = newSnake(levels.begin()), wait = 0;
  const swipes = createSwipes();
  const fresh = () => {
    game = newSnake(levels.begin());
    wait = 0;
  };
  return {
    width: w,
    height: h + BAR,
    fresh,
    levels: {
      ...levels,
      start: level => {
        levels.reach(level);
        fresh();
      },
      goal: level => `eat ${applesAt(level)} apples`,
      picture: { ...FIELD, draw: drawSmall }
    },
    loud: true,
    playing: () => game.state === 'playing' || game.state === 'ready',
    pad: { ways: ['Left', 'Right', 'Up', 'Down'], acts: [{ label: 'Go', key: ' ' }] },
    key: key => {
      const to = DIRECTIONS[key.length === 1 ? key.toLowerCase() : key];
      if (game.state === 'over') {
        if (key === ' ' || key === 'Enter') fresh();
      } else if (to) turnSnake(game, to);
      else if ((key === ' ' || key === 'Enter') && game.state === 'waiting') game.state = 'playing';
    },
    // A finger swipes the way to go. A tap, or a click, turns it towards where it lands, so it can be played without keys
    pointer: (kind, x, y) => {
      if (finger) {
        const swiped = swipes(kind, x, y);
        if (swiped && swiped !== 'tap') turnSnake(game, swiped);
        if (swiped !== 'tap') return;
      } else if (kind !== 'down') return;
      if (game.state === 'over') {
        fresh();
        return;
      }
      if (game.state === 'waiting' && levels.press(x, y)) return;
      const head = game.body[0], going = game.turns.at(-1) ?? game.going;
      const dx = (x - 1) / CELL - head.x - 0.5, dy = (y - 1 - BAR) / CELL - head.y - 0.5;
      turnSnake(game, going.x ? { x: 0, y: dy < 0 ? -1 : 1 } : { x: dx < 0 ? -1 : 1, y: 0 });
    },
    step: dt => {
      if (game.state === 'waiting' || game.state === 'over') return 'rest';
      wait += dt;
      if (game.state === 'ready') {
        if (wait < LOOK) return 'busy';
        wait = 0;
        game.state = 'playing';
        return 'changed';
      }
      // Quicker with every level, and with every apple in it
      const pace = Math.max(0.065, 0.15 - (game.level - 1) * 0.012 - game.eaten * 0.003);
      if (wait < pace) return 'busy';
      wait -= pace;
      const { score, level } = game;
      moveSnake(game);
      if (game.level > level) {
        levels.reach(game.level);
        play('level');
        wait = 0;
      } else if (game.score > score) play('bite');
      if ((game.state as string) === 'over') play('over');
      levels.score(game.score);
      return 'changed';
    },
    draw: pen => {
      pen.rect(0, 0, w, BAR, 'mist');
      pen.text(`Score ${game.score}`, 4, 4, 'black');
      pen.middle(`Level ${game.level}`, w / 2, 4, 'black');
      if (game.state === 'playing' || game.state === 'ready') {
        const left = toGo(applesAt(game.level) - game.eaten, 'apple');
        pen.text(left, w - 4 - textWidth(left, false), 4, 'black');
      } else pen.text(`Best ${disk.best.snake}`, w - 50, 4, 'slate');
      pen.within(0, BAR, w, h, field => {
        field.box(0, 0, w, h, 'black', true);
        for (const [x, y, across, down] of wallsOf(game.level)) for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
          field.box((x + i) * CELL + 1, (y + j) * CELL + 1, CELL, CELL, 'silver');
        }
        const { food } = game;
        field.rect(food.x * CELL + 2, food.y * CELL + 3, 6, 5, 'red');
        field.rect(food.x * CELL + 3, food.y * CELL + 2, 4, 7, 'red');
        field.rect(food.x * CELL + 5, food.y * CELL + 1, 1, 2, 'lime');
        game.body.forEach((s, i) => field.rect(s.x * CELL + 1, s.y * CELL + 1, CELL - 1, CELL - 1, i ? 'green' : 'lime'));
        const head = game.body[0], { x: gx, y: gy } = game.going;
        for (const side of [-1, 1]) field.rect(head.x * CELL + 4 + gx * 2 + (gx ? 0 : side * 2), head.y * CELL + 4 + gy * 2 + (gy ? 0 : side * 2), 1, 1, 'black');
        if (game.state === 'playing') return;
        if (game.state === 'ready') {
          field.box(w / 2 - 34, 44, 68, 17, 'mist');
          field.middle(`Level ${game.level}`, w / 2, 49, 'black', true);
          return;
        }
        const over = game.state === 'over';
        field.box(26, 38, w - 52, over ? 44 : 60, 'mist');
        field.middle(over ? 'Game over' : 'Snake', w / 2, 45, 'black', true);
        field.middle(over ? (finger ? 'Tap to play again' : 'Space or a click to play again') : finger ? 'Swipe to start' : 'Press an arrow key to start', w / 2, 60, 'slate');
      });
      if (game.state === 'waiting') levels.draw(pen);
    }
  };
};
