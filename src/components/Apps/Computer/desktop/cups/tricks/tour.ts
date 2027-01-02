// The tour that Trick Shots is: from one place to the next, each with three cups
// that stand somewhere and a last one that somebody carries about, for as long as
// there are balls. Nothing of it is drawn here (tricks.ts). Pure.
import type { Disk } from '../../program';
import { FAR } from './far';
import { NEAR } from './near';
import type { Stop } from './stop';
import { cupAt, type Cup } from './toss';

export const STOPS: readonly Stop[] = [...NEAR, ...FAR];
/** Cups at each place, the last of them carried */
export const HOLES = 4;
/** What you set out with, and the most you can have: one more for the last cup of a place. Second time round only if nothing was missed there, or a good hand would go on for ever */
export const BALLS = 5;
/** From so many in a row each pays double */
export const HOT = 5;
/** What is paid: for a cup, for a place the first time, as much again without a miss there, and for all the way round */
export const PAYS = { cup: 1, place: 5, clean: 5, round: 20 };
type Kept = Disk['cups']['tour'];

export interface Tour {
  /** Places done since the first one of all, which goes on past the last: round again is harder */
  at: number;
  hole: number;
  /** Which of the place's spots, one after another */
  spots: number[];
  wind: number;
  balls: number;
  sunk: number;
  row: number;
  /** Nothing missed here yet */
  clean: boolean;
  earned: number;
}
export const stopOf = ({ at }: Pick<Tour, 'at'>) => STOPS[at % STOPS.length];
export const lapOf = ({ at }: Pick<Tour, 'at'>) => Math.floor(at / STOPS.length);
const shuffled = (n: number, random: () => number) => {
  const all = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return all;
};
/** As it blows for the next cup. Seldom none, where there is any, and more the second time round */
export const gust = (tour: Pick<Tour, 'at' | 'hole'>, random: () => number) => {
  const most = Math.min(9, Math.round(stopOf(tour).wind * (1 + lapOf(tour) * 0.3)));
  // A cup that goes about is enough by itself
  const top = tour.hole === HOLES - 1 ? Math.floor(most / 2) : most, much = Math.round((0.25 + random() * 0.75) * top);
  return much ? (random() < 0.5 ? -much : much) : 0;
};
const arrive = (tour: Tour, random: () => number): Tour => {
  const next = { ...tour, hole: 0, clean: true, spots: shuffled(stopOf(tour).spots.length, random) };
  return { ...next, wind: gust(next, random) };
};
/** From place `at` on. `warm`: a ball that begins with one in a row */
export const setOut = (at: number, warm: boolean, random: () => number) => arrive({ at, hole: 0, spots: [], wind: 0, balls: BALLS, sunk: 0, row: warm ? 1 : 0, clean: true, earned: 0 }, random);
export const isCarried = ({ hole }: Pick<Tour, 'hole'>) => hole === HOLES - 1;
/** Where whoever carries it is by then, on the screen, and which way they go */
export const rideAt = (tour: Pick<Tour, 'at'>, time: number) => {
  const { x, y, s, by, every, bobs = 0 } = stopOf(tour).ride, a = (time / every) * (1 + lapOf(tour) * 0.3) * Math.PI * 2;
  return { x: x + Math.sin(a) * by, y: y + Math.sin(a * 2.3) * bobs, s, way: Math.cos(a) < 0 ? -1 : 1 };
};
export const cupOn = (tour: Tour, time: number): Cup => {
  if (!isCarried(tour)) return cupAt(stopOf(tour).spots[tour.spots[tour.hole]]);
  const { x, y, s } = rideAt(tour, time);
  return cupAt({ x, y, s });
};

/** What a cup meant. `place`: it was the last one there, and how that went */
export interface Sunk { tour: Tour; paid: number; place?: { clean: boolean; first: number; ball: boolean; round: boolean } }
export const sank = (was: Tour, kept: Kept, random: () => number): Sunk => {
  const row = was.row + 1, paid = PAYS.cup * (row >= HOT ? 2 : 1), tour = { ...was, row, sunk: was.sunk + 1, earned: was.earned + paid };
  if (!isCarried(was)) {
    const next = { ...tour, hole: was.hole + 1 };
    return { paid, tour: { ...next, wind: gust(next, random) } };
  }
  // A stamp for it, and a golden one if nothing was missed
  const no = was.at % STOPS.length, back = was.balls < BALLS && (was.clean || !lapOf(was)), had = kept.stamps[no] ?? 0, stamp = was.clean ? 2 : 1, round = no === STOPS.length - 1;
  const first = (had ? 0 : PAYS.place) + (stamp > 1 && had < 2 ? PAYS.clean : 0) + (round ? PAYS.round : 0);
  return { paid, place: { clean: was.clean, first, ball: back, round }, tour: { ...tour, at: was.at + 1, balls: was.balls + Number(back), earned: tour.earned + first } };
};
export const onwards = arrive;
export const missed = (was: Tour): Tour => ({ ...was, balls: was.balls - 1, row: 0, clean: false });
/** What is kept of it, as soon as it is so */
export const keep = (kept: Kept, { at, sunk }: Tour, done?: { no: number; clean: boolean }) => {
  kept.best = Math.max(kept.best, sunk);
  kept.been = Math.max(kept.been, Math.min(STOPS.length, at + 1));
  if (done) kept.stamps = STOPS.map((_, i) => Math.max(kept.stamps[i] ?? 0, i === done.no ? (done.clean ? 2 : 1) : 0));
};
