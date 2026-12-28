// Which keys the 3D keyboard has and where each sits: the compact board that
// came with the late-90s translucent all-in-ones, with a number pad, function
// and arrow keys of half height, and help, home and the page keys over the
// pad. Pure data and lookups, so the tests can check that nothing overlaps
// (layout.test.ts); keyboard.ts builds it.
//
// Units are key widths (19 mm). x runs right from the left edge of the keys,
// y runs down from the top edge, towards the typist.

export interface Key {
  /** The matching KeyboardEvent.code, so typing finds the key whatever the visitor's language */
  code: string;
  /** What is printed on it: one line, or two (the shifted sign above) */
  legend: string[];
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A gap, or a key: [code, legend, width, height] (1 if left out, or the row's) */
type Cell = number | [code: string, legend: string, w?: number, h?: number];

const letters = (row: string): Cell[] => [...row].map(l => [`Key${l}`, l]);
const fKeys = (from: number, to: number): Cell[] =>
  Array.from({ length: to - from + 1 }, (_, i) => [`F${from + i}`, `F${from + i}`]);
const pad = (digits: string): Cell[] => [...digits].map(d => [`Numpad${d}`, d]);
/** A cap that never moved on the real one either: it fills a gap */
const blank = (n: number, w = 1): Cell => [`Blank${n}`, '', w];

const FUNCTION_ROW = 0.6;
const FIRST_ROW = 0.72;
/** The number pad stands apart from the letters */
const MAIN = 15, PAD = 15.6;

const ROWS: { x: number; y: number; h: number; cells: Cell[] }[] = [
  { x: 0, y: 0, h: FUNCTION_ROW, cells: [['Escape', 'esc'], blank(1), ...fKeys(1, 4), blank(2, 0.5), ...fKeys(5, 8), blank(3, 0.5), ...fKeys(9, 12)] },
  {
    x: 0, y: FIRST_ROW, h: 1,
    cells: [
      ['Backquote', '~ `'], ['Digit1', '! 1'], ['Digit2', '@ 2'], ['Digit3', '# 3'], ['Digit4', '$ 4'], ['Digit5', '% 5'],
      ['Digit6', '^ 6'], ['Digit7', '& 7'], ['Digit8', '* 8'], ['Digit9', '( 9'], ['Digit0', ') 0'], ['Minus', '_ -'], ['Equal', '+ ='],
      ['Backspace', 'delete', 2]
    ]
  },
  { x: 0, y: FIRST_ROW + 1, h: 1, cells: [['Tab', 'tab', 1.5], ...letters('QWERTYUIOP'), ['BracketLeft', '{ ['], ['BracketRight', '} ]'], ['Backslash', '| \\', 1.5]] },
  { x: 0, y: FIRST_ROW + 2, h: 1, cells: [['CapsLock', 'caps_lock', 1.75], ...letters('ASDFGHJKL'), ['Semicolon', ': ;'], ['Quote', '" \''], ['Enter', 'return', 2.25]] },
  { x: 0, y: FIRST_ROW + 3, h: 1, cells: [['ShiftLeft', 'shift', 2.25], ...letters('ZXCVBNM'), ['Comma', '< ,'], ['Period', '> .'], ['Slash', '? /'], ['ShiftRight', 'shift', 2.75]] },
  { x: 0, y: FIRST_ROW + 4, h: 1, cells: [['ControlLeft', 'control', 1.5], ['AltLeft', 'option', 1.25], ['MetaLeft', 'command', 1.5], ['Space', '', 6.25], ['MetaRight', 'command', 1.5]] },
  { x: 12, y: FIRST_ROW + 4, h: 0.5, cells: [blank(4), ['ArrowUp', ''], blank(5)] },
  { x: 12, y: FIRST_ROW + 4.5, h: 0.5, cells: [['ArrowLeft', ''], ['ArrowDown', ''], ['ArrowRight', '']] },
  { x: PAD, y: 0, h: FUNCTION_ROW, cells: [['Help', 'help'], ['Home', 'home'], ['PageUp', 'pg_up'], ['PageDown', 'pg_dn']] },
  { x: PAD, y: FIRST_ROW, h: 1, cells: [['NumLock', 'clear'], ['NumpadEqual', '='], ['NumpadDivide', '/'], ['NumpadMultiply', '*']] },
  { x: PAD, y: FIRST_ROW + 1, h: 1, cells: [...pad('789'), ['NumpadSubtract', '-']] },
  { x: PAD, y: FIRST_ROW + 2, h: 1, cells: [...pad('456'), ['NumpadAdd', '+']] },
  { x: PAD, y: FIRST_ROW + 3, h: 1, cells: [...pad('123'), ['NumpadEnter', 'enter', 1, 2]] },
  { x: PAD, y: FIRST_ROW + 4, h: 1, cells: [['Numpad0', '0', 2], ['NumpadDecimal', '.']] }
];

/** Everything with a cap, the blank ones too */
export const CAPS: Key[] = ROWS.flatMap(({ x: from, y, h: rowHeight, cells }) => {
  let x = from;
  return cells.flatMap(cell => {
    if (typeof cell === 'number') { x += cell; return []; }
    const [code, legend, w = 1, h = rowHeight] = cell;
    // A space parts the two lines of a legend; _ is a space within one
    const lines = legend.split(' ').filter(Boolean).map(l => (l.length > 1 ? l.replace('_', ' ') : l));
    const key: Key = { code, legend: lines, x, y, w, h };
    x += w;
    return [key];
  });
});
export const isBlank = (key: Key) => key.code.startsWith('Blank');
/** The ones that go down */
export const KEYS = CAPS.filter(k => !isBlank(k));

/** The box round all the keys */
export const KEYS_WIDTH = PAD + 4;
export const KEYS_DEPTH = FIRST_ROW + 5;

/** The case, on the same axes, and the narrower ribbed strip along its back with the power button on it */
export const CASE = { x: -0.45, y: -0.45, w: KEYS_WIDTH + 0.9, d: KEYS_DEPTH + 0.95 };
export const STRIP = { x: 1.3, y: -1.75, w: KEYS_WIDTH - 2.6, d: 1.5 };
export const POWER = { x: MAIN - 0.3, y: -0.98 };

/** The two openings in the top of the case that the keys stand in */
export const WELLS = [
  { x: -0.06, y: -0.06, w: MAIN + 0.12, d: KEYS_DEPTH + 0.12 },
  { x: PAD - 0.06, y: -0.06, w: 4.12, d: KEYS_DEPTH + 0.12 }
];

/** One keyboard's measurements, on the same axes */
export interface Board {
  caps: Key[];
  case: typeof CASE;
  strip: typeof STRIP;
  wells: typeof WELLS;
  power: typeof POWER;
}
/** The keyboard as it was, with its number pad */
export const FULL: Board = { caps: CAPS, case: CASE, strip: STRIP, wells: WELLS, power: POWER };
/** The same without the pad, for a phone, where that leaves room for bigger keys. The rest stays where it is */
export const SHORT: Board = {
  caps: CAPS.filter(k => k.x < MAIN),
  case: { ...CASE, w: MAIN + 0.9 },
  strip: { ...STRIP, w: MAIN - 2.6 },
  wells: WELLS.slice(0, 1),
  power: { ...POWER, x: MAIN - 2.9 }
};

const byCode = new Map(KEYS.map(k => [k.code, k]));
export const hasKey = (code: string) => byCode.has(code);

/** The key whose cell holds a point, so a tap that lands in the crack between two caps still counts */
export const keyAt = (x: number, y: number): Key | undefined =>
  KEYS.find(k => x >= k.x && x < k.x + k.w && y >= k.y && y < k.y + k.h);

/** The pad's keys that aren't the character printed on them */
const NAMED: Record<string, string> = { NumpadEnter: 'Enter', NumLock: 'Clear', Space: ' ' };

/**
 * What a key types when it is clicked on the 3D keyboard, as a
 * KeyboardEvent.key would say it. (A real key says so itself, in the
 * visitor's own language.)
 */
export const typedBy = (code: string, shift: boolean, caps: boolean): string => {
  const key = byCode.get(code);
  if (!key) return '';
  if (NAMED[code]) return NAMED[code];
  if (code.startsWith('Key')) return shift !== caps ? key.legend[0] : key.legend[0].toLowerCase();
  if (key.legend.length === 2) return key.legend[shift ? 0 : 1];
  if (code.startsWith('Numpad')) return key.legend[0];
  return code.replace(/^(Shift|Control|Meta)(Left|Right)$/, '$1');
};
