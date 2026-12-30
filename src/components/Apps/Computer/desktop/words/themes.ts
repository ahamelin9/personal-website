// How each of Word Processor's themes looks: what is behind the letters, drawn
// here and in slow motion, and the ink of what is written on it.
import { disc } from '../shapes';
import type { Ink, Pen } from '../pen';
import { bigText } from './letters';

export const THEMES = ['arcade', 'garden', 'dialup', 'mixtape', 'christmas', 'spooky'] as const;
export type ThemeId = (typeof THEMES)[number];

export interface Theme { name: string; /** Lettering on the picture */ ink: Ink; /** An empty place, and round it */ tile: Ink; edge: Ink; back: (pen: Pen, w: number, h: number, beat: number) => void }

/** The same scatter every time: a number from 0 up to `most` for the nth thing */
const some = (n: number, most: number) => ((n * 7919 + 104729) * 31) % 9973 % most;

const FLOWER = ['.pp.pp.', 'ppp.ppp', '.pyyyp.', '..yyy..', '.pyyyp.', 'ppp.ppp', '.pp.pp.'];
const TREE = ['.....x.....', '....xxx....', '...xxxxx...', '....xxx....', '..xxxxxxx..', '.xxxxxxxxx.', '...xxxxx...', '..xxxxxxx..', '.xxxxxxxxx.', 'xxxxxxxxxxx', '....bbb....', '....bbb....'];
const BAT = [['x.........x', 'xx..x.x..xx', 'xxxxxxxxxxx', '.xxxxxxxxx.', '...xxxxx...', '.....x.....'], ['....x.x....', '..xxxxxxx..', '.xxxxxxxxx.', 'xxx.xxx.xxx', 'x....x....x', '...........']];
const PUMPKIN = ['.....gg....', '.....g.....', '..ooooooo..', '.ooooooooo.', 'ookkoookkoo', 'oookoookooo', 'ooooooooooo', 'ookokokokoo', '.ookkkkkoo.', '..ooooooo..'];
const CASSETTE = ['kkkkkkkkkkkkkkkkkkk', 'kwwwwwwwwwwwwwwwwwk', 'kwrrrrrrrrrrrrrrrwk', 'kwwwwwwwwwwwwwwwwwk', 'kwwkkkkkkkkkkkkkwwk', 'kwwkw.wkkkkkw.wkwwk', 'kwwk.w.kyyyk.w.kwwk', 'kwwkw.wkkkkkw.wkwwk', 'kwwkkkkkkkkkkkkkwwk', 'kwwwwwwwwwwwwwwwwwk', 'kwwwkkkkkkkkkkkwwwk', 'kkkkkkkkkkkkkkkkkkk'];
/** Ours: no game's own creature */
const CRITTERS = [['..x..x..', '.xxxxxx.', 'xx.xx.xx', 'xxxxxxxx', '.x.xx.x.', 'x......x'], ['.xxxxxx.', 'xx.xx.xx', 'xxxxxxxx', 'x.xxxx.x', 'x.x..x.x', '..x..x..']];
const LITTLE_WINDOW = ['kkkkkkkkkkkkkkkkkk', 'kbbbbbbbbbbbbbbwbk', 'kkkkkkkkkkkkkkkkkk', 'kwwwwwwwwwwwwwwwwk', 'kwsssssssssswwwwwk', 'kwwwwwwwwwwwwwwwwk', 'kwssssssswwwwwwwwk', 'kwwwwwwwwwwwwwwwwk', 'kwsssssssssssswwwk', 'kwwwwwwwwwwwwwwwwk', 'kkkkkkkkkkkkkkkkkk'];

