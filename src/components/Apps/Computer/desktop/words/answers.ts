// Every word of Word Processor, by theme. It comes down when the game or the
// Dictionary is first opened (library.ts), so nobody else waits for it.
import arcade from './arcade';
import christmas from './christmas';
import dialup from './dialup';
import garden from './garden';
import mixtape from './mixtape';
import spooky from './spooky';
import type { ThemeId } from './themes';

export interface Answer { word: string; theme: ThemeId; means: string; fact?: string; /** The day it was added (rules.ts, dayOf); 0 for those here from the start */ since: number }

/**
 * To add words: put a line such as `# 2027-05-01`, the day they go live, at the
 * end of a theme's file and the words under it. The day's words go through the
 * list in an order nobody has written down, so without its date a new word would
 * move all the rest, and last week's could come up again (words.test.ts checks).
 */
export const readWords = (theme: ThemeId, text: string): Answer[] => {
  let since = 0;
  return text.trim().split('\n').flatMap(line => {
    if (line.startsWith('#')) {
      since = Date.parse(line.slice(1).trim()) / 864e5;
      return [];
    }
    const [word, means, fact] = line.split('|');
    return [{ word, theme, means, fact, since }];
  });
};

export const ANSWERS: readonly Answer[] = [
  ...readWords('arcade', arcade), ...readWords('garden', garden), ...readWords('dialup', dialup),
  ...readWords('mixtape', mixtape), ...readWords('christmas', christmas), ...readWords('spooky', spooky)
];
