// Draws the small desktop: flat colours, pixel lettering and the raised and
// sunken edges its windows and buttons are made of. Everything is in whole
// pixels of a 320×240 screen, measured from the pen's own corner.
import { SCREEN_COLOURS } from '../palette';
import { glyph, textWidth, CAPITAL } from './font';

export type Ink = keyof typeof SCREEN_COLOURS;
export const INKS = Object.keys(SCREEN_COLOURS) as Ink[];

export interface Pen {
  rect: (x: number, y: number, w: number, h: number, ink: Ink) => void;
  /** An outline one pixel wide */
  frame: (x: number, y: number, w: number, h: number, ink: Ink) => void;
  /** A filled box with a light and a dark edge: raised like a button, or sunken like a field */
  box: (x: number, y: number, w: number, h: number, face: Ink, sunken?: boolean) => void;
  text: (text: string, x: number, y: number, ink: Ink, bold?: boolean) => void;
  /** The same, with its middle at x */
  middle: (text: string, x: number, y: number, ink: Ink, bold?: boolean) => void;
  /** A button with its label, down while `on` */
  button: (label: string, x: number, y: number, w: number, h: number, on?: boolean) => void;
  /** Rows of characters, each a dot of the ink `key` gives it; any other character is clear */
  sprite: (rows: readonly string[], x: number, y: number, key: Record<string, Ink>) => void;
  /** A picture of ink numbers, one per dot. `fixed`: its dots never change, so it is turned into colours only once */
  picture: (dots: Uint8Array, w: number, h: number, x: number, y: number, fixed?: boolean) => void;
  /** A pen for one part of the screen: its own corner, and nothing drawn outside it */
  within: (x: number, y: number, w: number, h: number, draw: (pen: Pen) => void) => void;
}

const channels = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const RGB = INKS.map(ink => channels(SCREEN_COLOURS[ink]));

export const createPen = (c: CanvasRenderingContext2D): Pen => {
  const scratch = document.createElement('canvas'), kept = new WeakMap<Uint8Array, HTMLCanvasElement>();
  const pen: Pen = {
    rect: (x, y, w, h, ink) => {
      c.fillStyle = SCREEN_COLOURS[ink];
      c.fillRect(x, y, w, h);
    },
    frame: (x, y, w, h, ink) => {
      pen.rect(x, y, w, 1, ink);
      pen.rect(x, y + h - 1, w, 1, ink);
      pen.rect(x, y, 1, h, ink);
      pen.rect(x + w - 1, y, 1, h, ink);
    },
    box: (x, y, w, h, face, sunken = false) => {
      pen.rect(x, y, w, h, face);
      pen.rect(x, y, w, 1, sunken ? 'slate' : 'white');
      pen.rect(x, y, 1, h, sunken ? 'slate' : 'white');
      pen.rect(x, y + h - 1, w, 1, sunken ? 'white' : 'slate');
      pen.rect(x + w - 1, y, 1, h, sunken ? 'white' : 'slate');
    },
    text: (text, x, y, ink, bold = false) => {
      c.fillStyle = SCREEN_COLOURS[ink];
      for (const letter of text) {
        const { width, runs } = glyph(letter, bold);
        for (const [dx, dy, length] of runs) c.fillRect(x + dx, y + dy, length + (bold ? 1 : 0), 1);
        x += width + (bold ? 2 : 1);
      }
    },
    middle: (text, x, y, ink, bold = false) => {
      const width = textWidth(text, bold);
      pen.text(text, Math.round(x - width / 2), y, ink, bold);
    },
    button: (label, x, y, w, h, on = false) => {
      pen.box(x, y, w, h, on ? 'silver' : 'mist', on);
      pen.middle(label, x + w / 2 + (on ? 1 : 0), y + Math.floor((h - CAPITAL) / 2) + (on ? 1 : 0), 'black');
    },
    sprite: (rows, x, y, key) => {
      rows.forEach((row, dy) => {
        // Dots alike beside each other in one go: a chessboard has thousands
        for (let dx = 0, end = 0; dx < row.length; dx = end) {
          for (end = dx + 1; row[end] === row[dx];) end++;
          const ink = key[row[dx]];
          if (ink) pen.rect(x + dx, y + dy, end - dx, 1, ink);
        }
      });
    },
    picture: (dots, w, h, x, y, fixed = false) => {
      const ready = kept.get(dots);
      if (ready) {
        c.drawImage(ready, x, y);
        return;
      }
      const own = fixed ? document.createElement('canvas') : scratch;
      own.width = w;
      own.height = h;
      const s = own.getContext('2d');
      if (!s) return;
      const image = s.createImageData(w, h);
      dots.forEach((dot, i) => {
        const [r, g, b] = RGB[dot];
        image.data[i * 4] = r;
        image.data[i * 4 + 1] = g;
        image.data[i * 4 + 2] = b;
        image.data[i * 4 + 3] = 255;
      });
      s.putImageData(image, 0, 0);
      c.drawImage(own, x, y);
      if (fixed) kept.set(dots, own);
    },
    within: (x, y, w, h, draw) => {
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      c.translate(x, y);
      draw(pen);
      c.restore();
    }
  };
  return pen;
};
