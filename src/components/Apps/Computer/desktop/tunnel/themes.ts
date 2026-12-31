// Tunnel Hopper's themes: the shape and colours of each tunnel, what stands in
// it and what is outside; who shoots there is in foes.ts. draw.ts turns them into pictures.
// A theme is all data, so another is an entry here. Pure.
import type { Chance } from '../crossings';
import type { Ink } from '../pen';
import type { SoundName } from '../sounds';
import { ANGLER, BUG, CUCKOO, DRONE, FROST, GHOST, GUMMY, IMP, MONKEY, SAUCER, type Shooter } from './foes';

/** The way out of a tunnel is a square this many dots across, seen through its holes */
export const SKY = 256;
export type Dot = (x: number, y: number, ink: Ink) => void;

/** What is different about hopping there, said as it begins */
export interface Twist {
  says: string;
  /** Slides on after a turn */
  slips?: true;
  /** Hops so many times as long and as high */
  floats?: number;
  /** How far there is to see, where it is less than usual */
  sees?: number;
  /** Times as many springs, and as many cracked tiles */
  springs?: number;
  cracks?: number;
  /** Times as quick */
  quick?: number;
  /** Tiles a second that it turns by itself */
  turns?: number;
}
export interface Theme {
  id: string;
  name: string;
  /** Flat sides, tiles across each, and how far the middle of a side is from the middle of the tunnel */
  sides: number;
  per: number;
  wide: number;
  /** Two sorts of tile, each from far to near, and the lines between them */
  tiles: readonly [readonly Ink[], readonly Ink[]];
  line: readonly Ink[];
  /** The near end of a tile, at the far side of a hole */
  edge: Ink;
  /** What stands in the way: its bands from the floor up, and how much narrower it is at the top */
  post: { bands: readonly Ink[]; top: Ink; taper: number };
  foe: Shooter;
  twist?: Twist;
  tune: SoundName;
  sky: { ground: Ink; paint: (dot: Dot, chance: Chance) => void };
}

const round = (dot: Dot, x: number, y: number, r: number, ink: (dx: number, dy: number) => Ink | undefined) => {
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const is = dx * dx + dy * dy <= r * r ? ink(dx / r, dy / r) : undefined;
    if (is) dot(x + dx, y + dy, is);
  }
};


