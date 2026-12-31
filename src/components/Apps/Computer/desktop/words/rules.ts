// Word Processor's rules: marking a guess, today's word, and which word comes next. Pure, with tests (words.test.ts).
import type { WordsKept } from '../program';
import type { Answer } from './answers';
import type { Length } from './library';
import type { ThemeId } from './themes';

export const TRIES = 6;
/** In its place, elsewhere in the word, or not in it */
export type Mark = 'right' | 'near' | 'no';

/** A letter guessed twice is marked twice only if the word has two of them */
export const markGuess = (word: string, guess: string): Mark[] => {
  const marks: Mark[] = [...guess].map((letter, i) => (word[i] === letter ? 'right' : 'no'));
  const left = [...word].filter((_, i) => marks[i] !== 'right');
  [...guess].forEach((letter, i) => {
    const at = marks[i] === 'right' ? -1 : left.indexOf(letter);
    if (at < 0) return;
    marks[i] = 'near';
    left.splice(at, 1);
  });
  return marks;
};
/** The best that is known of each letter */
export const markLetters = (word: string, guesses: readonly string[]) => {
  const known = new Map<string, Mark>(), worth = { right: 2, near: 1, no: 0 };
  for (const guess of guesses) markGuess(word, guess).forEach((mark, i) => {
    const was = known.get(guess[i]);
    if (!was || worth[mark] > worth[was]) known.set(guess[i], mark);
  });
  return known;
};

/** Days since 1970 where the visitor is, so a new word comes at their midnight */
export const dayOf = (date: Date) => Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
const dateOf = (day: number) => new Date(day * 864e5);

/** The day the first round of the day's words began: 2026-12-30 */
const START = Date.UTC(2026, 11, 30) / 864e5;
/** An order that looks like none, and is the same for every visitor */
export const scramble = (word: string) => {
  let n = 2166136261;
  for (const letter of word) n = Math.imul(n ^ letter.charCodeAt(0), 16777619);
  n = Math.imul(n ^ (n >>> 15), 2246822507);
  return (n ^ (n >>> 13)) >>> 0;
};
/** October's words are spooky and December's are for Christmas, which the rest of the year does without */
const SEASONS: Partial<Record<number, ThemeId>> = { 9: 'spooky', 11: 'christmas' };
/** How many of the days that share a pool of words went before this one: all of them, or for a season, only its own month's */
const placeOf = (day: number, season: number | undefined) => {
  if (season === undefined) return day - START;
  const date = dateOf(day), month = date.getUTCMonth(), years = date.getUTCFullYear() - 2026;
  return years * 31 + (month < season ? 0 : month > season ? 31 : date.getUTCDate() - 1);
};
interface Pool { words: Answer[]; /** Each time through the list, worked out as it is come to: the place it begins at, and its words */ rounds: { begins: number; words: Answer[] }[] }
const poolFor = (() => {
  const kept = new WeakMap<readonly Answer[], Map<number | undefined, Pool>>();
  return (all: readonly Answer[], season: number | undefined) => {
    if (!kept.has(all)) kept.set(all, new Map());
    const pools = kept.get(all)!;
    if (!pools.has(season)) {
      const seasonal = Object.values(SEASONS);
      const words = all.filter(a => (season === undefined ? !seasonal.includes(a.theme) : a.theme === SEASONS[season])).sort((a, b) => scramble(a.word) - scramble(b.word));
      pools.set(season, { words, rounds: [{ begins: 0, words: words.filter(a => !a.since) }] });
    }
    return pools.get(season)!;
  };
})();
/**
 * The day's word: the same for everyone, with nothing to look it up in, for as
 * long as there are days. It goes through all the words there are and then
 * round again, about every two years (a season's, six). A word added later waits for the
 * next round, so it never moves the ones before it.
 */
export const wordOfDay = (all: readonly Answer[], day: number): Answer => {
  const month = dateOf(day).getUTCMonth(), season = SEASONS[month] ? month : undefined;
  const { words, rounds } = poolFor(all, season), place = placeOf(day, season);
  for (let last = rounds.at(-1)!; place >= last.begins + last.words.length; last = rounds.at(-1)!) {
    const begins = last.begins + last.words.length;
    rounds.push({ begins, words: words.filter(a => !a.since || placeOf(a.since, season) <= begins) });
  }
  const round = rounds.findLast(r => r.begins <= place) ?? rounds[0], at = place - round.begins;
  // Before the first round only on a clock that is wrong
  return round.words[(at % round.words.length + round.words.length) % round.words.length];
};

/** Free Play keeps clear of the day's words this many days either way, so the two never give the same one within a month */
const CLEAR = 31;
/** The next word to play: any not played yet, and once there are none, the one played longest ago */
export const nextWord = (all: readonly Answer[], kept: WordsKept, day: number, chance: () => number = Math.random): Answer => {
  const taken = new Set(Array.from({ length: CLEAR * 2 + 1 }, (_, i) => wordOfDay(all, day - CLEAR + i).word));
  const asked = all.filter(a => (kept.theme === 'any' || a.theme === kept.theme) && (!kept.length || a.word.length === kept.length));
  const pool = asked.some(a => !taken.has(a.word)) ? asked.filter(a => !taken.has(a.word)) : asked;
  const when = new Map(kept.played.map(({ word }, i) => [word, i]));
  const fresh = pool.filter(a => !when.has(a.word));
  return fresh.length ? fresh[Math.floor(chance() * fresh.length)] : pool.reduce((a, b) => (when.get(b.word)! < when.get(a.word)! ? b : a));
};

/** Puts a finished game on the record: the word goes to the end, as the one last played */
export const record = (kept: WordsKept, word: string, tries: number, day: number, daily: boolean) => {
  const before = kept.played.find(p => p.word === word);
  // Once got, always got, in the fewest it ever took
  const best = Math.min(tries || Infinity, before?.tries || Infinity);
  kept.played = [...kept.played.filter(p => p.word !== word), { word, tries: Number.isFinite(best) ? best : 0, day }];
  if (!daily) return;
  // A day already counted, come round again by flying west
  if (day <= kept.streakDay) return;
  if (tries) {
    kept.streak = kept.streakDay === day - 1 ? kept.streak + 1 : 1;
    kept.streakDay = day;
    kept.longest = Math.max(kept.longest, kept.streak);
  } else kept.streak = 0;
};
/** The days in a row up to now: none once a day has gone by without */
export const streakOn = (kept: WordsKept, day: number) => (kept.streakDay >= day - 1 ? kept.streak : 0);

export const wordsOf = (all: readonly Answer[], theme: ThemeId | 'any', length: Length | 0) =>
  all.filter(a => (theme === 'any' || a.theme === theme) && (!length || a.word.length === length));
