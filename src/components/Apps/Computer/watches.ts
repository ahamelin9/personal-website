// The watches: one is the wall clock, and all of them lie in boxes in the
// desk's top drawer. To add one, add a row: a dial, hands, a case and a band
// from watchParts.ts, any with any. Blank dials, no maker's name (Alex,
// 2026-12-31). Only watchmaker.ts, drawer.ts, room.ts and scene.ts import this
// (it touches three).
import { ROOM_COLOURS, WATCH_COLOURS as W } from './palette';
import {
  baton, batonDial, cathedralHour, cathedralMinute, domedCase, fieldCase, fieldDial, leafTail, leather, stickTail, threeLinks,
  type Band, type Case, type Dial, type Hand, type Seconds
} from './watchParts';

export interface Watch {
  id: string;
  /** What it is made for, not who by */
  name: string;
  /** How many times a second the seconds hand moves */
  beats: number;
  dial: Dial;
  hour: Hand;
  minute: Hand;
  second: Seconds;
  case: Case;
  band: Band;
  /** The colour of its box */
  box: string;
}

export const WATCHES: readonly Watch[] = [
  {
    // A field watch, made to be read at a glance. There is a word on its seconds hand, too small to read on the wall
    id: 'field', name: 'Field', beats: 6, dial: fieldDial,
    hour: cathedralHour(), minute: cathedralMinute(), second: { long: 0.93, wide: 0.024, tail: leafTail(), says: 'hello' },
    case: fieldCase, band: leather(W.strap, W.stitch), box: ROOM_COLOURS.olive
  },
  {
    // The plainest there is: polished steel, a stick for each hour, and a dial that can be as loud as it likes
    id: 'classic', name: 'Classic', beats: 8, dial: batonDial([W.turquoise, W.black, W.lavender, W.yellow, W.coral, W.forest, W.pink], [W.black, W.coral, W.forest]),
    hour: baton(0.6, 0.084, 0.2), minute: baton(0.94, 0.074, 0.2), second: { long: 0.95, wide: 0.016, tail: stickTail() },
    case: domedCase, band: threeLinks, box: W.forest
  }
];
export const DIALS = Object.fromEntries(WATCHES.map(w => [w.id, w.dial.colours.length]));
export const watchOf = (id: string) => WATCHES.find(w => w.id === id)!;
