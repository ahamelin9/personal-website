import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { textWidth, wrap } from './font';
import type { Pen } from './pen';
import { createDisk, type Host } from './program';
import { keepBest, packDisk, unpackDisk } from './save';
import { createDictionary } from './dictionary';
import { createWordProcessor } from './wordprocessor';
import { ANSWERS, readWords } from './words/answers';
import { answers, cutUp, formsOf, LENGTHS } from './words/library';
import { dayOf, markGuess, markLetters, nextWord, record, streakOn, wordOfDay, wordsOf } from './words/rules';
import { THEME, THEMES } from './words/themes';

const shelves = (name: string) => readFileSync(`public/dictionary/${name}`, 'utf8');
const day = (text: string) => Date.parse(text) / 864e5;
const NOW = new Date(2027, 2, 10, 9), TODAY = dayOf(NOW);

beforeEach(() => {
  vi.stubGlobal('fetch', async (url: string) => {
    const text = shelves(url.replace('/dictionary/', ''));
    return { ok: true, text: async () => text, json: async () => JSON.parse(text) };
  });
});
afterEach(() => vi.unstubAllGlobals());

const host = (disk = createDisk(), finger = false) => {
  const heard: string[] = [];
  const made: Host = { disk, held: new Set(), play: sound => { heard.push(sound); }, finger, pick: () => {} };
  return { made, heard, disk };
};
/** What is written on it, and that none of it runs off the edge */
const written = (draw: (pen: Pen) => void, w: number, h: number) => {
  const said: string[] = [], over: string[] = [];
  const nothing = () => {};
  const penAt = (width: number, height: number, clipped: boolean): Pen => {
    const text = (t: string, x: number, y: number, bold = false) => {
      said.push(t);
      if (x < 0 || x + textWidth(t, bold) > width || (!clipped && (y < 0 || y + 7 > height))) over.push(t);
    };
    const pen: Pen = {
      rect: nothing, frame: nothing, box: nothing, sprite: nothing, picture: nothing,
      text: (t, x, y, _ink, bold) => text(t, x, y, bold),
      middle: (t, x, y, _ink, bold) => text(t, Math.round(x - textWidth(t, bold) / 2), y, bold),
      button: (t, x, y, bw) => {
        text(t, x + Math.round((bw - textWidth(t)) / 2), y);
        if (textWidth(t) > bw - 2) over.push(`button ${t}`);
      },
      within: (_x, _y, iw, ih, inner) => inner(penAt(iw, ih, true))
    };
    return pen;
  };
  draw(penAt(w, h, false));
  return { said: said.join(' | '), over };
};
const settle = async () => { for (let i = 0; i < 20; i++) await new Promise(done => { setTimeout(done, 1); }); };

describe('the words', () => {
  it('has each only once, spelled in 4 to 7 letters, with a meaning that fits and does not give it away', () => {
    expect(new Set(ANSWERS.map(a => a.word)).size).toBe(ANSWERS.length);
    for (const { word, means, fact } of ANSWERS) {
      expect(word).toMatch(/^[a-z]{4,7}$/);
      expect(means.toLowerCase().split(/[^a-z]+/), word).not.toContain(word);
      const lines = wrap(means, 204).length + (fact ? wrap(fact, 204).length + 1.5 : 0);
      expect(lines, word).toBeLessThan(7.5);
      expect(`${means}${fact ?? ''}`, word).toMatch(/^[ -~]+$/);
    }
  });
  it('has enough of every length in every theme for a month of them', () => {
    for (const theme of THEMES) for (const n of LENGTHS) expect(wordsOf(ANSWERS, theme, n).length, `${theme} ${n}`).toBeGreaterThan(31);
  });
  it('takes each as a guess, or knows it as its own', () => {
    for (const n of LENGTHS) {
      const list = cutUp(shelves(`guesses-${n}.txt`).trim(), n);
      expect(list.size).toBeGreaterThan(5000);
      expect(ANSWERS.filter(a => a.word.length === n && !list.has(a.word)).length).toBeLessThan(10);
    }
  });
  it('is as it was when the days began: words added since go under the date they were added (words/answers.ts)', () => {
    const first = ANSWERS.filter(a => !a.since).map(a => `${a.theme} ${a.word}`).sort().join();
    let n = 0;
    for (const letter of first) n = (Math.imul(n, 31) + letter.charCodeAt(0)) >>> 0;
    expect(n, 'A word was added or taken away without a date line, which would move every day\'s word').toBe(3276548873);
  });
});

