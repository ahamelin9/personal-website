// Pac-Man: eat every dot, keep away from the four ghosts, and turn on them
// after a big dot. The rules are plain functions, apart from the drawing. The
// mazes are our own, sized for this screen: a level has its own, its own
// colour and its own fruit.
import { createLevels, pays, toGo, worth } from './levels';
import { INKS, type Ink, type Pen } from './pen';
import type { Host, Program } from './program';
import { createSwipes } from './swipe';

/** The left half and the middle column of each maze; the right half is its mirror. # wall, . dot, o big dot, - the
 *  ghosts' door. The ghosts' house, the tunnel, and where the fruit and Pac-Man start are in the same place in all */
const HOUSE = [
  '####.#    ',
  '####.# ##-',
  '    .  #  ',
  '####.# ###',
  '####.#    ',
  '####.# ###'
];
const HALVES = [
  [
    '##########',
    '#........#',
    '#o##.###.#',
    '#.........',
    '#.##.#.###',
    '#....#...#',
    '####.###.#',
    ...HOUSE,
    '#........#',
    '#.##.###.#',
    '#o.#..... ',
    '##.#.#.###',
    '#....#...#',
    '#.######.#',
    '#.........',
    '##########'
  ],
  [
    '##########',
    '#....#....',
    '#.##.#.##.',
    '#o##...##.',
    '#....#....',
    '####.#.###',
    '####.#.###',
    ...HOUSE,
    '#....#....',
    '#.##.#.##.',
    '#o.#..... ',
    '##.#.##.##',
    '#....##...',
    '#.######.#',
    '#.........',
    '##########'
  ],
  [
    '##########',
    '#.........',
    '#.#.####.#',
    '#o#.#....#',
    '#...#.##.#',
    '###...##..',
    '####.###.#',
    ...HOUSE,
    '###....###',
    '#...##.###',
    '#o#...... ',
    '#.#.##.#.#',
    '#...#..#..',
    '#.###.##.#',
    '#.........',
    '##########'
  ],
  [
    '##########',
    '#......#..',
    '#.####.#.#',
    '#o#......#',
    '#.#.##.###',
    '#....#...#',
    '####.###.#',
    ...HOUSE,
    '#........#',
    '#.###.##.#',
    '#o....#.. ',
    '#.##.##.##',
    '#.#......#',
    '#.#.####.#',
    '#.........',
    '##########'
  ]
];
type Maze = readonly string[];
/** One for each level, then round again */
export const MAZES: Maze[] = HALVES.map(half => half.map(row => row + [...row.slice(0, -1)].reverse().join('')));
export const mazeOf = (level: number) => MAZES[(level - 1) % MAZES.length];
export const SIZE = { w: MAZES[0][0].length, h: MAZES[0].length };
const CELL = 9, BAR = 14;

export interface Way { x: number; y: number }
/** In the order a ghost prefers when two ways are as good */
const WAYS: Way[] = [{ x: 0, y: -1 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 0 }];
const START = { x: 9, y: 15 }, HOME = { x: 9, y: 9 }, OUTSIDE = { x: 9, y: 7 }, FRUIT = { x: 9, y: 11 };

/** Something in the maze: on its way out of a square, `gone` of the way (0 to 1) to the next */
export interface Walker { x: number; y: number; way: Way; gone: number }
export interface Ghost extends Walker {
  name: 'red' | 'pink' | 'sky' | 'orange';
  /** Waiting at home, on its way out, about in the maze, or only eyes going home */
  mood: 'home' | 'leaving' | 'out' | 'eyes';
  scared: boolean;
  turnBack: boolean;
}
export interface PacGame {
  pac: Walker;
  /** The way asked for, taken at the first square that allows it */
  want: Way;
  /** A corner just cut: how far from there he was, in squares, and the seconds left to slide it away */
  cut?: { x: number; y: number; left: number };
  ghosts: Ghost[];
  /** One for each square: 0 nothing, 1 a dot, 2 a big dot */
  dots: Uint8Array;
  eaten: number;
  fruit: number;
  /** Seconds the ghosts are still scared, and how many have been eaten in that time */
  scare: number;
  streak: number;
  score: number;
  lives: number;
  level: number;
  state: 'waiting' | 'ready' | 'playing' | 'dying' | 'cleared' | 'over';
  /** Seconds since the state began */
  clock: number;
  /** Points shown for a moment where they were won */
  prize?: { x: number; y: number; text: string; left: number };
}

