// Skiing: down a slope to the finish, round what stands in the way. There is
// always a way through. The skier heads for the mouse or the finger; from the
// fifth slope on, something comes out of the trees behind.
import { BAR, drawBar, drawWords, how, isHeld, KEYS, LIVES, type State } from './arcade';
import { createLevels, pays, worth } from './levels';
import type { Ink, Pen } from './pen';
import { isGivenUp, type Host, type Program } from './program';

export const SLOPE = { w: 206, h: 178 };
/** Where the skier stays on the screen, from the top; dots to a metre; and half its width */
const AT = 58, METRE = 10, HALF = 4;

type Kind = 'tree' | 'rock' | 'stump' | 'jump' | 'gate';
interface Run {
  name: string;
  /** Metres to the finish, dots a second straight down, and dots from one row of things to the next */
  long: number;
  fast: number;
  gap: number;
  /** How likely each place in a row is to have something in it, and what */
  thick: number;
  things: readonly Kind[];
  /** Every so many rows, a gate or a jump on the way through */
  gates?: number;
  jumps?: number;
  /** How quickly it turns: less on ice */
  grip?: number;
  yeti?: true;
  night?: true;
}
/** The slopes, then round again and quicker */
export const RUNS: readonly Run[] = [
  { name: 'Nursery slope', long: 200, fast: 88, gap: 40, thick: 0.28, things: ['tree', 'tree', 'stump'] },
  { name: 'Slalom', long: 240, fast: 98, gap: 38, thick: 0.25, things: ['tree', 'stump'], gates: 3 },
  { name: 'Jumps', long: 260, fast: 102, gap: 38, thick: 0.28, things: ['rock', 'rock', 'tree'], jumps: 4 },
  { name: 'The woods', long: 270, fast: 108, gap: 30, thick: 0.56, things: ['tree', 'tree', 'tree', 'stump'], gates: 7 },
  { name: 'Yeti!', long: 300, fast: 112, gap: 38, thick: 0.32, things: ['tree', 'rock', 'stump'], jumps: 6, yeti: true },
  { name: 'Ice', long: 280, fast: 116, gap: 38, thick: 0.44, things: ['rock', 'tree'], gates: 4, grip: 0.4 },
  { name: 'Night run', long: 320, fast: 122, gap: 34, thick: 0.46, things: ['tree', 'tree', 'rock', 'stump'], gates: 5, jumps: 7, yeti: true, night: true }
];
export const runOf = (level: number) => RUNS[(level - 1) % RUNS.length];
export const paceOf = (level: number) => runOf(level).fast * (1 + Math.floor((level - 1) / RUNS.length) * 0.15);

export interface Thing { kind: Kind; x: number; y: number; done?: true }
/** Half as wide as a thing is where it stands, for bumping into */
const WIDE: Record<Kind, number> = { tree: 4, rock: 6, stump: 3, jump: 9, gate: 17 };
/** Half the way through that is always clear */
export const CLEAR = 19;

type Chance = () => number;
/** What stands on a slope from top to bottom, and the middle of the way through at each row */
export const laySlope = (level: number, chance: Chance = Math.random) => {
  const run = runOf(level), things: Thing[] = [], way: { x: number; y: number }[] = [];
  let x = SLOPE.w / 2, n = 0;
  for (let y = 150; y < run.long * METRE - 60; y += run.gap, n++) {
    // The way wanders no further in a row than anyone could steer
    x = Math.min(SLOPE.w - 26, Math.max(26, x + (chance() - 0.5) * run.gap * 1.5 * Math.min(1, run.grip ? 0.75 : 1)));
    way.push({ x, y });
    if (run.gates && n % run.gates === run.gates - 1) things.push({ kind: 'gate', x, y });
    else if (run.jumps && n % run.jumps === run.jumps - 1) things.push({ kind: 'jump', x: x + (chance() - 0.5) * 12, y });
    for (let at = 8; at < SLOPE.w; at += 19) {
      const px = at + (chance() - 0.5) * 12;
      if (Math.abs(px - x) > CLEAR + 7 && chance() < run.thick) things.push({ kind: run.things[Math.floor(chance() * run.things.length)], x: px, y: y + (chance() - 0.5) * run.gap * 0.5 });
    }
  }
  return { things: things.sort((a, b) => a.y - b.y), way };
};

