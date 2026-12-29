// The piano's side of things that needs no 3D: which letter plays which note,
// how a string sounds, the record's tune, and the tunes that do something.
// Pure, with tests (music.test.ts). Notes are numbered as MIDI numbers them:
// 60 is middle C, and one more is the next key up, black or white.

export const LOWEST = 21, HIGHEST = 108;
const BLACK = [1, 3, 6, 8, 10];
export const isBlack = (note: number) => BLACK.includes(note % 12);

/** The middle row plays the white keys and the row above the black ones, from the C the hand is at */
const LETTERS = ['KeyA', 'KeyW', 'KeyS', 'KeyE', 'KeyD', 'KeyF', 'KeyT', 'KeyG', 'KeyY', 'KeyH', 'KeyU', 'KeyJ', 'KeyK', 'KeyO', 'KeyL', 'KeyP', 'Semicolon', 'Quote'];
/** What is printed on those */
export const LETTER_NAMES = [...'AWSEDFTGYHUJKOLP;\''];
/** The C the hand starts at, and how low and high it goes */
export const HAND = { start: 60, min: 24, max: 96 };
export const noteFor = (code: string, hand: number): number | undefined => {
  const i = LETTERS.indexOf(code), note = hand + i;
  return i < 0 || note > HIGHEST ? undefined : note;
};

export const pitch = (note: number) => 440 * 2 ** ((note - 69) / 12);

/** How many samples a second a string is worked out at: all a piano has to say is under half of this */
export const RATE = 32000;
/** The same roll of the dice every time, so a note always sounds like itself */
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/**
 * One struck note, as a grand's is made up:
 * - overtones a little sharper than whole numbers, more so at both ends of the
 *   piano, where the strings are stiffest for their length;
 * - a felt hammer, which is soft, so the high ones are quiet, and which strikes
 *   an eighth of the way along, which leaves out every eighth;
 * - two or three strings to a note, a hair out of tune with each other: the
 *   sound beats slowly, falls away fast at first and then lingers;
 * - high ones dying long before low ones;
 * - the thump of the key and hammer in the wood.
 */
export const strike = (note: number): Float32Array<ArrayBuffer> => {
  const base = pitch(note), random = dice(note * 7919);
  const long = Math.min(7, 9 * 2 ** ((40 - note) / 28)), length = Math.round(long * RATE);
  const out = new Float32Array(length);
  const stiff = 0.0003 * Math.exp(0.085 * (note - 60)) + 0.0002 * Math.exp(-0.1 * (note - LOWEST));
  /** Adds one overtone of one string */
  const ring = (f: number, loud: number, fades: number) => {
    const step = (2 * Math.PI * f) / RATE, turn = 2 * Math.cos(step), fall = Math.exp(-fades / RATE);
    // The next point on a sine from the last two, far quicker than asking for each
    let last = -Math.sin(step), now = 0, a = loud;
    // …and no further than it can be heard, which for the high ones is a small part of the way
    for (let i = 0; i < length && a > 4e-5; i++) {
      out[i] += now * a;
      const next = turn * now - last;
      last = now;
      now = next;
      a *= fall;
    }
  };
  for (let n = 1; n <= 40; n++) {
    const f = base * n * Math.sqrt(1 + stiff * n * n);
    if (f > 11000) break;
    const struck = Math.abs(Math.sin((Math.PI * n) / 8)) * 0.92 + 0.08, felt = Math.exp(-(f - base) / (1150 + base * 0.35));
    // The board under the strings can't move enough air for the lowest
    const board = f ** 2 / (f ** 2 + 75 ** 2);
    const loud = (struck * felt * board * (n === 1 ? 1 : 0.75 + random() * 0.5)) / n ** 1.15;
    if (loud < 4e-4) continue;
    const fades = 0.52 * 2 ** ((note - 60) / 20) + f / 1050, apart = 1 + 0.00022 + random() * 0.0002;
    ring(f, loud * 0.62, fades * 2.1);
    ring(f * apart, loud * 0.3, fades * 0.62);
    if (n <= 8 && note > 32) ring(f / apart, loud * 0.14, fades * 0.45);
  }
  const top = out.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
  // The wood: a few low knocks of its own, and a breath of felt
  for (const [f, loud, fades] of [[92, 0.1, 26], [148, 0.075, 34], [231, 0.05, 46], [410, 0.022, 70]]) ring(f, loud * top, fades);
  let felt = 0;
  for (let i = 0; i < RATE * 0.05; i++) {
    felt += (random() * 2 - 1 - felt) * 0.16;
    out[i] += felt * top * 0.09 * Math.exp(-i / (RATE * 0.008));
  }
  const peak = out.reduce((most, v) => Math.max(most, Math.abs(v)), 0), end = length * 0.3;
  // A big string is slower to get going. Out to nothing at the end, so neither end clicks
  const rise = RATE * (0.0012 + 0.0022 * 2 ** ((LOWEST - note) / 24));
  for (let i = 0; i < length; i++) out[i] *= (0.9 / peak) * Math.min(1, i / rise) * Math.min(1, (length - 1 - i) / end);
  return out;
};

