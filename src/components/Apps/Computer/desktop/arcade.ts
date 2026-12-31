// What the quick games share: the bar along the top, and the few words in the
// middle before a game, between levels and after it. Pure but for the pen.
import { glyph, textWidth } from './font';
import type { Ink, Pen } from './pen';

export const BAR = 14;
/** Clearing a level gives a life back, up to these */
export const LIVES = 3;
export type State = 'waiting' | 'ready' | 'playing' | 'over';

/** `said`: what is left of the level while it is played, and the best score when it isn't */
export const drawBar = (pen: Pen, w: number, { score, said, level, lives, unit = 'Level' }: { score: string; said: string; level: number; lives?: number; unit?: string }) => {
  pen.rect(0, 0, w, BAR, 'mist');
  pen.text(score, 4, 4, 'black');
  const right = lives === undefined ? w - 4 : w - LIVES * 8 - 6, named = `${unit} ${level}`;
  pen.text(named, right - textWidth(named), 4, 'black');
  const from = 4 + textWidth(score), to = right - textWidth(named);
  pen.middle(said, (from + to) / 2, 4, 'slate');
  for (let i = 0; i < (lives ?? 0); i++) pen.rect(w - 8 - i * 8, 5, 5, 5, 'red');
};

/** Words over a game, on a plate so they can be read on anything */
export const drawWords = (pen: Pen, middle: number, top: number, head: string, ...rest: string[]) => {
  const wide = Math.max(textWidth(head, true), ...rest.map(t => textWidth(t))) + 18, high = 17 + rest.length * 12;
  pen.box(Math.round(middle - wide / 2), top, wide, high, 'mist');
  pen.middle(head, middle, top + 5, 'black', true);
  rest.forEach((text, i) => pen.middle(text, middle, top + 18 + i * 12, 'slate'));
};
/** Lettering with every dot that many across */
export const drawBig = (pen: Pen, text: string, middle: number, y: number, size: number, ink: Ink) => {
  let x = Math.round(middle - (textWidth(text, false) * size) / 2);
  for (const letter of text) {
    const { width, runs } = glyph(letter, false);
    for (const [dx, dy, length] of runs) pen.rect(x + dx * size, y + dy * size, length * size, size, ink);
    x += (width + 1) * size;
  }
};
/** "Tap to start" */
export const how = (finger: boolean, over: boolean) => `${finger ? 'Tap' : 'Click or press space'} to ${over ? 'play again' : 'start'}`;

/** The keys that go each way */
export const KEYS = { left: ['ArrowLeft', 'a'], right: ['ArrowRight', 'd'], up: ['ArrowUp', 'w'], down: ['ArrowDown', 's'] } as const;
export const isHeld = (held: ReadonlySet<string>, keys: readonly string[]) => keys.some(k => held.has(k));
export const mod = (n: number, by: number) => ((n % by) + by) % by;