export interface SkiGame {
  x: number;
  /** Dots down from the top */
  y: number;
  /** From -1, across to the left, to 1; 0 is straight down */
  lean: number;
  things: Thing[];
  /** Seconds left in the air, lying in the snow, and safe after that */
  air: number;
  fallen: number;
  safe: number;
  /** Gates in a row, each worth more than the last */
  row: number;
  yeti?: { x: number; y: number; ate?: true };
  note?: { text: string; left: number };
  /** The points until this slope began, and those for gates and jumps on it */
  before: number;
  extra: number;
  lives: number;
  level: number;
  state: State;
}
const enter = (level: number, chance: Chance) => ({ x: SLOPE.w / 2, y: 0, lean: 0, things: laySlope(level, chance).things, air: 0, fallen: 0, safe: 0, row: 0, yeti: undefined, extra: 0, level });
export const newSkiing = (level = 1, chance: Chance = Math.random): SkiGame => ({ ...enter(level, chance), before: 0, lives: LIVES, state: 'waiting' });
export const metres = (game: SkiGame) => Math.floor(game.y / METRE);
export const scoreOf = (game: SkiGame) => game.before + worth(metres(game), game.level) + game.extra;

const fall = (game: SkiGame) => {
  game.lives--;
  game.fallen = 1;
  game.row = 0;
  game.lean = 0;
  if (!game.lives) game.state = 'over';
};
const say = (game: SkiGame, text: string) => { game.note = { text, left: 0.9 }; };

/** `to`: how far it is asked to lean, -1 to 1 */
export const stepSkiing = (game: SkiGame, dt: number, to: number, chance: Chance = Math.random) => {
  if (game.note && (game.note.left -= dt) <= 0) game.note = undefined;
  if (game.state !== 'playing') return;
  const run = runOf(game.level), fast = paceOf(game.level);
  if (game.fallen > 0) {
    if ((game.fallen -= dt) <= 0) {
      game.fallen = 0;
      game.safe = 1.3;
    }
    if (game.yeti && !game.yeti.ate) game.yeti = undefined;
    return;
  }
  game.safe = Math.max(0, game.safe - dt);
  // In the air it goes as it was going
  if (game.air > 0) game.air = Math.max(0, game.air - dt);
  else {
    const turn = (run.grip ?? 1) * 7 * dt, off = to - game.lean;
    game.lean += Math.sign(off) * Math.min(Math.abs(off), turn);
  }
  // The further across it goes, the slower down
  const down = fast * (1 - 0.42 * game.lean * game.lean), before = game.y;
  game.y += down * dt;
  game.x += game.lean * fast * 1.05 * dt;
  if (game.x < HALF || game.x > SLOPE.w - HALF) {
    game.x = Math.min(SLOPE.w - HALF, Math.max(HALF, game.x));
    game.lean = 0;
  }

  for (const thing of game.things) {
    if (thing.y > game.y + 4) break;
    if (thing.done || thing.y < before - 6) continue;
    const off = Math.abs(thing.x - game.x);
    if (thing.kind === 'gate') {
      if (thing.y > game.y) continue;
      thing.done = true;
      if (off < WIDE.gate) {
        const points = worth(Math.min(50, 10 * ++game.row), game.level);
        game.extra += points;
        say(game, `+${points}`);
      } else game.row = 0;
    } else if (game.air > 0) continue;
    else if (off < WIDE[thing.kind] + HALF && Math.abs(thing.y - game.y) < 4) {
      thing.done = true;
      if (thing.kind === 'jump') {
        game.air = 0.95;
        const points = worth(20, game.level);
        game.extra += points;
        say(game, `+${points}`);
      } else if (!game.safe) {
        fall(game);
        return;
      }
    }
  }

  // ---- The yeti: as quick as going straight, nearly, so a wobble lets it catch up
  if (run.yeti) {
    const part = game.y / (run.long * METRE);
    if (!game.yeti && !game.safe && part > 0.35 && part < 0.8 && chance() < dt * 0.6) game.yeti = { x: chance() < 0.5 ? 10 : SLOPE.w - 10, y: game.y - AT - 6 };
    if (game.yeti) {
      game.yeti.y += fast * 0.965 * dt;
      game.yeti.x += Math.sign(game.x - game.yeti.x) * Math.min(Math.abs(game.x - game.yeti.x), 78 * dt);
      if (!game.air && Math.hypot(game.yeti.x - game.x, game.yeti.y - game.y) < 9) {
        game.yeti.ate = true;
        fall(game);
        return;
      }
      if (game.y - game.yeti.y > AT + 24 || part > 0.95) game.yeti = undefined;
    }
  }
  if (game.y < run.long * METRE) return;
  game.y = run.long * METRE;
  Object.assign(game, { before: scoreOf(game) + worth(50, game.level), ...enter(game.level + 1, chance), state: 'ready', lives: Math.min(LIVES, game.lives + 1) });
};

