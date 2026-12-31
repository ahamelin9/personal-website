// The small desktop's own pixel lettering, drawn for it: capitals 7 high,
// small letters 5, tails 2 below the line. Each letter is as wide as it
// needs. Pure, with tests (font.test.ts); pen.ts draws it.

/** Rows from the top, # for a dot. Rows left off the end are empty */
const SHAPES: Record<string, string> = {
  A: '.###.|#...#|#...#|#####|#...#|#...#|#...#',
  B: '####.|#...#|#...#|####.|#...#|#...#|####.',
  C: '.###.|#...#|#....|#....|#....|#...#|.###.',
  D: '####.|#...#|#...#|#...#|#...#|#...#|####.',
  E: '####|#...|#...|###.|#...|#...|####',
  F: '####|#...|#...|###.|#...|#...|#...',
  G: '.###.|#...#|#....|#.###|#...#|#...#|.###.',
  H: '#...#|#...#|#...#|#####|#...#|#...#|#...#',
  I: '###|.#.|.#.|.#.|.#.|.#.|###',
  J: '...#|...#|...#|...#|...#|#..#|.##.',
  K: '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#',
  L: '#...|#...|#...|#...|#...|#...|####',
  M: '#.....#|##...##|#.#.#.#|#..#..#|#.....#|#.....#|#.....#',
  N: '#...#|##..#|#.#.#|#..##|#...#|#...#|#...#',
  O: '.###.|#...#|#...#|#...#|#...#|#...#|.###.',
  P: '####.|#...#|#...#|####.|#....|#....|#....',
  Q: '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#',
  R: '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
  S: '.###.|#...#|#....|.###.|....#|#...#|.###.',
  T: '#####|..#..|..#..|..#..|..#..|..#..|..#..',
  U: '#...#|#...#|#...#|#...#|#...#|#...#|.###.',
  V: '#...#|#...#|#...#|#...#|.#.#.|.#.#.|..#..',
  W: '#.....#|#.....#|#.....#|#..#..#|#.#.#.#|##...##|#.....#',
  X: '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#',
  Y: '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..',
  Z: '#####|....#|...#.|..#..|.#...|#....|#####',
  a: '....|....|.##.|...#|.###|#..#|.###',
  b: '#...|#...|###.|#..#|#..#|#..#|###.',
  c: '...|...|.##|#..|#..|#..|.##',
  d: '...#|...#|.###|#..#|#..#|#..#|.###',
  e: '....|....|.##.|#..#|####|#...|.###',
  f: '.##|#..|###|#..|#..|#..|#..',
  g: '....|....|.###|#..#|#..#|#..#|.###|...#|.##.',
  h: '#...|#...|###.|#..#|#..#|#..#|#..#',
  i: '#|.|#|#|#|#|#',
  j: '.#|..|.#|.#|.#|.#|.#|.#|#.',
  k: '#...|#...|#..#|#.#.|##..|#.#.|#..#',
  l: '#|#|#|#|#|#|#',
  m: '.....|.....|####.|#.#.#|#.#.#|#.#.#|#.#.#',
  n: '....|....|###.|#..#|#..#|#..#|#..#',
  o: '....|....|.##.|#..#|#..#|#..#|.##.',
  p: '....|....|###.|#..#|#..#|#..#|###.|#...|#...',
  q: '....|....|.###|#..#|#..#|#..#|.###|...#|...#',
  r: '...|...|#.#|##.|#..|#..|#..',
  s: '...|...|.##|#..|.#.|..#|##.',
  t: '#..|#..|###|#..|#..|#..|.##',
  u: '....|....|#..#|#..#|#..#|#..#|.###',
  v: '.....|.....|#...#|#...#|.#.#.|.#.#.|..#..',
  w: '.....|.....|#.#.#|#.#.#|#.#.#|#.#.#|.#.#.',
  x: '...|...|#.#|#.#|.#.|#.#|#.#',
  '×': '.....|.....|#...#|.#.#.|..#..|.#.#.|#...#',
  y: '....|....|#..#|#..#|#..#|#..#|.###|...#|.##.',
  z: '....|....|####|..#.|.#..|#...|####',
  0: '.##.|#..#|#..#|#..#|#..#|#..#|.##.',
  1: '.#.|##.|.#.|.#.|.#.|.#.|###',
  2: '.##.|#..#|...#|..#.|.#..|#...|####',
  3: '.##.|#..#|...#|.##.|...#|#..#|.##.',
  4: '..#.|.##.|#.#.|#.#.|####|..#.|..#.',
  5: '####|#...|###.|...#|...#|#..#|.##.',
  6: '.##.|#...|#...|###.|#..#|#..#|.##.',
  7: '####|...#|..#.|..#.|.#..|.#..|.#..',
  8: '.##.|#..#|#..#|.##.|#..#|#..#|.##.',
  9: '.##.|#..#|#..#|.###|...#|...#|.##.',
  ' ': '...',
  '.': '.|.|.|.|.|.|#',
  ',': '..|..|..|..|..|.#|.#|#.',
  ':': '.|.|#|.|.|.|#',
  ';': '..|..|.#|..|..|.#|.#|#.',
  '!': '#|#|#|#|#|.|#',
  '?': '.##.|#..#|...#|..#.|.#..|....|.#..',
  "'": '#|#',
  '"': '#.#|#.#',
  '`': '#.|.#',
  '-': '...|...|...|###',
  '_': '....|....|....|....|....|....|....|####',
  '+': '.....|..#..|..#..|#####|..#..|..#..',
  '=': '...|...|###|...|###',
  '*': '...|#.#|.#.|#.#',
  '/': '..#|..#|.#.|.#.|.#.|#..|#..',
  '\\': '#..|#..|.#.|.#.|.#.|..#|..#',
  '|': '#|#|#|#|#|#|#|#|#',
  '(': '.#|#.|#.|#.|#.|#.|.#',
  ')': '#.|.#|.#|.#|.#|.#|#.',
  '[': '##|#.|#.|#.|#.|#.|##',
  ']': '##|.#|.#|.#|.#|.#|##',
  '{': '..#|.#.|.#.|#..|.#.|.#.|..#',
  '}': '#..|.#.|.#.|..#|.#.|.#.|#..',
  '<': '...|..#|.#.|#..|.#.|..#',
  '>': '...|#..|.#.|..#|.#.|#..',
  '#': '.....|.#.#.|#####|.#.#.|#####|.#.#.',
  '$': '..#..|.####|#.#..|.###.|..#.#|####.|..#..',
  '%': '##..#|##..#|...#.|..#..|.#...|#..##|#..##',
  '&': '.##..|#..#.|#.#..|.#...|#.#.#|#..#.|.##.#',
  '@': '.###.|#...#|#.###|#.#.#|#.###|#....|.###.',
  '^': '.#.|#.#',
  '~': '.....|.....|.#..#|#.##.',
  // The box a letter the font lacks is shown as
  '\u25a1': '####|#..#|#..#|#..#|#..#|#..#|####'
};

