// An evening at Pool or at Cups, but for the game itself: the first screen, with
// all the places and what is bet there (Alex, 2027-01-02: in the menu nobody found them), the
// bet, who is there, what is said along the way, asking before a game is left,
// and the money at the end. The game says what happened; this does the rest.
import { RUNGS } from '../cast';
import { drawStar } from '../daily';
import { textWidth } from '../font';
import { createLevels, greyed, LOCK } from '../levels';
import { createTalker, drawCharacter, opponentAt, opponentLevels } from '../opponents';
import type { Ink, Pen } from '../pen';
import type { Host, Program } from '../program';
import { createHall, type Place, type Shelf } from './hall';
import { bet, canAfford, dollars, FREE, moneyOf, potOf } from './purse';

export type Side = 0 | 1;
/** What is kept of a game left part way: where, and how many of their own they have sunk */
export interface Left { at: number; two: boolean; sunk: number }
export interface Button { id: string; label: string; x: number; y: number; w: number; h: number; ink?: Ink }
interface Sitting<L extends Left> {
  host: Host;
  game: 'pool' | 'cups';
  width: number;
  height: number;
  /** Where "You have $30" goes on the first screen */
  purseAt: number;
  places: readonly (Omit<Place, 'who'>)[];
  /** What the places are called together */
  title: string;
  shelves: readonly Shelf[];
  kept: { at: number; left?: L };
  /** For each of their own sunk at the free place, and what one is called */
  each: number;
  one: string;
  /** What they have sunk so far */
  sunk: () => number;
  /** "You sank the 8" */
  why: () => { by: Side; text: string };
  start: (first: Side) => void;
  resume: (left: L) => void;
  /** Off the table with it */
  drop: () => void;
  rules: (pen: Pen) => void;
  /** What is going on is brought to its end at once, before they go to look at the menu */
  settle: () => void;
  /** More than one game at the same tables, and which it is */
  tabs?: { names: readonly string[]; on: () => number; go: (i: number) => void };
  /** And one with nobody to play, which has no bet and is never kept */
  alone?: Alone;
  newAt?: { x: number; y: number };
}
interface Alone {
  /** Whether that is the tab they are at */
  on: () => boolean;
  /** Where the places would be, and the two lines under them */
  draw: (pen: Pen, box: { x: number; y: number; w: number; h: number }) => void;
  label: () => string;
  /** Whether what is marked there can be played yet */
  ready?: () => boolean;
  /** For what is drawn there */
  press?: (x: number, y: number) => void;
  key?: (key: string) => void;
  start: () => void;
  end: () => { title: string; text: string; paid: number; stars?: number; says: string };
}
/** Money spills over the end of a game for this long */
const PARTY = 1.5, SAID = 1.9, BOX_W = 156;
/** The places on the first screen: where the plate is, and a card for each */
const FIRST = { w: 238, top: 30, tab: 16 }, CARD = { w: 44, h: 45, gap: 2 };
const within = (b: { x: number; y: number; w: number; h: number }, x: number, y: number, by = 0) => x >= b.x - by && y >= b.y - by && x < b.x + b.w + by && y < b.y + b.h + by;

