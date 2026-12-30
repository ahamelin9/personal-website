// Word Processor: guess the word in six. One a day, the same for everyone, or
// as many as you like, by theme and length; and every one ends with what it means.
// The rules are in words/rules.ts and what each theme looks like in words/themes.ts.
import { CAPITAL, LINE, textWidth, wrap } from './font';
import type { Ink, Pen } from './pen';
import type { Host, Program } from './program';
import { disc } from './shapes';
import type { Answer } from './words/answers';
import { answers, guesses, LENGTHS } from './words/library';
import { BIG, bigMiddle, bigText } from './words/letters';
import { dayOf, markGuess, markLetters, nextWord, record, streakOn, TRIES, wordOfDay, wordsOf, type Mark } from './words/rules';
import { MYSTERY, THEME, THEMES, type Theme } from './words/themes';

const WIDTH = 240, HEIGHT = 196, BAR = 20;
/** Seconds: from one tile's turning over to the next, and for one to turn; then the last look at the board */
const EACH = 0.17, TURNS = 0.26, STAYS = { won: 1.3, lost: 1 };
/** How long it says something for, and shakes its head */
const SAYS = 1.6, SHAKES = 0.35;
/** The picture behind moves this many times a second */
const BEATS = 3;
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const PRAISE = ['In one! How?', 'In two! Brilliant', 'In three! Lovely', 'Got it in four', 'Got it in five', 'Phew, got it in six'];

interface Button { name: string; x: number; y: number; w: number; h: number; label: string; on?: boolean; act: () => void }
interface Round { answer: Answer; guesses: string[]; /** Today's word, and which day that is */ day?: number }

/** On Today's word once it is got; a silver one if it got away */
const STAR = ['.....k.....', '....kyk....', '....kyk....', 'kkkkyyykkkk', 'kyyyyyyyyyk', '.kyyyyyyyk.', '..kyyyyyk..', '..kyyyyyk..', '.kyyykyyyk.', '.kykk.kkyk.', '.kk.....kk.'];

const plural = (n: number, thing: string) => `${n} ${thing}${n === 1 ? '' : 's'}`;

/** A box with its corners off */
const rounded = (pen: Pen, x: number, y: number, w: number, h: number, ink: Ink) => {
  pen.rect(x + 3, y, w - 6, h, ink);
  if (h > 2) pen.rect(x + 1, y + 1, w - 2, h - 2, ink);
  if (h > 6) pen.rect(x, y + 3, w, h - 6, ink);
};
/** One place for a letter. The marks differ in shape as well as colour, for whoever can't tell the colours apart */
const drawTile = (pen: Pen, x: number, y: number, size: number, letter: string, look: Theme, mark?: Mark, tall = 1) => {
  const h = Math.max(1, Math.round(size * tall)), top = y + Math.round((size - h) / 2);
  if (!mark) {
    pen.rect(x, top, size, h, look.tile);
    pen.frame(x, top, size, h, letter ? (look.tile === 'black' ? 'white' : 'black') : look.edge);
  } else if (mark === 'near') {
    rounded(pen, x - 1, top - 1, size + 2, h + 2, 'black');
    rounded(pen, x, top, size, h, 'orange');
  } else {
    pen.rect(x - 1, top - 1, size + 2, h + 2, 'black');
    if (mark === 'right') pen.box(x, top, size, h, 'blue');
    else pen.box(x, top, size, h, 'slate', true);
  }
  if (letter && tall > 0.6) bigMiddle(pen, letter.toUpperCase(), x + size / 2 + 1, y + Math.round((size - BIG) / 2), mark ? (mark === 'near' ? 'black' : mark === 'no' ? 'silver' : 'white') : look.tile === 'black' ? 'white' : 'black');
};

