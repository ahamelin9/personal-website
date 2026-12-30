// Solitaire: build each suit up from its ace. Columns go down, red on black.
// One card at a time from the pack, as often as you like. The rules are plain
// functions, apart from the drawing.
import { CARD, cardDots, isRed, rankOf, suitOf, suitSprite } from './cards';
import { INKS, type Pen } from './pen';
import type { Host, Program } from './program';
import { homeSound } from './sounds';

export interface Column { down: number[]; up: number[] }
export interface Table {
  /** Face down, the next one last; and those turned over, the one to use last */
  pack: number[];
  waste: number[];
  /** How many of each suit are home */
  homes: number[];
  columns: Column[];
}
/** Where a card is or goes. `from`: the first card taken of those face up in a column */
export type Place = { at: 'waste' } | { at: 'home'; suit: number } | { at: 'column'; column: number; from: number };

type Chance = () => number;
const DECK = 52;

export const shuffle = (chance: Chance = Math.random) => {
  const left = Array.from({ length: DECK }, (_, card) => card), order: number[] = [];
  while (left.length) order.push(left.splice(Math.floor(chance() * left.length), 1)[0]);
  return order;
};
/** The table those cards make, always the same one */
export const lay = (order: number[]): Table => {
  const pack = [...order];
  const columns = Array.from({ length: 7 }, (_, i) => ({ down: pack.splice(0, i), up: pack.splice(0, 1) }));
  return { pack, waste: [], homes: [0, 0, 0, 0], columns };
};
const copy = ({ pack, waste, homes, columns }: Table): Table =>
  ({ pack: [...pack], waste: [...waste], homes: [...homes], columns: columns.map(c => ({ down: [...c.down], up: [...c.up] })) });

/** A game left part way: the table, the order it was dealt in, to start it over, and the seconds spent on it. One kept before there was a clock has none */
export interface KeptGame { order: number[]; table: Table; time?: number }
/** One read back from the browser, unless anything in it couldn't be so */
export const readGame = (kept: unknown): KeptGame | undefined => {
  try {
    const { order, table, time } = kept as KeptGame, { pack, waste, homes, columns } = copy(table);
    if (homes.length !== 4 || !homes.every(n => Number.isInteger(n) && n >= 0 && n <= 13)) return undefined;
    const whole = (cards: number[]) => cards.length === DECK && [...cards].sort((a, b) => a - b).every((card, i) => card === i);
    const home = homes.flatMap((n, suit) => Array.from({ length: n }, (_, i) => suit * 13 + i));
    const good = whole([...order]) && columns.length === 7 && whole([...pack, ...waste, ...home, ...columns.flatMap(c => [...c.down, ...c.up])])
      && columns.every(({ down, up }) => (up.length > 0 || !down.length) && up.every((card, i) => !i || (isRed(card) !== isRed(up[i - 1]) && rankOf(card) === rankOf(up[i - 1]) - 1)));
    return good ? { order: [...order], table: { pack, waste, homes, columns }, ...(Number.isFinite(time) && time! >= 0 ? { time } : {}) } : undefined;
  } catch {
    return undefined;
  }
};

/** The next card off the pack; or the pack turned over again, once it is used up */
export const draw = (table: Table) => {
  const card = table.pack.pop();
  if (card !== undefined) table.waste.push(card);
  else {
    table.pack = table.waste.reverse();
    table.waste = [];
  }
};

/** The cards that move together from there */
export const cardsAt = (table: Table, from: Place): number[] =>
  from.at === 'waste' ? table.waste.slice(-1)
    : from.at === 'home' ? (table.homes[from.suit] ? [from.suit * 13 + table.homes[from.suit] - 1] : [])
      : table.columns[from.column].up.slice(from.from);

