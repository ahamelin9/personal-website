// Dictionary: every word there is, a letter at a time, and what it means; and
// those played in Word Processor, as My words. Typing looks one up at once.
// What it knows is in words/library.ts.
import { LINE, textWidth, wrap } from './font';
import { TICK } from './levels';
import type { Ink, Pen } from './pen';
import type { Host, Program } from './program';
import type { Answer } from './words/answers';
import { answers, formsOf, KINDS, shelf } from './words/library';
import { bigText } from './words/letters';
import { THEME, THEMES } from './words/themes';

const WIDTH = 240, HEIGHT = 196;
/** A to Z, as on the edge of a real one */
const INDEX = { x: 4, y: 23, w: 232, h: 13 }, LETTERS = 'abcdefghijklmnopqrstuvwxyz';
const LIST = { x: 4, y: 39, w: 78, h: 153 }, PAGE = { x: 85, y: 39, w: 151, h: 153 };
/** The two buttons along the top */
const SWITCH = { x: 124, w: 60 }, SIDE = { x: 187, w: 49 };
/** How near a list's edge takes hold of its bar, with room for a finger */
const GRIP = 11;
/** A row of the list */
const ROW = 12, ROWS = Math.floor((LIST.h - 4) / ROW);
const LONGEST = 15;
/** Further than this and a finger is moving the list, not pressing a word */
const SLIP = 4;

type Line = { text: string; ink?: Ink; bold?: boolean; big?: boolean; tick?: boolean; gap?: number; bar?: number };