export const createSitting = <L extends Left>({ host, game, width, height, purseAt, places, title, shelves, kept, each, one, sunk, why, start, resume, drop, rules, settle, tabs, alone, newAt = { x: 3, y: 7 } }: Sitting<L>) => {
  const { disk, play, pick } = host, { purse } = disk, MIDDLE = width / 2, BOX = { x: MIDDLE - BOX_W / 2, w: BOX_W };
  const levels = createLevels(disk, game, MIDDLE, 0, pick), talker = createTalker(game, play);
  const open = () => Math.min(RUNGS, disk.levels[game].reached), wares = shelves.flatMap(s => s.wares);
  /** The one marked on the first screen, which may not be open yet, and whether the shop was asked for */
  let at = Math.min(kept.at, open()), marked = at, shopping = false, solo = false, two = false, page: 'rules' | 'leave' | undefined, state: 'none' | 'on' | 'over' = 'none';
  let won = [0, 0], first: Side = 0, winner: Side = 0, paid = 0, opened = false, sinceEnd = 0, pressed: string | undefined;
  let said: { text: string; says?: string; icon?: Icon; time: number }[] = [];
  /** What was wanted, once they have said they are sure */
  let after: () => void = () => {};
  const place = () => places[at - 1], foe = () => opponentAt(game, at);
  const nameOf = (by: Side) => (two ? `Player ${by + 1}` : by ? foe().name : 'You');
  const tell = (text: string, says?: string, icon?: Icon) => { said.push({ text, says, icon, time: 0 }); };

  const begin = (both: boolean) => {
    if (!both && !bet(purse, place().bet)) {
      play('nope');
      return;
    }
    two = both;
    solo = false;
    state = 'on';
    said = [];
    sinceEnd = paid = 0;
    opened = false;
    const by = first;
    first = first ? 0 : 1;
    if (two) play('versus');
    else {
      talker.say(at);
      if (place().bet) play('cash');
    }
    start(by);
  };
  /** A game that isn't over, here or kept from before, and what walking out on it means */
  const going = () => {
    const on = state === 'on' && solo ? undefined : state === 'on' ? { at, two, sunk: sunk() } : state === 'none' ? kept.left : undefined;
    return on && !on.two ? { who: opponentAt(game, on.at).name, bet: places[on.at - 1].bet, sunk: on.sunk } : undefined;
  };
  /** Back to the first screen. What was sunk at the free place is paid for */
  const leave = () => {
    const on = going();
    if (on && !on.bet && on.sunk) {
      purse.won += on.sunk * each;
      play('cash');
    }
    state = 'none';
    if (!solo) kept.left = undefined;
    solo = false;
    said = [];
    won = [0, 0];
    first = 0;
    drop();
  };
  const beginAlone = () => {
    if (alone!.ready && !alone!.ready()) {
      play('nope');
      return;
    }
    solo = true;
    two = false;
    state = 'on';
    said = [];
    sinceEnd = paid = 0;
    opened = false;
    alone!.start();
  };
  /** Off to the menu. The game is there to go on with, so nothing is lost by looking (Alex plays a game with a bet beside the day's) */
  const away = () => {
    settle();
    // Which may have been the end of it
    if (state !== 'on') return;
    if (solo) {
      leave();
      return;
    }
    state = 'none';
    said = [];
    drop();
  };
  /** Nothing is walked out on without saying so */
  const sure = (then: () => void) => {
    // The one that is kept is asked about too
    if (solo) leave();
    after = then;
    if (going()) page = 'leave';
    else {
      // At the end of a game there is nothing to leave, and the count goes on
      if (state !== 'over') leave();
      then();
    }
  };
  const sit = (level: number) => sure(() => {
    if (level !== at) leave();
    at = marked = kept.at = level;
    begin(false);
  });
  const finished = (by: Side) => {
    winner = by;
    state = 'over';
    sinceEnd = 0;
    won[winner]++;
    kept.left = undefined;
    if (two) {
      play('four');
      return;
    }
    const { bet: put } = place();
    paid = put ? (winner ? 0 : potOf(put)) : sunk() * each + (winner ? 0 : FREE.win);
    purse.won += paid;
    if (!winner) {
      const before = disk.levels[game].reached;
      levels.startAt(at);
      levels.won();
      if (at < RUNGS) levels.reach(at + 1);
      opened = disk.levels[game].reached > before;
    }
    play(winner ? 'over' : opened ? 'best' : 'four');
  };

  const buttons = (): Button[] => {
    const wide = { x: BOX.x + 8, w: BOX.w - 16, h: 18 }, half = (BOX.w - 20) / 2, yellow = canAfford(purse, wares) ? 'yellow' : undefined;
    if (page === 'rules') return [{ id: 'back', label: 'Got it', x: MIDDLE - 40, y: height - 22, w: 80, h: 18 }];
    if (page === 'leave') return [{ id: 'quit', label: 'Leave', x: BOX.x + 8, y: 104, w: half, h: 18 }, { id: 'back', label: 'Stay', x: BOX.x + 12 + half, y: 104, w: half, h: 18 }];
    if (state === 'none' && alone?.on()) {
      const x = Math.round(MIDDLE - FIRST.w / 2) + 6, w = FIRST.w - 12, top = FIRST.top + 78;
      return [{ id: 'alone', label: alone.label(), x, y: top, w, h: 18, ink: alone.ready && !alone.ready() ? 'silver' : 'lime' }, { id: 'shop', label: 'Shop', x, y: top + 21, w: w - 25, h: 18, ink: yellow }, { id: 'rules', label: '?', x: x + 204, y: top + 21, w: 22, h: 18 }];
    }
    if (state === 'none') {
      const x = Math.round(MIDDLE - FIRST.w / 2) + 6, w = FIRST.w - 12, top = FIRST.top + 78, { bet: much } = places[marked - 1], can = marked === at && much <= moneyOf(purse), last = top + (kept.left ? 42 : 21);
      return [
        ...(kept.left ? [{ id: 'resume', label: 'Go on with your game', x, y: top, w, h: 18 }] : []),
        { id: 'play', label: marked !== at ? 'Not open yet' : much ? `Bet ${dollars(much)} and play` : 'Play for free', x, y: last - 21, w, h: 18, ink: can ? 'lime' : 'silver' },
        { id: 'two', label: '2 players, for fun', x, y: last, w: 126, h: 18 }, { id: 'shop', label: 'Shop', x: x + 129, y: last, w: 72, h: 18, ink: yellow }, { id: 'rules', label: '?', x: x + 204, y: last, w: 22, h: 18 }
      ];
    }
    if (state === 'over') return sinceEnd < PARTY ? [] : [{ id: 'again', label: !two && !solo && place().bet ? `Again for ${dollars(place().bet)}` : 'Play again', ...wide, y: 111 }, { id: 'places', label: 'Menu', x: wide.x, y: 132, w: half, h: 18 }, { id: 'shop', label: 'Shop', x: wide.x + half + 4, y: 132, w: half, h: 18, ink: yellow }];
    return [{ id: 'away', label: 'Menu', ...newAt, w: 32, h: 15 }];
  };
  const act = (id: string) => {
    play('click');
    if (id === 'rules') page = 'rules';
    else if (id === 'back') page = undefined;
    else if (id === 'play') {
      if (marked !== at || place().bet > moneyOf(purse)) play('nope');
      else sure(() => begin(false));
    } else if (id === 'places') {
      // On to the one that has just opened
      if (opened) at = marked = kept.at = at + 1;
      leave();
    }
    else if (id === 'two') sure(() => begin(true));
    else if (id === 'alone') beginAlone();
    else if (id === 'again') {
      if (solo) beginAlone();
      else begin(two);
    }
    else if (id === 'shop') {
      shopping = true;
      pick();
    }
    else if (id === 'away') away();
    else if (id === 'resume' && kept.left) {
      const { left } = kept;
      ({ at, two } = left);
      marked = at;
      solo = false;
      state = 'on';
      said = [];
      play('open');
      resume(left);
    } else if (id === 'quit') {
      page = undefined;
      leave();
      after();
    }
  };

  const cards = () => places.map((_, i) => ({ i, x: Math.round(MIDDLE - (places.length * (CARD.w + CARD.gap) - CARD.gap) / 2) + i * (CARD.w + CARD.gap), y: FIRST.top + 6, w: CARD.w, h: CARD.h }));
  /** The place itself is seen behind it, if it is open */
  const mark = (level: number) => {
    marked = Math.min(places.length, Math.max(1, level));
    if (marked <= open()) at = kept.at = marked;
    play('click');
  };
  const plate = (pen: Pen, y: number, h: number) => {
    pen.box(BOX.x, y, BOX.w, h, 'mist');
    pen.frame(BOX.x, y, BOX.w, h, 'black');
  };
  const flaps = () => (tabs?.names ?? []).map((name, i, all) => ({ name, i, x: Math.round(MIDDLE - FIRST.w / 2) + i * Math.floor(FIRST.w / all.length), y: FIRST.top - FIRST.tab, w: Math.floor(FIRST.w / all.length), h: FIRST.tab }));
  const drawFirst = (pen: Pen) => {
    const on = !!alone?.on(), left = Math.round(MIDDLE - FIRST.w / 2);
    if (on) {
      pen.box(left, FIRST.top, FIRST.w, 123, 'mist');
      pen.frame(left, FIRST.top, FIRST.w, 123, 'black');
      alone!.draw(pen, { x: left + 6, y: FIRST.top + 6, w: FIRST.w - 12, h: 68 });
      pen.middle(`You have ${dollars(moneyOf(purse))}`, MIDDLE, purseAt, 'black', true);
    } else drawPlaces(pen);
    for (const { name, i, x, y, w, h } of flaps()) {
      const up = i === tabs!.on();
      pen.box(x, y, w, h + 1, up ? 'mist' : 'silver');
      pen.frame(x, y, w, h + 1, 'black');
      // The one that is open runs on into the plate
      if (up) pen.rect(x + 1, y + h - 1, w - 2, 3, 'mist');
      pen.middle(name, x + w / 2, y + 5, up ? 'purple' : 'black', true);
    }
  };
  const drawPlaces = (pen: Pen) => {
    const { name, bet: much } = places[marked - 1], who = opponentAt(game, marked), mine = moneyOf(purse), x0 = Math.round(MIDDLE - FIRST.w / 2), high = kept.left ? 144 : 123, { top } = FIRST;
    pen.box(x0, top, FIRST.w, high, 'mist');
    pen.frame(x0, top, FIRST.w, high, 'black');
    for (const { i, x, y, w, h } of cards()) {
      const in_ = i < open(), on = i === marked - 1, { bet: put } = places[i];
      pen.box(x, y, w, h, on ? 'white' : in_ ? 'mist' : 'silver', on);
      drawCharacter(in_ ? pen : greyed(pen), opponentAt(game, i + 1), x + 14, y + 8 - (on && in_ ? talker.up() : 0));
      pen.middle(put ? dollars(put) : 'Free', x + w / 2, y + 31, !in_ ? 'slate' : put > mine ? 'red' : 'black', true);
      if (!in_) pen.sprite(LOCK, x + w - 11, y + 4, { x: 'slate' });
      if (on) for (const d of [0, 1]) pen.frame(x + d, y + d, w - d * 2, h - d * 2, 'purple');
    }
    pen.middle(`${name}: the ${who.name}`, MIDDLE, top + 55, 'black', true);
    pen.middle(marked !== at ? `Beat the ${opponentAt(game, marked - 1).name} to get in` : !much ? `Free: ${dollars(each)} a ${one}, and ${dollars(FREE.win)} for winning` : much > mine ? `You need ${dollars(much - mine)} more for this bet` : `Bet ${dollars(much)}, and the winner takes ${dollars(potOf(much))}`, MIDDLE, top + 66, much > mine && marked === at ? 'red' : 'slate');
    pen.middle(`You have ${dollars(moneyOf(purse))}`, MIDDLE, purseAt, 'black', true);
  };
  const drawAlone = (pen: Pen) => {
    const { title: head, text, stars, says } = alone!.end(), shown = Math.round(paid * Math.min(1, sinceEnd / (PARTY * 0.8)));
    plate(pen, 30, 126);
    pen.middle(head, MIDDLE, 37, 'black', true);
    if (stars !== undefined) for (let i = 0; i < 3; i++) if (sinceEnd > 0.6 + i * 0.25) drawStar(pen, MIDDLE - 25 + i * 20, 48, i < stars ? 'got' : 'missed');
    pen.middle(text, MIDDLE, stars === undefined ? 56 : 64, 'slate');
    pen.middle(paid ? `+${dollars(shown)}` : says, MIDDLE, 78, paid ? 'green' : 'black', true);
    pen.middle(paid ? says : `You have ${dollars(moneyOf(purse))}`, MIDDLE, 92, 'slate');
  };
  const drawEnd = (pen: Pen) => {
    if (solo) {
      drawAlone(pen);
      return;
    }
    const { by, text } = why(), much = place().bet;
    plate(pen, 46, 110);
    pen.middle(two ? `${nameOf(winner)} wins!` : winner ? `The ${foe().name} won` : 'You won!', MIDDLE, 53, 'black', true);
    pen.middle(`${by && !two ? 'They' : nameOf(by)} ${text}`, MIDDLE, 65, 'slate');
    if (two) {
      pen.middle(`${won[0]} to ${won[1]}`, MIDDLE, 82, 'black', true);
      return;
    }
    const shown = Math.round(paid * Math.min(1, sinceEnd / (PARTY * 0.8)));
    pen.middle(paid ? `+${dollars(shown)}` : much ? `-${dollars(much)}` : '$0', MIDDLE, 79, paid ? 'green' : 'red', true);
    pen.middle(opened ? `New: the ${places[at].name}!` : `You have ${dollars(moneyOf(purse))}`, MIDDLE, 92, opened ? 'purple' : 'black', opened);
  };
  /** Along the top, where it hides nothing that is played with */
  const drawSaid = (pen: Pen) => {
    const [now] = said;
    if (!now || state !== 'on') return;
    const { text, says, icon } = now, wide = Math.max(textWidth(text, true), says ? textWidth(says) : 0) + 14 + (icon ? 14 : 0), high = says ? 27 : 15;
    const x = Math.round(Math.max(newAt.x + 32, 119 - wide / 2)), y = says ? newAt.y - 7 : newAt.y - 1, middle = x + wide / 2 + (icon ? 7 : 0);
    pen.box(x, y, wide, high, 'white');
    pen.frame(x, y, wide, high, 'black');
    if (icon) pen.sprite(icon.rows, x + 5, y + Math.floor((high - 9) / 2), icon.key);
    pen.middle(text, middle, y + 4, 'black', true);
    if (says) pen.middle(says, middle, y + 16, 'slate');
  };

  return {
    at: () => at, solo: () => solo, two: () => two, state: () => state, foe, nameOf, talker, tell, finished, begin,
    /** It was done, with nobody to beat, and what it pays. `had`: that is theirs already */
    done: (much: number, had = false) => {
      state = 'over';
      sinceEnd = 0;
      paid = much;
      if (!had) purse.won += much;
      play(much ? 'best' : 'four');
    },
    /** Its rules, or a question, are over the game, and it waits */
    waits: () => page !== undefined,
    /** In the way of the whole window */
    reading: () => page === 'rules',
    hush: () => { said = []; },
    /** What is bet on it, by both */
    pot: () => (!two && !solo && place().bet ? potOf(place().bet) : 0),
    step: (dt: number) => {
      talker.step(dt);
      if (page) return;
      if (said.length && (said[0].time += dt) > SAID) said.shift();
      if (state === 'over') sinceEnd += dt;
    },
    /** Whether a key was for this and not for the game */
    key: (key: string) => {
      const enter = key === ' ' || key === 'Enter', list = buttons(), plain = key.toLowerCase();
      if (!page && state === 'on') return false;
      const way = !page && state === 'none' ? { ArrowLeft: -1, ArrowRight: 1 }[key] : undefined;
      if (!page && state === 'none' && alone?.on() && key.startsWith('Arrow')) alone.key?.(key);
      else if (way) mark(marked + way);
      else if (enter && list.length) act(list[0].id);
      else if (plain === '2' && !page && state === 'none' && !alone?.on()) act('two');
      else if (plain === 'b' && !page && list.length) act('shop');
      else if ((key === 'Escape' || key === 'Backspace') && page) page = undefined;
      return true;
    },
    /** And whether a press was */
    pointer: (kind: 'down' | 'move' | 'up', x: number, y: number) => {
      if (kind === 'down') {
        pressed = buttons().find(b => within(b, x, y, 1))?.id;
        if (pressed || page || state !== 'on') {
          // Heard and read
          if (!pressed && said.length) said[0].time = SAID;
          if (!pressed && !page && state === 'none') {
            const card = alone?.on() ? undefined : cards().find(c => within(c, x, y, 1)), flap = flaps().find(f => within(f, x, y));
            if (card) mark(card.i + 1);
            else if (flap) {
              tabs!.go(flap.i);
              play('click');
            } else if (alone?.on()) alone.press?.(x, y);
          }
          return true;
        }
        return false;
      }
      if (!pressed) return page !== undefined || state !== 'on';
      if (kind === 'up') {
        const id = pressed, button = buttons().find(b => b.id === id);
        pressed = undefined;
        if (button && within(button, x, y, 4)) act(id);
      }
      return true;
    },
    /** Over the game */
    draw: (pen: Pen) => {
      if (page === 'rules') {
        pen.rect(0, 0, width, height, 'mist');
        pen.middle('How to play', MIDDLE, 6, 'black', true);
        rules(pen);
      } else {
        if (state === 'none') drawFirst(pen);
        drawSaid(pen);
        if (state === 'over' && sinceEnd > 0.5) drawEnd(pen);
        if (page === 'leave') {
          const { who, bet: much, sunk: had } = going() ?? { who: foe().name, bet: 0, sunk: 0 };
          plate(pen, 66, 64);
          pen.middle('Leave that game?', MIDDLE, 74, 'black', true);
          pen.middle(much ? `The ${who} keeps your ${dollars(much)}.` : had ? `You still get ${dollars(had * each)} for it.` : 'It can\'t be gone back to.', MIDDLE, 87, 'slate');
        }
      }
      for (const b of buttons()) {
        if (b.ink && pressed !== b.id) {
          pen.box(b.x, b.y, b.w, b.h, b.ink);
          pen.middle(b.label, b.x + b.w / 2, b.y + 5, 'black');
        } else pen.button(b.label, b.x, b.y, b.w, b.h, pressed === b.id);
      }
    },
    /** What is the same in both programs */
    program: {
      fresh: () => sure(() => {}),
      levels: { at: () => at, reached: open, bestOn: levels.bestOn, best: levels.best, ...opponentLevels(game), start: sit },
      worlds: () => {
        const shop = shopping;
        shopping = false;
        return createHall({ shop, wide: width, high: height, purse, title, at: () => at, open, places: places.map((p, i) => ({ ...p, who: opponentAt(game, i + 1).name })), shelves, go: sit, bought: () => play('buy') });
      }
    } satisfies Partial<Program>
  };
};
export interface Icon { rows: readonly string[]; key: Record<string, Ink> }
