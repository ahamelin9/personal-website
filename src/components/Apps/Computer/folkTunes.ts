// The piano's folk tunes: a search of The Session (thesession.org), a free
// library of them, and the ones this visitor has opened, kept in their browser.
// The rules it is used by are in the `apis` skill (the-session.md).
import { readStored, writeStored } from '../../../contexts/storage';
import type { Tune } from './abc';

const SITE = 'https://thesession.org/tunes', WAIT = 10_000, KEPT = 'computer-tunes-v1', MOST = 12;

export interface Found { id: number; name: string; type: string }
export interface KeptTune extends Tune { id: number }
/** Still in copyright, or it may be: `composer` wrote it */
export class NotFree extends Error {
  readonly composer: string;
  constructor(composer: string) {
    super(`${composer} wrote this one`);
    this.composer = composer;
  }
}

/** Whoever wrote tunes so long ago that they are everyone's. Any other named composer's are left out */
const LONG_AGO = /traditional|unknown|anon|carolan|gow\b|scott skinner|james hill|william marshall|robert burns|rory dall/i;

const get = async (address: string): Promise<unknown> => {
  const stop = new AbortController(), timer = window.setTimeout(() => stop.abort(), WAIT);
  try {
    const res = await fetch(address, { signal: stop.signal });
    if (!res.ok) throw new Error(`The Session answered ${res.status}`);
    return await res.json();
  } finally {
    window.clearTimeout(timer);
  }
};
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const text = (value: unknown) => (typeof value === 'string' ? value : '');

/** Tunes with these words in their names, or the best loved for none. `more`: there is another page */
export const findTunes = async (words: string, page: number): Promise<{ tunes: Found[]; more: boolean }> => {
  const ask = new URLSearchParams({ format: 'json', perpage: '30', page: `${page}` });
  if (words) ask.set('q', words);
  const reply = await get(`${SITE}/${words ? 'search' : 'popular'}?${ask}`);
  if (!isObject(reply) || !Array.isArray(reply.tunes)) throw new Error('The Session sent something else');
  const tunes = reply.tunes.filter(isObject).map(t => ({ id: Number(t.id), name: text(t.name), type: text(t.type) })).filter(t => t.id > 0 && t.name);
  return { tunes, more: Number(reply.pages) > page };
};

/** Every way of playing a tune that people have written down, the first first */
export const fetchTune = async (id: number): Promise<KeptTune[]> => {
  const reply = await get(`${SITE}/${id}?format=json`);
  if (!isObject(reply) || !Array.isArray(reply.settings)) throw new Error('The Session sent something else');
  const composer = text(reply.composer).trim();
  if (composer && !LONG_AGO.test(composer)) throw new NotFree(composer);
  return reply.settings.filter(isObject).map(s => ({ id, name: text(reply.name), type: text(reply.type), key: text(s.key), abc: text(s.abc) })).filter(t => t.abc);
};

export const keptTunes = (): KeptTune[] => {
  try {
    const kept: unknown = JSON.parse(readStored(KEPT) ?? '[]');
    return Array.isArray(kept) ? kept.filter((t): t is KeptTune => isObject(t) && typeof t.id === 'number' && ['name', 'type', 'key', 'abc'].every(k => typeof t[k] === 'string')) : [];
  } catch {
    return [];
  }
};
/** Puts one at the front, and lets the oldest go */
export const keepTune = (tune: KeptTune): KeptTune[] => {
  const all = [tune, ...keptTunes().filter(t => t.id !== tune.id)].slice(0, MOST);
  writeStored(KEPT, JSON.stringify(all));
  return all;
};