const TREE = ['......k......', '.....kgk.....', '.....kgk.....', '....kgggk....', '...kgglggk...', '....kgggk....', '...kgggggk...', '..kgglggggk..', '.kgggggglggk.', '...kgggggk...', '..kggggglgk..', '.kgglggggggk.', 'kgggggggggggk', '.kkkkkbkkkkk.', '.....kbk.....', '.....kkk.....'];
const ROCK = ['....kkkk.....', '..kkssssk....', '.ksswwssskk..', 'kssswsssssgk.', 'ksssssssssggk', 'kgssssssggggk', '.kkkkkkkkkkk.'];
const STUMP = ['.kkkkk.', 'koooook', 'kbkkkbk', 'kbbbbbk', '.kkkkk.'];
const JUMP = ['..rrrrrrrrrrrrrr..', '.rwwwwwwwwwwwwwwr.', 'rssssssssssssssssr', 'kkkkkkkkkkkkkkkkkk'];
const FLAG = ['kii', 'kiiii', 'kiii', 'ki', 'k', 'k', 'k', 'k'];
const SKIER = {
  down: ['...bbb...', '...bbb...', '...ppp...', '..rrrrr..', '.rrrrrrr.', 'k.rrrrr.k', 'k..bbb..k', '...b.b...', '...k.k...', '...k.k...', '...k.k...'],
  side: ['....bbb..', '....bbb..', '....ppp..', '...rrrr..', '..rrrrrr.', '..rrrr.k.', '...bbb..k', '...bbb...', '..kk.kk..', '.kk.kk...', 'kk.kk....'],
  fallen: ['.........', '..k...k..', '...k.k...', '.bb.rrr..', 'bbbprrrrb', '.bb.rrr.b', '...k...k.', '..k.....k']
};
const SKI_KEY = { b: 'blue', p: 'orange', r: 'red', k: 'black' } as const;
const YETI = ['...wwwwwwww...', '..wkkwwwwkkw..', '..wwkwwwwkww..', '..wwwwkkwwww..', 'w.wwrrrrrrww.w', 'ww.wrwrwrrw.ww', '.wwwwrrrrwwww.', '..wwwwwwwwww..', '..wwwwwwwwww..', '..wwwwwwwwww..', '..www....www..', '.wwww....wwww.'];
const flip = (rows: readonly string[]) => rows.map(row => [...row].reverse().join(''));
const LEFT = flip(SKIER.side);