export const createWordProcessor = ({ disk, play, finger, open }: Host, now: () => Date = () => new Date(), chance: () => number = Math.random): Program => {
  const kept = disk.words;
  let screen: 'home' | 'play' | 'end' = 'home', round: Round | undefined, typed = '';
  let time = 0, beat = 0, ready = false;
  /** The last guess is being turned over, for this long so far; after it, the last look */
  let turning: number | undefined, staying: number | undefined;
  let said = '', saidAt = -SAYS, shaken = false;
  let down: { name: string; inside: boolean } | undefined;
  answers.get();

  const all = () => answers.value ?? [];
  const today = () => dayOf(now());
  const daily = () => wordOfDay(all(), today());
  /** Today's word, if it is begun or done */
  const begun = () => (kept.today?.day === today() ? kept.today : undefined);
  const isOver = (word: string, list: readonly string[]) => list.includes(word) || list.length >= TRIES;
  const say = (text: string, shake = false) => {
    said = text;
    saidAt = time;
    shaken = shake;
  };
  const enter = (next: Round) => {
    round = next;
    typed = said = '';
    turning = staying = undefined;
    guesses(next.answer.word.length as (typeof LENGTHS)[number]).get();
    screen = isOver(next.answer.word, next.guesses) ? 'end' : 'play';
    // The end of a line, on a typewriter
    if (screen === 'play') play('bell');
  };
  const playToday = () => {
    if (!all().length) return;
    const day = today();
    if (kept.today?.day !== day) kept.today = { day, guesses: [] };
    enter({ answer: daily(), guesses: kept.today.guesses, day });
  };
  const playFree = () => {
    if (!all().length) return;
    const left = kept.free && all().find(a => a.word === kept.free!.word);
    // The one left part way, if it is still what is asked for
    if (left && wordsOf([left], kept.theme, kept.length).length) {
      enter({ answer: left, guesses: kept.free!.guesses });
      return;
    }
    const answer = nextWord(all(), kept, today(), chance);
    kept.free = { word: answer.word, guesses: [] };
    enter({ answer, guesses: kept.free.guesses });
  };
  const goHome = () => {
    screen = 'home';
    play('click');
  };

  const guess = () => {
    if (!round || turning !== undefined || staying !== undefined) return;
    const { answer: { word } } = round, book = guesses(word.length as (typeof LENGTHS)[number]);
    if (typed.length < word.length) {
      say('Not enough letters', true);
      play('nope');
      return;
    }
    if (book.busy) {
      say('One moment...');
      return;
    }
    // Any word will do if the list of them never came
    if (book.value && !book.value.has(typed) && !all().some(a => a.word === typed)) {
      say('Not a word I know', true);
      play('nope');
      book.get();
      return;
    }
    if (round.guesses.includes(typed)) {
      say('You tried that one', true);
      play('nope');
      return;
    }
    round.guesses.push(typed);
    typed = '';
    turning = 0;
    // Kept at once, so closing the window in the middle loses nothing
    if (isOver(word, round.guesses)) {
      const got = round.guesses.includes(word) ? round.guesses.length : 0;
      record(kept, word, got, round.day ?? today(), round.day !== undefined);
      if (round.day === undefined) kept.free = undefined;
    }
  };
  const key = (name: string) => {
    const letter = name.toLowerCase();
    if (screen !== 'play') {
      if (name !== 'Enter' && name !== ' ') return;
      const main = buttons().find(b => b.name === (screen === 'end' ? 'next' : begun() && isOver(daily().word, begun()!.guesses) ? 'free' : 'today'));
      main?.act();
      return;
    }
    if (!round || turning !== undefined || staying !== undefined) return;
    if (name === 'Enter') guess();
    else if (name === 'Backspace') {
      if (typed) play('tap');
      typed = typed.slice(0, -1);
    } else if (/^[a-z]$/.test(letter) && typed.length < round.answer.word.length) {
      typed += letter;
      play('tap');
    }
  };

  /** Everything that can be pressed on the screen showing */
  const buttons = (): Button[] => {
    if (!all().length) return answers.failed ? [{ name: 'again', x: 80, y: 110, w: 80, h: 18, label: 'Try again', act: () => answers.get() }] : [];
    const back: Button = { name: 'back', x: 4, y: 3, w: 34, h: 14, label: 'Back', act: goHome };
    if (screen === 'home') {
      const day = begun(), over = !!day && isOver(daily().word, day.guesses);
      return [
        { name: 'today', x: 174, y: 40, w: 46, h: 20, label: over ? 'See it' : day?.guesses.length ? 'Go on' : 'Play', act: playToday },
        ...(['any', ...THEMES] as const).map((id, i): Button => {
          const w = i < 4 ? 51 : 68;
          return { name: id, x: 18 + (i % 4) * w, y: i < 4 ? 91 : 106, w: w - 1, h: 14, label: id === 'any' ? 'Any' : THEME[id].name, on: kept.theme === id, act: () => { kept.theme = id; play('click'); } };
        }),
        ...([0, ...LENGTHS] as const).map((n, i): Button => ({ name: `letters ${n}`, x: 58 + i * 23, y: 124, w: 22, h: 16, label: n ? `${n}` : 'Any', on: kept.length === n, act: () => { kept.length = n; play('click'); } })),
        { name: 'free', x: 178, y: 122, w: 42, h: 20, label: 'Play', act: playFree }
      ];
    }
    if (screen === 'end') return [back,
      { name: 'next', x: 10, y: 174, w: 72, h: 18, label: round?.day === undefined ? 'Next word' : 'Free play', act: playFree },
      // Where every word played is kept, with this one
      { name: 'dictionary', x: 84, y: 174, w: 72, h: 18, label: 'My words', act: () => open?.('dictionary', 'mine') },
      { name: 'home', x: 158, y: 174, w: 72, h: 18, label: 'Home', act: goHome }];
    if (finger) return [back];
    return [back, ...ROWS.flatMap((row, j): Button[] => [
      ...[...row].map((letter, i): Button => ({ name: letter, x: 20 + j * 10 + (j === 2 ? 10 : 0) + i * 20, y: 146 + j * 16, w: 19, h: 15, label: letter.toUpperCase(), act: () => key(letter) })),
      ...(j === 2 ? [
        { name: 'Enter', x: 10, y: 178, w: 38, h: 15, label: 'Enter', act: () => key('Enter') },
        { name: 'Backspace', x: 190, y: 178, w: 38, h: 15, label: 'Delete', act: () => key('Backspace') }
      ] : [])
    ])];
  };

  /** The guesses whose marks have been shown */
  const shown = () => (round ? (turning === undefined ? round.guesses : round.guesses.slice(0, -1)) : []);

  const drawBoard = (pen: Pen, { answer: { word }, guesses: list }: Round, look: Theme) => {
    const size = finger ? 25 : 18, step = size + (finger ? 3 : 2), left = Math.round((WIDTH - (word.length * step - (step - size))) / 2), top = finger ? 26 : 24;
    const shaking = shaken && time - saidAt < SHAKES ? Math.round(Math.sin((time - saidAt) * 45) * 3) : 0;
    for (let row = 0; row < TRIES; row++) {
      const guessed = list[row], letters = guessed ?? (row === list.length ? typed : ''), marks = guessed ? markGuess(word, guessed) : undefined;
      for (let i = 0; i < word.length; i++) {
        const turn = turning !== undefined && row === list.length - 1 ? (turning - i * EACH) / TURNS : 1;
        // On edge half way, and marked from there on
        const tall = turn > 0 && turn < 1 ? Math.max(0.08, Math.abs(Math.cos(turn * Math.PI))) : 1;
        const hop = staying !== undefined && guessed === word ? Math.max(0, Math.sin((staying - i * 0.08) * 7)) * (staying - i * 0.08 < 0.45 ? 4 : 0) : 0;
        drawTile(pen, left + i * step + (row === list.length ? shaking : 0), top + row * step - Math.round(hop), size, letters[i] ?? '', look, turn >= 0.5 ? marks?.[i] : undefined, tall);
      }
    }
  };
  const drawKeys = (pen: Pen, { answer: { word } }: Round) => {
    const known = markLetters(word, shown());
    for (const { name, x, y, w, h, label } of buttons()) {
      if (name === 'back') continue;
      const mark = known.get(name), on = down?.name === name && down.inside;
      if (mark) {
        pen.box(x, y, w, h, mark === 'right' ? 'blue' : mark === 'near' ? 'orange' : 'slate', on || mark === 'no');
        pen.middle(label, x + w / 2, y + 4, mark === 'right' ? 'white' : mark === 'near' ? 'black' : 'silver', true);
      } else pen.button(label, x, y, w, h, on);
    }
  };
  const drawEnd = (pen: Pen, { answer: { word, means, fact }, guesses: list, day }: Round) => {
    const got = list.includes(word);
    pen.box(10, 25, 220, 145, 'white');
    pen.frame(9, 24, 222, 147, 'black');
    pen.text(got ? PRAISE[list.length - 1] : 'Not this time. It was', 18, 32, got ? 'blue' : 'slate', true);
    bigText(pen, word.toUpperCase(), 18, 45, 'black');
    // How it went, small
    list.forEach((g, row) => markGuess(word, g).forEach((mark, i) => {
      const x = 222 - (word.length - i) * 7, y = 31 + row * 6;
      if (mark === 'near') disc(pen, x + 3, y + 2.5, 2.5, 'orange');
      else pen.rect(x, y, 6, 5, mark === 'right' ? 'blue' : 'silver');
    }));
    let y = 71;
    const write = (text: string, ink: Ink) => wrap(text, 204).forEach(line => {
      pen.text(line.text, 18, y, ink);
      y += LINE;
    });
    write(`${means[0].toUpperCase()}${means.slice(1)}.`, 'black');
    y += 6;
    if (fact) {
      pen.text('Did you know?', 18, y, 'purple', true);
      y += LINE + 1;
      write(fact, 'black');
    }
    const streak = day === undefined ? 0 : streakOn(kept, day);
    if (streak > 1) pen.text(`${plural(streak, 'day')} in a row!`, 18, 157, 'blue', true);
    else if (day !== undefined) pen.text('A new word tomorrow.', 18, 157, 'slate');
  };
  const drawHome = (pen: Pen) => {
    const theme = kept.theme === 'any' ? 'dialup' : kept.theme;
    bigMiddle(pen, 'Word Processor', WIDTH / 2 + 1, 6, THEME[theme].tile === 'black' ? 'black' : 'slate');
    bigMiddle(pen, 'Word Processor', WIDTH / 2, 5, THEME[theme].ink);
    const day = begun(), { word } = daily(), streak = streakOn(kept, today()), over = !!day && isOver(word, day.guesses);
    pen.box(12, 32, 216, 36, 'mist');
    pen.frame(11, 31, 218, 38, 'black');
    pen.text("Today's word", 18, 38, 'black', true);
    if (streak > 1) pen.text(`${plural(streak, 'day')} in a row`, 100, 38, 'purple');
    // Nothing of what sort of word it is, or how long
    if (over) pen.sprite(STAR, 18, 51, { k: 'black', y: day.guesses.includes(word) ? 'yellow' : 'silver' });
    const left = TRIES - (day?.guesses.length ?? 0);
    pen.text(over ? `${day.guesses.includes(word) ? 'Solved!' : 'Done.'} A new one tomorrow` : left < TRIES ? `${left} ${left === 1 ? 'guess' : 'guesses'} left` : 'What could it be?', over ? 33 : 18, 53, 'slate');
    pen.box(12, 75, 216, 72, 'mist');
    pen.frame(11, 74, 218, 74, 'black');
    pen.text('Free play', 18, 80, 'black', true);
    const asked = wordsOf(all(), kept.theme, kept.length), seen = new Set(kept.played.map(p => p.word));
    const count = `${asked.filter(a => seen.has(a.word)).length} of ${asked.length} played`;
    pen.text(count, 220 - textWidth(count), 80, 'slate');
    pen.text('Letters', 18, 129, 'black');
    pen.box(12, 154, 216, 36, 'mist');
    pen.frame(11, 153, 218, 38, 'black');
    ([['right', 'in place'], ['near', 'elsewhere'], ['no', 'not in it']] as const).forEach(([mark, text], i) => {
      const x = 20 + i * 71;
      drawTile(pen, x, 163, 18, 'aeo'[i], THEME.garden, mark);
      pen.text(text, x + 23, 169, 'black');
    });
  };

  return {
    width: WIDTH,
    height: HEIGHT,
    loud: true,
    types: true,
    fresh: goHome,
    keys: () => {
      if (!finger || screen !== 'play' || !round) return undefined;
      const known = markLetters(round.answer.word, shown());
      return Array.from({ length: 26 }, (_, i) => ({ right: 'r', near: 'n', no: 'x', none: '.' })[known.get(String.fromCharCode(97 + i)) ?? 'none']).join('');
    },
    key,
    pointer: (kind, x, y) => {
      const at = buttons().find(b => x >= b.x - 1 && y >= b.y - 1 && x < b.x + b.w + 1 && y < b.y + b.h + 1);
      if (kind === 'down') down = at && { name: at.name, inside: true };
      else if (down) {
        down.inside = at?.name === down.name;
        if (kind === 'up') {
          const press = down.inside ? at : undefined;
          down = undefined;
          press?.act();
        }
      }
    },
    step: dt => {
      time += dt;
      let changed = false;
      if (!ready && (answers.value || answers.failed)) changed = ready = true;
      if (answers.busy) ready = false;
      if (Math.floor(time * BEATS) !== beat) {
        beat = Math.floor(time * BEATS);
        changed = true;
      }
      if (said && time - saidAt < SHAKES) changed = true;
      if (said && time - saidAt > SAYS) {
        said = '';
        changed = true;
      }
      if (round && turning !== undefined) {
        const { answer: { word }, guesses: list } = round, last = list[list.length - 1], marks = markGuess(word, last), before = turning;
        turning += dt;
        changed = true;
        marks.forEach((mark, i) => {
          const half = i * EACH + TURNS / 2;
          if (before < half && turning! >= half) play(mark === 'right' ? 'inplace' : mark === 'near' ? 'elsewhere' : 'absent');
        });
        if (turning >= (word.length - 1) * EACH + TURNS) {
          turning = undefined;
          if (isOver(word, list)) {
            staying = 0;
            play(last === word ? 'solved' : 'over');
          }
        }
      } else if (round && staying !== undefined) {
        staying += dt;
        changed = true;
        if (staying > (round.guesses.includes(round.answer.word) ? STAYS.won : STAYS.lost)) {
          staying = undefined;
          // Unless they have gone back meanwhile
          if (screen === 'play') screen = 'end';
        }
      }
      return changed ? 'changed' : 'busy';
    },
    draw: pen => {
      const look = screen === 'home' || !round ? THEME[kept.theme === 'any' ? 'dialup' : kept.theme] : round.day !== undefined && screen === 'play' ? MYSTERY : THEME[round.answer.theme];
      look.back(pen, WIDTH, HEIGHT, beat);
      const list = buttons();
      if (!all().length) {
        pen.box(40, 74, 160, 62, 'mist');
        pen.frame(39, 73, 162, 64, 'black');
        pen.middle(answers.failed ? "The words didn't come" : 'Fetching the words...', WIDTH / 2, 88, 'black', true);
      } else if (screen === 'home') drawHome(pen);
      else if (round) {
        pen.rect(0, 0, WIDTH, BAR - 1, 'mist');
        pen.rect(0, BAR - 1, WIDTH, 1, 'black');
        const what = round.day === undefined ? 'Free play' : "Today's word";
        if (said) pen.middle(said, WIDTH / 2 + 10, Math.floor((BAR - CAPITAL) / 2), 'red', true);
        else {
          pen.text(look.name, 46, 6, 'black', true);
          pen.text(what, WIDTH - 6 - textWidth(what), 6, 'slate');
        }
        if (screen === 'end') drawEnd(pen, round);
        else {
          drawBoard(pen, round, look);
          if (!finger) drawKeys(pen, round);
        }
      }
      for (const { name, x, y, w, h, label, on } of list) {
        if (screen === 'play' && all().length && name !== 'back') continue;
        const pressed = down?.name === name && down.inside;
        if (on) {
          pen.box(x, y, w, h, 'purple', true);
          pen.middle(label, x + w / 2, y + Math.floor((h - CAPITAL) / 2), 'white');
        } else pen.button(label, x, y, w, h, pressed);
      }
    }
  };
};
