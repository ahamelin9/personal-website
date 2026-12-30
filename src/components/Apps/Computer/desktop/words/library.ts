// What Word Processor and the Dictionary read: the game's own words, the words
// it takes as a guess, and what most English words mean. All of it is this site's own
// (public/dictionary, made by scripts/dictionary.mjs), a file at a time as it is wanted.
import type { Answer } from './answers';

/** Something on its way: `value` once it is here, `failed` if it didn't come, when the next `get` asks again */
export interface Book<T> { value?: T; failed?: boolean; busy?: boolean; get: () => void }

const book = <T>(load: () => Promise<T>): Book<T> => {
  const it: Book<T> = {
    get: () => {
      if (it.value !== undefined || it.busy) return;
      it.busy = true;
      it.failed = false;
      load().then(value => { it.value = value; }, () => { it.failed = true; }).finally(() => { it.busy = false; });
    }
  };
  return it;
};
const file = async (name: string) => {
  const reply = await fetch(`/dictionary/${name}`);
  if (!reply.ok) throw new Error(`${name}: ${reply.status}`);
  return reply;
};
const each = <K, T>(load: (key: K) => Promise<T>) => {
  const books = new Map<K, Book<T>>();
  return (key: K) => {
    if (!books.has(key)) books.set(key, book(() => load(key)));
    return books.get(key)!;
  };
};

export const LENGTHS = [4, 5, 6, 7] as const;
export type Length = (typeof LENGTHS)[number];

/** Words with no space between them, as they are all as long */
export const cutUp = (text: string, length: number) => {
  const words = new Set<string>();
  for (let i = 0; i + length <= text.length; i += length) words.add(text.slice(i, i + length));
  return words;
};

export const answers = book<readonly Answer[]>(async () => (await import('./answers')).ANSWERS);
export const guesses = each(async (length: Length) => {
  const text = (await (await file(`guesses-${length}.txt`)).text()).trim();
  // A page sent in its place, by a site that has moved on
  if (!/^[a-z]+$/.test(text)) throw new Error('not a list of words');
  return cutUp(text, length);
});

/** The words beginning with a letter and what each means: "n|a feline mammal" */
export const shelf = each(async (letter: string) => {
  const entries = (await (await file(`${letter}.json`)).json()) as Record<string, string[]>;
  return { entries, words: Object.keys(entries) };
});
export const KINDS: Record<string, string> = { n: 'noun', v: 'verb', a: 'adjective', r: 'adverb', p: 'preposition', c: 'joining word', o: 'pronoun', x: 'goes before a noun', i: 'said on its own' };

/** What a word might be a form of, the likeliest first: "berries", then "berry" */
export const formsOf = (word: string): string[] => {
  const forms = [word], cut = (end: string, ...puts: string[]) => {
    if (word.endsWith(end) && word.length > end.length + 1) forms.push(...puts.map(put => word.slice(0, -end.length) + put));
  };
  cut('ies', 'y', 'ie');
  cut('ves', 'f', 'fe');
  cut('es', 'e', '');
  if (!word.endsWith('ss')) cut('s', '');
  cut('ied', 'y');
  cut('ed', 'e', '');
  cut('ing', '', 'e');
  cut('ier', 'y');
  cut('iest', 'y');
  cut('er', 'e', '');
  cut('est', 'e', '');
  cut('ly', '');
  // "Running" from "run"
  const twice = /^(.*([b-df-hj-np-tv-z]))\2(ed|ing|er|est)$/.exec(word);
  if (twice) forms.push(twice[1]);
  return [...new Set(forms)];
};
