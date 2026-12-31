// Small pictures for Tunnel Hopper, as ink numbers, so that draw.ts can turn
// them and make them any size.
import { INKS, type Ink } from '../pen';

export const numberOf = (ink: Ink) => INKS.indexOf(ink);
/** Clear, in a picture made of ink numbers */
export const CLEAR = 255;
export interface Art { w: number; h: number; dots: Uint8Array }
export const artOf = (rows: readonly string[], key: Record<string, Ink>): Art => ({
  w: rows[0].length, h: rows.length, dots: Uint8Array.from(rows.join(''), c => (key[c] ? numberOf(key[c]) : CLEAR))
});