export const THEME: Record<ThemeId, Theme> = {
  arcade: {
    name: 'Arcade', ink: 'white', tile: 'black', edge: 'purple',
    back: (pen, w, h, beat) => {
      pen.rect(0, 0, w, h, 'black');
      for (let i = 0; i < 46; i++) pen.rect(some(i, w), some(i + 50, h), 1, 1, i % 3 ? 'slate' : (['sky', 'pink', 'yellow'] as const)[i % 9 / 3]);
      pen.frame(2, 2, w - 4, h - 4, 'purple');
      pen.frame(4, 4, w - 8, h - 8, 'blue');
      (['lime', 'pink', 'sky', 'orange'] as const).forEach((ink, i) => {
        for (const x of [10, w - 18]) pen.sprite(CRITTERS[(beat + i) % 2], x, 40 + i * 32, { x: ink });
      });
    }
  },
  garden: {
    name: 'Garden', ink: 'black', tile: 'white', edge: 'green',
    back: (pen, w, h, beat) => {
      pen.rect(0, 0, w, h, 'sky');
      disc(pen, w - 20, 32, 11, 'yellow');
      // A cloud on its way over
      const x = (beat % (w + 60)) - 50;
      for (const [dx, dy, r] of [[8, 36, 6], [18, 33, 8], [30, 36, 6]]) disc(pen, x + dx, dy, r, 'white');
      disc(pen, 40, h + 70, 110, 'lime');
      disc(pen, w - 30, h + 90, 130, 'green');
      (['pink', 'white', 'red', 'orange', 'purple', 'white', 'pink', 'red'] as const).forEach((ink, i) => {
        const left = i < 4, fx = left ? 4 + (i % 2) * 10 : w - 11 - (i % 2) * 10, fy = h - 88 + (i % 4) * 22, sway = (beat + i) % 4 === 0 ? 1 : 0;
        pen.rect(fx + 3, fy + 6, 1, 13, 'green');
        pen.sprite(['x..', '.xx'], fx + 4, fy + 12, { x: 'green' });
        pen.sprite(FLOWER, fx + sway, fy, { p: ink, y: 'yellow' });
      });
    }
  },
  dialup: {
    name: 'Dial-Up', ink: 'white', tile: 'white', edge: 'slate',
    back: (pen, w, h, beat) => {
      pen.rect(0, 0, w, h, 'teal');
      [[6, 34, 'blue'], [w - 25, 52, 'purple'], [8, 104, 'red'], [w - 24, 128, 'blue']].forEach(([x, y, bar]) => pen.sprite(LITTLE_WINDOW, x as number, y as number, { k: 'black', b: bar as Ink, w: 'white', s: 'silver' }));
      // The lights of a modem, busy
      pen.box(w / 2 - 40, h - 9, 80, 8, 'mist');
      for (let i = 0; i < 8; i++) pen.rect(w / 2 - 35 + i * 9, h - 6, 4, 2, (beat * 3 + i * i) % 5 < 2 ? 'lime' : i ? 'slate' : 'red');
    }
  },
  mixtape: {
    name: 'Mixtape', ink: 'black', tile: 'white', edge: 'purple',
    back: (pen, w, h, beat) => {
      pen.rect(0, 0, w, h, 'pink');
      // The squiggles, dots and triangles of a bus seat
      for (let i = 0; i < 26; i++) {
        const x = some(i, w - 10), y = some(i + 77, h - 8), ink = (['purple', 'yellow', 'teal', 'white'] as const)[i % 4];
        if (i % 3 === 0) pen.sprite(['xx...xx...', '.xx.xxx..x', '..xxx.xxxx'], x, y, { x: ink });
        else if (i % 3 === 1) disc(pen, x + 3, y + 3, 2.5, ink);
        else pen.sprite(['...x...', '..x.x..', '.x...x.', 'xxxxxxx'], x, y, { x: ink });
      }
      [[4, 38], [w - 23, 60], [4, 112], [w - 23, 134]].forEach(([x, y], i) => pen.sprite(CASSETTE.map((row, j) => (j === 5 || j === 7 ? row.replace(/w\.w/g, beat % 2 ? '.w.' : 'w.w') : row)), x, y, { k: 'black', w: 'white', r: (['red', 'teal', 'purple', 'orange'] as const)[i], y: 'yellow', '.': 'silver' }));
    }
  },
  christmas: {
    name: 'Christmas', ink: 'white', tile: 'white', edge: 'red',
    back: (pen, w, h, beat) => {
      pen.rect(0, 0, w, h, 'blue');
      disc(pen, w - 22, 40, 9, 'mist');
      // Lights along the top, by turns
      for (let i = 0; i < w / 12; i++) {
        const y = 23 + Math.round(Math.sin(i * 1.05) * 2);
        pen.rect(i * 12, y, 12, 1, 'green');
        pen.rect(i * 12 + 4, y + 1, 3, 4, (i + beat) % 4 === 0 ? 'white' : (['red', 'yellow', 'lime', 'orange'] as const)[i % 4]);
      }
      disc(pen, 30, h + 88, 110, 'white');
      disc(pen, w - 40, h + 96, 120, 'mist');
      for (const [x, y] of [[5, h - 46], [15, h - 34], [w - 17, h - 48], [w - 27, h - 36]]) pen.sprite(TREE, x, y, { x: 'green', b: 'brown' });
      for (let i = 0; i < 40; i++) pen.rect((some(i, w) + Math.round(Math.sin((beat + i) / 3) * 2) + w) % w, 26 + (some(i + 90, h) + beat * (1 + i % 2)) % (h - 26), 1 + i % 2, 1 + i % 2, 'white');
    }
  },
  spooky: {
    name: 'Spooky', ink: 'white', tile: 'black', edge: 'orange',
    back: (pen, w, h, beat) => {
      pen.rect(0, 0, w, h, 'purple');
      disc(pen, 24, 40, 14, 'yellow');
      disc(pen, 20, 36, 3, 'orange');
      disc(pen, 29, 45, 2, 'orange');
      disc(pen, 40, h + 84, 104, 'black');
      disc(pen, w - 50, h + 100, 122, 'black');
      [[w - 30, 32], [4, 78], [w - 18, 74]].forEach(([x, y], i) => pen.sprite(BAT[(beat + i) % 2], x + (beat + i * 3) % 6 - 3, y + (beat + i) % 2, { x: 'black' }));
      for (const [x, y] of [[4, h - 26], [16, h - 15], [w - 14, h - 28], [w - 26, h - 15]]) pen.sprite(PUMPKIN, x, y, { o: 'orange', g: 'lime', k: beat % 7 ? 'yellow' : 'brown' });
    }
  }
};
/** Today's word is a surprise: which theme it is from is told with its meaning, at the end (Alex) */
export const MYSTERY: Theme = {
  name: 'Mystery', ink: 'black', tile: 'white', edge: 'brown',
  back: (pen, w, h, beat) => {
    pen.rect(0, 0, w, h, 'yellow');
    // Down the sides, clear of seven letters on a phone, bobbing by turns
    for (let i = 0; i < 8; i++) bigText(pen, '?', i % 2 ? w - 17 : 6, 30 + Math.floor(i / 2) * 42 + (i % 2) * 14 - ((beat + i) % 4 === 0 ? 2 : 0), i % 3 ? 'white' : 'orange');
  }
};
export const isTheme = (v: unknown): v is ThemeId => THEMES.includes(v as ThemeId);