type Chance = () => number;
const still: Way = { x: 0, y: 0 };
const same = (a: Way, b: Way) => a.x === b.x && a.y === b.y;
const wrap = (x: number) => (x + SIZE.w) % SIZE.w;
const at = (maze: Maze, x: number, y: number) => maze[y]?.[wrap(x)] ?? '#';
const inHouse = (x: number, y: number) => y === HOME.y && Math.abs(x - HOME.x) < 2;
/** `door`: for a ghost on its way in or out */
export const isOpen = (maze: Maze, x: number, y: number, door = false) => at(maze, x, y) !== '#' && (door || (at(maze, x, y) !== '-' && !inHouse(wrap(x), y)));
export const placeOf = (w: Walker) => ({ x: w.x + w.way.x * w.gone, y: w.y + w.way.y * w.gone });

const allDots = (level: number) => Uint8Array.from([...mazeOf(level).join('')].map(c => (c === '.' ? 1 : c === 'o' ? 2 : 0)));
const place = (game: PacGame) => {
  game.pac = { ...START, way: still, gone: 0 };
  game.want = still;
  game.scare = game.streak = game.fruit = 0;
  game.prize = undefined;
  game.ghosts = ([['red', OUTSIDE], ['pink', HOME], ['sky', { x: 8, y: 9 }], ['orange', { x: 10, y: 9 }]] as const)
    .map(([name, spot], i) => ({ name, ...spot, way: still, gone: 0, mood: i ? 'home' : 'out', scared: false, turnBack: false }));
};
const enter = (game: PacGame, state: PacGame['state']) => {
  game.state = state;
  game.clock = 0;
};
export const newPacMan = (level = 1): PacGame => {
  const game: PacGame = {
    pac: { ...START, way: still, gone: 0 }, want: still, ghosts: [], dots: allDots(level), eaten: 0, fruit: 0, scare: 0, streak: 0,
    score: 0, lives: 3, level, state: 'waiting', clock: 0
  };
  place(game);
  return game;
};

/** The first step of the shortest way from one square to another, doors and all */
const wayTo = (maze: Maze, from: Way, to: Way): Way => {
  const seen = new Set([to.y * SIZE.w + to.x]), queue = [to];
  for (let spot = queue.shift(); spot; spot = queue.shift()) {
    for (const way of WAYS) {
      const x = wrap(spot.x - way.x), y = spot.y - way.y;
      if (!isOpen(maze, x, y, true) || seen.has(y * SIZE.w + x)) continue;
      if (x === from.x && y === from.y) return way;
      seen.add(y * SIZE.w + x);
      queue.push({ x, y });
    }
  }
  return still;
};

/** Where a ghost is heading: each has its own idea of how to catch you */
const goalOf = (game: PacGame, ghost: Ghost): Way => {
  const { pac } = game, corner = { red: { x: 17, y: -2 }, pink: { x: 1, y: -2 }, sky: { x: 18, y: 21 }, orange: { x: 0, y: 21 } }[ghost.name];
  // By turns they give up for a while and go to their corners, less and less
  const time = game.clock % 27;
  if (game.clock < 81 && time < (game.clock < 54 ? 7 : 4)) return corner;
  const ahead = (n: number) => ({ x: pac.x + pac.way.x * n, y: pac.y + pac.way.y * n });
  if (ghost.name === 'pink') return ahead(4);
  if (ghost.name === 'sky') {
    const red = game.ghosts[0], two = ahead(2);
    return { x: two.x * 2 - red.x, y: two.y * 2 - red.y };
  }
  if (ghost.name === 'orange' && Math.hypot(ghost.x - pac.x, ghost.y - pac.y) < 6) return corner;
  return { x: pac.x, y: pac.y };
};