export const THEMES: readonly Theme[] = [
  {
    id: 'space', name: 'Space Station', sides: 4, per: 4, wide: 0.92, tune: 'space',
    tiles: [['black', 'slate', 'silver', 'mist'], ['black', 'blue', 'blue', 'sky']], line: ['black', 'black', 'slate', 'slate'], edge: 'slate',
    post: { bands: ['yellow', 'black', 'yellow', 'black', 'yellow'], top: 'orange', taper: 0 }, foe: SAUCER,
    sky: {
      ground: 'black',
      paint: (dot, chance) => {
        for (let i = 0; i < 260; i++) dot(Math.floor(chance() * SKY), Math.floor(chance() * SKY), (['white', 'white', 'sky', 'yellow', 'silver'] as const)[Math.floor(chance() * 5)]);
        round(dot, 60, 78, 19, (x, y) => (Math.abs(y * 5 + x) % 1.6 < 0.5 ? 'brown' : x + y > 0.7 ? 'red' : 'orange'));
        for (let x = -31; x <= 31; x++) for (const w of [0, 1]) if (Math.abs(x) > 17 || x % 63 === 0) dot(60 + x, 78 + w + Math.round(x * -0.3), 'mist');
        round(dot, 196, 170, 27, (x, y) => (Math.hypot(x + 0.3, y - 0.2) < 0.2 || Math.hypot(x - 0.45, y + 0.4) < 0.24 ? 'blue' : x > 0.55 ? 'purple' : 'teal'));
        round(dot, 188, 48, 9, x => (x > 0.2 ? 'slate' : 'mist'));
      }
    }
  },
  {
    id: 'ice', name: 'Ice Cave', sides: 16, per: 1, wide: 1, tune: 'snow', twist: { says: 'Slippery!', slips: true },
    tiles: [['blue', 'sky', 'sky', 'mist'], ['blue', 'blue', 'sky', 'white']], line: ['blue', 'blue', 'white', 'white'], edge: 'teal',
    post: { bands: ['blue', 'blue', 'sky', 'white'], top: 'white', taper: 0.85 }, foe: FROST,
    sky: {
      ground: 'black',
      paint: (dot, chance) => {
        // Northern lights
        for (let x = 0; x < SKY; x++) for (const [at, ink, long] of [[60, 'green', 22], [92, 'teal', 26], [176, 'purple', 24], [204, 'teal', 16]] as const) {
          const top = at + Math.round(Math.sin(x / 19 + at) * 9 + Math.sin(x / 7) * 3);
          for (let y = 0; y < long; y++) if ((x + y) % 2 < 2 - (y / long) * 2 || (x % 2 === 0 && y % 3 === 0)) dot(x, top + y, ink);
        }
        for (let i = 0; i < 240; i++) dot(Math.floor(chance() * SKY), Math.floor(chance() * SKY), 'white');
      }
    }
  },
  {
    id: 'candy', name: 'Candy Land', sides: 6, per: 3, wide: 0.98, tune: 'toys',
    tiles: [['purple', 'pink', 'pink', 'white'], ['purple', 'red', 'pink', 'pink']], line: ['purple', 'red', 'white', 'white'], edge: 'brown',
    post: { bands: ['red', 'white', 'red', 'white', 'red', 'white'], top: 'red', taper: 0 }, foe: GUMMY,
    sky: {
      ground: 'sky',
      paint: (dot, chance) => {
        for (let i = 0; i < 26; i++) {
          const x = Math.floor(chance() * SKY), y = Math.floor(chance() * SKY);
          for (const [dx, dy, r] of [[-9, 2, 6], [0, -2, 9], [10, 2, 7]]) round(dot, x + dx, y + dy, r, (_, down) => (down > 0.5 ? 'mist' : 'white'));
        }
        // Lollipops
        for (const [x, y, ink] of [[60, 70, 'orange'], [190, 60, 'lime'], [70, 190, 'yellow'], [200, 196, 'purple']] as const) {
          for (let i = 0; i < 34; i++) for (const w of [0, 1]) dot(x + w, y + i, 'white');
          round(dot, x, y, 14, (dx, dy) => ((Math.atan2(dy, dx) / Math.PI + 1 + Math.hypot(dx, dy) * 0.8) * 3 % 1 < 0.5 ? ink : 'white'));
        }
      }
    }
  },
  {
    id: 'jungle', name: 'Lost Jungle', sides: 8, per: 2, wide: 0.98, tune: 'west', twist: { says: 'Springs everywhere!', springs: 3 },
    tiles: [['black', 'brown', 'brown', 'brown'], ['black', 'green', 'green', 'green']], line: ['black', 'black', 'black', 'black'], edge: 'orange',
    post: { bands: ['brown', 'brown', 'brown', 'green', 'lime'], top: 'lime', taper: 0 }, foe: MONKEY,
    sky: {
      ground: 'mist',
      paint: (dot, chance) => {
        round(dot, 74, 74, 22, () => 'yellow');
        // Leaves, big and small, and a flower here and there
        for (let i = 0; i < 90; i++) {
          const x = Math.floor(chance() * SKY), y = Math.floor(chance() * SKY), way = chance() * Math.PI, long = 9 + chance() * 12, ink = chance() < 0.6 ? 'green' : 'lime';
          for (let a = -long; a <= long; a += 0.5) for (let b = -long / 3; b <= long / 3; b += 0.5) {
            if (Math.abs(b) < (long / 3) * (1 - (a / long) ** 2)) dot(x + a * Math.cos(way) - b * Math.sin(way), y + a * Math.sin(way) + b * Math.cos(way), Math.abs(b) < 0.6 ? 'black' : ink);
          }
          if (i % 6 === 0) round(dot, x, y, 4, (dx, dy) => (Math.hypot(dx, dy) < 0.4 ? 'yellow' : 'pink'));
        }
      }
    }
  },
  {
    id: 'sea', name: 'Under the Sea', sides: 10, per: 2, wide: 1, tune: 'sea', twist: { says: 'Floaty!', floats: 1.25 },
    tiles: [['black', 'teal', 'teal', 'teal'], ['black', 'teal', 'sky', 'sky']], line: ['black', 'blue', 'mist', 'mist'], edge: 'yellow',
    post: { bands: ['pink', 'red', 'pink', 'red', 'pink'], top: 'white', taper: 0.4 }, foe: ANGLER,
    sky: {
      ground: 'blue',
      paint: (dot, chance) => {
        for (let i = 0; i < 70; i++) {
          const x = Math.floor(chance() * SKY), y = Math.floor(chance() * SKY), r = 2 + Math.floor(chance() * 4);
          round(dot, x, y, r, (dx, dy) => (Math.hypot(dx, dy) > 0.65 ? 'sky' : dx < 0 && dy < 0 ? 'white' : undefined));
        }
        // Fish, all going somewhere
        for (let i = 0; i < 16; i++) {
          const x = 14 + Math.floor(chance() * (SKY - 30)), y = Math.floor(chance() * SKY), ink = (['orange', 'yellow', 'pink'] as const)[i % 3];
          for (let a = -9; a <= 9; a++) for (let b = -5; b <= 5; b++) if ((a / 9) ** 2 + (b / 5) ** 2 < 1) dot(x + a, y + b, a % 5 === 0 ? 'white' : ink);
          for (let a = 0; a < 6; a++) for (let b = -a; b <= a; b++) dot(x + 8 + a, y + b, ink);
          dot(x - 5, y - 1, 'black');
        }
      }
    }
  },
  {
    id: 'castle', name: 'Haunted Castle', sides: 5, per: 3, wide: 0.92, tune: 'haunted', twist: { says: 'It is dark in here...', sees: 9 },
    tiles: [['black', 'purple', 'purple', 'purple'], ['black', 'slate', 'slate', 'silver']], line: ['black', 'black', 'black', 'black'], edge: 'brown',
    // Candles
    post: { bands: ['white', 'white', 'mist', 'white', 'orange', 'yellow'], top: 'yellow', taper: 0.3 }, foe: GHOST,
    sky: {
      ground: 'black',
      paint: (dot, chance) => {
        for (let i = 0; i < 120; i++) dot(Math.floor(chance() * SKY), Math.floor(chance() * SKY), 'white');
        for (const [x, y, r] of [[70, 80, 24], [196, 190, 24]] as const) round(dot, x, y, r, (dx, dy) => (Math.hypot(dx + 0.3, dy - 0.2) < 0.18 || Math.hypot(dx - 0.4, dy + 0.3) < 0.22 ? 'orange' : 'yellow'));
        const BAT = ['x.....x.....x', 'xx...xxx...xx', 'xxxxxxxxxxxxx', '.xxxxxxxxxxx.', '..xx.xxx.xx..', '......x......'];
        for (let i = 0; i < 14; i++) {
          const x = Math.floor(chance() * (SKY - 28)), y = Math.floor(chance() * (SKY - 14));
          BAT.forEach((row, dy) => [...row].forEach((c, dx) => { if (c === 'x') for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) dot(x + dx * 2 + a, y + dy * 2 + b, 'purple'); }));
        }
      }
    }
  },
  {
    id: 'neon', name: 'Neon City', sides: 8, per: 2, wide: 1, tune: 'neon', twist: { says: 'Everything is quicker!', quick: 1.12 },
    tiles: [['black', 'black', 'black', 'black'], ['black', 'purple', 'purple', 'blue']], line: ['purple', 'pink', 'pink', 'sky'], edge: 'sky',
    post: { bands: ['sky', 'white', 'sky', 'white', 'sky'], top: 'white', taper: 0 }, foe: DRONE,
    sky: {
      ground: 'pink',
      paint: (dot, chance) => {
        // A sun with stripes across it, and towers with their lights on
        for (const [x, y] of [[66, 70], [194, 198]] as const) round(dot, x, y, 34, (_, dy) => (dy > 0 && (dy * 7) % 1 < 0.35 ? undefined : dy < -0.2 ? 'yellow' : 'orange'));
        for (const foot of [128, 255]) for (let x = 0; x < SKY; x += 14 + Math.floor(chance() * 8)) {
          const w = 11 + Math.floor(chance() * 7), h = 16 + Math.floor(chance() * 46);
          for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) dot(x + dx, foot - dy, dx % 4 > 1 && dy % 6 > 2 && dx < w - 1 && chance() < 0.75 ? 'yellow' : 'black');
        }
      }
    }
  },
  {
    id: 'volcano', name: 'Volcano', sides: 6, per: 3, wide: 0.98, tune: 'volcano', twist: { says: 'The ground is cracking!', cracks: 3.5 },
    tiles: [['black', 'slate', 'slate', 'slate'], ['black', 'brown', 'brown', 'brown']], line: ['black', 'black', 'black', 'black'], edge: 'yellow',
    post: { bands: ['slate', 'red', 'orange', 'yellow'], top: 'yellow', taper: 0.85 }, foe: IMP,
    sky: {
      ground: 'red',
      paint: (dot, chance) => {
        // Lava, slowly turning over
        const [a, b, c] = [chance() * 9, chance() * 9, chance() * 9], turn = (Math.PI * 2) / SKY;
        for (let y = 0; y < SKY; y++) for (let x = 0; x < SKY; x++) {
          const v = Math.sin(x * turn * 3 + a + Math.sin(y * turn * 4) * 1.6) + Math.sin(y * turn * 5 + b + Math.sin(x * turn * 2 + c) * 1.8);
          if (v > 1.15) dot(x, y, 'yellow');
          else if (v > 0.5) dot(x, y, 'orange');
        }
      }
    }
  },
  {
    id: 'clock', name: 'Clock Tower', sides: 9, per: 2, wide: 1, tune: 'dream', twist: { says: 'It turns by itself!', turns: 0.9 },
    tiles: [['brown', 'orange', 'orange', 'orange'], ['brown', 'brown', 'brown', 'brown']], line: ['black', 'brown', 'yellow', 'yellow'], edge: 'black',
    post: { bands: ['slate', 'silver', 'slate', 'silver', 'white'], top: 'white', taper: 0.5 }, foe: CUCKOO,
    sky: {
      ground: 'black',
      paint: (dot, chance) => {
        // Wheels with teeth
        for (const [x, y, r, ink] of [[60, 66, 38, 'slate'], [142, 60, 26, 'brown'], [206, 104, 34, 'silver'], [66, 172, 30, 'brown'], [150, 176, 44, 'slate'], [222, 212, 24, 'orange']] as const) {
          const by = chance();
          round(dot, x, y, r, (dx, dy) => {
            const far = Math.hypot(dx, dy), tooth = ((Math.atan2(dy, dx) / Math.PI + 1 + by) * Math.round(r / 5)) % 1 < 0.5;
            return far > 0.86 ? (tooth ? ink : undefined) : far > 0.62 || far < 0.2 ? ink : Math.abs(dx) < 0.08 || Math.abs(dy) < 0.08 ? ink : undefined;
          });
        }
      }
    }
  },
  {
    id: 'inside', name: 'Inside a Computer', sides: 4, per: 5, wide: 0.95, tune: 'goTetris',
    tiles: [['black', 'green', 'green', 'green'], ['black', 'teal', 'teal', 'green']], line: ['black', 'green', 'lime', 'lime'], edge: 'yellow',
    // Resistors
    post: { bands: ['orange', 'red', 'orange', 'purple', 'orange', 'yellow', 'orange'], top: 'orange', taper: 0 }, foe: BUG,
    sky: {
      ground: 'black',
      paint: (dot, chance) => {
        const ONE = ['.x.', 'xx.', '.x.', '.x.', 'xxx'], NOUGHT = ['xxx', 'x.x', 'x.x', 'x.x', 'xxx'];
        for (let x = 4; x < SKY - 8; x += 12) for (let y = Math.floor(chance() * 40), left = 0; y < SKY - 12; y += 13) {
          if (left-- <= 0) {
            left = 3 + Math.floor(chance() * 7);
            y += 13 * Math.floor(chance() * 4);
          }
          const ink = left < 2 ? 'white' : left < 4 ? 'lime' : 'green';
          (chance() < 0.5 ? ONE : NOUGHT).forEach((row, dy) => [...row].forEach((c, dx) => { if (c === 'x') for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) dot(x + dx * 2 + a, y + dy * 2 + b, ink); }));
        }
      }
    }
  }
];

