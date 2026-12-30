// Bigger lettering than the small desktop's own: the same letters, thickened, with each dot made several.
import { CAPITAL, glyph, textWidth } from '../font';
import type { Ink, Pen } from '../pen';

export const BIG = CAPITAL * 2;
export const bigWidth = (text: string) => textWidth(text, true) * 2;
export const bigText = (pen: Pen, text: string, x: number, y: number, ink: Ink) => {
  for (const letter of text) {
    const { width, runs } = glyph(letter, true);
    for (const [dx, dy, long] of runs) pen.rect(x + dx * 2, y + dy * 2, long * 2 + 2, 2, ink);
    x += (width + 2) * 2;
  }
};
export const bigMiddle = (pen: Pen, text: string, x: number, y: number, ink: Ink) => bigText(pen, text, Math.round(x - bigWidth(text) / 2), y, ink);