const choose = (game: PacGame, ghost: Ghost, chance: Chance): Way => {
  const maze = mazeOf(game.level);
  if (ghost.mood === 'home') return still;
  if (ghost.mood === 'eyes' && same(ghost, HOME)) {
    ghost.mood = 'leaving';
    ghost.scared = false;
  }
  if (ghost.mood === 'leaving' && same(ghost, OUTSIDE)) ghost.mood = 'out';
  if (ghost.mood !== 'out') return wayTo(maze, ghost, ghost.mood === 'eyes' ? HOME : OUTSIDE);
  const back = { x: -ghost.way.x, y: -ghost.way.y };
  if (ghost.turnBack) {
    ghost.turnBack = false;
    if (isOpen(maze, ghost.x + back.x, ghost.y + back.y)) return back;
  }
  const open = WAYS.filter(w => isOpen(maze, ghost.x + w.x, ghost.y + w.y)), ways = open.filter(w => !same(w, back));
  // Never back the way it came, unless there is no other
  if (!ways.length) return open[0] ?? still;
  if (ghost.scared) return ways[Math.floor(chance() * ways.length)];
  const goal = goalOf(game, ghost);
  const far = (w: Way) => (ghost.x + w.x - goal.x) ** 2 + (ghost.y + w.y - goal.y) ** 2;
  return ways.reduce((best, w) => (far(w) < far(best) ? w : best));
};

/** Moves a walker so many squares, asking which way at each one, and saying when it reaches one */
const walk = (w: Walker, squares: number, ask: () => Way, reached: () => void = () => {}) => {
  for (let left = squares; left > 1e-9;) {
    if (!w.gone) w.way = ask();
    if (same(w.way, still)) return;
    const by = Math.min(left, 1 - w.gone);
    w.gone += by;
    left -= by;
    if (w.gone < 1 - 1e-9) return;
    w.x = wrap(w.x + w.way.x);
    w.y += w.way.y;
    w.gone = 0;
    reached();
  }
};

/** How far past a corner, in squares, he can still take it, and the seconds he takes to slide over */
const LATE = 0.8, SLIDE = 0.08;
export const turnPac = (game: PacGame, to: Way) => {
  if (game.state === 'over') return;
  if (game.state === 'waiting') enter(game, 'ready');
  game.want = to;
  const { pac } = game;
  // Straight back needs no crossing
  if (pac.gone && pac.way.x === -to.x && pac.way.y === -to.y) {
    pac.x = wrap(pac.x + pac.way.x);
    pac.y += pac.way.y;
    pac.way = to;
    pac.gone = 1 - pac.gone;
    return;
  }
  // A corner passed a moment ago is still the one that was meant, unless the next is nearer:
  // he crosses a square in a seventh of a second, and a thumb is easily that late
  const maze = mazeOf(game.level), { x, y, way, gone } = pac;
  if (!gone || !(way.x ? to.y : to.x) || !isOpen(maze, x + to.x, y + to.y)) return;
  if (gone >= (isOpen(maze, x + way.x + to.x, y + way.y + to.y) ? 0.5 : LATE)) return;
  pac.way = to;
  game.cut = { x: (way.x - to.x) * gone, y: (way.y - to.y) * gone, left: SLIDE };
};