// ---- The shape of a tunnel: tiles are counted round it from the left of the floor, and an angle is from straight down, to the right
export const around = ({ sides, per }: Theme) => sides * per;
/** Half of one side, as an angle */
const half = ({ sides }: Theme) => Math.PI / sides;
export const angleAt = (theme: Theme, u: number) => {
  const a = half(theme), at = u / theme.per, side = Math.floor(at);
  return side * 2 * a + Math.atan(((at - side) * 2 - 1) * Math.tan(a));
};
/** Tiles round to an angle, from 0 up to all of them */
export const roundTo = (theme: Theme, angle: number) => {
  const a = half(theme), at = angle / (2 * a) + 0.5, side = Math.floor(at), all = around(theme);
  const u = (side + (Math.tan((at - side - 0.5) * 2 * a) / Math.tan(a) + 1) / 2) * theme.per;
  return ((u % all) + all) % all;
};
/** How far the wall is from the middle, that way */
export const farAt = (theme: Theme, angle: number) => {
  const a = half(theme), at = angle / (2 * a) + 0.5;
  return theme.wide / Math.cos((at - Math.floor(at) - 0.5) * 2 * a);
};
/** From one place to another the short way round, in tiles */
export const across = (theme: Theme, from: number, to: number) => {
  const all = around(theme), by = (((to - from) % all) + all) % all;
  return by > all / 2 ? by - all : by;
};
