// What Chain Reaction looks like: its decks, each with four suits of its own,
// and its chips. Beating somebody brings theirs (Alex, 2027-01-01). The board and
// each card are drawn once, dot by dot, and copied after that. Pure.
import { CASTS, RUNGS } from '../cast';
import { glyph, textWidth } from '../font';
import { INKS, type Ink, type Pen } from '../pen';
import type { Disk } from '../program';
import { chords, disc } from '../shapes';
import { CARD_ON, isJack, isWild, SIDE, SPECIALS, SPOTS, type Power, type Special } from './rules';

/** One set of letters for every picture here */
export const DOTS: Record<string, Ink> = {
  k: 'black', s: 'slate', i: 'silver', m: 'mist', w: 'white', r: 'red', o: 'orange', y: 'yellow', g: 'green', l: 'lime',
  t: 'teal', b: 'sky', u: 'blue', p: 'purple', n: 'pink', h: 'brown'
};
type Rows = readonly string[];
/** Seven by seven, and the ink its cards are numbered in */
export interface Suit { rows: Rows; ink: Ink }
export interface Deck {
  id: string;
  name: string;
  /** Who has to be beaten for it, by level; 0 for nobody */
  from: number;
  /** The table, the cards, their edges, and two inks for their backs */
  felt: Ink;
  paper: Ink;
  edge: Ink;
  back: readonly [Ink, Ink];
  suits: readonly [Suit, Suit, Suit, Suit];
}
const suit = (ink: Ink, ...rows: string[]): Suit => ({ rows, ink });