/** Points for one more life, once a game (Alex: ten thousand came too late) */
const EXTRA = 5000;
const win = (game: PacGame, points: number) => {
  if (game.score < EXTRA && game.score + points >= EXTRA) game.lives++;
  game.score += points;
};
const eat = (game: PacGame) => {
  const { pac } = game, i = pac.y * SIZE.w + pac.x, dot = game.dots[i];
  if (game.fruit > 0 && same(pac, FRUIT)) {
    game.fruit = 0;
    win(game, 100 * game.level);
    game.prize = { ...FRUIT, text: String(100 * game.level), left: 1 };
  }
  if (!dot) return;
  game.dots[i] = 0;
  game.eaten++;
  win(game, worth(dot === 2 ? 50 : 10, game.level));
  if (game.eaten === 50 || game.eaten === 110) game.fruit = 9;
  if (dot === 2) {
    game.scare = Math.max(2, 7.5 - game.level * 0.75);
    game.streak = 0;
    for (const ghost of game.ghosts) if (ghost.mood !== 'eyes') ghost.scared = ghost.turnBack = true;
  }
};

/** Seconds into a life at which each ghost comes out */
const LEAVES = [0, 1, 5, 10];

export const stepPacMan = (game: PacGame, dt: number, chance: Chance = Math.random) => {
  if (game.state === 'waiting' || game.state === 'over') return;
  game.clock += dt;
  if (game.state === 'ready') {
    if (game.clock > 1.2) enter(game, 'playing');
    return;
  }
  if (game.state === 'dying') {
    if (game.clock < 1.4) return;
    game.lives--;
    if (!game.lives) enter(game, 'over');
    else {
      place(game);
      enter(game, 'ready');
    }
    return;
  }
  if (game.state === 'cleared') {
    if (game.clock < 1.6) return;
    game.level++;
    game.dots = allDots(game.level);
    game.eaten = 0;
    place(game);
    enter(game, 'ready');
    return;
  }
  const faster = Math.min(1.5, 0.05 * (game.level - 1) * 5);
  game.fruit = Math.max(0, game.fruit - dt);
  if (game.cut && (game.cut.left -= dt) <= 0) game.cut = undefined;
  if (game.prize && (game.prize.left -= dt) <= 0) game.prize = undefined;
  if (game.scare && (game.scare = Math.max(0, game.scare - dt)) === 0) for (const ghost of game.ghosts) ghost.scared = false;

  const { pac } = game, maze = mazeOf(game.level);
  walk(pac, (7 + faster * 0.6) * dt, () => (isOpen(maze, pac.x + game.want.x, pac.y + game.want.y) && !same(game.want, still) ? game.want
    : isOpen(maze, pac.x + pac.way.x, pac.y + pac.way.y) ? pac.way : still), () => eat(game));
  game.ghosts.forEach((ghost, i) => {
    if (ghost.mood === 'home' && game.clock > LEAVES[i]) ghost.mood = 'leaving';
    // Slower in the tunnel, and while scared
    const tunnel = ghost.y === HOME.y && (ghost.x < 4 || ghost.x > 14);
    const speed = ghost.mood === 'eyes' ? 14 : ghost.scared || tunnel ? 3.8 : 6.3 + faster;
    walk(ghost, speed * dt, () => choose(game, ghost, chance));
    const a = placeOf(pac), b = placeOf(ghost);
    if (ghost.mood === 'eyes' || Math.hypot(a.x - b.x, a.y - b.y) > 0.65) return;
    if (!ghost.scared) {
      if (game.state === 'playing') enter(game, 'dying');
      return;
    }
    ghost.mood = 'eyes';
    const points = worth(200 * 2 ** game.streak++, game.level);
    win(game, points);
    game.prize = { ...b, text: String(points), left: 0.8 };
  });
  if (game.state === 'playing' && !game.dots.some(Boolean)) enter(game, 'cleared');
};

