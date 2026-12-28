import { afterEach, describe, expect, it, vi } from 'vitest';
import { readRenamed } from './storage';

const fakeStorage = (items: Record<string, string>, full = false) => {
  const store = new Map(Object.entries(items));
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (full) throw new DOMException('full', 'QuotaExceededError');
        store.set(key, value);
      },
      removeItem: (key: string) => { store.delete(key); }
    }
  });
  return store;
};

afterEach(() => { vi.unstubAllGlobals(); });

describe('readRenamed', () => {
  it('moves a value from the old key to the new one', () => {
    const store = fakeStorage({ old: 'list' });
    expect(readRenamed('new', 'old')).toBe('list');
    expect([...store]).toEqual([['new', 'list']]);
  });

  it('prefers the new key', () => {
    fakeStorage({ new: 'icons', old: 'list' });
    expect(readRenamed('new', 'old')).toBe('icons');
  });

  it('keeps the old value when the new one cannot be saved', () => {
    const store = fakeStorage({ old: 'list' }, true);
    expect(readRenamed('new', 'old')).toBe('list');
    expect(store.get('old')).toBe('list');
  });

  it('gives null when neither is there', () => {
    fakeStorage({});
    expect(readRenamed('new', 'old')).toBeNull();
  });
});
