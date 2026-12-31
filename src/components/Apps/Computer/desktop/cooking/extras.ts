// What can be bought for Cooking Alex's counter, each of which makes Dinner
// Rush pay a little more (menu.ts, EXTRAS; rush.ts, WORTH). 30 by 24 each. Pure but for the pen.
import type { Pen } from '../pen';
import { disc, line } from '../shapes';
import { oval } from './art';
import { EXTRAS, hasExtra, type ExtraId, type Kept } from './menu';

const DRAWS: Record<ExtraId, (pen: Pen, x: number, y: number, time: number) => void> = {
  jar: (pen, x, y) => {
    pen.rect(x + 6, y + 4, 18, 20, 'black');
    pen.rect(x + 7, y + 5, 16, 18, 'sky');
    pen.rect(x + 5, y + 2, 20, 3, 'black');
    pen.rect(x + 6, y + 2, 18, 2, 'white');
    for (let i = 0; i < 12; i++) disc(pen, x + 10 + (i % 4) * 3.5, y + 21 - Math.floor(i / 4) * 3, 2, i % 3 ? 'yellow' : 'orange');
    pen.rect(x + 12, y - 2, 7, 8, 'lime');
    pen.rect(x + 14, y, 3, 3, 'green');
    pen.rect(x + 8, y + 7, 2, 8, 'white');
  },
  radio: (pen, x, y, time) => {
    line(pen, x + 22, y + 6, x + 28, y - 3, 'black');
    pen.rect(x + 1, y + 6, 28, 18, 'black');
    pen.rect(x + 2, y + 7, 26, 16, 'red');
    pen.rect(x + 2, y + 7, 26, 2, 'pink');
    disc(pen, x + 9.5, y + 16, 5.5, 'black');
    disc(pen, x + 9.5, y + 16, 4, 'silver');
    disc(pen, x + 9.5, y + 16, 1.5, 'black');
    pen.rect(x + 17, y + 11, 9, 4, 'yellow');
    pen.rect(x + 18 + Math.floor((time * 2) % 7), y + 11, 1, 4, 'red');
    for (const d of [18, 23]) disc(pen, x + d + 0.5, y + 19, 1.8, 'white');
    // A note now and then
    const up = (time * 7) % 16;
    if (up < 11) pen.sprite(['.xx', '.x.', 'xx.', 'xx.'], x + 4 + Math.round(Math.sin(up) * 2), Math.round(y + 2 - up * 0.7), { x: 'white' });
  },
  cat: (pen, x, y, time) => {
    const blink = Math.floor(time * 2) % 9 === 0, tail = Math.round(Math.sin(time * 2) * 2);
    line(pen, x + 22, y + 20, x + 28, y + 12 + tail, 'black');
    line(pen, x + 23, y + 21, x + 29, y + 12 + tail, 'black');
    oval(pen, x + 15, y + 18, 9, 6.5, 'black');
    oval(pen, x + 15, y + 18, 8, 5.5, 'orange');
    pen.sprite(['kk......kk', 'kokkkkkkok', 'kooooooook', 'kooooooook', blink ? 'kooooooook' : 'kogkoogkok', 'koowppwook', '.kowwwwok.', '..kkkkkk..'], x + 4, y + 4, { k: 'black', o: 'orange', g: 'lime', p: 'pink', w: 'white' });
    for (const d of [14, 18, 22]) pen.rect(x + d, y + 13, 1, 4, 'brown');
    pen.rect(x + 8, y + 22, 5, 2, 'white');
  },
  board: (pen, x, y, time) => {
    pen.rect(x + 1, y, 28, 21, 'black');
    pen.rect(x + 2, y + 1, 26, 19, 'orange');
    pen.rect(x + 4, y + 3, 22, 15, 'green');
    for (const [dx, dy, w] of [[6, 5, 10], [6, 9, 7], [6, 13, 9]]) pen.rect(x + dx, y + dy, w, 1, 'white');
    disc(pen, x + 21, y + 10, 3.5, Math.floor(time * 3) % 2 ? 'yellow' : 'orange');
    for (const d of [4, 23]) pen.rect(x + d, y + 21, 3, 3, 'black');
  },
  photos: (pen, x, y) => {
    for (const [dx, dy, w, h, ink, face] of [[0, 1, 13, 11, 'sky', 'orange'], [15, 0, 14, 12, 'pink', 'green'], [3, 13, 11, 10, 'yellow', 'red'], [16, 13, 12, 11, 'lime', 'purple']] as const) {
      pen.rect(x + dx, y + dy, w, h, 'black');
      pen.rect(x + dx + 1, y + dy + 1, w - 2, h - 2, 'white');
      pen.rect(x + dx + 2, y + dy + 2, w - 4, h - 4, ink);
      disc(pen, x + dx + w / 2, y + dy + h - 4, 2.5, face);
      pen.rect(x + dx + (w >> 1) - 1, y + dy + h - 5, 1, 1, 'black');
      pen.rect(x + dx + (w >> 1) + 1, y + dy + h - 5, 1, 1, 'black');
    }
  },
  clock: (pen, x, y, time) => {
    disc(pen, x + 15, y + 12, 11.5, 'black');
    disc(pen, x + 15, y + 12, 10.5, 'red');
    disc(pen, x + 15, y + 12, 8.5, 'white');
    for (const [dx, dy] of [[0, -7], [7, 0], [0, 7], [-7, 0]]) pen.rect(x + 14 + dx, y + 11 + dy, 2, 2, 'slate');
    line(pen, x + 15, y + 12, x + 15, y + 7, 'black');
    line(pen, x + 15, y + 12, Math.round(x + 15 + Math.sin(time) * 6), Math.round(y + 12 - Math.cos(time) * 6), 'red');
  }
};
export const drawExtra = (pen: Pen, id: ExtraId, x: number, y: number, time = 0) => DRAWS[id](pen, x, y, time);
/** Between the customers in the rush, clear of what they say: what hangs, and then what stands on the counter */
const AT: Record<ExtraId, [number, number]> = { photos: [65, 4], clock: [145, 4], radio: [65, 40], board: [145, 40], jar: [65, 76], cat: [145, 76] };
export const drawExtras = (pen: Pen, kept: Kept, time: number) => {
  for (const { id } of EXTRAS) {
    if (!hasExtra(kept, id)) continue;
    const [x, y] = AT[id];
    // A shelf under those half way up
    if (y === 40) { pen.rect(x - 1, y + 24, 32, 3, 'black'); pen.rect(x, y + 24, 30, 2, 'brown'); }
    drawExtra(pen, id, x, y, time);
  }
};
