import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NotFree, fetchTune, findTunes, keepTune, keptTunes } from './folkTunes';

const answer = (body: unknown, status = 200) => vi.fn<(address: string) => Promise<Response>>(async () => new Response(JSON.stringify(body), { status }));
const tune = (id: number) => ({ id, name: `Tune ${id}`, type: 'jig', key: 'Gmajor', abc: 'G3 A3' });

beforeEach(() => {
  const store = new Map<string, string>();
  const localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
  vi.stubGlobal('window', { setTimeout, clearTimeout, localStorage });
});
afterEach(() => vi.unstubAllGlobals());

describe('findTunes', () => {
  it('asks for the words, or for the best loved', async () => {
    const fetch = answer({ pages: '3', tunes: [{ id: 1, name: 'A', type: 'jig' }, { id: 'x' }, null] });
    vi.stubGlobal('fetch', fetch);
    expect(await findTunes('cat & dog', 1)).toEqual({ tunes: [{ id: 1, name: 'A', type: 'jig' }], more: true });
    expect((await findTunes('', 3)).more).toBe(false);
    expect(fetch.mock.calls[0][0]).toContain('/search?format=json&perpage=30&page=1&q=cat+%26+dog');
    expect(fetch.mock.calls[1][0]).toContain('/popular?');
  });
  it('says so when it is refused or sent something else', async () => {
    vi.stubGlobal('fetch', answer({}, 503));
    await expect(findTunes('a', 1)).rejects.toThrow('503');
    vi.stubGlobal('fetch', answer({ hello: 1 }));
    await expect(findTunes('a', 1)).rejects.toThrow();
  });
});

describe('fetchTune', () => {
  const reply = (composer?: string) => ({ name: 'A', type: 'reel', composer, settings: [{ key: 'Gmajor', abc: 'G2' }, { key: 'Gmajor' }] });
  it('has each way of playing it', async () => {
    vi.stubGlobal('fetch', answer(reply()));
    expect(await fetchTune(7)).toEqual([{ id: 7, name: 'A', type: 'reel', key: 'Gmajor', abc: 'G2' }]);
  });
  it('leaves out what someone wrote, unless it was long ago', async () => {
    vi.stubGlobal('fetch', answer(reply('Someone Living')));
    await expect(fetchTune(7)).rejects.toThrow(NotFree);
    vi.stubGlobal('fetch', answer(reply('Turlough O’Carolan')));
    expect(await fetchTune(7)).toHaveLength(1);
  });
});

describe('the tunes kept', () => {
  it('has the latest first, each once, and only so many', () => {
    for (let id = 1; id <= 15; id++) keepTune(tune(id));
    keepTune(tune(9));
    expect(keptTunes().map(t => t.id)).toEqual([9, 15, 14, 13, 12, 11, 10, 8, 7, 6, 5, 4]);
  });
  it('is empty when what is there makes no sense', () => {
    window.localStorage.setItem('computer-tunes-v1', '{"a":1}');
    expect(keptTunes()).toEqual([]);
  });
});
