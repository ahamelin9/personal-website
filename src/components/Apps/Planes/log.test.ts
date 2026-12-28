import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOG_KEY, readLog, type Sighting } from './log';

afterEach(() => { vi.unstubAllGlobals(); });

describe('readLog', () => {
  it("moves a log saved under the key's old name", () => {
    const log: Sighting[] = [{ type: 'B789', name: 'Boeing 787 9', kind: 'heavy', count: 2, first: 1, last: 2, lastPlane: 'UAL188', lastDayHexes: ['a24979'] }];
    const store = new Map([['macos-1999-spotters-log-v1', JSON.stringify(log)]]);
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => { store.set(key, value); },
        removeItem: (key: string) => { store.delete(key); }
      }
    });
    expect(readLog()).toEqual(log);
    expect([...store.keys()]).toEqual([LOG_KEY]);
    expect(readLog()).toEqual(log);
  });
});
