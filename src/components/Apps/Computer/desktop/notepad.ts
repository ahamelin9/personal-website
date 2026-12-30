// Note Pad: plain writing, with a place in it that the arrow keys and a click move.
import { LINE, advance, textWidth, wrap, type TextLine } from './font';
import type { Host, Program } from './program';

const WIDTH = 196, HEIGHT = 136, EDGE = 5, BAR = 11;
const ROOM = WIDTH - EDGE * 2 - BAR;
const ROWS = Math.floor((HEIGHT - EDGE) / LINE);
/** Enough for a letter, and quick to lay out again at every key */
const LONGEST = 4000;

export interface Writing { text: string; at: number }

const lineOf = (lines: TextLine[], at: number) => {
  let line = 0;
  while (line + 1 < lines.length && lines[line + 1].start <= at) line++;
  return line;
};
/** The place in a line nearest to x */
const placeAt = (line: TextLine, x: number) => {
  let wide = 0;
  for (let i = 0; i < line.text.length; i++) {
    const w = advance(line.text[i]);
    if (x < wide + w / 2) return line.start + i;
    wide += w;
  }
  return line.start + line.text.length;
};

/** What a key does to the writing; the same writing back if nothing */
export const typeKey = (w: Writing, key: string): Writing => {
  const { text, at } = w;
  const put = (s: string) => (text.length >= LONGEST ? w : { text: text.slice(0, at) + s + text.slice(at), at: at + s.length });
  if (key.length === 1) return put(key);
  switch (key) {
    case 'Enter': return put('\n');
    case 'Backspace': return at ? { text: text.slice(0, at - 1) + text.slice(at), at: at - 1 } : w;
    case 'Delete': return at < text.length ? { text: text.slice(0, at) + text.slice(at + 1), at } : w;
    case 'ArrowLeft': return at ? { text, at: at - 1 } : w;
    case 'ArrowRight': return at < text.length ? { text, at: at + 1 } : w;
  }
  const lines = wrap(text, ROOM), row = lineOf(lines, at), line = lines[row];
  const x = textWidth(text.slice(line.start, at));
  switch (key) {
    case 'ArrowUp': return { text, at: row ? placeAt(lines[row - 1], x) : 0 };
    case 'ArrowDown': return { text, at: row < lines.length - 1 ? placeAt(lines[row + 1], x) : text.length };
    case 'Home': return { text, at: line.start };
    case 'End': return { text, at: line.start + line.text.trimEnd().length };
    case 'PageUp': return { text, at: placeAt(lines[Math.max(0, row - ROWS)], x) };
    case 'PageDown': return { text, at: placeAt(lines[Math.min(lines.length - 1, row + ROWS)], x) };
  }
  return w;
};

/** As a typewriter would: a key, the bell at the end of a line, and rubbing out */
const soundOf = (key: string) => (key === 'Enter' ? 'bell' : key.length === 1 ? 'tap' : key === 'Backspace' || key === 'Delete' ? 'rub' : undefined);

export const createNotePad = ({ disk, play }: Host): Program => {
  let writing: Writing = { text: disk.note, at: disk.note.length };
  let top = 0;
  const keep = (next: Writing) => {
    writing = next;
    disk.note = next.text;
    const row = lineOf(wrap(next.text, ROOM), next.at);
    top = Math.min(row, Math.max(top, row - ROWS + 1));
  };
  keep(writing);
  return {
    width: WIDTH,
    height: HEIGHT,
    repeats: true,
    types: true,
    loud: true,
    fresh: () => {
      keep({ text: '', at: 0 });
      play('sweep');
    },
    key: key => {
      const next = typeKey(writing, key), sound = soundOf(key);
      if (next !== writing && sound) play(sound);
      keep(next);
    },
    pointer: (kind, x, y) => {
      if (kind === 'up') return;
      const lines = wrap(writing.text, ROOM);
      if (kind === 'down' && x >= WIDTH - BAR) {
        // The bar: a page towards the press
        const most = Math.max(0, lines.length - ROWS);
        top = Math.min(most, Math.max(0, top + (y < HEIGHT / 2 ? -ROWS : ROWS)));
        return;
      }
      const row = Math.min(lines.length - 1, Math.max(0, top + Math.floor((y - EDGE) / LINE)));
      keep({ text: writing.text, at: placeAt(lines[row], x - EDGE) });
    },
    draw: pen => {
      pen.rect(0, 0, WIDTH, HEIGHT, 'white');
      const lines = wrap(writing.text, ROOM);
      lines.slice(top, top + ROWS).forEach((line, i) => pen.text(line.text, EDGE, EDGE + i * LINE, 'black'));
      const row = lineOf(lines, writing.at), line = lines[row];
      if (row >= top && row < top + ROWS) {
        const x = textWidth(writing.text.slice(line.start, writing.at));
        pen.rect(EDGE + x, EDGE - 1 + (row - top) * LINE, 1, 10, 'blue');
      }
      if (!writing.text) pen.text('Type something...', EDGE + 4, EDGE, 'silver');
      // The bar, and how much of the writing is showing
      pen.box(WIDTH - BAR, 0, BAR, HEIGHT, 'silver', true);
      if (lines.length > ROWS) {
        const tall = Math.max(12, Math.round((HEIGHT - 2) * (ROWS / lines.length)));
        pen.box(WIDTH - BAR + 1, 1 + Math.round((HEIGHT - 2 - tall) * (top / (lines.length - ROWS))), BAR - 2, tall, 'mist');
      }
    }
  };
};
