// The five tables of Pool, each in a place of its own with somebody to beat
// (cast.ts): what you bet there, and what the wall behind it looks like. Pure
// but for the pen.
import type { Ink, Pen } from '../pen';
import { disc } from '../shapes';

/** The wall is as wide as the window and this high */
export const WALL = { w: 256, h: 28 };
export interface Hall { name: string; bet: number; cloth: Ink; line: Ink; /** The wood round the table, its light edge and its dark one */ rail: readonly [Ink, Ink, Ink]; wall: (pen: Pen, time: number) => void }

const bricks = (pen: Pen, face: Ink, gap: Ink) => {
  pen.rect(0, 0, WALL.w, WALL.h, face);
  for (let y = 0; y < WALL.h; y += 6) {
    pen.rect(0, y + 5, WALL.w, 1, gap);
    for (let x = (y / 6) % 2 ? 7 : 0; x < WALL.w; x += 14) pen.rect(x, y, 1, 5, gap);
  }
};
const lamp = (pen: Pen, x: number, ink: Ink) => {
  pen.rect(x, 0, 1, 5, 'black');
  for (let i = 0; i < 5; i++) pen.rect(x - 3 - i * 2, 5 + i, 7 + i * 4, 1, ink);
  pen.rect(x - 11, 10, 23, 1, 'yellow');
};

