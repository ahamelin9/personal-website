// Tunnel Hopper's themes: the shape and colours of each tunnel, what stands in
// it, what shoots in it and what is outside. draw.ts turns them into pictures.
// A theme is all data, so another is an entry here. Pure.
import type { Chance } from '../crossings';
import { INKS, type Ink } from '../pen';
import type { SoundName } from '../sounds';

export const numberOf = (ink: Ink) => INKS.indexOf(ink);
/** Clear, in a picture made of ink numbers */
export const CLEAR = 255;
export interface Art { w: number; h: number; dots: Uint8Array }
export const artOf = (rows: readonly string[], key: Record<string, Ink>): Art => ({
  w: rows[0].length, h: rows.length, dots: Uint8Array.from(rows.join(''), c => (key[c] ? numberOf(key[c]) : CLEAR))
});

/** The way out of a tunnel is a square this many dots across, seen through its holes */
export const SKY = 256;
export type Dot = (x: number, y: number, ink: Ink) => void;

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
  foe: Art;
  /** Slides on after a turn */
  slippery?: true;
  tune: SoundName;
  sky: { ground: Ink; paint: (dot: Dot, chance: Chance) => void };
}

const round = (dot: Dot, x: number, y: number, r: number, ink: (dx: number, dy: number) => Ink | undefined) => {
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const is = dx * dx + dy * dy <= r * r ? ink(dx / r, dy / r) : undefined;
    if (is) dot(x + dx, y + dy, is);
  }
};

const SAUCER = artOf([
  '......kkkkkk......', '.....kssssssk.....', '....kswsssssbk....', '....kswsssssbk....', '..kkkkkkkkkkkkkk..', '.kmmmmmmmmmmmmmsk.',
  'kmmymmmymmmymmmysk', 'kssssssssssssssssk', '.kkllllkrrklllllk.', '...kkkkkrrkkkkk...', '.......krrk.......', '........kk........'
], { k: 'black', s: 'sky', w: 'white', b: 'blue', m: 'mist', y: 'yellow', l: 'slate', r: 'red' });
const FROST = artOf([
  '..kk..........kk..', '.kwwk........kwwk.', '.kwswkkkkkkkkwswk.', '..kwwwwwwwwwwwwk..', '.kwwkkwwwwwwkkwwk.', '.kwkrrkwwwwkrrkwk.', '.kwwkkwwwwwwkkwwk.',
  '.kwwwwwkkkkwwwwwk.', '.kswwwwkrrkwwwwsk.', '..kswwwwkkwwwwsk..', '...kksswwwwsskk...', '.....kkkkkkkk.....'
], { k: 'black', w: 'white', s: 'sky', r: 'red' });
const GUMMY = artOf([
  '..kkk........kkk..', '.kgllk......kllgk.', '.kglgkkkkkkkkglgk.', '..kggllllllllggk..', '..kgkklllllkklgk..', '..kgkwklllkwklgk..', '..kggkkllllkkggk..',
  '..kggllkkkkllggk..', '.kkgglkrrrrklggkk.', 'kglkggkrrrrkggklgk', 'kggkgggkkkkgggkggk', '.kk.kkkkkkkkkk.kk.'
], { k: 'black', g: 'green', l: 'lime', w: 'white', r: 'red' });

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
    id: 'ice', name: 'Ice Cave', sides: 16, per: 1, wide: 1, tune: 'snow', slippery: true,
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
