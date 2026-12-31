// Dinner Rush: three or seven minutes of customers from the other games, three
// at the counter at most, each with a dish in mind and only so much patience.
// Good and quick is what pays (Alex, 2026-12-31). Pure, with tests.
import { canCook, dishOf, DISHES, GUESTS, hasExtra, type DishId, type Kept } from './menu';
import { isFavored, perkOf, todayPays } from './perks';

export const SEATS = 3;
export const SHIFTS = [{ minutes: 3, name: 'Dinner Rush' }, { minutes: 7, name: 'Long shift' }] as const;
/** The dish of the day (menu.ts, dailyOf): how many ask for it, and how many times its price it pays. Never the tip, which goes up enough by itself.
 * At 1.5 a cheap one was worth less than what they would have asked for, once there was a lot to choose from (computer-bots.mjs) */
export const DAILY = { asks: 0.33 } as const;
/** What each thing for the counter (menu.ts, EXTRAS) is worth */
export const WORTH = { jar: 1.5, radio: 1.25, cat: 3, board: 0.5, photos: 2.5, clock: 30 } as const;
export interface Guest {
  /** Which of GUESTS */
  who: number;
  dish: DishId;
  /** Seconds they will still wait, and how many it was */
  waits: number;
  most: number;
  here: number;
}
export interface Shift {
  /** Which of SHIFTS */
  is: number;
  left: number;
  seats: (Guest | undefined)[];
  /** Until the next one comes */
  next: number;
  money: number;
  served: number;
  perfect: number;
  gone: number;
  /** As it was when they opened, whatever the clock says since */
  daily?: DishId;
}
export const newShift = (is: number, daily?: DishId, kept?: Kept): Shift => ({ is, daily, left: SHIFTS[is].minutes * 60 + (kept && hasExtra(kept, 'clock') ? WORTH.clock : 0), seats: Array(SEATS).fill(undefined), next: 0.4, money: 0, served: 0, perfect: 0, gone: 0 });
export const guestsIn = (shift: Shift) => shift.seats.filter(g => g !== undefined);
/** How far through it is, up to 1: they come faster, and wait less */
const late = (shift: Shift) => 1 - Math.min(1, Math.max(0, shift.left) / (SHIFTS[shift.is].minutes * 60));

const invite = (shift: Shift, kept: Kept, random: () => number): Guest => {
  const here = guestsIn(shift), others = GUESTS.map((_, i) => i).filter(i => !here.some(g => g.who === i));
  const who = others[Math.floor(random() * others.length)], can = DISHES.map(d => d.id).filter(id => canCook(kept, id));
  // What nobody else there is having, if there is any
  const fresh = can.filter(id => !here.some(g => g.dish === id)), from = fresh.length ? fresh : can, liked = GUESTS[who].likes.filter(id => can.includes(id));
  const dish = shift.daily && fresh.includes(shift.daily) && random() < (hasExtra(kept, 'board') ? WORTH.board : DAILY.asks) ? shift.daily : liked.length && random() < 0.5 ? liked[Math.floor(random() * liked.length)] : from[Math.floor(random() * from.length)];
  const most = (62 - late(shift) * 18 + dishOf(dish).tasks.length * 4) * (hasExtra(kept, 'radio') ? WORTH.radio : 1) * (perkOf(kept).waits ?? 1);
  return { who, dish, waits: most, most, here: 0 };
};

export type Told = 'came' | 'left' | 'closing';
/** `cooking`: the seat whose dish is being made. They stay for it */
export const stepShift = (shift: Shift, kept: Kept, dt: number, random: () => number, cooking?: number): Told[] => {
  const told: Told[] = [], open = shift.left > 0;
  shift.left -= dt;
  if (open && shift.left <= 0) told.push('closing');
  shift.seats.forEach((guest, i) => {
    if (!guest) return;
    guest.here += dt;
    guest.waits = Math.max(0, guest.waits - dt);
    if (i === cooking || (guest.waits > 0 && shift.left > 0)) return;
    shift.seats[i] = undefined;
    // Nobody is cross that it is closing time
    if (guest.waits > 0) return;
    shift.gone++;
    told.push('left');
  });
  const free = shift.seats.findIndex((g, i) => !g && i !== cooking);
  if (shift.left > 0 && free >= 0 && (shift.next -= dt) <= 0) {
    // The middle of the counter first
    const seat = [1, 0, 2].find(i => !shift.seats[i] && i !== cooking)!;
    shift.seats[seat] = invite(shift, kept, random);
    shift.next = guestsIn(shift).length < 2 ? 2.5 : 8 - late(shift) * 3;
    told.push('came');
  }
  return told;
};

/** With more of their patience left than this, their bar is green */
export const FRESH = 0.5;
export interface Paid { pay: number; tip: number }
/** For a dish this good, out of a hundred, to somebody who has waited this long. The best tips are for what they like most, and for perfect */
export const paidFor = ({ who, dish, waits, most }: Guest, percent: number, daily?: DishId, kept?: Kept): Paid => {
  const { pays } = dishOf(dish), good = percent / 100, extra = (id: Parameters<typeof hasExtra>[1]) => !!kept && hasExtra(kept, id);
  const perk = kept && perkOf(kept), more = kept && isFavored(kept, dish) ? perk!.pays! : 1;
  const tip = pays * 0.6 * good * (0.35 + 0.65 * (waits / most)) * (percent === 100 ? 2 : 1) * (GUESTS[who].likes.includes(dish) ? (extra('photos') ? WORTH.photos : 1.5) : 1) * (extra('jar') ? WORTH.jar : 1);
  return { pay: Math.max(1, Math.round(pays * (0.4 + 0.6 * good) * (dish === daily ? todayPays(kept) : 1) * more)), tip: percent < 40 ? 0 : Math.round(tip) + (perk?.tip ?? 0) + (waits / most > FRESH ? perk?.quick ?? 0 : 0) + (percent === 100 && extra('cat') ? WORTH.cat : 0) };
};
export const serve = (shift: Shift, seat: number, percent: number, kept?: Kept): Paid | undefined => {
  const guest = shift.seats[seat];
  if (!guest) return undefined;
  const paid = paidFor(guest, percent, shift.daily, kept);
  shift.seats[seat] = undefined;
  shift.money += paid.pay + paid.tip;
  shift.served++;
  if (percent === 100) shift.perfect++;
  return paid;
};
/** Nobody left to serve, and nobody else coming */
export const isClosed = (shift: Shift) => shift.left <= 0 && !guestsIn(shift).length;
