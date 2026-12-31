// The time of day outside the room's windows, and the wall clock that changes
// it: the order it goes in, how light it is at each, and where a watch's hands
// point. Pure, with tests.

/** In the order the clock goes through them */
export const HOURS = ['sunrise', 'day', 'sunset', 'night'] as const;
export type Hour = (typeof HOURS)[number];
export const hourAfter = (hour: Hour): Hour => HOURS[(HOURS.indexOf(hour) + 1) % HOURS.length];

/**
 * How it looks outside, each from 0 to 1: how dark it is; how much the sun is
 * low; and whether that is it coming up (1) or going down (0), which have
 * colours of their own. So neither is ever a halfway day, which is only grey
 */
export interface Sky { dusk: number; gold: number; rise: number }
const SKIES: Record<Hour, Sky> = {
  sunrise: { dusk: 0, gold: 1, rise: 1 }, day: { dusk: 0, gold: 0, rise: 0 }, sunset: { dusk: 0, gold: 1, rise: 0 }, night: { dusk: 1, gold: 0, rise: 0 }
};
export const skyAt = (hour: Hour): Sky => ({ ...SKIES[hour] });
const nearer = (from: number, to: number, by: number) => (to > from ? Math.min(to, from + by) : Math.max(to, from - by));
/** `sky`, moved on by up to `by` to how it is at `hour` */
export const skyTowards = (sky: Sky, hour: Hour, by: number): Sky => {
  const to = SKIES[hour];
  return {
    dusk: nearer(sky.dusk, to.dusk, by), gold: nearer(sky.gold, to.gold, by),
    // It matters only while the sun is low, so with none of that it can be the other one at once, and on the way out of it stays as it was
    rise: !to.gold ? sky.rise : sky.gold ? nearer(sky.rise, to.rise, by) : to.rise
  };
};
export const isSkyAt = ({ dusk, gold, rise }: Sky, hour: Hour) => {
  const to = SKIES[hour];
  return dusk === to.dusk && gold === to.gold && (!to.gold || rise === to.rise);
};
/** Whatever is lit when it isn't day: the windows, the bulbs in the trees, the fireflies, the lamp on the desk */
export const lampsAt = ({ dusk, gold }: Sky) => Math.max(dusk, gold * 0.9);

/** The hands go round this many hours when the clock is pressed, which takes this long, in seconds */
export const WHIRL = { hours: 12, long: 1.8 };
/** How many of `from` hours are still to go, `t` of the way (0 to 1) through a whirl. It starts and stops gently */
export const whirlLeft = (from: number, t: number) => from * (1 - t * t * (3 - 2 * t));

/** Where the hands point, in turns from 12. The seconds hand moves so many times a second, as a watch's does; `behind`: by so many hours, which leaves that hand alone */
export const handsAt = (now: Date, beats: number, behind = 0) => {
  const second = Math.floor((now.getSeconds() + now.getMilliseconds() / 1000) * beats + 1e-6) / beats;
  const minutes = now.getHours() * 60 + now.getMinutes() + second / 60 - behind * 60, turn = (n: number) => ((n % 1) + 1) % 1;
  return { hour: turn(minutes / 720), minute: turn(minutes / 60), second: second / 60 };
};
/** As in a shop window */
export const SHOWN = { hour: (10 + 9 / 60) / 12, minute: 9 / 60, second: 35 / 60 };

const MORSE: Record<string, string> = { h: '....', e: '.', l: '.-..', o: '---' };
/** A word in Morse as marks along a line from 0 to 1, each from where to where: a dash is three dots long, there is a dot's gap inside a letter and three between two */
export const morse = (word: string): [from: number, to: number][] => {
  const marks: [number, number][] = [];
  let at = 0;
  for (const letter of word) {
    for (const mark of MORSE[letter]) {
      const long = mark === '-' ? 3 : 1;
      marks.push([at, at + long]);
      at += long + 1;
    }
    at += 2;
  }
  const whole = at - 3;
  return marks.map(([a, b]) => [a / whole, b / whole]);
};

/** Which watch is on the wall, and which of its dials */
export interface Worn { id: string; dial: number }
/** What was stored; the first watch if that says nothing, or names one that isn't there. `dials`: how many each has */
export const unpackWorn = (stored: string | null, dials: Record<string, number>): Worn => {
  const [id, dial] = (stored ?? '').split(' '), n = Number(dial);
  if (!Object.hasOwn(dials, id)) return { id: Object.keys(dials)[0], dial: 0 };
  return { id, dial: Number.isInteger(n) && n >= 0 && n < dials[id] ? n : 0 };
};
export const packWorn = ({ id, dial }: Worn) => `${id} ${dial}`;

/** Where so many boxes go in a drawer `wide` across: how big each is, how far it has to come out, and the middle of each, across and back from the front */
export const boxesIn = (count: number, wide: number) => {
  const across = count <= 4 ? 2 : 3, gap = 0.7, size = (wide - gap * (across + 1)) / across, deep = size * 1.22, rows = Math.ceil(count / across);
  const at = Array.from({ length: count }, (_, i): [x: number, back: number] => {
    const row = Math.floor(i / across), here = Math.min(across, count - row * across);
    return [((i % across) - (here - 1) / 2) * (size + gap), gap + size / 2 + row * deep];
  });
  return { size, out: rows * deep + gap * 3.4, at };
};