/** Letters whose strokes are too close to thicken: spread out for bold */
const BOLD: Record<string, string> = {
  m: '.......|.......|######.|#..#..#|#..#..#|#..#..#|#..#..#',
  w: '.......|.......|#..#..#|#..#..#|#..#..#|#..#..#|.##.##.',
  x: '....|....|#..#|#..#|.##.|#..#|#..#'
};

export interface Glyph {
  width: number;
  /** Each run of dots: x, y, length */
  runs: [x: number, y: number, length: number][];
}

const glyphs = (shapes: Record<string, string>) => new Map(Object.entries(shapes).map(([letter, shape]): [string, Glyph] => {
  const rows = shape.split('|');
  const runs = rows.flatMap((row, y) => [...row.matchAll(/#+/g)].map((m): [number, number, number] => [m.index, y, m[0].length]));
  return [letter, { width: rows[0].length, runs }];
}));
const GLYPHS = glyphs(SHAPES), BOLD_GLYPHS = glyphs(BOLD);
const MISSING = GLYPHS.get('\u25a1')!;

/** `bold` draws each of its runs one dot longer, so it takes one more */
export const glyph = (letter: string, bold = false): Glyph => (bold ? BOLD_GLYPHS.get(letter) : undefined) ?? GLYPHS.get(letter) ?? MISSING;
export const allGlyphs = () => [...GLYPHS];
/** The shapes as written, for the test that every row of a letter is as wide as the rest */
export const allShapes = () => Object.entries(SHAPES);

/** From one line of writing to the next */
export const LINE = 11;
/** From the top of a capital to the line it stands on */
export const CAPITAL = 7;

/** How far along the line a letter moves the next one */
export const advance = (letter: string) => glyph(letter).width + 1;
export const textWidth = (text: string, bold = false) => [...text].reduce((w, letter) => w + glyph(letter, bold).width + (bold ? 2 : 1), 0) - (text ? 1 : 0);

export interface TextLine { text: string; start: number }

/**
 * Breaks writing into lines no wider than `width`, after a space where it
 * can. `start` is where each line begins in the whole text, so a place in one
 * can be found in the other.
 */
export const wrap = (text: string, width: number): TextLine[] => {
  const lines: TextLine[] = [];
  let start = 0, breakAt = -1, wide = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\n') {
      lines.push({ text: text.slice(start, i), start });
      start = i + 1;
      breakAt = -1;
      wide = 0;
      continue;
    }
    wide += advance(text[i]);
    // A space may hang over the edge: it can't be seen
    if (text[i] === ' ') {
      breakAt = i + 1;
      continue;
    }
    if (wide - 1 > width && i > start) {
      const end = breakAt > start ? breakAt : i;
      lines.push({ text: text.slice(start, end), start });
      start = end;
      breakAt = -1;
      wide = [...text.slice(start, i + 1)].reduce((w, l) => w + advance(l), 0);
    }
  }
  lines.push({ text: text.slice(start), start });
  return lines;
};
