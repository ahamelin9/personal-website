// Which keys the 3D keyboard has and where each sits: a compact late-90s
// board, 16 keys wide with no number pad. Pure data and lookups, so the tests
// can check that nothing overlaps (layout.test.ts); keyboard.ts builds it.
//
// Units are key widths. x runs right from the left edge of the keys, y runs
// down from the top edge, towards the typist.

export interface Key {
  /** The matching KeyboardEvent.code, so typing finds the key whatever the visitor's language */
  code: string;
  /** What is printed on it: one line, or two (the shifted sign above) */
  legend: string[];
  x: number;
  y: number;
  w: number;
  h: number;
  /** Not a letter, digit or sign: printed small, and the darker of the two key colours */
  special: boolean;
}

/** A gap, or a key: [code, legend, width (1 if left out)] */
type Cell = number | [code: string, legend: string, w?: number];

const letters = (row: string): Cell[] => [...row].map(l => [`Key${l}`, l]);
const fKeys = (from: number, to: number): Cell[] =>
  Array.from({ length: to - from + 1 }, (_, i) => [`F${from + i}`, `F${from + i}`]);

/** The function keys are shallower than the rest, with a gap under them */
const FUNCTION_ROW = 0.75;
const FIRST_ROW = 1.1;

const ROWS: { y: number; h: number; cells: Cell[] }[] = [
  { y: 0, h: FUNCTION_ROW, cells: [['Escape', 'esc'], 0.5, ...fKeys(1, 4), 0.5, ...fKeys(5, 8), 0.5, ...fKeys(9, 12), 0.5, ['Delete', 'del']] },
  {
    y: FIRST_ROW, h: 1,
    cells: [
      ['Backquote', '~ `'], ['Digit1', '! 1'], ['Digit2', '@ 2'], ['Digit3', '# 3'], ['Digit4', '$ 4'], ['Digit5', '% 5'],
      ['Digit6', '^ 6'], ['Digit7', '& 7'], ['Digit8', '* 8'], ['Digit9', '( 9'], ['Digit0', ') 0'], ['Minus', '_ -'], ['Equal', '+ ='],
      ['Backspace', 'delete', 2], ['Home', 'home']
    ]
  },
  {
    y: FIRST_ROW + 1, h: 1,
    cells: [['Tab', 'tab', 1.5], ...letters('QWERTYUIOP'), ['BracketLeft', '{ ['], ['BracketRight', '} ]'], ['Backslash', '| \\', 1.5], ['PageUp', 'pg_up']]
  },
  {
    y: FIRST_ROW + 2, h: 1,
    cells: [['CapsLock', 'caps_lock', 1.75], ...letters('ASDFGHJKL'), ['Semicolon', ': ;'], ['Quote', '" \''], ['Enter', 'return', 2.25], ['PageDown', 'pg_dn']]
  },
  {
    y: FIRST_ROW + 3, h: 1,
    cells: [['ShiftLeft', 'shift', 2.25], ...letters('ZXCVBNM'), ['Comma', '< ,'], ['Period', '> .'], ['Slash', '? /'], ['ShiftRight', 'shift', 1.75], ['ArrowUp', ''], ['End', 'end']]
  },
  {
    y: FIRST_ROW + 4, h: 1,
    cells: [
      ['ControlLeft', 'control', 1.25], ['AltLeft', 'option', 1.25], ['MetaLeft', 'command', 1.5], ['Space', '', 6.25],
      ['MetaRight', 'command', 1.5], ['AltRight', 'option', 1.25], ['ArrowLeft', ''], ['ArrowDown', ''], ['ArrowRight', '']
    ]
  }
];

const PLAIN = /^(Key|Digit)|^(Backquote|Minus|Equal|Bracket(Left|Right)|Backslash|Semicolon|Quote|Comma|Period|Slash|Space)$/;

export const KEYS: Key[] = ROWS.flatMap(({ y, h, cells }) => {
  let x = 0;
  return cells.flatMap(cell => {
    if (typeof cell === 'number') { x += cell; return []; }
    const [code, legend, w = 1] = cell;
    // A space parts the two lines of a legend; _ is a space within one
    const lines = legend.split(' ').filter(Boolean).map(l => (l.length > 1 ? l.replace('_', ' ') : l));
    const key: Key = { code, legend: lines, x, y, w, h, special: !PLAIN.test(code) };
    x += w;
    return [key];
  });
});

/** The box round all the keys */
export const KEYS_WIDTH = 16;
export const KEYS_DEPTH = FIRST_ROW + 5;

/** The case, on the same axes: a deeper edge at the back, for the lights and the cable */
export const CASE = { x: -0.6, y: -1.05, w: KEYS_WIDTH + 1.2, d: KEYS_DEPTH + 1.7 };

/** The two openings in the top of the case that the keys stand in */
export const WELLS = [
  { x: -0.08, y: -0.08, w: KEYS_WIDTH + 0.16, d: FUNCTION_ROW + 0.16 },
  { x: -0.08, y: FIRST_ROW - 0.08, w: KEYS_WIDTH + 0.16, d: 5.16 }
];

const byCode = new Map(KEYS.map(k => [k.code, k]));
export const hasKey = (code: string) => byCode.has(code);

/** The key whose cell holds a point, so a tap that lands in the crack between two caps still counts */
export const keyAt = (x: number, y: number): Key | undefined =>
  KEYS.find(k => x >= k.x && x < k.x + k.w && y >= k.y && y < k.y + k.h);