export const canMove = (table: Table, from: Place, to: Place) => {
  const cards = cardsAt(table, from), [card] = cards;
  if (card === undefined || to.at === 'waste') return false;
  if (to.at === 'home') return from.at !== 'home' && cards.length === 1 && suitOf(card) === to.suit && rankOf(card) === table.homes[to.suit] + 1;
  if (from.at === 'column' && from.column === to.column) return false;
  const on = table.columns[to.column].up.at(-1);
  return on === undefined ? rankOf(card) === 13 : isRed(on) !== isRed(card) && rankOf(on) === rankOf(card) + 1;
};
/** False, and nothing done, if the rules don't allow it */
export const move = (table: Table, from: Place, to: Place) => {
  if (!canMove(table, from, to)) return false;
  const cards = cardsAt(table, from);
  if (from.at === 'waste') table.waste.pop();
  else if (from.at === 'home') table.homes[from.suit]--;
  else {
    const column = table.columns[from.column];
    column.up.length = from.from;
    // The card under them turns over
    if (!column.up.length && column.down.length) column.up.push(column.down.pop()!);
  }
  if (to.at === 'home') table.homes[to.suit]++;
  else if (to.at === 'column') table.columns[to.column].up.push(...cards);
  return true;
};

const HOMES: Place[] = [0, 1, 2, 3].map(suit => ({ at: 'home', suit }));
const COLUMNS: Place[] = [0, 1, 2, 3, 4, 5, 6].map(column => ({ at: 'column', column, from: 0 }));
/** Where a card would go if it were only tapped: home if it can, or on to another column if that is of any use */
export const bestPlace = (table: Table, from: Place): Place | undefined => {
  const home = HOMES.find(to => canMove(table, from, to));
  if (home || from.at === 'home') return home;
  const fits = COLUMNS.filter(to => canMove(table, from, to));
  // A king with nothing under it gains nothing from another empty column
  if (from.at === 'column' && !from.from && !table.columns[from.column].down.length && rankOf(cardsAt(table, from)[0]) === 13) return undefined;
  return fits[0];
};

export const isWon = (table: Table) => table.homes.every(n => n === 13);
/** Every card can be seen, so there is nothing left to work out */
export const isEasy = (table: Table) => !isWon(table) && table.columns.every(c => !c.down.length);
/** One step towards the end from there: a card home, or the next off the pack */
export const finish = (table: Table) => {
  const from: Place[] = [{ at: 'waste' }, ...table.columns.map((c, column): Place => ({ at: 'column', column, from: Math.max(0, c.up.length - 1) }))];
  for (const place of from) for (const home of HOMES) if (move(table, place, home)) return 'home';
  draw(table);
  return 'pack';
};

