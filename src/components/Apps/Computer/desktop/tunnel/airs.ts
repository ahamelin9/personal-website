// Tunnel Hopper's tunes, all our own: one for the first screen and one for each
// theme (Alex, 2026-12-31). All data, so another is an entry here; band.ts plays
// them, and `computer-music.mjs` lets you hear one without the game. Pure.

/** The steps of each scale, in keys of a piano from its first note */
const SCALES = {
  bright: [0, 2, 4, 5, 7, 9, 11],
  dreamy: [0, 2, 4, 6, 7, 9, 11],
  sad: [0, 2, 3, 5, 7, 8, 10],
  cool: [0, 2, 3, 5, 7, 9, 10],
  spooky: [0, 2, 3, 5, 7, 8, 11],
  fierce: [0, 1, 3, 5, 7, 8, 10]
} as const;

export interface Air {
  scale: readonly number[];
  /** The first note of its scale, where the tune is, as MIDI numbers them */
  root: number;
  /** How quick beside the others, and how much longer the first of two sixteenths is than the second */
  pace?: number;
  swing?: number;
  /** For each of eight bars: the note of the scale its chord is built on */
  chords: readonly number[];
  /** Eight bars of eight: a note of the scale from 0, on into the next octave and the one after (a is 10), `-` to hold it and `.` for nothing */
  tune: readonly string[];
  wave: 'square' | 'triangle' | 'sine';
  /** Which notes of the chord ripple under it, 0 to 3, over eight sixteenths */
  ripple: string;
  /** Sixteen sixteenths of drums, at first and later on: kick, snare, hat, open hat, tom, wood */
  light: string;
  beat: string;
  /** The bass while somebody shoots: sixteen sixteenths, in keys of the piano over the first note (a is 10) */
  hunt: string;
}

/**
 * The game's own few notes: hop, hop, leap, and down again. Every tunnel begins with them, in its own scale and on its
 * own instrument, and so does the tune of the first screen, so that they are what is remembered (Alex: "iconic").
 * `tunnel-over`, `tunnel-best` and `further` in sounds.ts are the same.
 */
export const HOOK = ['2.4.9--8', '7-----..'];

export const HOME: Air = {
  scale: SCALES.bright, root: 67, chords: [0, 5, 3, 4, 0, 5, 4, 0], wave: 'triangle', ripple: '01232123',
  tune: [...HOOK, 'a-7-5-7-', '8-6-4---', ...HOOK, 'b-8-6-8-', '7-----..'],
  light: '................', beat: '................', hunt: '................'
};

