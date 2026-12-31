// Space Invaders: they march across and down, quicker as there are fewer.
// Every wave stands in its own shape. The ship follows the mouse or a finger.
import { BAR, drawBar, drawWords, how, isHeld, KEYS, LIVES, type State } from './arcade';
import { createLevels, pays, toGo, worth } from './levels';
import type { Ink, Pen } from './pen';
import { isGivenUp, type Host, type Program } from './program';

export const SPACE = { w: 216, h: 172 };
const STEP = { x: 18, y: 14 }, BUG = { w: 11, h: 8 }, SHIP = { w: 13, h: 7, y: 158 };
/** Shots of the ship's in the air at once, how fast they go, and the seconds between two */
const SHOTS = 2, FAST = 215, AGAIN = 0.28;

/** Waves, then round again: a the quick squids, b crabs, c the slow ones at the front, # one in armour that takes two hits. Nine across at most */
export const WAVES = [
  ['aaaaaaaa', 'bbbbbbbb', 'cccccccc'],
  // Two squads
  ['aaa...aaa', 'bbb...bbb', 'bbb...bbb', 'ccc...ccc'],
  // An arrow
  ['aaaaaaaaa', '.bbbbbbb.', '..ccccc..', '...ccc...', '....c....'],
  // Armour in front
  ['aaaaaaaa', 'bbbbbbbb', 'cccccccc', '########'],
  // A checkerboard
  ['a.a.a.a.a', '.b.b.b.b.', 'b.b.b.b.b', '.c.c.c.c.', 'c.c.c.c.c'],
  // A ring round their best
  ['bbbbbbbb', '#aaaaaa#', '#aaaaaa#', 'c######c'],
  // A skull
  ['.aaaaaaa.', 'aa..a..aa', 'bbbb.bbbb', '.#######.', '.#.#.#.#.']
];
export const waveOf = (level: number) => WAVES[(level - 1) % WAVES.length];
const POINTS: Record<string, number> = { a: 30, b: 20, c: 10, '#': 40 };
/** Seconds between two steps with all of them there, and with one left */
const slowOf = (level: number) => Math.max(0.34, 0.62 - level * 0.04);
const QUICK = 0.04;
/** Bombs a second */
const bombsOf = (level: number) => Math.min(1.9, 0.42 + level * 0.15);

interface Bug { kind: string; column: number; row: number; hits: number }
interface Flying { x: number; y: number }
export interface InvadersGame {
  ship: number;
  bugs: Bug[];
  /** How many began */
  all: number;
  /** The corner they all stand from, which way they go, and the seconds since a step */
  x: number;
  y: number;
  way: 1 | -1;
  waited: number;
  odd: boolean;
  shots: Flying[];
  bombs: Flying[];
  /** The blocks of the shields still there: x, y, each 4 by 4 */
  shields: Flying[];
  saucer?: { x: number; way: 1 | -1; points: number };
  untilSaucer: number;
  untilShot: number;
  /** What was just hit, shown for a moment */
  puffs: { x: number; y: number; left: number; points?: number }[];
  /** Seconds the ship is safe after being hit */
  safe: number;
  lives: number;
  score: number;
  level: number;
  state: State;
}

const SHIELD = ['.xxxx.', 'xxxxxx', 'xxxxxx', 'xx..xx'];
const shields = () => [0, 1, 2].flatMap(n => SHIELD.flatMap((row, y) => [...row].flatMap((c, x) => (c === 'x' ? [{ x: 28 + n * 68 + x * 4, y: 130 + y * 4 }] : []))));
const enter = (level: number, chance: () => number) => {
  const bugs = waveOf(level).flatMap((row, y) => [...row].flatMap((kind, x) => (kind === '.' ? [] : [{ kind, column: x, row: y, hits: kind === '#' ? 2 : 1 }])));
  const columns = waveOf(level)[0].length;
  return {
    // A little lower each time round, but never so low there is no time
    bugs, all: bugs.length, x: Math.round((SPACE.w - columns * STEP.x) / 2), y: 18 + Math.min(12, (level - 1) * 2), way: 1 as const, waited: 0, odd: false,
    shots: [], bombs: [], shields: shields(), saucer: undefined, untilSaucer: 9 + chance() * 8, untilShot: 0, puffs: [], safe: 0, level
  };
};
export const newInvaders = (level = 1, chance: () => number = Math.random): InvadersGame => ({ ...enter(level, chance), ship: (SPACE.w - SHIP.w) / 2, lives: LIVES, score: 0, state: 'waiting' });