export const DECKS: readonly Deck[] = [
  { id: 'classic', name: 'Classic', from: 0, felt: 'green', paper: 'white', edge: 'silver', back: ['blue', 'sky'], suits: [
    suit('black', '...k...', '..kkk..', '.kkkkk.', 'kkkkkkk', 'kkkkkkk', '.k.k.k.', '..kkk..'),
    suit('red', '.rr.rr.', 'rrrrrrr', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'),
    suit('black', '..kkk..', '..kkk..', 'kk.k.kk', 'kkkkkkk', 'kk.k.kk', '...k...', '..kkk..'),
    suit('red', '...r...', '..rrr..', '.rrrrr.', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...')
  ] },
  { id: 'snack', name: 'Snack', from: 1, felt: 'brown', paper: 'white', edge: 'silver', back: ['orange', 'yellow'], suits: [
    suit('orange', '....g.g', '....gg.', '..ooogg', '.oooo..', '.oooo..', 'ooo....', 'oo.....'),
    suit('red', '..ggg..', '.rrgrr.', 'rrrrrrr', 'rwrrrwr', '.rrwrr.', '.rrrrr.', '..rrr..'),
    suit('brown', '.....hh', '...hhyh', '.hhyyyh', 'hyyhyyh', 'hhhhhhh', 'hyhyyyh', 'hhhhhhh'),
    suit('purple', '...gg..', '...g...', '.pppppp', 'ppppppp', '.ppppp.', '..ppp..', '...p...')
  ] },
  { id: 'tropical', name: 'Tropical', from: 2, felt: 'teal', paper: 'white', edge: 'sky', back: ['green', 'lime'], suits: [
    suit('green', '.gg.gg.', 'g..g..g', '.ggggg.', 'g..h..g', '...h...', '..hh...', '..hh...'),
    suit('red', '..rr...', '.rrrnn.', '.rryynn', 'nnyyrr.', '.nnrrr.', '...rr..', '.......'),
    suit('orange', '..g.g..', '...g...', '..ooo..', '.ohoho.', '.oohoo.', '.ohoho.', '..ooo..'),
    suit('blue', '.......', 'u..uuu.', 'uuuuuuu', 'uubuukb', 'uuuuuuu', 'u..uuu.', '.......')
  ] },
  { id: 'night', name: 'Night Sky', from: 3, felt: 'black', paper: 'blue', edge: 'purple', back: ['purple', 'black'], suits: [
    suit('yellow', '..yyy..', '.yy....', 'yy.....', 'yy.....', 'yy....y', '.yyyyy.', '..yyy..'),
    suit('pink', '...w...', '..nnn..', '..nbn..', '..nnn..', '.nnnnn.', '.n.y.n.', '...y...'),
    suit('white', '...w...', '...w...', '.wwwww.', '..www..', '.wwwww.', '.w...w.', '.......'),
    suit('lime', '.....ll', '..lllgl', '.lllgl.', '.llgll.', '.lglll.', 'lglll..', 'll.....')
  ] },
  { id: 'spooky', name: 'Spooky', from: 4, felt: 'purple', paper: 'black', edge: 'slate', back: ['orange', 'black'], suits: [
    suit('orange', '...g...', '.oogoo.', 'ooooooo', 'oyoooyo', 'ooooooo', 'oyoyoyo', '.ooooo.'),
    suit('red', 'r.....r', 'rr.r.rr', 'rrrrrrr', 'rrrrrrr', 'r.rrr.r', '...r...', '.......'),
    suit('white', '..www..', '.wwwww.', '.wkwkw.', '.wwwww.', '.wwwww.', '.wwwww.', '.w.w.w.'),
    suit('lime', '..iii..', '...i...', '...i...', '..ili..', '.iwlli.', 'illlwli', '.iiiii.')
  ] },
  { id: 'treasure', name: 'Treasure', from: 5, felt: 'red', paper: 'mist', edge: 'silver', back: ['purple', 'yellow'], suits: [
    suit('teal', '.......', '.ttttt.', 'tbtttbt', 'ttttttt', '.tbtbt.', '..ttt..', '...t...'),
    suit('brown', '.......', 'h..h..h', 'hh.h.hh', 'hohohoh', 'hhhhhhh', 'hohohoh', 'hhhhhhh'),
    suit('purple', '...p...', '..ppp..', '.p...pp', 'ppppp.p', '.ppppp.', '..ppp..', '.ppppp.'),
    suit('green', '.ggg...', 'g...g..', 'g...g..', '.ggg...', '..g....', '..ggg..', '..gg...')
  ] }
];

/** A chip: its ink, the marks round its edge, its middle, and what is on it, seven by seven */
export interface Chip { id: string; name: string; from: number; ink: Ink; rim: Ink; middle: Ink; mark?: Rows }
export const CHIPS: readonly Chip[] = [
  { id: 'red', name: 'Red', from: 0, ink: 'red', rim: 'white', middle: 'red', mark: ['.......', '..www..', '.wwwww.', '.wwwww.', '.wwwww.', '..www..', '.......'] },
  { id: 'blue', name: 'Blue', from: 0, ink: 'blue', rim: 'white', middle: 'blue', mark: ['.......', '...w...', '..www..', '.wwwww.', '..www..', '...w...', '.......'] },
  { id: 'seed', name: 'Sunflower', from: 1, ink: 'orange', rim: 'yellow', middle: 'yellow', mark: ['.......', '..hhh..', '.hkhkh.', '.hhkhh.', '.hkhkh.', '..hhh..', '.......'] },
  { id: 'feather', name: 'Feather', from: 2, ink: 'green', rim: 'lime', middle: 'lime', mark: ['.....rr', '...rryr', '..ryyr.', '.rryr..', '.rrr...', '.r.....', 'r......'] },
  { id: 'mask', name: 'Mask', from: 3, ink: 'slate', rim: 'silver', middle: 'mist', mark: ['.......', 'kk...kk', 'kkkkkkk', 'kwwkwwk', '.kk.kk.', '.......', '.......'] },
  { id: 'bat', name: 'Bat', from: 4, ink: 'purple', rim: 'pink', middle: 'black', mark: ['.......', 'n.n.n.n', 'nnnnnnn', 'nnnnnnn', 'n.nnn.n', '...n...', '.......'] },
  { id: 'lamp', name: 'Lamp', from: 5, ink: 'teal', rim: 'yellow', middle: 'sky', mark: ['...y...', '...y...', 'yyyyyyy', '.yyyyy.', '..yyy..', '.yy.yy.', '.y...y.'] }
];
export const deckOf = (id: string) => DECKS.find(d => d.id === id) ?? DECKS[0];
export const chipOf = (id: string) => CHIPS.find(c => c.id === id) ?? CHIPS[0];
/** Theirs once who brings it has been beaten */
export const isWon = (disk: Pick<Disk, 'bests'>, { from }: { from: number }) => !from || (disk.bests.chain[from - 1] ?? 0) > 0;
/** What the one at that level plays with: their own chip, unless you have it in your hand */
export const theirChip = (level: number, yours: string) => {
  const own = CHIPS.find(c => c.from === Math.min(RUNGS, level)) ?? CHIPS[1];
  return own.id === yours ? CHIPS[0] : own;
};
export const broughtBy = (level: number) => ({ who: CASTS.chain[level - 1].name, deck: DECKS.find(d => d.from === level)!, chip: CHIPS.find(c => c.from === level)! });

// ---- Pictures worked out once
/** A spot, and the card in it: one dot less each way */
export const SPOT = { w: 19, h: 16 }, BOARD = { w: SPOT.w * SIDE, h: SPOT.h * SIDE };
export const CARD = { w: 25, h: 33 };
type Dots = Uint8Array<ArrayBuffer>;
const sheet = (w: number, h: number, ground: Ink) => {
  const dots: Dots = new Uint8Array(w * h).fill(INKS.indexOf(ground));
  const rect = (x: number, y: number, wide: number, high: number, ink: Ink) => { for (let j = y; j < y + high; j++) dots.fill(INKS.indexOf(ink), j * w + x, j * w + x + wide); };
  return {
    dots, rect,
    sprite: (rows: Rows, x: number, y: number, big = 1) => rows.forEach((row, j) => [...row].forEach((c, i) => { if (DOTS[c]) rect(x + i * big, y + j * big, big, big, DOTS[c]); })),
    text: (text: string, x: number, y: number, ink: Ink, bold = false) => {
      for (const letter of text) {
        const { width, runs } = glyph(letter, bold);
        for (const [dx, dy, long] of runs) rect(x + dx, y + dy, long + (bold ? 1 : 0), 1, ink);
        x += width + (bold ? 2 : 1);
      }
    }
  };
};
type Sheet = ReturnType<typeof sheet>;
const made = new Map<string, Dots>();
const once = (key: string, make: () => Dots) => {
  let dots = made.get(key);
  if (!dots) made.set(key, dots = make());
  return dots;
};

const NAMES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const nameOf = (card: number) => NAMES[card % 13];
const STAR: Rows = ['...y...', '...y...', 'yyyyyyy', '.yyyyy.', '..yyy..', '.yy.yy.', '.y...y.'];
/** One card as it is printed on the board, or a corner. */
const spotOn = (on: Sheet, deck: Deck, at: number, x: number, y: number) => {
  const card = CARD_ON[at];
  if (card < 0) {
    on.rect(x, y, SPOT.w - 1, SPOT.h - 1, 'black');
    on.sprite(STAR, x + 6, y + 4);
    return;
  }
  const { rows, ink } = deck.suits[Math.floor(card / 13)];
  on.rect(x, y, SPOT.w - 1, SPOT.h - 1, deck.paper);
  on.text(NAMES[card % 13], x + 1, y + 1, ink);
  on.sprite(rows, x + SPOT.w - 9, y + SPOT.h - 9);
};
export const boardDots = (deck: Deck) => once(`board ${deck.id}`, () => {
  const all = sheet(BOARD.w, BOARD.h, deck.felt);
  for (let at = 0; at < SPOTS; at++) spotOn(all, deck, at, (at % SIDE) * SPOT.w, Math.floor(at / SIDE) * SPOT.h);
  return all.dots;
});
/** One spot by itself */
export const spotDots = (deck: Deck, at: number) => once(`spot ${deck.id} ${at}`, () => {
  const one = sheet(SPOT.w - 1, SPOT.h - 1, deck.paper);
  spotOn(one, deck, at, 0, 0);
  return one.dots;
});

const edged = ({ rect }: Sheet, ink: Ink) => {
  rect(0, 0, CARD.w, 1, ink);
  rect(0, CARD.h - 1, CARD.w, 1, ink);
  rect(0, 0, 1, CARD.h, ink);
  rect(CARD.w - 1, 0, 1, CARD.h, ink);
};
/** A hand reaching for a chip, and a star for anywhere: nobody has to remember which jack is which */
const GRAB: Rows = ['.rrr.......', 'rrwrr..k.k.', 'rwwwr.kwkwk', 'rrwrr.kwwwk', '.rrr..kwwwk', '.......kkk.'];
/** What is in the hand, face up or down */
export const cardDots = (deck: Deck, card: number | 'back') => once(`card ${deck.id} ${card}`, () => {
  if (card === 'back') {
    const all = sheet(CARD.w, CARD.h, deck.back[0]);
    for (let y = 3; y < CARD.h - 3; y++) for (let x = 3; x < CARD.w - 3; x++) if ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0) all.rect(x, y, 1, 1, deck.back[1]);
    edged(all, 'white');
    return all.dots;
  }
  if (isJack(card)) {
    const wild = isWild(card), all = sheet(CARD.w, CARD.h, wild ? 'purple' : 'mist');
    all.text('J', 3, 3, wild ? 'white' : 'red', true);
    if (wild) all.sprite(STAR, 9, 13);
    else {
      all.sprite(deck.suits[Math.floor(card / 13)].rows, CARD.w - 10, 3);
      all.sprite(GRAB, 7, 14);
    }
    const says = wild ? 'Any' : 'Off';
    all.text(says, Math.round((CARD.w - textWidth(says)) / 2), 23, wild ? 'yellow' : 'black');
    edged(all, wild ? 'yellow' : 'red');
    return all.dots;
  }
  const { rows, ink } = deck.suits[Math.floor(card / 13)], all = sheet(CARD.w, CARD.h, deck.paper);
  all.text(NAMES[card % 13], 3, 3, ink, true);
  all.sprite(rows, 6, 15, 2);
  edged(all, deck.edge);
  return all.dots;
});

// ---- Chips
const RIM: readonly [number, number][] = [[0, -5.5], [0, 5.5], [-5.5, 0], [5.5, 0]];
/** Round x and y. `wide`: how much of it shows as it turns over, 1 for all */
export const drawChip = (pen: Pen, chip: Chip, x: number, y: number, wide = 1, lit = false) => {
  if (wide < 0.95) {
    // On its edge it is only a line
    for (const [r, ink] of [[7.5, 'black'], [6.5, chip.ink], [4.5, chip.middle]] as const) chords(r).forEach((far, i) => {
      const reach = Math.max(r > 7 ? 1 : 0, Math.round(far * wide));
      if (reach) pen.rect(x - reach, Math.round(y - r) + i, reach * 2, 1, ink);
    });
    return;
  }
  disc(pen, x, y, 7.5, lit ? 'yellow' : 'black');
  disc(pen, x, y, 6.5, chip.ink);
  for (const [dx, dy] of RIM) pen.rect(Math.round(x + dx) - 1, Math.round(y + dy) - 1, 2, 2, chip.rim);
  disc(pen, x, y, 4.5, chip.middle);
  if (chip.mark) pen.sprite(chip.mark, x - 4, y - 4, DOTS);
};

// ---- What each of them can do once a game
export const KNACKS: Record<Special, { name: string; says: string; does: string; rows: Rows }> = {
  cheeks: { name: 'Full cheeks', says: 'A new hand, keeping the jacks', does: 'Tap again', rows: ['..ooooo..', '.ooooooo.', 'ookoookoo', 'ooooooooo', 'yyyokoyyy', 'yyyyoyyyy', 'yyyowoyyy', '.yyowoyy.', '...ooo...'] },
  copycat: { name: 'Copycat', says: 'Plays the other one\'s last card too', does: 'Tap its twin', rows: ['.kkkkk...', '.krrrk...', '.krrrkkkk', '.krrrkgk.', '.krrrkgk.', '.kkkkkgk.', '...kgggk.', '...kkkkk.', '.........'] },
  pocket: { name: 'Pickpocket', says: 'Takes one chip off the board', does: 'Tap a chip', rows: ['.........', 'kkk...kkk', 'kkkkkkkkk', 'kwwkkkwwk', 'kwkkkkwkk', 'kkkk.kkkk', '.kk...kk.', '.........', '.........'] },
  bite: { name: 'Bite', says: 'Flips a chip, instead of a card', does: 'Tap a chip', rows: ['.........', '.rrrrrrr.', 'rkkkkkkkr', 'rkwwkwwkr', 'rkwwkwwkr', 'rkkwkwkkr', 'rkkkkkkkr', '.rrrrrrr.', '.........'] },
  wish: { name: 'Wish', says: 'Any free spot, instead of a card', does: 'Any spot', rows: ['....o....', '...oyo...', '..ooyoo..', 'oooyyyooo', 'oyyywyyyo', '.ooyyyoo.', '.oyyyyyo.', 'oyyoooyyo', 'ooo...ooo'] }
};
/** Whose it is, by level */
export const knackOf = (level: number): Special => SPECIALS[Math.min(RUNGS, level) - 1];
/** What you bring: the one picked, or that of the best one beaten, if anybody has been */
export const broughtOf = (disk: Pick<Disk, 'bests' | 'chain'>): Special | undefined => {
  const own = SPECIALS.filter((_, i) => isWon(disk, { from: i + 1 }));
  return own.find(id => id === disk.chain.knack) ?? own.at(-1);
};

// ---- What a spot can hide
export const SURPRISES: Record<Power, { name: string; says: string; rows: Rows }> = {
  again: { name: 'Go again!', says: 'Another turn right away', rows: ['....bb...', '...bbb...', '..bbb....', '.bbbbbb..', '...bbbb..', '...bbb...', '..bbb....', '..bb.....', '..b......'] },
  twin: { name: 'Twins!', says: 'A chip on the matching card', rows: ['.ggg.....', 'glllg....', 'glllg....', 'glllgggg.', '.ggglllg.', '...glllg.', '...glllg.', '....ggg..', '.........'] },
  blast: { name: 'Blast!', says: 'Their chips beside it fly off', rows: ['o...o...o', '.o.ooo.o.', '..ooyoo..', '.ooyyyoo.', 'ooyywyyoo', '.ooyyyoo.', '..ooyoo..', '.o.ooo.o.', 'o...o...o'] },
  flip: { name: 'Flip!', says: 'Turn one of theirs into yours', rows: ['..ppppp..', '.pp...pp.', 'pp.....p.', 'p....pppp', '......pp.', 'nnnn....n', '.n.....nn', '.nn...nn.', '..nnnnn..'] },
  wild: { name: 'Wild card!', says: 'A jack that goes anywhere', rows: ['.kkkkkkk.', '.kpppppk.', '.kppyppk.', '.kpyyypk.', '.kyyyyyk.', '.kpyyypk.', '.kypppyk.', '.kpppppk.', '.kkkkkkk.'] }
};