export const AIRS: Readonly<Record<string, Air>> = {
  space: {
    scale: SCALES.dreamy, root: 74, chords: [0, 1, 0, 4, 0, 1, 5, 4], wave: 'square', ripple: '02130213',
    tune: ['4---2-4-', '5---3-1-', '4-2-0---', '1-4-6---', '7---4-2-', '3-5-8---', '7-5-2-5-', '4-----..'],
    light: 'k...h...k...h...', beat: 'k.h.s.h.k.k.s.h.', hunt: '0000110066001100'
  },
  ice: {
    scale: SCALES.sad, root: 69, pace: 0.96, chords: [0, 5, 2, 6, 0, 5, 2, 6], wave: 'sine', ripple: '32103210',
    tune: ['7-4-2-4-', '5-2-0-2-', '6-4-2-4-', '3-1-6---', '9-7-4-7-', '9-7-5---', 'b-9-6-9-', '8-6-3---'],
    light: 'h...h...h...h.h.', beat: 'k.h.h.s.k.h.k.s.', hunt: '0.0.1.0.0.0.3.1.'
  },
  candy: {
    scale: SCALES.bright, root: 72, pace: 1.04, swing: 0.16, chords: [0, 3, 4, 0, 5, 3, 4, 0], wave: 'square', ripple: '0.2.1.2.',
    tune: ['4.4.2.0.', '5.5.3.0.', '4.6.8.6.', '7---4...', '9.9.7.5.', '7.5.3.5.', '8.6.4.6.', '7---....'],
    light: 'k...w...k...w...', beat: 'k..hs..hk.khs..h', hunt: '0..00..11..00.6.'
  },
  jungle: {
    scale: SCALES.cool, root: 67, swing: 0.1, chords: [0, 0, 3, 0, 6, 6, 4, 0], wave: 'square', ripple: '0.12.02.',
    tune: ['0..2..4.', '7..4.2..', '5..3..0.', '2..4....', '6..8..6.', '3..1.3..', '4..6..4.', '0--.....'],
    light: 'k..t..w.k..t..w.', beat: 'k.wtk.wtk.wtt.tt', hunt: '0.0.3.0.0.0.1.6.'
  },
  sea: {
    scale: SCALES.bright, root: 63, pace: 0.88, chords: [0, 5, 3, 4, 0, 2, 3, 4], wave: 'triangle', ripple: '01210121',
    tune: ['2---4---', '5---7---', 'a-9-7-5-', '4-----..', '7---4---', '6---4-2-', '3-5-7-5-', '8---6---'],
    light: 'h.......h.......', beat: 'k..h..h.s..h..h.', hunt: '0...0.1.0...6.5.'
  },
  castle: {
    scale: SCALES.spooky, root: 72, pace: 0.94, chords: [0, 3, 4, 0, 5, 3, 4, 0], wave: 'triangle', ripple: '03210321',
    tune: ['0-2-4-2-', '3-5-7-5-', '6-4-1-4-', '2---0---', '7-9-7-5-', 'a-7-5-3-', '8-6-4-6-', '7-----..'],
    light: 'k.......w.......', beat: 'k..wh..wk.k.s..w', hunt: '0.6.0.6.0.5.4.1.'
  },
  neon: {
    scale: SCALES.sad, root: 64, pace: 1.06, chords: [5, 6, 0, 0, 5, 6, 2, 4], wave: 'square', ripple: '01230123',
    tune: ['7-7.5.2-', '8-8.6.3-', '9-7.4.7-', '4-2-0-..', '7-7.9.7-', '8-6.8.a-', 'b-9.6.9-', '8-6-4-..'],
    light: 'k...k...k...k...', beat: 'k.o.s.o.k.o.s.oh', hunt: '0033003300661133'
  },
  volcano: {
    scale: SCALES.fierce, root: 62, chords: [0, 1, 0, 6, 0, 1, 6, 0], wave: 'square', ripple: '00100020',
    tune: ['0.0.2.4.', '5-3-1---', '4.4.2.0.', '1-6-3---', '7.7.4.2.', '8-5-3---', 'a-8-6-3-', '0-----..'],
    light: 'k..t..k.k..t....', beat: 'k.kts.t.k.kts.tt', hunt: '0010001000600051'
  },
  clock: {
    scale: SCALES.bright, root: 70, swing: 0.08, chords: [0, 4, 3, 4, 0, 4, 3, 0], wave: 'sine', ripple: '0.2.0.3.',
    tune: ['4-2-0-2-', '6-4-1-4-', '5-3-0-3-', '8-6-4---', '9-7-4-7-', '8-6-4-6-', '7-5-3-5-', '7---....'],
    light: 'w...w...w...w...', beat: 'k.w.s.w.k.w.s.ww', hunt: '0..0..0.1..1..6.'
  },
  inside: {
    scale: SCALES.sad, root: 66, pace: 1.02, chords: [0, 6, 3, 0, 0, 6, 5, 4], wave: 'square', ripple: '03132313',
    tune: ['0.4.7.4.', '6.8.a.8.', '7.5.3.5.', '4.2.0...', 'b.9.7.9.', 'a.8.6.8.', '9.7.5.7.', '8-6-4---'],
    light: 'k..h..k...h.k...', beat: 'k.hhs.hkk.hhs.hs', hunt: '01000600010003a1'
  }
};
