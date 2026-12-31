// A small picture of every dish Cooking Alex makes, 28 by 22, drawn also three
// times as big when it is served. Pure but for the pen.
import type { Ink, Pen } from '../pen';
import { disc, line } from '../shapes';
import { oval } from './art';
import type { DishId } from './menu';
import { croissant, LINES, pretzel } from './pastry';

export const FOOD = { w: 28, h: 22 };
type Draws = (pen: Pen) => void;
const plate: Draws = pen => {
  oval(pen, 14, 18, 14, 4, 'slate');
  oval(pen, 14, 17, 14, 4, 'white');
};
const PICTURES: Record<DishId, Draws> = {
  pizza: pen => {
    oval(pen, 14, 11, 13, 11, 'brown');
    oval(pen, 14, 11, 12, 10, 'orange');
    oval(pen, 14, 11, 10, 8, 'yellow');
    for (const [x, y] of [[9, 7], [18, 6], [14, 12], [7, 13], [20, 13], [13, 17]]) oval(pen, x, y, 2.5, 2, 'red');
    for (const [x, y] of [[13, 7], [10, 15], [18, 10], [17, 16]]) pen.rect(x, y, 2, 1, 'green');
  },
  pancakes: pen => {
    plate(pen);
    for (const y of [15, 11, 7]) {
      oval(pen, 14, y + 1, 11, 3.5, 'brown');
      oval(pen, 14, y, 11, 3.5, 'orange');
    }
    oval(pen, 14, 6, 7, 2, 'yellow');
    pen.rect(12, 3, 5, 3, 'yellow');
    pen.rect(12, 3, 5, 1, 'white');
    for (const [x, h] of [[7, 8], [18, 10], [21, 6]]) pen.rect(x, 7, 2, h, 'brown');
  },
  burger: pen => {
    for (let i = 0; i < 9; i++) {
      const w = Math.round(12 * Math.sqrt(1 - ((8 - i) / 9) ** 2 * 0.9));
      pen.rect(14 - w, 1 + i, w * 2, 1, 'orange');
    }
    for (const [x, y] of [[8, 5], [13, 3], [18, 5], [11, 7], [16, 7]]) pen.rect(x, y, 2, 1, 'white');
    for (let i = 0; i < 7; i++) pen.rect(1 + i * 4, 10 + (i % 2), 3, 2, 'lime');
    pen.rect(2, 12, 24, 1, 'red');
    pen.rect(2, 13, 24, 1, 'yellow');
    pen.rect(5, 14, 4, 1, 'yellow');
    pen.rect(2, 14, 24, 3, 'brown');
    pen.rect(17, 14, 4, 2, 'yellow');
    pen.rect(2, 17, 24, 4, 'orange');
    pen.rect(3, 20, 22, 1, 'brown');
  },
  tacos: pen => {
    for (const [x, y] of [[18, 10], [10, 12]]) {
      oval(pen, x, y + 1, 9.5, 9, 'brown');
      for (let i = 0; i < 6; i++) pen.rect(x - 9 + i * 3, y - 7 + ((i * 3) % 4), 3, 4, (['lime', 'red', 'brown', 'lime', 'yellow', 'red'] as const)[i]);
      for (let i = 0; i < 9; i++) {
        const w = Math.round(9 * Math.sqrt(1 - (i / 9.5) ** 2));
        pen.rect(x - w, y + i, w * 2, 1, 'yellow');
      }
      pen.rect(x - 5, y + 3, 2, 1, 'orange');
      pen.rect(x + 2, y + 5, 2, 1, 'orange');
    }
  },
  fries: pen => {
    for (let i = 0; i < 8; i++) {
      pen.rect(5 + i * 2 + (i > 3 ? 1 : 0), 1 + ((i * 5) % 6), 2, 14, i % 2 ? 'yellow' : 'orange');
      pen.rect(5 + i * 2 + (i > 3 ? 1 : 0), 1 + ((i * 5) % 6), 1, 14, 'yellow');
    }
    for (let i = 0; i < 12; i++) pen.rect(4 + Math.floor(i / 4), 10 + i, 20 - Math.floor(i / 4) * 2, 1, 'red');
    oval(pen, 14, 10, 7, 2, 'orange');
    pen.rect(11, 14, 6, 4, 'white');
  },
  cheese: pen => {
    plate(pen);
    for (const [x, y] of [[2, 3], [10, 5]]) {
      for (let i = 0; i < 12; i++) {
        pen.rect(x, y + i, i + 4, 1, 'brown');
        pen.rect(x + 1, y + i, i + 2, 1, i > 8 ? 'yellow' : 'orange');
      }
      pen.rect(x + 3, y + 8, 4, 1, 'brown');
      pen.rect(x + 5, y + 11, 3, 3, 'yellow');
    }
  },
  spaghetti: pen => {
    plate(pen);
    oval(pen, 14, 13, 11, 5, 'orange');
    oval(pen, 14, 12, 11, 5, 'yellow');
    for (let i = 0; i < 7; i++) line(pen, 5 + i * 3, 10 + (i % 3), 8 + i * 2, 15 - (i % 2), 'orange');
    oval(pen, 14, 9, 7, 3.5, 'red');
    for (const [x, y] of [[10, 7], [17, 8], [14, 4]]) {
      disc(pen, x, y, 3, 'brown');
      pen.rect(x - 1, y - 2, 2, 1, 'orange');
    }
  },
  cookies: pen => {
    for (const [x, y] of [[8, 8], [20, 9], [14, 15]]) {
      oval(pen, x, y, 7.5, 6.5, 'brown');
      oval(pen, x, y - 0.5, 6.5, 5.5, 'orange');
      for (const [dx, dy] of [[-3, -2], [2, -3], [0, 1], [3, 2], [-3, 2]]) pen.rect(x + dx, y + dy, 2, 2, 'black');
    }
  },
  nuggets: pen => {
    plate(pen);
    for (const [x, y] of [[6, 13], [13, 14], [9, 8], [17, 9]]) {
      oval(pen, x, y, 5, 4, 'brown');
      oval(pen, x, y - 0.5, 4, 3, 'orange');
      pen.rect(x - 2, y - 2, 2, 1, 'yellow');
    }
    oval(pen, 23, 14, 4.5, 4, 'white');
    oval(pen, 23, 13, 3.5, 2, 'red');
  },
  panini: pen => {
    plate(pen);
    pen.rect(3, 4, 22, 5, 'brown');
    pen.rect(4, 3, 20, 5, 'orange');
    for (let i = 0; i < 6; i++) line(pen, 5 + i * 3, 7, 7 + i * 3, 3, 'brown');
    pen.rect(2, 9, 24, 2, 'lime');
    pen.rect(3, 10, 22, 1, 'red');
    pen.rect(3, 11, 22, 2, 'pink');
    pen.rect(6, 12, 5, 3, 'yellow');
    pen.rect(3, 13, 22, 4, 'orange');
    pen.rect(4, 16, 20, 1, 'brown');
  },
  donuts: pen => {
    for (const [x, y, ink] of [[19, 8, 'brown'], [10, 13, 'pink']] as const) {
      oval(pen, x, y + 1, 9, 7.5, 'orange');
      oval(pen, x, y, 8.5, 6.5, ink);
      oval(pen, x, y, 2.5, 2, 'orange');
      for (const [dx, dy, s] of [[-5, -2, 'white'], [-1, -5, 'yellow'], [4, -3, 'sky'], [5, 1, 'white'], [-5, 2, 'yellow'], [1, 4, 'lime']] as const) pen.rect(x + dx, y + dy, 2, 1, s);
    }
  },
  cupcakes: pen => {
    for (const [x, y, ink] of [[8, 3, 'pink'], [20, 5, 'sky']] as const) {
      pen.rect(x - 1, y - 2, 3, 3, 'red');
      oval(pen, x, y + 3, 4, 2.5, ink);
      oval(pen, x, y + 6, 6.5, 3, ink);
      pen.rect(x - 4, y + 4, 7, 1, 'white');
      for (let i = 0; i < 7; i++) pen.rect(x - 6 + (i >> 2), y + 9 + i, 12 - (i >> 2) * 2, 1, 'purple');
      for (const d of [-4, -1, 2]) pen.rect(x + d, y + 9, 1, 7, 'white');
    }
  },
  musubi: pen => {
    for (const [x, y] of [[13, 1], [1, 8]]) {
      pen.rect(x, y + 5, 14, 8, 'silver');
      pen.rect(x, y + 5, 14, 7, 'white');
      pen.rect(x, y, 14, 5, 'brown');
      pen.rect(x, y, 14, 4, 'pink');
      pen.rect(x + 1, y + 1, 4, 1, 'white');
      pen.rect(x + 5, y, 4, 13, 'black');
    }
  },
  ramen: pen => {
    for (const d of [0, 3]) line(pen, 17 + d, 7, 25 + d, 0, 'brown');
    oval(pen, 14, 9, 13, 4, 'red');
    oval(pen, 14, 9, 11.5, 3, 'orange');
    for (let i = 0; i < 6; i++) pen.rect(4 + i * 3, 8 + (i % 3), 4, 1, 'yellow');
    oval(pen, 9, 8, 3.5, 2, 'white');
    oval(pen, 9, 8, 2, 1, 'orange');
    pen.rect(17, 3, 5, 6, 'black');
    pen.rect(13, 10, 3, 1, 'green');
    for (let i = 0; i < 9; i++) {
      const w = Math.round(13 * Math.sqrt(1 - (i / 10) ** 2));
      pen.rect(14 - w, 10 + i, w * 2, 1, i === 2 ? 'yellow' : 'red');
    }
    pen.rect(9, 19, 10, 2, 'red');
  },
  sushi: pen => {
    pen.rect(1, 17, 26, 3, 'brown');
    for (const [x, y, ink] of [[7, 11, 'orange'], [20, 11, 'pink'], [14, 5, 'lime']] as const) {
      oval(pen, x, y, 6.5, 6, 'black');
      oval(pen, x, y - 0.5, 5, 4.5, 'white');
      oval(pen, x, y - 0.5, 2.5, 2, ink);
    }
  },
  sundae: pen => {
    oval(pen, 9, 9, 5.5, 5, 'pink');
    oval(pen, 19, 9, 5.5, 5, 'lime');
    oval(pen, 14, 6, 5.5, 5, 'white');
    oval(pen, 14, 4, 5, 2.5, 'brown');
    pen.rect(11, 5, 2, 4, 'brown');
    pen.rect(16, 5, 2, 3, 'brown');
    disc(pen, 14, 1.5, 1.8, 'red');
    pen.rect(22, 0, 2, 9, 'orange');
    for (let i = 0; i < 7; i++) pen.rect(4 + i, 11 + i, 20 - i * 2, 1, i ? 'sky' : 'white');
    pen.rect(13, 18, 2, 2, 'sky');
    pen.rect(9, 20, 10, 1, 'sky');
  },
  steak: pen => {
    plate(pen);
    oval(pen, 12, 11, 10, 6, 'black');
    oval(pen, 12, 10.5, 9, 5, 'brown');
    for (const x of [6, 11, 16]) line(pen, x - 1, 13, x + 3, 7, 'black');
    pen.rect(10, 8, 5, 3, 'yellow');
    for (const [x, y] of [[22, 11], [24, 13], [21, 14]]) disc(pen, x, y, 2, 'green');
  },
  pie: pen => {
    oval(pen, 14, 11, 13.5, 8.5, 'brown');
    oval(pen, 14, 10, 12.5, 7.5, 'orange');
    oval(pen, 14, 10, 10, 5.5, 'red');
    for (const x of [8, 13, 18]) pen.rect(x, 5, 2, 11, 'yellow');
    for (const y of [7, 10, 13]) pen.rect(5, y, 18, 1, 'yellow');
    pen.rect(5, 18, 18, 2, 'silver');
  },
  waffles: pen => {
    plate(pen);
    oval(pen, 14, 11, 12, 8, 'brown');
    oval(pen, 14, 10, 11, 7, 'orange');
    for (const x of [6, 10, 14, 18, 22]) pen.rect(x, 5, 1, 10, 'brown');
    for (const y of [6, 9, 12]) pen.rect(5, y, 19, 1, 'brown');
    pen.rect(12, 5, 5, 4, 'yellow');
    pen.rect(12, 5, 5, 1, 'white');
    for (const [x, y, ink] of [[8, 11, 'red'], [19, 12, 'blue'], [20, 7, 'red'], [14, 13, 'blue']] as const) disc(pen, x, y, 1.8, ink);
  },
  omelette: pen => {
    plate(pen);
    for (let i = 0; i < 11; i++) {
      const w = Math.round(12 * Math.sqrt(1 - ((10 - i) / 11) ** 2));
      pen.rect(14 - w, 4 + i, w * 2, 1, 'orange');
      if (i && w > 2) pen.rect(15 - w, 4 + i, w * 2 - 2, 1, 'yellow');
    }
    for (const [x, ink] of [[4, 'pink'], [8, 'green'], [12, 'red'], [16, 'pink'], [20, 'green']] as const) pen.rect(x, 14, 4, 2, ink);
    pen.rect(3, 16, 22, 2, 'orange');
    pen.rect(8, 9, 4, 1, 'orange');
    pen.rect(15, 7, 5, 1, 'orange');
    pen.sprite(['.g.', 'ggg', '.g.'], 13, 5, { g: 'green' });
  },
  burrito: pen => {
    plate(pen);
    pen.rect(5, 6, 21, 11, 'brown');
    pen.rect(5, 7, 20, 9, 'white');
    pen.rect(5, 13, 20, 3, 'mist');
    for (const [x, y] of [[13, 8], [18, 10], [21, 8], [16, 13]]) pen.rect(x, y, 3, 1, 'orange');
    // Cut through, to see inside
    oval(pen, 6, 11.5, 5, 6, 'brown');
    oval(pen, 6, 11.5, 4, 5, 'white');
    oval(pen, 6, 11.5, 3, 4, 'yellow');
    pen.rect(4, 9, 2, 2, 'red');
    pen.rect(6, 12, 2, 2, 'green');
    pen.rect(4, 13, 2, 1, 'brown');
  },
  croissants: pen => {
    plate(pen);
    for (const [x, y] of [[19, 6], [9, 11]]) croissant(pen, LINES.crescent[1], x, y, 'orange', 'brown', 'yellow', { by: 0.3 });
  },
  corndogs: pen => {
    for (const [x, y] of [[7, 0], [18, 1]]) {
      pen.rect(x + 1, y + 13, 2, 8, 'yellow');
      pen.rect(x + 3, y + 13, 1, 8, 'brown');
      oval(pen, x + 2, y + 7.5, 5, 7.5, 'brown');
      oval(pen, x + 2, y + 7.5, 4, 6.5, 'orange');
      for (let i = 0; i < 6; i++) pen.rect(x + (i % 2 ? 0 : 2), y + 2 + i * 2, 3, 1, 'yellow');
      for (let i = 0; i < 5; i++) pen.rect(x + 2, y + 3 + i * 2, 1, 1, 'yellow');
    }
  },
  pretzels: pen => {
    pretzel(pen, 14, 10.5, 'orange', 'brown', { by: 0.19 });
    for (const [x, y] of [[3, 7], [6, 3], [21, 3], [24, 8], [8, 17], [19, 17], [14, 18], [14, 10]]) pen.rect(x, y, 1, 1, 'white');
  },
  friedrice: pen => {
    oval(pen, 14, 8, 12, 6.5, 'silver');
    oval(pen, 14, 8, 11, 6, 'white');
    for (const [x, y, ink] of [[6, 7, 'yellow'], [10, 4, 'orange'], [14, 6, 'lime'], [18, 4, 'pink'], [21, 7, 'yellow'], [9, 8, 'lime'], [16, 9, 'orange'], [12, 9, 'pink'], [19, 9, 'lime'], [14, 3, 'yellow']] as const) pen.rect(x, y, 3, 2, ink);
    for (const [x, y] of [[8, 6], [13, 8], [17, 7], [11, 2], [20, 5]]) pen.rect(x, y, 2, 1, 'mist');
    for (let i = 0; i < 9; i++) {
      const w = Math.round(13 * Math.sqrt(1 - (i / 10) ** 2));
      pen.rect(14 - w, 10 + i, w * 2, 1, i === 2 ? 'white' : 'teal');
    }
    pen.rect(9, 19, 10, 2, 'teal');
  },
  cheesecake: pen => {
    plate(pen);
    // A slice of it, its point to the left
    for (let i = 0; i < 8; i++) pen.rect(24 - i * 3, 1 + i, i * 3 - (i > 6 ? 1 : 0), 1, 'white');
    for (let i = 0; i < 7; i++) pen.rect(3 + i, 8, 21 - i, 1, 'white');
    pen.rect(3, 8, 22, 6, 'yellow');
    pen.rect(3, 8, 22, 1, 'white');
    pen.rect(3, 14, 22, 3, 'brown');
    pen.rect(3, 14, 22, 1, 'orange');
    for (const [x, y, w] of [[18, 3, 5], [13, 5, 4], [19, 6, 4], [8, 7, 5]]) pen.rect(x, y, w, 1, 'red');
    disc(pen, 21, 2.5, 2.6, 'red');
    pen.rect(20, 0, 3, 1, 'green');
  },
  mac: pen => {
    oval(pen, 14, 9, 13, 5, 'blue');
    oval(pen, 14, 9, 12, 4, 'orange');
    for (const [x, y] of [[5, 7], [10, 5], [16, 5], [21, 7], [7, 9], [13, 8], [18, 9], [11, 11], [16, 11]]) { pen.rect(x, y, 4, 2, 'yellow'); pen.rect(x + 3, y + 1, 1, 2, 'yellow'); pen.rect(x, y, 1, 1, 'white'); }
    for (let i = 0; i < 9; i++) {
      const w = Math.round(13 * Math.sqrt(1 - (i / 10) ** 2));
      pen.rect(14 - w, 11 + i, w * 2, 1, i === 2 ? 'white' : 'blue');
    }
    pen.rect(9, 20, 10, 1, 'blue');
  },
  ribs: pen => {
    plate(pen);
    for (let i = 0; i < 6; i++) {
      const x = 2 + i * 4;
      pen.rect(x, 1 + (i % 2), 3, 5, 'white');
      pen.rect(x, 1 + (i % 2), 3, 1, 'mist');
      pen.rect(x - 1, 5, 5, 12, 'black');
      pen.rect(x, 5, 3, 11, 'red');
      pen.rect(x, 6, 1, 7, 'orange');
      pen.rect(x, 14, 3, 2, 'brown');
    }
  },
  smores: pen => {
    plate(pen);
    pen.rect(4, 14, 20, 4, 'brown');
    pen.rect(5, 14, 18, 3, 'orange');
    pen.rect(5, 11, 18, 3, 'brown');
    pen.rect(7, 14, 3, 2, 'brown');
    pen.rect(3, 7, 22, 4, 'white');
    pen.rect(4, 6, 20, 6, 'white');
    pen.rect(18, 11, 4, 4, 'white');
    pen.rect(6, 10, 4, 1, 'orange');
    pen.rect(14, 10, 3, 1, 'mist');
    pen.rect(4, 2, 20, 5, 'brown');
    pen.rect(5, 2, 18, 4, 'orange');
    for (const x of [8, 13, 18]) pen.rect(x, 4, 1, 1, 'brown');
  },
  birthday: pen => {
    plate(pen);
    for (const [x, ink] of [[9, 'sky'], [14, 'yellow'], [19, 'lime']] as const) {
      pen.rect(x, 3, 1, 4, ink);
      pen.rect(x, 1, 1, 2, 'orange');
    }
    pen.rect(4, 7, 20, 10, 'pink');
    pen.rect(4, 7, 20, 2, 'white');
    for (const x of [5, 9, 14, 19]) pen.rect(x, 9, 2, 2, 'white');
    pen.rect(4, 13, 20, 1, 'red');
  },
  wedding: pen => {
    pen.rect(12, 0, 2, 3, 'black');
    pen.rect(14, 0, 2, 3, 'mist');
    for (const [w, y, h] of [[8, 3, 5], [14, 8, 5], [22, 13, 6]]) {
      pen.rect(14 - w / 2 - 1, y, w + 2, h, 'silver');
      pen.rect(14 - w / 2, y, w, h - 1, 'white');
      for (let x = 14 - w / 2; x < 14 + w / 2; x += 3) pen.rect(x, y + h - 2, 2, 1, 'pink');
    }
    pen.rect(1, 19, 26, 2, 'slate');
    for (const [x, y] of [[8, 15], [18, 10], [14, 5]]) pen.rect(x, y, 2, 2, 'red');
  }
};
export const drawDish = (pen: Pen, id: DishId) => PICTURES[id](pen);
/** The same, big enough to be proud of: 15 by 18 */
export const BIG_TROPHY = [
  '...yyyyyyyyy...', '.yyywwyyyyyyyo.', 'yy.ywwyyyyyo.yo', 'y..ywwyyyyyo..y', 'y..ywyyyyyyo..y', 'yy.ywyyyyyyo.yo', '.yyyyyyyyyyoyo.', '...yyyyyyyoo...', '....yyyyyyo....', '.....yyyyo.....', '......yyo......',
  '.......o.......', '.......o.......', '......yyo......', '....yyyyyyo....', '...kkkkkkkkk...', '...kwwwwwwwk...', '...kkkkkkkkk...'
] as const;
export const TROPHY = { rows: ['..yyyyyyy..', 'yyywyyyyyyy', 'y.ywyyyyy.y', 'y.ywyyyyy.y', '.yywyyyyyy.', '...yyyyy...', '....yyy....', '.....o.....', '.....o.....', '...ooooo...', '..kkkkkkk..'], key: { y: 'yellow', w: 'white', o: 'orange', k: 'brown' } } as const satisfies { rows: readonly string[]; key: Record<string, Ink> };