/** Seconds as minutes and seconds */
export const clockText = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds) % 60).padStart(2, '0')}`;
/** The clock stops after this many seconds with nothing touched: whoever was playing has gone */
const AWAY = 60;

// ---- Drawing
const WIDTH = 256, HEIGHT = 200, STEP = CARD.w + 4, TOP = 4, UNDER = 50;
/** How far apart the cards in a column are, shut and open; the open ones close up when there are many */
const SHUT = 3, OPEN = 11;
const FELT = 'green';
const UNDO = { x: 4 + STEP * 2, y: TOP, w: CARD.w, h: 20 }, NEW = { ...UNDO, y: TOP + 23 };
/** What New asks, as it would end a game under way */
const ASK = { x: WIDTH / 2 - 62, y: 64, w: 124, h: 92 };
const ANSWERS = ['New cards', 'Same cards', 'Cancel'].map((label, i) => ({ label, x: ASK.x + 12, y: ASK.y + 22 + i * 22, w: ASK.w - 24, h: 19 }));
const PACK = { x: 4, y: TOP }, WASTE = { x: 4 + STEP, y: TOP };
const homeX = (suit: number) => 4 + STEP * (3 + suit);
const openStep = ({ down, up }: Column) => (up.length < 2 ? OPEN : Math.min(OPEN, Math.floor((HEIGHT - UNDER - CARD.h - 2 - down.length * SHUT) / (up.length - 1))));
/** The top of an open card in a column */
export const cardTop = (column: Column, i: number) => UNDER + column.down.length * SHUT + i * openStep(column);

const over = (x: number, y: number, left: number, top: number, w = CARD.w, h = CARD.h) => x >= left && x < left + w && y >= top && y < top + h;
/** What a press there would pick up */
export const placeAt = (table: Table, x: number, y: number): Place | undefined => {
  if (table.waste.length && over(x, y, WASTE.x, WASTE.y)) return { at: 'waste' };
  for (let suit = 0; suit < 4; suit++) if (table.homes[suit] && over(x, y, homeX(suit), TOP)) return { at: 'home', suit };
  const column = Math.floor((x - 4) / STEP), there = table.columns[column];
  if (!there || !over(x, y, 4 + column * STEP, UNDER, CARD.w, HEIGHT)) return undefined;
  const from = there.up.findLastIndex((_, i) => over(x, y, 0, cardTop(there, i), WIDTH));
  return from < 0 ? undefined : { at: 'column', column, from };
};
/** Where it is allowed to go and mostly lies over. An edge over the next pile is not enough: a third of its width is */
const placeUnder = (table: Table, from: Place, x: number, y: number) => {
  let best: Place | undefined, most = 0;
  for (const to of [...HOMES, ...COLUMNS]) {
    if (!canMove(table, from, to)) continue;
    const left = to.at === 'home' ? homeX(to.suit) : to.at === 'column' ? 4 + to.column * STEP : 0;
    const across = CARD.w - Math.abs(x - left), down = to.at === 'home' ? CARD.h - Math.abs(y - TOP) : Math.min(CARD.h, y + CARD.h - UNDER);
    const covers = across >= CARD.w / 3 && down > 0 ? across * down : 0;
    if (covers > most) [best, most] = [to, covers];
  }
  return best;
};

/** How long it took, beside the fastest */
export const wonText = (time: number | undefined, newBest: boolean, best: number | undefined) =>
  time === undefined ? (best === undefined ? 'Well played' : `Fastest: ${clockText(best)}`) : newBest ? `${clockText(time)}, your fastest!` : `${clockText(time)}, fastest ${clockText(best!)}`;

/** A card thrown off the piles once the game is won, leaving a trail */
interface Thrown { card: number; x: number; y: number; vx: number; vy: number }

export const createSolitaire = ({ disk, play, finger }: Host): Program => {
  let order = disk.solitaire?.order ?? shuffle(), table = disk.solitaire?.table ?? lay(order), asking = false;
  /** Seconds spent on these cards, dealt again or not, so knowing them already is no help; none if they weren't timed from the start. Never shown while playing: this is the game with no hurry (Alex) */
  let time = disk.solitaire ? disk.solitaire.time : 0, idle = 0, newBest = false;
  /** How it was before each move, for Undo */
  let past: Table[] = [];
  let drag: { from: Place; cards: number[]; x: number; y: number; dx: number; dy: number; moved: boolean } | undefined;
  let state: 'playing' | 'finishing' | 'throwing' | 'won' = 'playing', wait = 0;
  let thrown: Thrown[] = [], left: number[] = [], untilNext = 0;
  const trail = new Uint8Array(WIDTH * HEIGHT);

  /** With no move made there is nothing to keep */
  const store = () => { disk.solitaire = { order, table, ...(time === undefined ? {} : { time }) }; };
  const begin = (cards: number[]) => {
    order = cards;
    table = lay(order);
    past = [];
    drag = disk.solitaire = undefined;
    asking = false;
    state = 'playing';
  };
  const fresh = () => {
    time = 0;
    begin(shuffle());
    play('shuffle');
  };
  const ask = () => {
    if (disk.solitaire) asking = true;
    else fresh();
  };
  const answer = (label: string | undefined) => {
    asking = false;
    if (label === 'New cards') fresh();
    else if (label === 'Same cards') {
      begin(order);
      play('shuffle');
    }
  };
  const undo = () => {
    const before = state === 'playing' && past.pop();
    if (!before) return;
    table = before;
    store();
    play('turn');
  };
  const end = () => {
    state = 'finishing';
    wait = 0.3;
  };
  if (isEasy(table)) end();
  /** Does something to the table that can be undone; false if it couldn't be done */
  const change = (act: (t: Table) => boolean | void) => {
    const before = copy(table);
    if (act(table) === false) return false;
    past.push(before);
    store();
    if (isWon(table)) win();
    else if (isEasy(table)) end();
    return true;
  };
  const next = () => {
    if (!table.pack.length && !table.waste.length) return;
    change(draw);
    play('turn');
  };
  const put = (from: Place, to: Place | undefined) => {
    if (to && change(t => move(t, from, to))) play(to.at === 'home' ? homeSound(table.homes[to.suit]) : 'card');
  };

  const stamp = (dots: Uint8Array, x: number, y: number) => {
    for (let j = 0; j < CARD.h; j++) for (let i = 0; i < CARD.w; i++) {
      const tx = x + i, ty = y + j;
      if (tx >= 0 && ty >= 0 && tx < WIDTH && ty < HEIGHT) trail[ty * WIDTH + tx] = dots[j * CARD.w + i];
    }
  };
  const throwNext = () => {
    const card = left.shift();
    if (card === undefined) return;
    untilNext = 0.3;
    const suit = suitOf(card), way = Math.random() < 0.65 ? -1 : 1;
    // The one that was under it shows
    if (rankOf(card) > 1) stamp(cardDots(card - 1), homeX(suit), TOP);
    thrown.push({ card, x: homeX(suit), y: TOP, vx: way * (50 + Math.random() * 110), vy: -Math.random() * 60 });
  };
  const win = () => {
    disk.wins++;
    const had = disk.best.solitaire !== undefined;
    newBest = time !== undefined && Math.floor(time) < (disk.best.solitaire ?? Infinity);
    if (newBest) disk.best.solitaire = Math.floor(time!);
    disk.solitaire = undefined;
    play(newBest && had ? 'best' : 'four');
    state = 'throwing';
    wait = 0;
    trail.fill(INKS.indexOf(FELT));
    for (let suit = 0; suit < 4; suit++) stamp(cardDots(suit * 13 + 12), homeX(suit), TOP);
    // Kings first, one from each pile by turns
    left = Array.from({ length: DECK }, (_, i) => (i % 4) * 13 + 12 - Math.floor(i / 4));
    thrown = [];
    throwNext();
  };
  /** Sixty steps a second, whatever the screen's pace, so the trail is always as close */
  const fly = (dt: number) => {
    for (wait += dt; wait >= 1 / 60; wait -= 1 / 60) {
      for (const t of thrown) {
        t.vy += 420 / 60;
        t.x += t.vx / 60;
        t.y += t.vy / 60;
        if (t.y > HEIGHT - CARD.h) {
          t.y = HEIGHT - CARD.h;
          t.vy *= -0.78;
        }
        stamp(cardDots(t.card), Math.round(t.x), Math.round(t.y));
      }
      thrown = thrown.filter(t => t.x > -CARD.w && t.x < WIDTH);
      if ((untilNext -= 1 / 60) <= 0) throwNext();
    }
    if (!thrown.length && !left.length) state = 'won';
  };

  const cards = (pen: Pen, list: number[], x: number, y: number, step: number) =>
    list.forEach((card, i) => pen.picture(cardDots(card), CARD.w, CARD.h, x, y + i * step, true));
  const slot = (pen: Pen, x: number, y: number) => pen.frame(x, y, CARD.w, CARD.h, 'lime');

  return {
    width: WIDTH,
    height: HEIGHT,
    fresh,
    loud: true,
    key: key => {
      idle = 0;
      if (state === 'won') {
        if (key === ' ' || key === 'Enter') fresh();
      } else if (state === 'throwing') state = 'won';
      else if (state !== 'playing' || drag) return;
      else if (asking) answer(ANSWERS.find(a => a.label[0].toLowerCase() === key.toLowerCase())?.label);
      else if (key.toLowerCase() === 'n') ask();
      else if (key === ' ' || key === 'Enter') next();
      else if (key === 'Backspace' || key.toLowerCase() === 'z' || key.toLowerCase() === 'u') undo();
    },
    pointer: (kind, x, y) => {
      idle = 0;
      if (kind === 'down') {
        if (state === 'won') fresh();
        else if (state === 'throwing') state = 'won';
        else if (state !== 'playing') return;
        else if (asking) {
          // A press beside the buttons does nothing, and one outside the box puts it away
          const label = ANSWERS.find(a => over(x, y, a.x, a.y, a.w, a.h))?.label;
          if (label || !over(x, y, ASK.x, ASK.y, ASK.w, ASK.h)) answer(label);
        } else if (over(x, y, PACK.x, PACK.y)) next();
        else if (over(x, y, UNDO.x, UNDO.y, UNDO.w, UNDO.h)) undo();
        else if (over(x, y, NEW.x, NEW.y, NEW.w, NEW.h)) ask();
        else {
          const from = placeAt(table, x, y);
          if (!from) return;
          const left = from.at === 'waste' ? WASTE.x : from.at === 'home' ? homeX(from.suit) : 4 + from.column * STEP;
          const top = from.at === 'column' ? cardTop(table.columns[from.column], from.from) : TOP;
          drag = { from, cards: cardsAt(table, from), x: left, y: top, dx: x - left, dy: y - top, moved: false };
        }
        return;
      }
      if (!drag) return;
      const to = { x: Math.round(x - drag.dx), y: Math.round(y - drag.dy) };
      // A finger rolls a little as it taps
      if (drag.moved || Math.hypot(to.x - drag.x, to.y - drag.y) > (finger ? 6 : 3)) Object.assign(drag, to, { moved: true });
      if (kind !== 'up') return;
      const { from, moved } = drag;
      drag = undefined;
      put(from, moved ? placeUnder(table, from, to.x, to.y) : bestPlace(table, from));
    },
    step: dt => {
      if (state === 'throwing') {
        fly(dt);
        return 'changed';
      }
      if (state === 'playing') {
        // From the first move, while its window is in front
        if (!disk.solitaire || time === undefined || (idle += dt) > AWAY) return 'rest';
        disk.solitaire.time = time += dt;
        return 'busy';
      }
      if (state !== 'finishing') return 'rest';
      if ((wait -= dt) > 0) return 'busy';
      wait = 0.07;
      const { homes } = copy(table);
      if (finish(table) === 'home') play(homeSound(table.homes.find((n, suit) => n > homes[suit])!));
      if (isWon(table)) win();
      return 'changed';
    },
    draw: pen => {
      if (state === 'throwing' || state === 'won') {
        pen.picture(trail, WIDTH, HEIGHT, 0, 0);
        if (state === 'throwing') return;
        pen.box(WIDTH / 2 - 70, 68, 140, 62, 'mist');
        pen.middle('You won!', WIDTH / 2, 75, 'black', true);
        pen.middle(wonText(time, newBest, disk.best.solitaire), WIDTH / 2, 88, newBest ? 'purple' : 'black');
        pen.middle(`Games won: ${disk.wins}`, WIDTH / 2, 101, 'black');
        pen.middle(finger ? 'Tap to play again' : 'Click to play again', WIDTH / 2, 114, 'slate');
        return;
      }
      pen.rect(0, 0, WIDTH, HEIGHT, FELT);
      const from = drag?.from;
      if (table.pack.length) pen.picture(cardDots('back'), CARD.w, CARD.h, PACK.x, PACK.y, true);
      else {
        slot(pen, PACK.x, PACK.y);
        // Round again
        if (table.waste.length) pen.sprite(['..xxxx.x', '.x....xx', 'x....xxx', 'x.......', 'x......x', '.x....x.', '..xxxx..'], PACK.x + 12, PACK.y + 16, { x: 'lime' });
      }
      slot(pen, WASTE.x, WASTE.y);
      cards(pen, (from?.at === 'waste' ? table.waste.slice(0, -1) : table.waste).slice(-1), WASTE.x, WASTE.y, 0);
      pen.button('Undo', UNDO.x, UNDO.y, UNDO.w, UNDO.h);
      pen.button('New', NEW.x, NEW.y, NEW.w, NEW.h);
      table.homes.forEach((n, suit) => {
        const showing = from?.at === 'home' && from.suit === suit ? n - 1 : n;
        slot(pen, homeX(suit), TOP);
        if (showing) cards(pen, [suit * 13 + showing - 1], homeX(suit), TOP, 0);
        else pen.sprite(suitSprite(suit), homeX(suit) + 13, TOP + 16, { x: 'lime' });
      });
      table.columns.forEach((column, i) => {
        const x = 4 + i * STEP, open = from?.at === 'column' && from.column === i ? column.up.slice(0, from.from) : column.up;
        if (!column.down.length && !open.length) slot(pen, x, UNDER);
        column.down.forEach((_, j) => pen.picture(cardDots('back'), CARD.w, CARD.h, x, UNDER + j * SHUT, true));
        cards(pen, open, x, cardTop(column, 0), openStep(column));
      });
      if (drag) cards(pen, drag.cards, drag.x, drag.y, drag.from.at === 'column' ? openStep(table.columns[drag.from.column]) : OPEN);
      if (!asking) return;
      pen.box(ASK.x, ASK.y, ASK.w, ASK.h, 'mist');
      pen.frame(ASK.x, ASK.y, ASK.w, ASK.h, 'black');
      pen.middle('Start over with', WIDTH / 2, ASK.y + 8, 'black', true);
      for (const a of ANSWERS) pen.button(a.label, a.x, a.y, a.w, a.h);
    }
  };
};