export const createDictionary = ({ disk, play, finger, open }: Host): Program => {
  const { words: kept } = disk;
  /** What is typed, and the word chosen from the list */
  let typed = '', chosen: string | undefined;
  /** Only the words played, or all that begin with a letter */
  let mineOnly = false, letter = 'a';
  let top = 0, down = 0;
  let hold: { from: 'list' | 'page' | 'bar' | 'index' | 'switch' | 'side'; y: number; was: number; moved: boolean } | undefined;
  let drawn = '';
  answers.get();
  shelf(letter).get();

  const mine = () => kept.played.map(p => p.word).sort();
  const answerOf = (word: string): Answer | undefined => answers.value?.find(a => a.word === word);
  const book = (word: string) => shelf(word[0]);
  const isKnown = (word: string) => !!book(word).value?.entries[word] || !!answerOf(word);
  let listed: { for: string; words: string[] } = { for: '', words: [] };
  /** The words to choose from: all with a letter, or that begin as what is typed does, or those played */
  const list = (): string[] => {
    if (mineOnly) return mine();
    const start = typed || letter, all = shelf(letter).value, wanted = `${start} ${!!all} ${!!answers.value}`;
    // Thousands, and asked for at every picture
    if (listed.for !== wanted) {
      const from = all?.words.filter(w => w.startsWith(start)) ?? [], has = new Set(from);
      // Ours that no dictionary has, such as "mixtape"
      const extra = all ? answers.value?.filter(a => a.word.startsWith(start) && !has.has(a.word)).map(a => a.word) ?? [] : [];
      listed = { for: wanted, words: extra.length ? [...from, ...extra].sort() : from };
    }
    return listed.words;
  };
  /** The word on the page: the one chosen, or the one typed, or what that is a form of */
  const word = () => chosen ?? (typed ? formsOf(typed).find(isKnown) : undefined);
  const look = (text: string) => {
    typed = text;
    chosen = undefined;
    top = down = 0;
    mineOnly = false;
    if (typed) letter = typed[0];
    shelf(letter).get();
  };
  const turnToMine = () => {
    typed = '';
    chosen = undefined;
    top = down = 0;
    mineOnly = true;
  };
  /** A letter's words, but nothing fetched while a finger slides over the others on its way */
  const turnToLetter = (x: number) => {
    const to = LETTERS[clamp(Math.floor(((x - INDEX.x) * 26) / INDEX.w), 25)];
    if (to === letter && !typed && !chosen && !mineOnly) return;
    if (to !== letter) play('tick');
    typed = '';
    chosen = undefined;
    top = down = 0;
    mineOnly = false;
    letter = to;
  };
  const choose = (w: string | undefined) => {
    if (!w) return;
    if (w !== chosen) play('page');
    chosen = w;
    down = 0;
    book(w).get();
  };

  const page = (): Line[] => {
    const w = word();
    if (w) {
      const lines: Line[] = [{ text: w, big: true }];
      if (!chosen && w !== typed) lines.push({ text: `"${typed}" comes from it`, ink: 'slate' });
      const ours = answerOf(w), played = kept.played.find(p => p.word === w);
      if (ours) lines.push({ text: `${ours.means[0].toUpperCase()}${ours.means.slice(1)}.`, gap: 3 });
      // Only for whoever has played it, or it would give away what is to come
      if (ours?.fact && played) lines.push({ text: 'Did you know?', ink: 'purple', bold: true, gap: 4 }, { text: ours.fact });
      if (ours && played) {
        const day = new Date(played.day * 864e5);
        lines.push({ text: `${THEME[ours.theme].name}. ${played.tries ? `You got it in ${played.tries}` : 'It got away'}, ${day.getUTCMonth() + 1}/${day.getUTCDate()}/${day.getUTCFullYear()}`, ink: 'blue', gap: 4 });
      }
      let kind = '', n = 0;
      for (const entry of book(w).value?.entries[w] ?? []) {
        const at = entry.indexOf('|'), its = entry.slice(0, at);
        if (its !== kind) {
          lines.push({ text: KINDS[its] ?? '', ink: 'purple', bold: true, gap: 5 });
          kind = its;
          n = 0;
        }
        lines.push({ text: `${++n}. ${entry.slice(at + 1)}`, gap: n > 1 ? 3 : 1 });
      }
      if (book(w).failed) lines.push({ text: 'The rest did not come. Type it again to retry.', ink: 'slate', gap: 5 });
      return lines;
    }
    if (typed) {
      const { value, failed } = book(typed);
      if (failed) return [{ text: 'That page did not come. Type it again to retry.', ink: 'slate' }];
      if (!value) return [{ text: 'Looking...', ink: 'slate' }];
      return [{ text: list().length ? 'Type more, or pick one from the list.' : 'Not in this dictionary. Check the spelling?', ink: 'slate' }];
    }
    if (!mineOnly) {
      const { value, failed } = shelf(letter), big = letter.toUpperCase();
      if (failed) return [{ text: big, big: true }, { text: 'That page did not come. Press its letter again to retry.', ink: 'slate' }];
      return [
        { text: 'Dictionary', big: true },
        { text: value ? `${list().length.toLocaleString('en-US')} words begin with ${big}. Pick one, or type any word at all.` : 'Turning to the page...', gap: 1 },
        { text: `${kept.played.length || 'No'} word${kept.played.length === 1 ? '' : 's'} of your own`, ink: 'purple', bold: true, gap: 8 },
        { text: 'Those you play in the game Word Processor. They have a tick here, and My words has them all.', gap: 1 }
      ];
    }
    const all = answers.value ?? [], seen = new Set(kept.played.map(p => p.word));
    return [
      { text: 'My words', big: true },
      { text: 'From the game Word Processor: every word you play goes in here. Press Play for another.', gap: 1 },
      { text: `${kept.played.length} of ${all.length || '...'} found`, ink: 'purple', bold: true, gap: 4 },
      ...THEMES.flatMap((id): Line[] => {
        const its = all.filter(a => a.theme === id), n = its.filter(a => seen.has(a.word)).length;
        return its.length ? [{ text: `${THEME[id].name}  ${n}/${its.length}`, gap: 4, bar: n / its.length }] : [];
      }),
      ...(kept.longest > 1 ? [{ text: `Best run: ${kept.longest} days`, ink: 'purple' as const, gap: 5 }] : [])
    ];
  };
  /** Each row of the page, and how far down it is */
  const laid = () => {
    const rows: (Line & { y: number })[] = [];
    let y = 5;
    for (const line of page()) {
      y += line.gap ?? 0;
      const pieces = line.big ? [{ text: line.text }] : wrap(line.text, PAGE.w - 16);
      for (const { text } of pieces) {
        rows.push({ ...line, text, y });
        y += line.big ? 19 : LINE;
      }
      if (line.bar !== undefined) y += 5;
    }
    return { rows, tall: y + 4 };
  };
  const furthest = () => ({ list: Math.max(0, list().length - ROWS), page: Math.max(0, laid().tall - PAGE.h) });
  const clamp = (n: number, most: number) => Math.min(most, Math.max(0, n));
  /** To where on its bar the list is held */
  const slideTo = (y: number) => { top = Math.round((clamp(y - LIST.y - 5, LIST.h - 10) / (LIST.h - 10)) * furthest().list); };
  /** With a word of theirs open, back to them all first */
  const switchLabel = () => (mineOnly && !chosen ? 'All words' : 'My words');

  /** The bar beside something longer than its box */
  const drawBar = (pen: Pen, { x, y, w, h }: typeof LIST, at: number, showing: number, whole: number) => {
    if (whole <= showing) return;
    const tall = Math.max(10, Math.round((h - 2) * showing / whole));
    pen.rect(x + w - 5, y + 1, 4, h - 2, 'mist');
    pen.box(x + w - 5, y + 1 + Math.round((h - 2 - tall) * at / (whole - showing)), 4, tall, 'silver');
  };

  return {
    width: WIDTH,
    height: HEIGHT,
    repeats: true,
    types: true,
    loud: true,
    turnTo: part => { if (part === 'mine') turnToMine(); },
    keys: () => (finger ? '.'.repeat(26) : undefined),
    key: name => {
      const letter = name.toLowerCase(), words = list(), at = chosen ? words.indexOf(chosen) : -1;
      if (/^[a-z]$/.test(letter)) {
        if (typed.length >= LONGEST) return;
        look(typed + letter);
        play('tap');
      } else if (name === 'Backspace') {
        if (typed) play('rub');
        look(typed.slice(0, -1));
      } else if (name === 'Enter') choose(word() ?? words[0]);
      else if (name === 'ArrowDown' || name === 'ArrowUp') {
        const to = clamp(at + (name === 'ArrowDown' ? 1 : -1), words.length - 1);
        choose(words[to]);
        top = clamp(clamp(top, to), furthest().list);
        if (to >= top + ROWS) top = to - ROWS + 1;
      } else if (name === 'PageDown' || name === 'PageUp') down = clamp(down + (name === 'PageDown' ? 100 : -100), furthest().page);
    },
    pointer: (kind, x, y) => {
      if (kind === 'down') {
        const from = y < INDEX.y - 1 ? (x >= SIDE.x - 1 ? 'side' : x >= SWITCH.x ? 'switch' : undefined)
          : y < LIST.y - 1 ? 'index' : x >= PAGE.x ? 'page' : x > LIST.x + LIST.w - GRIP && furthest().list ? 'bar' : 'list';
        hold = from && { from, y, was: from === 'list' ? top * ROW : down, moved: false };
        if (from === 'index') turnToLetter(x);
        if (from === 'bar') slideTo(y);
        return;
      }
      if (!hold) return;
      const by = hold.y - y;
      if (kind === 'move') {
        if (hold.from === 'index') turnToLetter(x);
        if (hold.from === 'bar') slideTo(y);
        if (Math.abs(by) > SLIP) hold.moved = true;
        if (hold.moved && hold.from === 'list') top = clamp(Math.round((hold.was + by) / ROW), furthest().list);
        if (hold.moved && hold.from === 'page') down = clamp(hold.was + by, furthest().page);
        return;
      }
      if (hold.from === 'index') shelf(letter).get();
      if (hold.from === 'switch' && y < INDEX.y && x >= SWITCH.x && x < SIDE.x) {
        if (mineOnly && !chosen) look('');
        else turnToMine();
        play('click');
      }
      if (hold.from === 'side' && y < INDEX.y && x >= SIDE.x - 1) {
        if (typed) {
          look('');
          play('click');
        } else open?.('words');
      }
      if (hold.from === 'list' && !hold.moved && y >= LIST.y + 2) choose(list()[top + Math.floor((y - LIST.y - 2) / ROW)]);
      hold = undefined;
    },
    step: () => {
      // Drawn again as each thing it waits for comes, or doesn't
      const on = shelf((word() ?? letter)[0]);
      const state = `${!!answers.value}${answers.failed}${!!on.value}${on.failed}`;
      if (state !== drawn) {
        drawn = state;
        return 'changed';
      }
      return answers.busy || on.busy ? 'busy' : 'rest';
    },
    draw: pen => {
      pen.rect(0, 0, WIDTH, HEIGHT, 'mist');
      pen.box(4, 4, 117, 16, 'white', true);
      pen.text(typed || 'Look up a word', 9, 8, typed ? 'black' : 'silver');
      if (typed) pen.rect(10 + textWidth(typed), 7, 1, 10, 'blue');
      // With nothing to clear, it goes to the game these words come from
      pen.button(typed ? 'Clear' : 'Play', SIDE.x, 4, SIDE.w, 16, hold?.from === 'side');
      pen.button(switchLabel(), SWITCH.x, 4, SWITCH.w, 16, hold?.from === 'switch');
      pen.box(INDEX.x, INDEX.y, INDEX.w, INDEX.h, 'white', true);
      const place = (i: number) => INDEX.x + Math.round((i * INDEX.w) / 26);
      [...LETTERS].forEach((l, i) => {
        const on = l === letter && !mineOnly;
        if (on) pen.rect(place(i), INDEX.y + 1, place(i + 1) - place(i), INDEX.h - 2, 'purple');
        pen.middle(l.toUpperCase(), (place(i) + place(i + 1)) / 2, INDEX.y + 3, on ? 'white' : 'slate');
      });
      for (const { x, y, w, h } of [LIST, PAGE]) pen.box(x, y, w, h, 'white', true);
      const words = list(), on = word(), got = new Map(kept.played.map(p => [p.word, p.tries]));
      pen.within(LIST.x + 1, LIST.y + 1, LIST.w - 2, LIST.h - 2, inner => {
        words.slice(top, top + ROWS).forEach((w, i) => {
          const y = 1 + i * ROW, marked = w === on;
          if (marked) inner.rect(0, y, LIST.w - 2, ROW, 'purple');
          inner.text(w, 11, y + 2, marked ? 'white' : 'black');
          if (got.has(w)) inner.sprite(TICK, 2, y + 3, { x: marked ? 'white' : got.get(w) ? 'green' : 'silver' });
        });
        if (!words.length && mineOnly) inner.text('None yet', 8, 4, 'silver');
      });
      drawBar(pen, LIST, top, ROWS, words.length);
      const { rows, tall } = laid();
      pen.within(PAGE.x + 1, PAGE.y + 1, PAGE.w - 2, PAGE.h - 2, inner => {
        for (const { text, y, ink = 'black', bold, big, bar } of rows) {
          if (big) bigText(inner, text, 6, y - down, ink);
          else inner.text(text, 6, y - down, ink, bold);
          if (bar !== undefined) {
            inner.rect(6, y - down + 10, PAGE.w - 18, 4, 'silver');
            inner.rect(6, y - down + 10, Math.round((PAGE.w - 18) * bar), 4, 'blue');
          }
        }
      });
      drawBar(pen, PAGE, down, PAGE.h, tall);
    }
  };
};