const placeOf = (game: InvadersGame, bug: Bug) => ({ x: game.x + bug.column * STEP.x + (STEP.x - BUG.w) / 2, y: game.y + bug.row * STEP.y });
export const moveShip = (game: InvadersGame, x: number) => { game.ship = Math.min(SPACE.w - SHIP.w, Math.max(0, x)); };
export const shoot = (game: InvadersGame) => {
  if (game.state !== 'playing' || game.untilShot > 0 || game.shots.length >= SHOTS) return false;
  game.shots.push({ x: game.ship + SHIP.w / 2, y: SHIP.y });
  game.untilShot = AGAIN;
  return true;
};

const hits = (at: Flying, x: number, y: number, w: number, h: number) => at.x >= x && at.x < x + w && at.y >= y && at.y < y + h;

export const stepInvaders = (game: InvadersGame, dt: number, chance: () => number = Math.random) => {
  game.puffs = game.puffs.filter(p => (p.left -= dt) > 0);
  if (game.state !== 'playing') return;
  game.untilShot -= dt;
  game.safe = Math.max(0, game.safe - dt);

  // ---- They march: a step at a time, and down at each edge
  const part = game.all > 1 ? (game.bugs.length - 1) / (game.all - 1) : 0, pace = QUICK + (slowOf(game.level) - QUICK) * part;
  game.waited += dt;
  if (game.waited >= pace && game.bugs.length) {
    game.waited = 0;
    game.odd = !game.odd;
    const xs = game.bugs.map(b => placeOf(game, b).x), edge = game.way > 0 ? Math.max(...xs) + BUG.w + 3 > SPACE.w - 2 : Math.min(...xs) - 3 < 2;
    if (edge) {
      game.way = game.way > 0 ? -1 : 1;
      game.y += 7;
    } else game.x += game.way * 3;
    const low = Math.max(...game.bugs.map(b => placeOf(game, b).y)) + BUG.h;
    game.shields = game.shields.filter(s => s.y > low || !game.bugs.some(b => {
      const at = placeOf(game, b);
      return s.x + 4 > at.x && s.x < at.x + BUG.w && s.y + 4 > at.y && s.y < at.y + BUG.h;
    }));
    if (low >= SHIP.y) {
      game.state = 'over';
      game.lives = 0;
      return;
    }
  }
  if (chance() < bombsOf(game.level) * dt && game.bugs.length) {
    // From the lowest of a column; now and then the one over the ship
    const over = game.bugs.filter(b => Math.abs(placeOf(game, b).x - game.ship) < STEP.x), from = over.length && chance() < 0.3 ? over : game.bugs;
    const { column } = from[Math.floor(chance() * from.length)], lowest = game.bugs.filter(b => b.column === column).sort((a, b) => b.row - a.row)[0], at = placeOf(game, lowest);
    game.bombs.push({ x: at.x + BUG.w / 2, y: at.y + BUG.h });
  }

  // ---- The saucer
  if (game.saucer) {
    game.saucer.x += game.saucer.way * 48 * dt;
    if (game.saucer.x < -18 || game.saucer.x > SPACE.w + 2) game.saucer = undefined;
  } else if ((game.untilSaucer -= dt) <= 0) {
    const way = chance() < 0.5 ? 1 : -1;
    game.saucer = { x: way > 0 ? -16 : SPACE.w, way, points: worth([50, 100, 150, 200][Math.floor(chance() * 4)], game.level) };
    game.untilSaucer = 14 + chance() * 10;
  }

  // ---- What is in the air, in steps no longer than a block
  for (let left = dt; left > 1e-9; left -= 0.012) {
    const h = Math.min(0.012, left);
    game.shots = game.shots.filter(shot => {
      shot.y -= FAST * h;
      if (shot.y < 0) return false;
      const block = game.shields.findIndex(s => hits(shot, s.x, s.y, 4, 4));
      if (block >= 0) {
        game.shields.splice(block, 1);
        return false;
      }
      if (game.saucer && hits(shot, game.saucer.x, 4, 16, 7)) {
        game.score += game.saucer.points;
        game.puffs.push({ x: game.saucer.x + 8, y: 7, left: 1, points: game.saucer.points });
        game.saucer = undefined;
        return false;
      }
      const hit = game.bugs.find(b => {
        const at = placeOf(game, b);
        return hits(shot, at.x - 1, at.y - 1, BUG.w + 2, BUG.h + 2);
      });
      if (!hit) return true;
      if (!--hit.hits) {
        const at = placeOf(game, hit);
        game.bugs = game.bugs.filter(b => b !== hit);
        game.score += worth(POINTS[hit.kind], game.level);
        game.puffs.push({ x: at.x + BUG.w / 2, y: at.y + BUG.h / 2, left: 0.18 });
      }
      return false;
    });
    const fall = (70 + Math.min(40, game.level * 5)) * h;
    game.bombs = game.bombs.filter(bomb => {
      bomb.y += fall;
      const block = game.shields.findIndex(s => hits(bomb, s.x, s.y, 4, 4));
      if (block >= 0) {
        game.shields.splice(block, 1);
        return false;
      }
      if (!game.safe && hits(bomb, game.ship, SHIP.y, SHIP.w, SHIP.h)) {
        game.lives--;
        game.safe = 2;
        game.puffs.push({ x: game.ship + SHIP.w / 2, y: SHIP.y + 3, left: 0.5 });
        if (!game.lives) game.state = 'over';
        return false;
      }
      return bomb.y < SPACE.h;
    });
    if ((game.state as State) === 'over') return;
  }
  if (!game.bugs.length) Object.assign(game, enter(game.level + 1, chance), { state: 'ready', lives: Math.min(LIVES, game.lives + 1) });
};