/** The room and the piano's own body, left and right: hundreds of echoes that die away, the high ones first */
export const room = (seconds = 1.7): [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] => {
  const side = (seed: number) => {
    const random = dice(seed), length = Math.round(seconds * RATE), out = new Float32Array(length);
    let soft = 0, slow = 0, sum = 0;
    for (let i = 0; i < length; i++) {
      const t = i / RATE;
      soft += (random() * 2 - 1 - soft) * (0.1 + 0.45 * Math.exp(-t * 5));
      // Without the rumble
      slow += (soft - slow) * 0.02;
      out[i] = (soft - slow) * Math.min(1, t / 0.004) * (Math.exp(-t * 4.2) + 1.6 * Math.exp(-t * 26));
      sum += out[i] ** 2;
    }
    return out.map(v => v / Math.sqrt(sum));
  };
  return [side(4211), side(9973)];
};

/** A note of the record's tune: when, in beats, for how long, and how loud */
export interface Beat { at: number; note: number; long: number; loud: number }
export const TEMPO = 74;
/** Eight slow bars, made up for it: a rolling left hand, and a tune that leaves room */
export const RECORD: { beats: number; notes: Beat[] } = (() => {
  const chords = [[48, 55, 64, 71], [45, 52, 60, 67], [41, 53, 60, 64], [43, 53, 59, 64], [48, 55, 64, 71], [40, 52, 59, 67], [41, 53, 57, 64], [43, 50, 57, 65]];
  const tune: [bar: number, beat: number, note: number, long: number][] = [
    [0, 1, 76, 1], [0, 2.5, 74, 0.5], [0, 3, 71, 1], [1, 0.5, 72, 1.5], [1, 3, 67, 1], [2, 1, 69, 1], [2, 2, 72, 1], [2, 3.5, 76, 1.5], [3, 1.5, 74, 2],
    [4, 1, 79, 1], [4, 2.5, 76, 0.5], [4, 3, 74, 1], [5, 0.5, 71, 1.5], [5, 3, 74, 1], [6, 1, 72, 1], [6, 2, 69, 1], [6, 3, 67, 1], [7, 1, 69, 1], [7, 2.5, 71, 1.5]
  ];
  const notes: Beat[] = [];
  chords.forEach((chord, bar) => {
    chord.forEach((note, i) => notes.push({ at: bar * 4 + i * 0.5, note, long: 3.6 - i * 0.5, loud: i ? 0.26 : 0.4 }));
    notes.push({ at: bar * 4 + 2.5, note: chord[2], long: 1.4, loud: 0.2 }, { at: bar * 4 + 3, note: chord[1], long: 1, loud: 0.2 });
  });
  for (const [bar, beat, note, long] of tune) notes.push({ at: bar * 4 + beat, note, long, loud: 0.46 });
  return { beats: chords.length * 4, notes: notes.sort((a, b) => a.at - b.at) };
})();

/** Tunes that do something when they are played, in any key: both older than anyone's rights to them */
const TUNES = {
  twinkle: [0, 0, 7, 7, 9, 9, 7],
  joy: [4, 4, 5, 7, 7, 5, 4, 2]
};
export type Tune = keyof typeof TUNES;
/** Hears each note as it is played, and says so when the last few were one of the tunes */
export const createEar = () => {
  let heard: number[] = [];
  return (note: number): Tune | undefined => {
    heard = [...heard, note].slice(-8);
    const found = (Object.keys(TUNES) as Tune[]).find(name => {
      const tune = TUNES[name], last = heard.slice(-tune.length);
      return last.length === tune.length && last.every((n, i) => n - last[0] === tune[i] - tune[0]);
    });
    if (found) heard = [];
    return found;
  };
};
