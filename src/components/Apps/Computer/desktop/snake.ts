// Snake: eat, grow, and don't bite yourself or the wall.
import type { Host, Program } from './program';
import { createSwipes } from './swipe';

export const FIELD = { w: 24, h: 16 };
const CELL = 8, BAR = 14;

export interface Spot { x: number; y: number }
export interface SnakeGame {
  /** Head first */
  body: Spot[];
  going: Spot;
  /** Turns asked for and not made yet: two quick keys make a tight corner */
  turns: Spot[];
  food: Spot;
  score: number;
  state: 'ready' | 'playing' | 'over';
}

type Chance = () => number;
const same = (a: Spot, b: Spot) => a.x === b.x && a.y === b.y;

const placeFood = (body: Spot[], chance: Chance): Spot => {
  const free: Spot[] = [];
  for (let y = 0; y < FIELD.h; y++) for (let x = 0; x < FIELD.w; x++) if (!body.some(s => same(s, { x, y }))) free.push({ x, y });
  return free[Math.floor(chance() * free.length)] ?? { x: -1, y: -1 };
};

export const newSnake = (chance: Chance = Math.random): SnakeGame => {
  const body = [8, 7, 6, 5].map(x => ({ x, y: 8 }));
  return { body, going: { x: 1, y: 0 }, turns: [], food: placeFood(body, chance), score: 0, state: 'ready' };
};

export const turnSnake = (game: SnakeGame, to: Spot) => {
  if (game.state === 'over') return;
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
  if (head.x < 0 || head.y < 0 || head.x >= FIELD.w || head.y >= FIELD.h || rest.some(s => same(s, head))) {
    game.state = 'over';
    return;
  }
  game.body = [head, ...rest];
  if (!eats) return;
  game.score++;
  game.food = placeFood(game.body, chance);
  if (game.food.x < 0) game.state = 'over';
};

const DIRECTIONS: Record<string, Spot> = {
  ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 },
  w: { x: 0, y: -1 }, s: { x: 0, y: 1 }, a: { x: -1, y: 0 }, d: { x: 1, y: 0 }
};

export const createSnake = ({ disk, play, finger }: Host): Program => {
  let game = newSnake(), wait = 0;
  const swipes = createSwipes();
  const fresh = () => {
    game = newSnake();
    wait = 0;
  };
  return {
    width: FIELD.w * CELL + 2,
    height: FIELD.h * CELL + 2 + BAR,
    fresh,
    loud: true,
    playing: () => game.state === 'playing',
    pad: { ways: ['Left', 'Right', 'Up', 'Down'], acts: [{ label: 'Go', key: ' ' }] },
    key: key => {
      const to = DIRECTIONS[key.length === 1 ? key.toLowerCase() : key];
      if (game.state === 'over') {
        if (key === ' ' || key === 'Enter') fresh();
      } else if (to) turnSnake(game, to);
      else if (key === ' ' || key === 'Enter') game.state = 'playing';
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
      const head = game.body[0], going = game.turns.at(-1) ?? game.going;
      const dx = (x - 1) / CELL - head.x - 0.5, dy = (y - 1 - BAR) / CELL - head.y - 0.5;
      turnSnake(game, going.x ? { x: 0, y: dy < 0 ? -1 : 1 } : { x: dx < 0 ? -1 : 1, y: 0 });
    },
    step: dt => {
      if (game.state !== 'playing') return 'rest';
      wait += dt;
      const pace = Math.max(0.07, 0.15 - game.score * 0.003);
      if (wait < pace) return 'busy';
      wait -= pace;
      const { score } = game;
      moveSnake(game);
      if (game.score > score) play('bite');
      if ((game.state as string) === 'over') play('over');
      disk.best.snake = Math.max(disk.best.snake, game.score);
      return 'changed';
    },
    draw: pen => {
      const w = FIELD.w * CELL + 2, h = FIELD.h * CELL + 2;
      pen.rect(0, 0, w, BAR, 'mist');
      pen.text(`Score ${game.score}`, 4, 4, 'black');
      pen.text(`Best ${disk.best.snake}`, w - 50, 4, 'slate');
      pen.within(0, BAR, w, h, field => {
        field.box(0, 0, w, h, 'black', true);
        const { food } = game;
        field.rect(food.x * CELL + 2, food.y * CELL + 3, 6, 5, 'red');
        field.rect(food.x * CELL + 3, food.y * CELL + 2, 4, 7, 'red');
        field.rect(food.x * CELL + 5, food.y * CELL + 1, 1, 2, 'lime');
        game.body.forEach((s, i) => field.rect(s.x * CELL + 1, s.y * CELL + 1, CELL - 1, CELL - 1, i ? 'green' : 'lime'));
        const head = game.body[0], { x: gx, y: gy } = game.going;
        for (const side of [-1, 1]) field.rect(head.x * CELL + 4 + gx * 2 + (gx ? 0 : side * 2), head.y * CELL + 4 + gy * 2 + (gy ? 0 : side * 2), 1, 1, 'black');
        if (game.state === 'playing') return;
        const over = game.state === 'over';
        field.box(26, 42, w - 52, 44, 'mist');
        field.middle(over ? 'Game over' : 'Snake', w / 2, 50, 'black', true);
        field.middle(over ? (finger ? 'Tap to play again' : 'Space or a click to play again') : finger ? 'Swipe to start' : 'Press an arrow key to start', w / 2, 67, 'slate');
      });
    }
  };
};