export const HALLS: readonly Hall[] = [
  {
    name: 'Basement', bet: 0, cloth: 'green', line: 'white', rail: ['brown', 'orange', 'black'],
    wall: (pen, time) => {
      bricks(pen, 'silver', 'slate');
      // A pipe along the top that drips, shelves with jars, and the washing machine going round
      pen.rect(0, 2, 150, 4, 'slate');
      pen.rect(0, 2, 150, 1, 'mist');
      for (const x of [30, 96, 146]) pen.rect(x, 1, 4, 6, 'black');
      const drop = (time * 0.8) % 2;
      if (drop < 1) pen.rect(98, 7 + Math.round(drop * 20), 1, 2, 'blue');
      pen.rect(44, 20, 44, 2, 'brown');
      for (const [i, ink] of (['red', 'lime', 'orange', 'purple', 'yellow'] as const).entries()) {
        pen.rect(47 + i * 8, 13, 6, 7, ink);
        pen.rect(47 + i * 8, 12, 6, 2, 'mist');
      }
      pen.rect(160, 7, 22, 21, 'white');
      pen.rect(160, 7, 22, 4, 'mist');
      pen.rect(163, 8, 2, 2, 'red');
      disc(pen, 171, 19, 7, 'slate');
      disc(pen, 171, 19, 5, 'sky');
      pen.rect(171 + Math.round(Math.cos(time * 3) * 3) - 1, 19 + Math.round(Math.sin(time * 3) * 3) - 1, 3, 3, 'pink');
    }
  },
  {
    name: 'Diner', bet: 25, cloth: 'pink', line: 'black', rail: ['silver', 'white', 'slate'],
    wall: (pen, time) => {
      pen.rect(0, 0, WALL.w, 18, 'teal');
      // Checks along the bottom, a neon sign that flickers, and a jukebox
      for (let y = 0; y < 2; y++) for (let x = 0; x < WALL.w / 5; x++) pen.rect(x * 5, 18 + y * 5, 5, 5, (x + y) % 2 ? 'white' : 'red');
      const on = time % 5 > 0.3 && (time % 5 < 0.5 || time % 5 > 0.6);
      pen.rect(50, 2, 50, 13, 'black');
      pen.frame(50, 2, 50, 13, on ? 'pink' : 'slate');
      pen.middle('SHAKES', 75, 5, on ? 'yellow' : 'slate', true);
      for (const x of [112, 128]) {
        pen.rect(x, 20, 10, 3, 'red');
        pen.rect(x + 4, 23, 2, 5, 'silver');
      }
      pen.rect(152, 5, 22, 23, 'purple');
      pen.rect(154, 2, 18, 3, 'purple');
      pen.rect(155, 5, 16, 8, 'yellow');
      (['red', 'lime', 'sky', 'orange'] as const).forEach((ink, i) => pen.rect(155 + i * 4, 21 - ((Math.floor(time * 6) + i * 3) % 5), 3, 5, ink));
    }
  },
  {
    name: 'Pirate Ship', bet: 75, cloth: 'teal', line: 'white', rail: ['orange', 'yellow', 'brown'],
    wall: (pen, time) => {
      const sway = Math.sin(time * 0.9) * 3;
      pen.rect(0, 0, WALL.w, WALL.h, 'brown');
      for (let y = 6; y < WALL.h; y += 7) pen.rect(0, y, WALL.w, 1, 'black');
      // The sea goes up and down in the portholes
      for (const x of [58, 92, 126]) {
        disc(pen, x, 14, 11, 'yellow');
        disc(pen, x, 14, 9, 'sky');
        for (let i = -8; i < 9; i++) {
          const top = Math.round(15 + sway + Math.sin(i * 0.5 + time * 2)), low = Math.round(14 + Math.sqrt(81 - i * i));
          if (top < low) pen.rect(x + i, Math.max(top, 14 - Math.round(Math.sqrt(81 - i * i))), 1, low - top, 'blue');
        }
      }
      // A chest with its gold showing
      pen.rect(156, 15, 26, 13, 'orange');
      pen.rect(156, 13, 26, 3, 'yellow');
      pen.rect(156, 11, 26, 2, 'black');
      pen.rect(167, 18, 4, 5, 'black');
      const shine = Math.floor(time * 2) % 8;
      pen.rect(158 + shine * 3, 13, 1, 1, 'white');
    }
  },
  {
    name: 'Ski Lodge', bet: 200, cloth: 'sky', line: 'black', rail: ['brown', 'orange', 'black'],
    wall: (pen, time) => {
      for (let y = 0; y < WALL.h; y += 7) {
        pen.rect(0, y, WALL.w, 7, 'orange');
        pen.rect(0, y + 1, WALL.w, 1, 'yellow');
        pen.rect(0, y + 5, WALL.w, 2, 'brown');
      }
      // The mountain, and snow that never stops
      pen.rect(48, 2, 56, 22, 'brown');
      pen.within(50, 4, 52, 18, pen => {
        pen.rect(0, 0, 52, 18, 'blue');
        for (let i = 0; i < 18; i++) {
          pen.rect(18 - i, i + 3, i * 2, 1, i < 5 ? 'white' : 'silver');
          pen.rect(40 - i, i + 6, i * 2, 1, i < 4 ? 'white' : 'mist');
        }
        for (let i = 0; i < 9; i++) pen.rect((i * 17 + Math.floor(time * 3 + i)) % 52, Math.floor(time * (6 + (i % 3) * 2) + i * 7) % 18, 1, 1, 'white');
      });
      pen.rect(75, 4, 2, 18, 'brown');
      // And a fire
      pen.rect(134, 3, 44, 25, 'slate');
      pen.rect(132, 1, 48, 4, 'brown');
      pen.rect(142, 9, 28, 19, 'black');
      for (let i = 0; i < 6; i++) {
        const high = 8 + Math.round(Math.sin(time * 9 + i * 1.7) * 3);
        pen.rect(145 + i * 4, 26 - high, 4, high, 'orange');
        pen.rect(146 + i * 4, 26 - Math.round(high * 0.6), 2, Math.round(high * 0.6), 'yellow');
      }
      pen.rect(144, 25, 24, 3, 'brown');
    }
  },
  {
    name: 'Penthouse', bet: 500, cloth: 'slate', line: 'white', rail: ['black', 'yellow', 'black'],
    wall: (pen, time) => {
      pen.rect(0, 0, WALL.w, WALL.h, 'blue');
      pen.rect(0, 0, WALL.w, 9, 'black');
      for (let i = 0; i < 14; i++) pen.rect((i * 53) % 250, (i * 7) % 9, 1, 1, Math.floor(time + i) % 5 ? 'white' : 'slate');
      disc(pen, 176, 7, 5, 'yellow');
      disc(pen, 174, 5, 4, 'black');
      // The city below, where somebody is always up
      [14, 22, 11, 19, 25, 13, 17, 23, 12, 20, 16, 24, 10, 18, 15, 21].forEach((high, i) => {
        const x = i * 16;
        pen.rect(x, WALL.h - high, 15, high, i % 2 ? 'black' : 'purple');
        for (let wy = WALL.h - high + 2; wy < WALL.h - 2; wy += 4) for (let wx = 2; wx < 13; wx += 4) if ((i * 7 + wy * 3 + wx * 5 + Math.floor(time / 3 + i)) % 4 > 1) pen.rect(x + wx, wy, 2, 2, 'yellow');
      });
      for (const x of [0, 62, 124, 186, 248]) pen.rect(x, 0, 2, WALL.h, 'silver');
      lamp(pen, 93, 'orange');
      lamp(pen, 155, 'orange');
    }
  }
];