describe('the word of the day', () => {
  const days = (from: number, many: number, list = ANSWERS) => Array.from({ length: many }, (_, i) => wordOfDay(list, from + i));
  it('has one for each day of the next hundred years, and none again within a year and a half', () => {
    const last = new Map<string, number>();
    let nearest = Infinity;
    days(day('2026-12-30'), 36525).forEach(({ word }, i) => {
      if (last.has(word)) nearest = Math.min(nearest, i - last.get(word)!);
      last.set(word, i);
    });
    expect(nearest).toBeGreaterThan(550);
    // And every word has its day
    expect(last.size).toBe(ANSWERS.length);
  });
  it('is spooky in October and for Christmas in December, and neither in any other month', () => {
    for (const { date, theme } of days(day('2027-01-01'), 800).map((a, i) => ({ date: new Date((day('2027-01-01') + i) * 864e5), theme: a.theme }))) {
      const month = date.getUTCMonth();
      expect(theme === 'spooky', date.toISOString()).toBe(month === 9);
      expect(theme === 'christmas', date.toISOString()).toBe(month === 11);
    }
  });
  it('stays the same when words are added later, which take their turn in the next round, with none again too soon', () => {
    const more = [...ANSWERS, ...readWords('garden', '# 2028-06-01\nabcd|one\nefgh|two\nijkl|three'), ...readWords('christmas', '# 2029-02-01\nmnop|four')];
    const before = days(day('2026-12-30'), 520), after = days(day('2026-12-30'), 520, more);
    expect(after.map(a => a.word)).toEqual(before.map(a => a.word));
    const last = new Map<string, number>();
    days(day('2026-12-30'), 365 * 12, more).forEach(({ word }, i) => {
      if (last.has(word)) expect(i - last.get(word)!, word).toBeGreaterThan(550);
      last.set(word, i);
    });
    for (const word of ['abcd', 'efgh', 'ijkl', 'mnop']) expect(last.has(word), word).toBe(true);
  });
  it('changes at midnight where the visitor is, and still gives one on a clock that is far out', () => {
    expect(dayOf(new Date(2027, 4, 2, 0, 1)) - dayOf(new Date(2027, 4, 1, 23, 59))).toBe(1);
    for (const far of ['1970-01-01', '2000-10-09', '2020-12-05', '2400-02-29']) expect(wordOfDay(ANSWERS, day(far)).word).toMatch(/^[a-z]+$/);
  });
  it('counts days in a row, starts again after a miss, and is not put out by flying west', () => {
    const kept = createDisk().words;
    for (const d of [100, 101, 102]) record(kept, 'fern', 3, d, true);
    expect([streakOn(kept, 102), streakOn(kept, 103), streakOn(kept, 104)]).toEqual([3, 3, 0]);
    record(kept, 'moss', 4, 101, true);
    expect(kept.streak).toBe(3);
    record(kept, 'moss', 0, 103, true);
    expect([kept.streak, kept.longest]).toEqual([0, 3]);
  });
});

describe('marking a guess', () => {
  it('marks a letter twice only if the word has two', () => {
    expect(markGuess('maple', 'apple')).toEqual(['near', 'near', 'right', 'right', 'right'].map((m, i) => (i === 1 ? 'no' : m)));
    expect(markGuess('robot', 'ooooo')).toEqual(['no', 'right', 'no', 'right', 'no']);
    expect(markGuess('snail', 'lasso')).toEqual(['near', 'near', 'near', 'no', 'no']);
  });
  it('remembers the best of each letter', () => {
    const known = markLetters('maple', ['apple', 'lemon']);
    expect([known.get('p'), known.get('m'), known.get('l'), known.get('n')]).toEqual(['right', 'near', 'right', 'no']);
  });
});

describe('Free Play', () => {
  it('gives no word twice until all have been had, nor one that is the day\'s within a month', () => {
    const kept = { ...createDisk().words, theme: 'christmas' as const, length: 7 as const };
    const many = wordsOf(ANSWERS, 'christmas', 7).length, had: string[] = [];
    for (let i = 0; i < many; i++) {
      const { word } = nextWord(ANSWERS, kept, TODAY);
      had.push(word);
      record(kept, word, 3, TODAY, false);
    }
    expect(new Set(had).size).toBe(many);
    // Then the one from longest ago
    expect(nextWord(ANSWERS, kept, TODAY).word).toBe(had[0]);
    const any = createDisk().words, near = new Set(Array.from({ length: 63 }, (_, i) => wordOfDay(ANSWERS, TODAY - 31 + i).word));
    for (let i = 0; i < 300; i++) expect(near.has(nextWord(ANSWERS, any, TODAY).word)).toBe(false);
  });
});