const ART: Record<string, [string[], string[]]> = {
  a: [['....xxx....', '..xxxxxxx..', '.xxxxxxxxx.', '.xx.xxx.xx.', '.xxxxxxxxx.', '...x...x...', '..x.xxx.x..', '.x.x...x.x.'], ['....xxx....', '..xxxxxxx..', '.xxxxxxxxx.', '.xx.xxx.xx.', '.xxxxxxxxx.', '..x.xxx.x..', '.x.......x.', '..x.....x..']],
  b: [['..x.....x..', '...x...x...', '..xxxxxxx..', '.xx.xxx.xx.', 'xxxxxxxxxxx', 'x.xxxxxxx.x', 'x.x.....x.x', '...xx.xx...'], ['..x.....x..', 'x..x...x..x', 'x.xxxxxxx.x', 'xxx.xxx.xxx', 'xxxxxxxxxxx', '.xxxxxxxxx.', '..x.....x..', '.x.......x.']],
  c: [['...xxxxx...', '.xxxxxxxxx.', 'xxxxxxxxxxx', 'xx..xxx..xx', 'xxxxxxxxxxx', '..xxx.xxx..', '.xx..x..xx.', '..xx...xx..'], ['...xxxxx...', '.xxxxxxxxx.', 'xxxxxxxxxxx', 'xx..xxx..xx', 'xxxxxxxxxxx', '...xx.xx...', '..xx.x.xx..', 'xx.......xx']]
};
const INKS: Record<string, Ink> = { a: 'pink', b: 'sky', c: 'lime', '#': 'silver' };
const SHIP_ART = ['......x......', '.....xxx.....', '.....xxx.....', '.xxxxxxxxxxx.', 'xxxxxxxxxxxxx', 'xxxxxxxxxxxxx', 'xxxxxxxxxxxxx'];
const SAUCER_ART = ['.....xxxxxx.....', '...xxxxxxxxxx...', '..xxxxxxxxxxxx..', '.xx.xx.xx.xx.xx.', 'xxxxxxxxxxxxxxxx', '..xxx..xx..xxx..', '...x........x...'];
const STARS = Array.from({ length: 34 }, (_, i) => ({ x: (i * 73) % SPACE.w, y: (i * 47 + 11) % 150 }));

/** A wave, three dots to each */
const drawSmall = (pen: Pen, level: number) => {
  pen.rect(0, 0, 28, 20, 'black');
  const wave = waveOf(level), left = Math.floor((28 - wave[0].length * 3) / 2) + 1;
  wave.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') pen.rect(left + x * 3, 2 + y * 3, 2, 2, INKS[c]); }));
  pen.rect(13, 18, 3, 1, 'white');
};

