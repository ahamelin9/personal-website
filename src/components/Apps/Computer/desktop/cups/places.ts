// The five places Cups is played at, each with somebody to beat (cast.ts): what
// you bet, what is in the cups, and what there is behind the table. Pure but for the pen.
import type { Ink, Pen } from '../pen';
import { disc } from '../shapes';
import type { Look } from './looks';

/** What is behind the table, and how high it is: its foot is where the far end stands */
export const SCENE = { w: 256, h: 84 };
export interface Ground { name: string; bet: number; drink: Ink; called: string; floor: Ink; /** Here and there on the floor */ bits: Ink; top: Look; scene: (pen: Pen, time: number) => void }
const { w: W, h: H } = SCENE;
/** A row of round tops, for hills and trees */
const bumps = (pen: Pen, ink: Ink, foot: number, every: number, r: number, from = 0) => {
  for (let x = from; x < W + r; x += every) disc(pen, x, foot, r, ink);
};
const cloud = (pen: Pen, x: number, y: number) => {
  for (const [dx, dy, r] of [[0, 2, 5], [8, 0, 7], [17, 2, 5]]) disc(pen, x + dx, y + dy, r, 'white');
  pen.rect(x - 4, y + 3, 26, 4, 'white');
};
const tree = (pen: Pen, x: number, foot: number, r: number, ink: Ink) => {
  pen.rect(x - 2, foot - r, 4, r, 'brown');
  disc(pen, x, foot - r * 1.4, r, ink);
  disc(pen, x - r * 0.3, foot - r * 1.7, r * 0.4, 'lime');
};