// ---- Drawing
const WIDTH = SIZE.w * CELL, HEIGHT = SIZE.h * CELL;
/** Each maze's own colour */
const MAZE_INKS: Ink[] = ['blue', 'green', 'purple', 'orange'];
const inkOf = (level: number) => MAZE_INKS[(level - 1) % MAZE_INKS.length];
/** The walls as a thin line round them, two dots inside their squares, in ink numbers; worked out once for each maze and ink */
const drawn = new Map<string, Uint8Array>();
const walls = (level: number, ink: Ink) => {
  const n = (level - 1) % MAZES.length, maze = MAZES[n], made = drawn.get(`${n} ${ink}`);
  if (made) return made;
  const wall = (x: number, y: number) => {
    const column = Math.floor(x / CELL), row = Math.floor(y / CELL);
    return column < 0 || column >= SIZE.w || maze[row]?.[column] === undefined || maze[row][column] === '#';
  };
  const solid = (x: number, y: number) => [-2, 0, 2].every(dx => [-2, 0, 2].every(dy => wall(x + dx, y + dy)));
  const dots = new Uint8Array(WIDTH * HEIGHT).fill(INKS.indexOf('black')), line = INKS.indexOf(ink);
  for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
    if (!solid(x, y)) continue;
    const across = Number(!solid(x - 1, y)) + Number(!solid(x + 1, y)), down = Number(!solid(x, y - 1)) + Number(!solid(x, y + 1));
    const inner = [-1, 1].some(dx => [-1, 1].some(dy => !solid(x + dx, y + dy)));
    // An outside corner loses its dot, which rounds it
    if ((across || down || inner) && !(across && down)) dots[y * WIDTH + x] = line;
  }
  drawn.set(`${n} ${ink}`, dots);
  return dots;
};

const BODY = ['....bbb....', '..bbbbbbb..', '.bbbbbbbbb.', '.bbbbbbbbb.', 'bbbbbbbbbbb', 'bbbbbbbbbbb', 'bbbbbbbbbbb', 'bbbbbbbbbbb', 'bbbbbbbbbbb'];
const FEET = [['bb.bbbbb.bb', 'b...bbb...b'], ['bbbb.b.bbbb', '.bb.....bb.']];
const EYE = ['.ww.', 'wwww', 'wwww', '.ww.'];
const SCARED = ['..f.....f..', '..f.....f..', '...........', '..f.f.f.f..', '.f.f.f.f.f.'];
const CHERRY = ['......gg.', '....gg.g.', '...g...g.', '.rrr..g..', 'rrrrrrrr.', 'rwrrrrrrr', '.rrrrwrrr', '.....rrr.'];

const FRUITS: string[][] = [
  CHERRY,
  // Strawberry
  ['...ggg...', '.rrgggrr.', 'rrrrgrrrr', 'rwrrrrwrr', 'rrrrwrrrr', '.rrrrrrr.', '..rwrrr..', '....r....'],
  // Orange
  ['....gg...', '...g.....', '..ooooo..', '.ooooooo.', 'owooooooo', 'ooooooooo', '.ooooooo.', '..ooooo..'],
  // Grapes
  ['....g....', '...gg....', '.pp.pp.pp', '.pp.pp.pp', '...pp.pp.', '..pp.pp..', '....pp...', '....pp...']
];

const drawPac = (pen: Pen, x: number, y: number, way: Way, open: number, ink: Ink = 'yellow') => {
  const facing = Math.atan2(way.y, way.x);
  for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
    if (dx * dx + dy * dy > 29) continue;
    const turn = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - facing), Math.cos(Math.atan2(dy, dx) - facing)));
    if (turn >= open || (!dx && !dy && open < 2)) pen.rect(x + dx, y + dy, 1, 1, ink);
  }
};
const drawGhost = (pen: Pen, ghost: Ghost, x: number, y: number, clock: number, scare: number) => {
  const left = x - 5, top = y - 5, feet = FEET[Math.floor(clock * 7) % 2];
  if (ghost.scared && ghost.mood !== 'eyes') {
    // White by turns when it is nearly over
    const pale = scare < 2 && Math.floor(scare * 5) % 2 === 1;
    pen.sprite([...BODY, ...feet], left, top, { b: pale ? 'white' : 'blue' });
    pen.sprite(SCARED, left, top + 3, { f: pale ? 'red' : 'pink' });
    return;
  }
  if (ghost.mood !== 'eyes') pen.sprite([...BODY, ...feet], left, top, { b: ghost.name });
  for (const eye of [1, 6]) {
    pen.sprite(EYE, left + eye, top + 2, { w: 'white' });
    pen.rect(left + eye + 1 + ghost.way.x, top + 3 + ghost.way.y, 2, 2, 'blue');
  }
};