export const createInvaders = ({ disk, held, play, finger, pick }: Host): Program => {
  const levels = createLevels(disk, 'invaders', SPACE.w / 2, BAR + 128, pick);
  let game = newInvaders(levels.begin()), firing = false, wait = 0;
  const fresh = () => {
    game = newInvaders(levels.begin());
    firing = false;
  };
  const go = () => {
    if (game.state === 'over') fresh();
    else if (game.state === 'waiting') {
      game.state = 'playing';
      play('goInvaders');
    }
  };
  return {
    width: SPACE.w,
    height: SPACE.h + BAR,
    fresh,
    levels: {
      ...levels,
      start: level => {
        levels.startAt(level);
        fresh();
      },
      pays,
      goal: () => 'shoot them all',
      picture: { w: 28, h: 20, draw: drawSmall }
    },
    loud: true,
    follows: () => game.state === 'playing' || game.state === 'ready',
    steers: true,
    playing: () => game.state === 'playing' || game.state === 'ready',
    pad: { ways: ['Left', 'Right'], acts: [{ label: 'Fire', key: ' ' }] },
    key: key => {
      if (key !== ' ' && key !== 'Enter') return;
      if (game.state === 'playing') {
        if (shoot(game)) play('shot');
      } else go();
    },
    pointer: (kind, x, y) => {
      if (kind === 'up') firing = false;
      if (isGivenUp(x, y)) return;
      if (kind === 'down') {
        if (game.state === 'waiting' && levels.press(x, y)) return;
        if (game.state === 'playing') firing = true;
        else go();
      }
      if (game.state === 'playing') moveShip(game, x - SHIP.w / 2);
    },
    step: dt => {
      if (game.state === 'waiting' || game.state === 'over') {
        if (!game.puffs.length) return 'rest';
        stepInvaders(game, dt);
        return 'changed';
      }
      if (game.state === 'ready') {
        if ((wait += dt) < 1.6) return 'busy';
        wait = 0;
        game.state = 'playing';
        play('go');
        return 'changed';
      }
      const way = Number(isHeld(held, KEYS.right)) - Number(isHeld(held, KEYS.left));
      if (way) moveShip(game, game.ship + way * 130 * dt);
      if ((firing || held.has(' ')) && shoot(game)) play('shot');
      const { level, lives, score, saucer, odd } = game;
      stepInvaders(game, dt);
      if (game.level > level) {
        levels.reach(game.level, game.score);
        play('level');
      } else if (game.lives < lives) play(game.lives ? 'miss' : levels.ended(game.score));
      else if (game.score > score) play('blast');
      else if (game.saucer && !saucer) play('saucer');
      else if (game.odd !== odd) play(odd ? 'left' : 'right');
      levels.score(game.score);
      return 'changed';
    },
    draw: pen => {
      const on = game.state === 'playing' || game.state === 'ready';
      drawBar(pen, SPACE.w, { score: `Score ${game.score}`, said: on ? toGo(game.bugs.length) : `Best ${disk.best.invaders}`, level: game.level, lives: game.lives });
      pen.within(0, BAR, SPACE.w, SPACE.h, pen => {
        pen.rect(0, 0, SPACE.w, SPACE.h, 'black');
        for (const { x, y } of STARS) pen.rect(x, y, 1, 1, 'slate');
        for (const s of game.shields) pen.rect(s.x, s.y, 4, 4, 'green');
        for (const bug of game.bugs) {
          const { x, y } = placeOf(game, bug), art = ART[bug.kind === '#' ? 'c' : bug.kind][Number(game.odd)];
          // Armour goes red once it is hit
          pen.sprite(art, Math.round(x), Math.round(y), { x: bug.kind === '#' && bug.hits < 2 ? 'red' : INKS[bug.kind] });
        }
        if (game.saucer) pen.sprite(SAUCER_ART, Math.round(game.saucer.x), 4, { x: 'red' });
        // It blinks while nothing can hurt it
        if (game.state !== 'over' && (!game.safe || Math.floor(game.safe * 8) % 2)) pen.sprite(SHIP_ART, Math.round(game.ship), SHIP.y, { x: 'yellow' });
        for (const s of game.shots) pen.rect(Math.round(s.x), Math.round(s.y), 1, 5, 'white');
        for (const b of game.bombs) pen.sprite(['x.', '.x', 'x.', '.x', 'x.'], Math.round(b.x), Math.round(b.y) - 4, { x: 'orange' });
        for (const { x, y, points } of game.puffs) {
          if (points) pen.middle(`+${points}`, x, y, 'yellow', true);
          else pen.sprite(['x..x..x', '.x.x.x.', '.......', 'xx...xx', '.......', '.x.x.x.', 'x..x..x'], Math.round(x) - 3, Math.round(y) - 3, { x: 'white' });
        }
        pen.rect(0, SPACE.h - 3, SPACE.w, 1, 'green');
        if (game.state === 'playing') return;
        if (game.state === 'ready') drawWords(pen, SPACE.w / 2, 100, `Level ${game.level}`);
        else drawWords(pen, SPACE.w / 2, 92, game.state === 'over' ? levels.overText() : 'Space Invaders', game.state === 'over' ? how(finger, true) : finger ? 'Hold and slide to shoot' : 'Hold the mouse to shoot');
      });
      if (game.state === 'waiting') levels.draw(pen);
    }
  };
};
