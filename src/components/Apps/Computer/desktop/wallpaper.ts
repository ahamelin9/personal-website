// The small desktop's wallpaper: polished marble in the screen's own sixteen
// colours, shaded by mixing dots of two of them, as screens with few colours
// did. Pure: scene.ts never sees it, desktop.ts draws it.
import { INKS, type Ink } from './pen';

/** From its darkest to its lightest */
const RAMP: Ink[] = ['blue', 'teal', 'teal', 'sky', 'mist'];
/** Which dots of every 4×4 turn to the lighter colour first */
const ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** How light the stone is at a place, 0 to 1: slow bands, folded over by slower ones, with a thin pale vein */
export const stone = (x: number, y: number) => {
  const u = x / 100, v = y / 100;
  const foldX = Math.sin(v * 2.1 + 0.6) * 0.5 + Math.sin(u * 1.7 - v * 1.3) * 0.35;
  const foldY = Math.sin(u * 1.9 + 1.4) * 0.45 + Math.sin(v * 3.1 + u * 0.9) * 0.2;
  const band = Math.sin((u + foldX) * 2.3 + (v + foldY) * 3.4);
  const vein = Math.max(0, 1 - Math.abs(Math.sin((u + foldY) * 2.6 - (v + foldX) * 1.8 + 0.8)) * 9);
  return Math.min(1, Math.max(0, 0.36 + band * 0.2 + vein * 0.34 - v * 0.05));
};

let made: { w: number; h: number; dots: Uint8Array } | undefined;
/** The whole wallpaper as ink numbers, worked out once */
export const wallpaper = (w: number, h: number) => {
  if (made?.w === w && made.h === h) return made.dots;
  const inks = RAMP.map(ink => INKS.indexOf(ink)), dots = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const at = stone(x, y) * (RAMP.length - 1), low = Math.min(RAMP.length - 2, Math.floor(at));
    dots[y * w + x] = inks[low + (at - low > (ORDER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? 1 : 0)];
  }
  made = { w, h, dots };
  return dots;
};