const KEYS: Record<string, Way> = {
  ArrowUp: WAYS[0], ArrowLeft: WAYS[1], ArrowDown: WAYS[2], ArrowRight: WAYS[3], w: WAYS[0], a: WAYS[1], s: WAYS[2], d: WAYS[3]
};

/** A level's maze, a dot to a square */
const drawSmall = (pen: Pen, level: number) => {
  pen.rect(0, 0, SIZE.w, SIZE.h, 'black');
  mazeOf(level).forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') pen.rect(x, y, 1, 1, inkOf(level)); }));
};

export const createPacMan = ({ disk, play, finger, pick }: Host): Program => {
  const swipes = createSwipes();
  const levels = createLevels(disk, 'pacman', WIDTH / 2, BAR + 91, pick);
  let game = newPacMan(levels.begin()), held = false;
  const fresh = () => { game = newPacMan(levels.begin()); };
  const go = (to: Way) => {
    if (game.state === 'waiting') play('ready');
    turnPac(game, to);
  };
  return {
    width: WIDTH,
    height: HEIGHT + BAR,
    fresh,
    levels: {
      ...levels,
      start: level => {
        levels.startAt(level);
        fresh();
      },
      pays,
      goal: () => 'eat every dot',
      picture: { ...SIZE, draw: drawSmall }
    },
    loud: true,
    steers: true,
    playing: () => game.state !== 'waiting' && game.state !== 'over',
    pad: { ways: ['Left', 'Right', 'Up', 'Down'], acts: [{ label: 'Go', key: ' ' }] },
    key: key => {
      const to = KEYS[key.length === 1 ? key.toLowerCase() : key];
      if (game.state === 'over') {
        if (key === ' ' || key === 'Enter') fresh();
      } else if (to) go(to);
      else if ((key === ' ' || key === 'Enter') && game.state === 'waiting') go(WAYS[1]);
    },
    // A finger swipes the way to go. Tapped, or with a mouse pressed or held, it heads for the pointer, so it can be played without keys
    pointer: (kind, x, y) => {
      const swiped = finger ? swipes(kind, x, y) : undefined;
      if (swiped && swiped !== 'tap') {
        if (game.state !== 'over') go(swiped);
        return;
      }
      if (finger && !swiped) return;
      if (kind === 'up') held = false;
      if (kind === 'down' || swiped) {
        if (game.state === 'waiting' && levels.press(x, y)) return;
        held = true;
        if (game.state === 'over') {
          fresh();
          return;
        }
      }
      if (!held) return;
      const p = placeOf(game.pac), dx = x / CELL - p.x - 0.5, dy = (y - BAR) / CELL - p.y - 0.5;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.6 && game.state !== 'waiting') return;
      go(Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) || -1 });
    },
    step: dt => {
      if (game.state === 'waiting' || game.state === 'over') return 'rest';
      const { eaten, scare, streak, fruit, state, score, level, lives } = game;
      stepPacMan(game, dt);
      if (game.level > level) levels.reach(game.level, game.score);
      if (game.state !== state) {
        if (game.state === 'dying') play('caught');
        if (game.state === 'cleared') play('level');
        if ((game.state as string) === 'over') play(levels.ended(game.score));
      } else if (game.lives > lives) play('four');
      else if (game.streak > streak) play('gulp');
      else if (game.scare > scare) play('power');
      else if (fruit > dt && !game.fruit && game.score > score) play('cherry');
      else if (game.eaten > eaten) play(game.eaten % 2 ? 'munch' : 'crunch');
      levels.score(game.score);
      return 'changed';
    },
    draw: pen => {
      const { state, clock, pac } = game;
      pen.rect(0, 0, WIDTH, BAR, 'black');
      pen.text(String(game.score), 5, 4, 'white', true);
      pen.text(state === 'waiting' || state === 'over' ? `Best ${disk.best.pacman}` : toGo(game.dots.filter(Boolean).length), 62, 4, 'silver');
      for (let i = 0; i < game.lives - (state === 'waiting' ? 0 : 1); i++) drawPac(pen, WIDTH - 9 - i * 13, 7, WAYS[1], 0.6);
      pen.within(0, BAR, WIDTH, HEIGHT, maze => {
        const flash = state === 'cleared' && Math.floor(clock * 5) % 2 === 1;
        maze.picture(walls(game.level, flash ? 'white' : inkOf(game.level)), WIDTH, HEIGHT, 0, 0, true);
        maze.rect(HOME.x * CELL, 8 * CELL + 3, CELL, 2, 'pink');
        game.dots.forEach((dot, i) => {
          const x = (i % SIZE.w) * CELL + 4, y = Math.floor(i / SIZE.w) * CELL + 4;
          if (dot === 1) maze.rect(x, y, 2, 2, 'yellow');
          if (dot === 2 && (state !== 'playing' || Math.floor(clock * 5) % 2 === 0)) {
            maze.rect(x - 2, y - 1, 6, 4, 'yellow');
            maze.rect(x - 1, y - 2, 4, 6, 'yellow');
          }
        });
        if (game.fruit > 0) maze.sprite(FRUITS[(game.level - 1) % FRUITS.length], FRUIT.x * CELL, FRUIT.y * CELL, { g: 'green', r: 'red', w: 'white', o: 'orange', p: 'purple' });
        const spot = (w: Walker) => {
          const p = placeOf(w);
          return [Math.round(p.x * CELL) + 4, Math.round(p.y * CELL) + 4] as const;
        };
        if (state !== 'over') {
          const moving = !same(pac.way, still);
          const open = state === 'dying' ? Math.max(0, clock - 0.3) * 3.2 : state === 'playing' ? 0.15 + Math.abs(Math.sin(clock * 14)) * 0.75 : 0;
          const cut = state === 'playing' && game.cut, part = cut ? cut.left / SLIDE : 0, [x, y] = spot(pac);
          drawPac(maze, x + Math.round(cut ? cut.x * part * CELL : 0), y + Math.round(cut ? cut.y * part * CELL : 0), state === 'dying' ? WAYS[0] : moving ? pac.way : WAYS[1], open);
        }
        if (state !== 'cleared' && !(state === 'dying' && clock > 0.3)) for (const ghost of game.ghosts) drawGhost(maze, ghost, ...spot(ghost), clock, game.scare);
        if (game.prize) maze.middle(game.prize.text, game.prize.x * CELL + 5, game.prize.y * CELL + 1, 'sky', true);
        if (state === 'ready') maze.middle(`Level ${game.level}`, WIDTH / 2, FRUIT.y * CELL + 1, 'yellow', true);
        if (state !== 'waiting' && state !== 'over') return;
        maze.box(12, 58, WIDTH - 24, state === 'over' ? 44 : 56, 'mist');
        maze.middle(state === 'over' ? levels.overText() : 'Pac-Man', WIDTH / 2, state === 'over' ? 66 : 63, 'black', true);
        maze.middle(state === 'over' ? (finger ? 'Tap to play again' : 'Space or a click: again') : finger ? 'Swipe to start' : 'Arrow keys, or click', WIDTH / 2, state === 'over' ? 83 : 78, 'slate');
      });
      if (state === 'waiting') levels.draw(pen);
    }
  };
};
