// The games with something new each day (Alex, 2026-12-31), for the ribbon they
// wear in Games until today's is done, and the star after. These five at most:
// with one on every game it would be a chore. Pure, with tests (daily.test.ts).
import type { Pen } from './pen';
import type { Disk, GameId } from './program';
import { DAY } from './tunnel/play';
import { TRIES } from './words/rules';

/** How today's went: got, or over without it. Nothing if it is still to do */
export type Went = 'got' | 'missed' | undefined;
const doneOn = (game: keyof Disk['daily']) => (disk: Disk, day: number): Went => (disk.daily[game]?.day === day ? 'got' : undefined);
/** `day`: words/rules.ts, dayOf */
export const DAILIES: Partial<Record<GameId, (disk: Disk, day: number) => Went>> = {
  // Told without the words themselves, which only come down when it is opened
  words: ({ words: { today, streakDay } }, day) => (streakDay === day ? 'got' : today?.day === day && today.guesses.length >= TRIES ? 'missed' : undefined),
  cooking: doneOn('cooking'),
  mines: doneOn('mines'),
  // Not for a try, but for getting far enough
  tunnel: ({ daily: { tunnel } }, day) => (tunnel?.day === day && (tunnel.best ?? 0) >= DAY.far ? 'got' : undefined),
  pool: ({ pool }, day) => (pool.day?.day === day && pool.day.stars ? 'got' : undefined)
};

const STAR = ['.....k.....', '....kyk....', '....kyk....', 'kkkkyyykkkk', 'kyyyyyyyyyk', '.kyyyyyyyk.', '..kyyyyyk..', '..kyyyyyk..', '.kyyykyyyk.', '.kykk.kkyk.', '.kk.....kk.'];
/** Silver if it was missed, as in Word Processor */
export const drawStar = (pen: Pen, x: number, y: number, went: 'got' | 'missed' = 'got') => pen.sprite(STAR, x, y, { k: 'black', y: went === 'got' ? 'yellow' : 'silver' });
/** On the top edge of a game's tile, 34 wide, clear of its picture. In the first row of Games it would lose its top */
export const drawDaily = (pen: Pen, x: number, y: number, went: Went) => {
  if (went) {
    drawStar(pen, x + 26, y - 3, went);
    return;
  }
  pen.rect(x + 1, y - 7, 32, 11, 'black');
  pen.rect(x + 2, y - 6, 30, 9, 'purple');
  pen.middle('Daily', x + 17, y - 5, 'white');
};