const drawThing = (pen: Pen, { kind, x, y, done }: Thing, top: number, night: boolean) => {
  const px = Math.round(x), py = Math.round(y - top);
  if (kind === 'tree') pen.sprite(TREE, px - 6, py - 14, { k: night ? 'black' : 'slate', g: 'green', l: 'lime', b: 'brown' });
  else if (kind === 'rock') pen.sprite(ROCK, px - 6, py - 5, { k: 'black', s: 'silver', w: 'white', g: 'slate' });
  else if (kind === 'stump') pen.sprite(STUMP, px - 3, py - 4, { k: 'black', o: 'orange', b: 'brown' });
  else if (kind === 'jump') pen.sprite(JUMP, px - 9, py - 2, { r: 'red', w: 'white', s: 'silver', k: 'slate' });
  else for (const side of [-1, 1]) pen.sprite(FLAG, px + side * WIDE.gate, py - 7, { k: night ? 'white' : 'black', i: done ? 'silver' : side < 0 ? 'red' : 'blue' });
};

/** A slope with what it is known for, from above */
const drawSmall = (pen: Pen, level: number) => {
  const run = runOf(level), chance = (() => { let s = level * 7919; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  pen.rect(0, 0, 26, 28, run.night ? 'blue' : run.grip ? 'sky' : 'white');
  for (const { kind, x, y } of laySlope(level, chance).things) {
    const px = Math.round(x / 8), py = Math.round((y - 150) / 8);
    if (py > 25) break;
    if (kind === 'gate') for (const side of [-2, 2]) pen.rect(px + side, py, 1, 3, side < 0 ? 'red' : 'blue');
    else if (kind === 'jump') pen.rect(px - 1, py, 4, 1, 'red');
    else if (kind === 'tree') pen.sprite(['.x.', 'xxx', 'xxx'], px - 1, py, { x: 'green' });
    else pen.rect(px, py, 2, 2, kind === 'rock' ? 'slate' : 'brown');
  }
  if (run.yeti) pen.sprite(['.www.', 'wkwkw', 'wwwww', '.w.w.'], 10, 11, { w: run.night ? 'white' : 'silver', k: 'black' });
};

export const createSkiing = ({ disk, held, play, finger, pick }: Host): Program => {
  const levels = createLevels(disk, 'skiing', SLOPE.w / 2, BAR + 128, pick);
  let game = newSkiing(levels.begin()), aim: number | undefined, wait = 0;
  const fresh = () => {
    game = newSkiing(levels.begin());
    aim = undefined;
  };
  const go = () => {
    if (game.state === 'over') fresh();
    else if (game.state === 'waiting') {
      game.state = 'playing';
      play('goSkiing');
    }
  };
  return {
    width: SLOPE.w,
    height: SLOPE.h + BAR,
    fresh,
    levels: {
      ...levels,
      start: level => {
        levels.startAt(level);
        fresh();
      },
      pays,
      goal: level => `ski ${runOf(level).long} metres`,
      picture: { w: 26, h: 28, draw: drawSmall }
    },
    loud: true,
    follows: () => game.state === 'playing' || game.state === 'ready',
    steers: true,
    playing: () => game.state === 'playing' || game.state === 'ready',
    pad: { ways: ['Left', 'Right'], acts: [{ label: 'Go', key: ' ' }] },
    key: key => {
      if (isHeld(new Set([key.length === 1 ? key.toLowerCase() : key]), [...KEYS.left, ...KEYS.right])) aim = undefined;
      if (game.state === 'playing' ? false : key === ' ' || key === 'Enter' || (game.state === 'waiting' && key.startsWith('Arrow'))) go();
    },
    pointer: (kind, x, y) => {
      if (kind === 'down' && game.state !== 'playing') {
        if (game.state !== 'waiting' || !levels.press(x, y)) go();
      }
      // A finger that is lifted lets it run straight; a mouse is always somewhere
      aim = kind === 'up' && (finger || isGivenUp(x, y)) ? undefined : x;
    },
    step: dt => {
      if (game.state === 'waiting' || (game.state === 'over' && !game.note)) return 'rest';
      if (game.state === 'ready') {
        if ((wait += dt) < 1.6) return 'busy';
        wait = 0;
        game.state = 'playing';
        play('go');
      }
      const { level, lives, extra, air, yeti } = game, way = Number(isHeld(held, KEYS.right)) - Number(isHeld(held, KEYS.left));
      const off = aim === undefined ? 0 : aim - game.x;
      stepSkiing(game, dt, way || (Math.abs(off) < 2 ? 0 : Math.min(1, Math.max(-1, off / 22))));
      if (game.level > level) {
        levels.reach(game.level, scoreOf(game));
        play('level');
      } else if (game.lives < lives) play(game.yeti?.ate ? 'gulp' : game.lives ? 'miss' : levels.ended(scoreOf(game)));
      else if (game.yeti && !yeti) play('growl');
      else if (game.air > air) play('hop');
      else if (game.extra > extra) play('cherry');
      levels.score(scoreOf(game));
      return 'changed';
    },
    draw: pen => {
      const on = game.state === 'playing' || game.state === 'ready', run = runOf(game.level), night = !!run.night;
      drawBar(pen, SLOPE.w, { score: `Score ${scoreOf(game)}`, said: on ? `${run.long - metres(game)} m to go` : `Best ${disk.best.skiing}`, level: game.level, lives: game.lives });
      pen.within(0, BAR, SLOPE.w, SLOPE.h, pen => {
        const snow: Ink = night ? 'blue' : run.grip ? 'sky' : 'white', top = Math.round(game.y) - AT, end = run.long * METRE - top;
        pen.rect(0, 0, SLOPE.w, SLOPE.h, snow);
        // Bumps in the snow, or nothing would seem to move where it is empty
        for (let i = Math.floor(top / 23); i < (top + SLOPE.h) / 23; i++) pen.rect(((i * 97) % SLOPE.w + SLOPE.w) % SLOPE.w, i * 23 - top, 7, 1, night ? 'purple' : run.grip ? 'white' : 'mist');
        if (end < SLOPE.h) {
          for (let x = 0; x < SLOPE.w; x += 8) for (const j of [0, 1]) pen.rect(x, end + j * 5, 8, 5, (x / 8 + j) % 2 ? 'black' : 'white');
          pen.middle('Finish', SLOPE.w / 2, end + 14, night ? 'white' : 'black', true);
        }
        const drawSkier = () => {
          const x = Math.round(game.x), up = game.air ? Math.round(Math.sin((game.air / 0.95) * Math.PI) * 14) : 0;
          if (game.yeti?.ate) return;
          if (up) pen.rect(x - 4, AT + 2, 9, 2, night ? 'black' : 'silver');
          if (game.fallen || game.state === 'over') pen.sprite(SKIER.fallen, x - 4, AT - 6, SKI_KEY);
          else if (!game.safe || Math.floor(game.safe * 8) % 2) pen.sprite(game.lean > 0.3 ? SKIER.side : game.lean < -0.3 ? LEFT : SKIER.down, x - 4, AT - 10 - up, SKI_KEY);
        };
        let skied = false;
        for (const thing of game.things) {
          if (thing.y < top - 10) continue;
          if (thing.y > top + SLOPE.h + 18) break;
          // Whatever is further down the slope stands in front
          if (!skied && thing.y > game.y && thing.kind !== 'jump') {
            drawSkier();
            skied = true;
          }
          drawThing(pen, thing, top, night);
        }
        if (!skied) drawSkier();
        if (game.yeti) pen.sprite(YETI, Math.round(game.yeti.x) - 7, Math.round(game.yeti.y - top) - 10, { w: night ? 'white' : 'silver', k: 'black', r: 'red' });
        if (game.note) pen.middle(game.note.text, game.x, AT - 26, night ? 'yellow' : 'purple', true);
        if (game.state === 'playing') return;
        if (game.state === 'ready') drawWords(pen, SLOPE.w / 2, 92, `Level ${game.level}`, run.name);
        else if (game.state === 'over') drawWords(pen, SLOPE.w / 2, 92, game.yeti?.ate ? 'Eaten!' : levels.overText(), how(finger, true));
        else drawWords(pen, SLOPE.w / 2, 80, 'Skiing', finger ? 'Slide a finger to steer' : 'The mouse steers', how(finger, false));
      });
      if (game.state === 'waiting') levels.draw(pen);
    }
  };
};