describe('Word Processor', () => {
  const open = async (disk = createDisk(), finger = false) => {
    answers.get();
    await settle();
    const h = host(disk, finger), game = createWordProcessor(h.made, () => NOW, () => 0);
    game.step!(0.01);
    const see = () => written(game.draw, game.width, game.height);
    const type = async (word: string) => {
      for (const letter of [...word, 'Enter']) game.key!(letter);
      await settle();
    };
    const wait = (seconds: number) => { for (let i = 0; i < seconds * 30; i++) game.step!(1 / 30); };
    return { ...h, game, see, type, wait };
  };
  it('plays the day\'s word, says what it means whether got or not, and is done until tomorrow', async () => {
    const { word, means, theme } = wordOfDay(ANSWERS, TODAY), t = await open();
    // A surprise until the end: neither how long it is, nor what it is about
    expect(t.see().said).toContain('What could it be?');
    expect(t.see().said).not.toContain('letters');
    t.game.key!('Enter');
    await settle();
    expect(t.see().said).toContain('Mystery');
    expect(t.see().said).not.toContain(THEME[theme].name);
    await t.type(word);
    t.wait(4);
    expect(t.heard).toContain('solved');
    expect(t.see().said).toContain(THEME[theme].name);
    expect(t.see().said).toContain('In one! How?');
    expect(t.see().said.replace(/ \| /g, ' ')).toContain(means.slice(1, 20));
    expect(t.disk.words).toMatchObject({ streak: 1, played: [{ word, tries: 1, day: TODAY }] });
    const again = await open(t.disk);
    expect(again.see().said).toContain('Solved! A new one tomorrow');
  });
  it('tells the word and its meaning after six wrong ones, and refuses what is no word, too short or tried before', async () => {
    const disk = createDisk();
    Object.assign(disk.words, { theme: 'garden', length: 5 });
    const t = await open(disk);
    t.game.pointer!('down', 198, 130, false);
    t.game.pointer!('up', 198, 130, false);
    await settle();
    const { word } = disk.words.free!;
    await t.type('zzzzz');
    expect(t.see().said).toContain('Not a word I know');
    for (let i = 0; i < 5; i++) t.game.key!('Backspace');
    await t.type('ab');
    expect(t.see().said).toContain('Not enough letters');
    t.game.key!('Backspace');
    t.game.key!('Backspace');
    const wrong = ['mound', 'fight', 'jumbo', 'waxed', 'vivid', 'chunk'].filter(w => w !== word);
    await t.type(wrong[0]);
    t.wait(2);
    await t.type(wrong[0]);
    expect(t.see().said).toContain('You tried that one');
    for (let i = 0; i < 5; i++) t.game.key!('Backspace');
    // Left part way, it is there next time
    const later = await open(unpackDisk(packDisk(disk)));
    later.game.pointer!('down', 198, 130, false);
    later.game.pointer!('up', 198, 130, false);
    expect(later.disk.words.free).toEqual({ word, guesses: [wrong[0]] });
    for (const w of wrong.slice(1)) {
      await t.type(w);
      t.wait(2);
    }
    t.wait(3);
    expect(t.see().said).toContain('Not this time. It was');
    expect(disk.words.played).toEqual([{ word, tries: 0, day: TODAY }]);
    expect(disk.words.streak).toBe(0);
  });
  it('gives a phone its letters only while there is a word to type, marked once they have turned over', async () => {
    const t = await open(createDisk(), true), { word } = wordOfDay(ANSWERS, TODAY);
    expect(t.game.keys!()).toBeUndefined();
    t.game.key!('Enter');
    await settle();
    expect(t.game.keys!()).toBe('.'.repeat(26));
    await t.type(word);
    expect(t.game.keys!()).toBe('.'.repeat(26));
    t.wait(1.7);
    expect(t.game.keys!()![word.charCodeAt(0) - 97]).toBe('r');
    t.wait(3);
    expect(t.game.keys!()).toBeUndefined();
  });
  it('fits all it says, for every word, with a mouse and with a finger', async () => {
    for (const finger of [false, true]) {
      const t = await open(createDisk(), finger);
      expect(t.see().over).toEqual([]);
      for (const { word } of ANSWERS) {
        t.disk.words.free = { word, guesses: ['x'.repeat(word.length), word] };
        t.disk.words.theme = 'any';
        t.game.fresh!();
        t.game.pointer!('down', 198, 130, false);
        t.game.pointer!('up', 198, 130, false);
        expect(t.see().over, word).toEqual([]);
      }
    }
  });
});