export const GROUNDS: readonly Ground[] = [
  {
    name: 'Backyard', bet: 0, drink: 'yellow', called: 'lemonade', floor: 'green', bits: 'lime', top: { ink: 'orange', line: 'yellow', edge: 'brown', with: 'planks', other: 'brown' },
    scene: (pen, time) => {
      pen.rect(0, 0, W, H, 'sky');
      disc(pen, 30, 14, 9, 'yellow');
      cloud(pen, ((time * 3 + 150) % 300) - 30, 12);
      tree(pen, 222, 62, 17, 'green');
      // The house next door, and a fence
      pen.rect(20, 32, 52, 34, 'mist');
      for (let i = 0; i < 14; i++) pen.rect(18 + i * 2, 32 - i, 56 - i * 4, 1, 'red');
      pen.rect(30, 42, 11, 11, 'yellow');
      pen.rect(52, 42, 11, 11, 'yellow');
      for (let x = 0; x < W; x += 10) {
        pen.rect(x, 54, 8, 24, 'white');
        pen.rect(x + 2, 52, 4, 2, 'white');
        pen.rect(x + 8, 58, 2, 3, 'silver');
        pen.rect(x + 8, 69, 2, 3, 'silver');
      }
      pen.rect(0, 77, W, 7, 'green');
      for (let x = 6; x < W; x += 23) {
        pen.rect(x, 74, 1, 5, 'teal');
        pen.rect(x - 1, 72, 3, 3, x % 2 ? 'pink' : 'yellow');
      }
    }
  },
  {
    name: 'Beach', bet: 25, drink: 'purple', called: 'grape soda', floor: 'yellow', bits: 'orange', top: { ink: 'teal', line: 'white', edge: 'blue', with: 'planks', other: 'green' },
    scene: (pen, time) => {
      pen.rect(0, 0, W, H, 'sky');
      disc(pen, 200, 20, 11, 'white');
      disc(pen, 200, 20, 9, 'yellow');
      cloud(pen, ((time * 4 + 60) % 300) - 30, 16);
      pen.rect(0, 46, W, 30, 'blue');
      for (let i = 0; i < 13; i++) pen.rect(((i * 41 + Math.floor(time * 5) * (i % 2 ? 1 : -1)) % 280 + 280) % 280 - 20, 50 + (i * 7) % 24, 12, 1, i % 3 ? 'sky' : 'white');
      // A sail, going by
      const x = Math.round((time * 5) % 320) - 30;
      for (let i = 0; i < 14; i++) pen.rect(x, 30 + i, i, 1, 'white');
      pen.rect(x - 8, 45, 24, 4, 'red');
      pen.rect(0, 74 + Math.round(Math.sin(time * 1.4)), W, 3, 'white');
      pen.rect(0, 77, W, 7, 'yellow');
      // A palm, and a parasol
      for (let i = 0; i < 46; i++) pen.rect(24 + Math.round(Math.sin(i / 20) * 5), 80 - i, 4, 1, i % 6 ? 'brown' : 'orange');
      for (const [dx, dy] of [[-20, 6], [-15, -5], [0, -10], [15, -6], [19, 5]]) for (let i = 0; i < 12; i++) pen.rect(Math.round(28 + (dx * i) / 11), Math.round(35 + (dy * i) / 11 + (i * i) / 30), 4, 3, i % 3 ? 'green' : 'lime');
      pen.rect(226, 50, 2, 32, 'white');
      for (let i = 0; i < 12; i++) pen.rect(226 - i * 2, 42 + i, 2 + i * 4, 1, i % 4 < 2 ? 'red' : 'white');
    }
  },
  {
    name: 'Campground', bet: 75, drink: 'brown', called: 'hot cocoa', floor: 'brown', bits: 'orange', top: { ink: 'brown', line: 'orange', edge: 'black', with: 'planks', other: 'black' },
    scene: (pen, time) => {
      pen.rect(0, 0, W, H, 'blue');
      pen.rect(0, 0, W, 26, 'black');
      for (let i = 0; i < 26; i++) pen.rect((i * 67) % 255, (i * 23) % 42, 1, 1, Math.floor(time * 1.5 + i) % 7 ? 'white' : 'slate');
      disc(pen, 214, 16, 9, 'mist');
      disc(pen, 211, 14, 2, 'silver');
      disc(pen, 217, 19, 2, 'silver');
      for (const [x, high] of [[8, 54], [34, 40], [62, 48], [92, 34], [166, 36], [190, 50], [220, 40], [246, 56]]) {
        for (let i = 0; i < high; i++) {
          const half = Math.round((i % 14) * 0.7 + (i / high) * 9);
          pen.rect(x - half, 78 - high + i, half * 2 + 1, 1, 'teal');
        }
        pen.rect(x - 1, 76, 3, 6, 'brown');
      }
      pen.rect(0, 78, W, 6, 'brown');
      // A tent with a light on, and a fire
      for (let i = 0; i < 26; i++) pen.rect(50 - i, 56 + i, i * 2 + 1, 1, 'orange');
      for (let i = 0; i < 16; i++) pen.rect(50 - Math.round(i / 2), 66 + i, i + 1, 1, 'yellow');
      for (let i = 0; i < 5; i++) {
        const high = 9 + Math.round(Math.sin(time * 9 + i * 1.9) * 4);
        pen.rect(198 + i * 4, 80 - high, 4, high, 'orange');
        pen.rect(199 + i * 4, 80 - Math.round(high / 2), 2, Math.round(high / 2), 'yellow');
      }
      pen.rect(194, 79, 28, 3, 'black');
      for (let i = 0; i < 4; i++) pen.rect(206 + Math.round(Math.sin(time * 2 + i * 2) * 5), Math.round(68 - ((time * 14 + i * 13) % 50)), 1, 1, 'orange');
    }
  },
  {
    name: 'Town Fair', bet: 200, drink: 'sky', called: 'blue slush', floor: 'orange', bits: 'yellow', top: { ink: 'white', line: 'red', edge: 'red', with: 'checks', other: 'yellow' },
    scene: (pen, time) => {
      pen.rect(0, 0, W, H, 'purple');
      for (let i = 0; i < 18; i++) pen.rect((i * 53) % 255, (i * 19) % 40, 1, 1, 'pink');
      // The big wheel goes round
      const x = 48, y = 38, r = 28;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + time * 0.35, cx = x + Math.cos(a) * r, cy = y + Math.sin(a) * r;
        for (let d = 0; d < r; d += 2) pen.rect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), 1, 1, 'silver');
        pen.rect(Math.round(cx) - 3, Math.round(cy), 7, 5, (['red', 'yellow', 'lime', 'sky'] as const)[i % 4]);
      }
      for (let i = 0; i < 60; i++) pen.rect(Math.round(x + Math.cos(i / 9.55) * r), Math.round(y + Math.sin(i / 9.55) * r), 1, 1, 'white');
      for (let i = 0; i < 42; i++) for (const side of [-1, 1]) pen.rect(Math.round(x + side * i * 0.4), y + i, 2, 1, 'silver');
      // A striped tent with a flag
      for (let i = 0; i < 22; i++) for (let c = -4; c <= 3; c++) pen.rect(Math.round(206 + (c * i * 40) / 84), 24 + i, Math.ceil((i * 40) / 84), 1, c % 2 ? 'red' : 'white');
      for (let c = 0; c < 8; c++) pen.rect(168 + c * 10, 46, 9, 36, c % 2 ? 'white' : 'red');
      pen.rect(205, 12, 2, 12, 'yellow');
      pen.rect(207, 12, 8 + Math.round(Math.sin(time * 6)), 5, 'lime');
      pen.rect(0, 79, W, 5, 'orange');
      // Lights on a string, one after another
      for (let i = 0; i < 17; i++) disc(pen, i * 16, 4 + Math.round(Math.sin((i % 4) * 0.785) * 5), 2, (Math.floor(time * 4) + i) % 3 ? 'orange' : 'yellow');
    }
  },
  {
    name: 'Dojo', bet: 500, drink: 'lime', called: 'green tea', floor: 'lime', bits: 'green', top: { ink: 'red', line: 'yellow', edge: 'black' },
    scene: (pen, time) => {
      pen.rect(0, 0, W, H, 'orange');
      pen.rect(0, 0, W, 8, 'black');
      // Paper walls, and the garden between them
      pen.rect(70, 12, 116, 68, 'sky');
      disc(pen, 128, 36, 17, 'white');
      disc(pen, 128, 36, 15, 'red');
      bumps(pen, 'purple', 84, 34, 22, 76);
      for (let i = 0; i < 20; i++) pen.rect(96 + Math.round(i * 0.8), 20 - Math.round(i * 0.3) + 8, 2, 2, 'brown');
      for (let i = 0; i < 7; i++) pen.rect(Math.round(78 + ((i * 29 + time * 9) % 104)), Math.round(14 + ((i * 17 + time * 11) % 60)), 2, 2, 'pink');
      for (const left of [0, 186]) {
        pen.rect(left, 8, 70, 74, 'white');
        for (let x = 0; x <= 70; x += 17) pen.rect(left + x, 8, 2, 74, 'brown');
        for (let y = 8; y < 82; y += 18) pen.rect(left, y, 70, 2, 'brown');
      }
      // Two lanterns
      for (const x of [34, 221]) {
        const sway = Math.round(Math.sin(time * 1.1 + x) * 1.5);
        pen.rect(x + 1, 8, 1, 12, 'black');
        disc(pen, x + sway, 28, 10, 'black');
        disc(pen, x + sway, 28, 9, 'red');
        pen.rect(x - 5 + sway, 25, 11, 6, 'yellow');
      }
      pen.rect(0, 80, W, 4, 'brown');
    }
  }
];
