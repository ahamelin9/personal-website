// Solitaire's playing cards, as small pictures. Each is drawn once, dot by
// dot, and copied after that: a table of them is too much to draw afresh for
// every move of the mouse. Pure.
import { glyph, textWidth } from './font';
import { INKS, type Ink } from './pen';

export const CARD = { w: 32, h: 40 };

/** A card is a number, 0 to 51: thirteen of each suit, from the ace */
export const SUITS = ['spade', 'heart', 'club', 'diamond'] as const;
export const suitOf = (card: number) => Math.floor(card / 13);
export const rankOf = (card: number) => (card % 13) + 1;
export const isRed = (card: number) => suitOf(card) % 2 === 1;
const NAMES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

const SMALL = [
  ['...x...', '..xxx..', '.xxxxx.', 'xxxxxxx', 'xxxxxxx', '.x.x.x.', '..xxx..'],
  ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'],
  ['..xxx..', '..xxx..', 'xx.x.xx', 'xxxxxxx', 'xx.x.xx', '...x...', '..xxx..'],
  ['...x...', '..xxx..', '.xxxxx.', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...']
];
const CROWN = ['x...x...x', 'x..xxx..x', 'xx.xxx.xx', 'xxxxxxxxx', 'xxxxxxxxx'];
/** A feather in a cap, for the jack */
const CAP = ['......xx.', '.....xx..', '..xxxxx..', '.xxxxxxx.', 'xxxxxxxxx'];

const ink = (name: Ink) => INKS.indexOf(name);
type Dots = Uint8Array<ArrayBuffer>;
const paint = (draw: (rect: (x: number, y: number, w: number, h: number, name: Ink) => void) => void): Dots => {
  const dots = new Uint8Array(CARD.w * CARD.h).fill(ink('white'));
  draw((x, y, w, h, name) => { for (let j = y; j < y + h; j++) dots.fill(ink(name), j * CARD.w + x, j * CARD.w + x + w); });
  return dots;
};
type Rect = Parameters<Parameters<typeof paint>[0]>[0];
const sprite = (rect: Rect, rows: string[], x: number, y: number, name: Ink, big = 1) => rows.forEach((row, j) => [...row].forEach((c, i) => {
  if (c === 'x') rect(x + i * big, y + j * big, big, big, name);
}));
const edge = (rect: Rect, name: Ink) => {
  rect(0, 0, CARD.w, 1, name);
  rect(0, CARD.h - 1, CARD.w, 1, name);
  rect(0, 0, 1, CARD.h, name);
  rect(CARD.w - 1, 0, 1, CARD.h, name);
};

const face = (card: number) => paint(rect => {
  const suit = SMALL[suitOf(card)], name = NAMES[rankOf(card) - 1], colour: Ink = isRed(card) ? 'red' : 'black';
  let x = 3;
  for (const letter of name) {
    const { width, runs } = glyph(letter, true);
    for (const [dx, dy, long] of runs) rect(x + dx, 2 + dy, long + 1, 1, colour);
    x += width + 2;
  }
  // The name and the suit both show when all but a card's top is covered
  sprite(rect, suit, CARD.w - 10, 2, colour);
  if (rankOf(card) > 10) {
    rect(6, 12, 20, 25, isRed(card) ? 'yellow' : 'sky');
    sprite(rect, rankOf(card) === 11 ? CAP : CROWN, 12, 14, rankOf(card) === 13 ? 'purple' : rankOf(card) === 12 ? 'red' : 'green');
    sprite(rect, suit, 9, 21, colour, 2);
  } else sprite(rect, suit, 9, 17, colour, 2);
  edge(rect, 'slate');
});
const back = () => paint(rect => {
  rect(2, 2, CARD.w - 4, CARD.h - 4, 'purple');
  for (let y = 4; y < CARD.h - 4; y += 2) for (let x = 4 + (y % 4); x < CARD.w - 4; x += 4) rect(x, y, 2, 1, 'pink');
  edge(rect, 'slate');
});

const made = new Map<number | 'back', Dots>();
/** What to show of a card: ink numbers, CARD.w across */
export const cardDots = (card: number | 'back') => {
  let dots = made.get(card);
  if (!dots) made.set(card, dots = card === 'back' ? back() : face(card));
  return dots;
};
export const suitSprite = (suit: number) => SMALL[suit];
/** For the test: every name fits left of its suit */
export const widestName = () => Math.max(...NAMES.map(name => textWidth(name, true)));