describe('Dictionary', () => {
  const open = async (disk = createDisk()) => {
    answers.get();
    await settle();
    const h = host(disk), book = createDictionary(h.made);
    const see = () => written(book.draw, book.width, book.height);
    const type = async (text: string) => {
      for (const letter of text) book.key!(letter);
      await settle();
    };
    return { ...h, book, see, type };
  };
  it('looks up any word as it is typed, and what a longer form comes from', async () => {
    const t = await open();
    await t.type('river');
    expect(t.see().said.replace(/ \| /g, ' ')).toMatch(/stream of\s+water/);
    for (let i = 0; i < 5; i++) t.book.key!('Backspace');
    await t.type('berries');
    expect(t.see().said).toMatch(/"berries" comes from it/);
    for (let i = 0; i < 7; i++) t.book.key!('Backspace');
    await t.type('qqq');
    expect(t.see().said).toMatch(/Not in this dictionary/);
    expect(formsOf('running')).toContain('run');
  });
  it('lists every word played, with its fact and how it went, and how much of each theme is found', async () => {
    const disk = createDisk();
    record(disk.words, 'fern', 3, TODAY, false);
    record(disk.words, 'mixtape', 0, TODAY, false);
    const t = await open(disk);
    t.book.turnTo!('mine');
    expect(t.see().said).toContain(`2 of ${ANSWERS.length} found`);
    expect(t.see().said).toContain('Play');
    t.book.key!('ArrowDown');
    await settle();
    expect(t.see().said.replace(/ \| /g, ' ')).toMatch(/dinosaurs.*You got it in 3/);
    t.book.key!('ArrowDown');
    expect(t.see().said).toMatch(/It got away/);
    expect(t.see().over).toEqual([]);
  });
  it('opens on every word there is, a letter at a time, and goes to My words and back', async () => {
    const disk = createDisk();
    record(disk.words, 'fern', 3, TODAY, false);
    const t = await open(disk), tap = (x: number, y: number) => {
      t.book.pointer!('down', x, y, false);
      t.book.pointer!('up', x, y, false);
    };
    expect(t.see().said).toMatch(/aardvark/);
    expect(t.see().over).toEqual([]);
    // F, on the strip of letters
    tap(4 + 5.5 * (232 / 26), 29);
    await settle();
    expect(t.see().said).toMatch(/begin with/);
    expect(t.see().said).toMatch(/fable/);
    // To the end by the bar
    t.book.pointer!('down', 79, 60, false);
    t.book.pointer!('move', 79, 191, false);
    t.book.pointer!('up', 79, 191, false);
    expect(t.see().said).toMatch(/fuzzy/);
    tap(150, 12);
    expect(t.see().said).toContain('1 of');
    expect(t.see().said).toContain('All words');
    expect(t.see().over).toEqual([]);
    tap(150, 12);
    expect(t.see().said).toMatch(/fable/);
    expect(t.see().over).toEqual([]);
  });
  it('keeps the fact of a word not played yet to itself, and leaves out what is not for a family', async () => {
    const t = await open();
    await t.type('fern');
    expect(t.see().said).toMatch(/feathery/);
    expect(t.see().said).not.toMatch(/dinosaurs/);
    for (const [letter, words] of Object.entries({ s: ['sex', 'sexy'], b: ['bisexual'], h: ['heterosexual', 'homosexual'], e: ['erotic'], m: ['mongolism'], f: ['fart'], g: ['gypsy'] })) {
      const entries = JSON.parse(shelves(`${letter}.json`));
      for (const word of words) expect(entries[word], word).toBeUndefined();
    }
  });
});

describe('what is kept of them', () => {
  it('comes back as it was, and nothing damaged does', () => {
    const disk = createDisk();
    Object.assign(disk.words, { played: [{ word: 'fern', tries: 3, day: 20000 }], today: { day: 20000, guesses: ['moss'] }, theme: 'spooky', length: 6, streak: 2, streakDay: 20000, longest: 5 });
    expect(unpackDisk(packDisk(disk)).words).toEqual(disk.words);
    const bad = JSON.stringify({ words: { played: [{ word: 'x' }, 3, null, { word: 'fern', tries: -1 }], today: { day: 'x', guesses: 4 }, free: { word: 'FERN', guesses: [] }, theme: 'toString', length: 9, streak: 'a' } });
    expect(unpackDisk(bad).words).toEqual({ ...createDisk().words, played: [{ word: 'fern', tries: 0, day: 0 }] });
  });
  it('puts two tabs together, with today as far as either got', () => {
    const a = createDisk(), b = createDisk();
    record(a.words, 'fern', 3, 20000, false);
    record(b.words, 'moss', 3, 20001, true);
    b.words.today = { day: 20001, guesses: ['moss'] };
    keepBest(a, b);
    expect(a.words.played.map(p => p.word)).toEqual(['fern', 'moss']);
    expect(a.words).toMatchObject({ streak: 1, streakDay: 20001, today: { guesses: ['moss'] } });
  });
  it('names every theme', () => expect(THEMES.map(id => THEME[id].name).every(Boolean)).toBe(true));
});
