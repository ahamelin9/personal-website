// Plays Tunnel Hopper's tunes (airs.ts) and follows the game (Alex, 2026-12-31).
// The further you get, the quicker it is and the more there is of it. While
// somebody shoots, the tune is gone, and there is a bass that goes round and
// round, drums and a siren: not more of the same, but something else. All of it
// changes on a beat. Pure: it says what to play, and speaker.ts plays it.
import { pitch } from '../../music';
import { beep, type Band, type Moment, type Note } from '../notes';
import { HOOK, type Air } from './airs';
import { paceAt } from './track';

/** What there is to follow, looked at before every moment of it */
export interface Mood {
  air: Air;
  /** Rows along, or none on the first screen and after a game */
  at?: number;
  /** How much quicker it is here */
  quick?: number;
  /** Somebody who shoots is on the way (0), or shooting: from 1 to 2 as its shots go */
  foe?: number;
  dazed?: boolean;
  /** Nearly as far as ever before: from 0 to 1, as they pass it */
  closing?: number;
}

/** Rows along at which there is more of it: 1,000 feet, 2,500, 5,000, 8,000 and 12,000 */
export const MORE = [50, 125, 250, 400, 600];
export const partsAt = (at: number) => MORE.filter(row => at >= row).length;
/** Beats a minute: a hop is a little longer than one at first, and two much later */
export const tempoAt = (at: number, { pace = 1 }: Air, quick = 1) => (64 + 8.4 * paceAt(at)) * pace * Math.sqrt(quick);
/** On the first screen: how quick, and how many times through before it leaves you in peace */
export const CALM = { tempo: 92, rounds: 3 };
const BAR = 16, ROUND = 8 * BAR;

const DIGITS = '0123456789abcdef';
/** The pitch of a note of its scale, counted on into the next octaves */
const noteOf = ({ scale, root }: Air, degree: number) => root + 12 * Math.floor(degree / 7) + scale[((degree % 7) + 7) % 7];
/** The notes of a chord, upwards, and round again an octave up */
const chordOf = (on: number, i: number) => on + [0, 2, 4][((i % 3) + 3) % 3] + 7 * Math.floor(i / 3);
const low = (note: number) => { while (note > 51) note -= 12; return note; };

/** Each has something in it that a phone's speaker can play */
const DRUMS: Readonly<Record<string, readonly Note[]>> = {
  k: [beep(150, 0.11, 0.42, 0, 48, 'sine'), beep(460, 0.03, 0.16, 0, 160, 'triangle')],
  s: [beep(1600, 0.1, 0.15, 0, undefined, 'noise'), beep(330, 0.05, 0.14, 0, 190, 'triangle')],
  h: [beep(7000, 0.03, 0.07, 0, undefined, 'noise')],
  o: [beep(6000, 0.1, 0.06, 0, undefined, 'noise')],
  t: [beep(340, 0.12, 0.24, 0, 170, 'triangle')],
  w: [beep(1250, 0.03, 0.12, 0, 1100, 'triangle')]
};
const CRASH = beep(3500, 0.9, 0.13, 0, undefined, 'noise');
/** The tune alone has to carry it at first, and less as more joins in */
const TUNE = [0.23, 0.21, 0.19, 0.18, 0.18, 0.18];
/** Seconds after the beat, a few thousandths: nobody plays like a clock */
const late = (s: number) => [0, 0.007, 0.003, 0.009, 0.001, 0.006, 0.004, 0.008][(s * 5) % 8];
const plucked = (note: Note): Note => ({ ...note, plucked: true });
const louder = (by: number, notes: readonly Note[]) => notes.map(n => ({ ...n, loud: n.loud * by }));

export interface TunnelBand extends Band {
  /** From the start of the tune */
  begin: () => void;
  /** Somebody is still there: the first screen's goes on */
  stir: () => void;
  /** Further than ever: the hook, from the next beat, with all there is */
  cheer: () => void;
  /** In tune with what is playing: coming down, and the so many-th coin in a row */
  hop: () => Note[];
  coin: (nth: number) => Note[];
}

export const createBand = (look: () => Mood): TunnelBand => {
  /** Sixteenths since the tune, or whatever else, began */
  let n = 0, heard = 0, parts = 0, hops = 0, air: Air | undefined, was = '', chord = 0, fresh = true, cheering = false;
  /** The hook comes first, before the tune */
  let opening = false;

  /** Under the tune, all the way through: what it is built on */
  const bass = (a: Air, s: number, step: number): Note[] => {
    const note = pitch(low(noteOf(a, chord))), play = (at: number, long: number, loud: number) => [beep(at, long * step * 0.95, loud * 1.25, 0, undefined, 'triangle'), beep(at, long * step * 0.95, loud * 0.4)].map(plucked);
    if (parts < 2) return s === 0 ? play(note, 6, 0.2) : s === 8 ? play(note, 4, 0.18) : s === 14 && parts ? play(note, 2, 0.14) : [];
    if (parts < 3) return s % 2 ? [] : play(note, 1.6, s % 4 ? 0.12 : 0.16);
    // Up and down an octave
    return s % 2 ? [] : play(s % 4 ? note * 2 : note, 1.5, s % 4 ? 0.11 : 0.17);
  };
  const ripple = (a: Air, s: number, step: number): Note[] => {
    const twice = parts >= 4, sign = a.ripple[(twice ? s : s >> 1) % 8];
    if (sign === '.' || (!twice && s % 2)) return [];
    // Leaning on the beat, and lightly over what is between, as a hand does
    const loud = (twice ? 0.1 : parts ? 0.12 : 0.08) * (s % 4 === 0 ? 1.15 : s % 2 === 0 ? 0.85 : 0.5);
    return [plucked(beep(pitch(noteOf(a, chordOf(chord, Number(sign)) - (twice ? 0 : 7))), step * (twice ? 1.6 : 2.2), loud, late(s), undefined, 'triangle'))];
  };
  /** `round`: every other time through, another instrument has it */
  const tune = (a: Air, bar: number, s: number, step: number, loud: number, round = 0, lines = a.tune): Note[] => {
    if (s % 2) return [];
    const line = lines[bar], at = s / 2, degree = DIGITS.indexOf(line[at]);
    if (degree < 0) return [];
    let long = 1;
    while (line[at + long] === '-') long++;
    const up = parts >= 5 ? 2 : 0, seconds = long * 2 * step * 0.95, note = pitch(noteOf(a, degree) + up), when = s ? late(s) : 0;
    const strong = loud * (s % 8 === 0 ? 1.1 : s % 4 === 0 ? 1 : 0.84), held = seconds > 0.3, wave = round % 2 ? (a.wave === 'triangle' ? 'sine' : 'triangle') : a.wave;
    const play = (on: number, long: number, loud: number, at: number, wave: Note['wave']): Note => ({ ...beep(on, long, loud, at, undefined, wave), plucked: true, ...(held && long > 0.3 ? { sways: true } : {}) });
    return [
      // A square alone buzzes, so there is a rounder one with it
      ...(wave === 'square' ? [play(note, seconds, strong * 0.55, when, 'square'), play(note, seconds, strong * 1.25, when, 'triangle')] : [play(note, seconds, strong * 1.5, when, wave)]),
      // Again, further off, and later on another under what is held
      ...(parts >= 1 ? [play(note, Math.min(seconds, step * 2), strong * 0.4, when + step * 3, 'triangle')] : []),
      ...(parts >= 3 && long > 1 ? [play(pitch(noteOf(a, degree - 2) + up), seconds, strong * 0.55, when, 'triangle')] : [])
    ];
  };
  const drums = (a: Air, bar: number, s: number): Note[] => {
    const notes = [...(DRUMS[(parts >= 2 ? a.beat : a.light)[s]] ?? [])];
    if (parts >= 4 && s % 2) notes.push(...louder(0.45, DRUMS.h));
    if (parts >= 5 && s % 4 === 2) notes.push(...louder(1.3, DRUMS.o));
    // Into the next four bars
    if (parts >= 2 && bar % 4 === 3 && s >= 12) notes.push(...louder(0.6 + (s - 12) * 0.12, DRUMS[s % 2 ? 't' : 's']));
    return notes;
  };
  /** Up and up, with a roll that swells, until they are past it */
  const closer = (a: Air, s: number, step: number, closing: number): Note[] => [
    ...(s % 2 ? [] : [plucked(beep(pitch(noteOf(a, chordOf(chord, Math.floor(closing * 5)) + 7)), step * 1.8, 0.05 + closing * 0.09, 0, undefined, 'triangle'))]),
    ...louder(0.15 + closing * 0.55, DRUMS.s)
  ];
  const hunted = (a: Air, foe: number, step: number): Note[] => {
    const s = n % BAR, bar = Math.floor(n / BAR), root = low(a.root), notes: Note[] = [];
    // On its way: one low note, and a roll that swells
    if (foe < 1) return [...(s % 8 === 0 ? [beep(pitch(root), step * 7, 0.17), beep(pitch(root + 1), step * 7, 0.06)] : []), ...louder(Math.min(1, 0.3 + n * 0.06), DRUMS.s)];
    const degree = DIGITS.indexOf(a.hunt[s]);
    if (degree >= 0) notes.push(beep(pitch(root + degree), step * 0.85, s % 4 ? 0.17 : 0.21), beep(pitch(root + degree + 12), step * 0.6, 0.08));
    notes.push(...louder(1.3, DRUMS['k..t..k.t..k..tt'[s]] ?? []));
    if (foe > 1.4 && s % 2 === 0) notes.push(...louder(0.7, DRUMS.s));
    // A chord that belongs nowhere, stabbed
    if (s === 0 || s === 6) for (const up of [24, 30, 37]) notes.push(beep(pitch(root + up), step * 1.1, 0.075));
    // And a siren, higher with every bar and every shot
    if (s % 4 === 0) notes.push(beep(pitch(root + 36 + bar + Math.round((foe - 1) * 4) + (s % 8 ? 1 : 0)), step * 3.4, 0.065));
    return notes;
  };

  return {
    stir: () => { heard = 0; },
    cheer: () => {
      was = 'cheer';
      cheering = true;
    },
    begin: () => {
      n = heard = parts = 0;
      was = '';
      fresh = true;
      cheering = false;
    },
    hop: () => {
      // Round the chord, so that no two after one another are the same
      const on = air ? pitch(noteOf(air, chordOf(chord, [0, 2, 1, 3][hops++ % 4]))) : 660;
      return [beep(on, 0.09, 0.2, 0, on * 1.02, 'sine')];
    },
    coin: nth => {
      const at = (i: number) => (air ? pitch(noteOf(air, chordOf(chord, i) + 7)) : 1175 * (i % 2 ? 1.5 : 1)), up = Math.min(nth, 5);
      return [beep(at(up), 0.05, 0.28, 0, undefined, 'triangle'), beep(at(up + 1), 0.16, 0.28, 0.05, undefined, 'triangle')];
    },
    next: (): Moment => {
      const mood = look(), { at, foe, dazed, closing } = mood, calm = at === undefined;
      if (n % 4 === 0) {
        // Something else from the next beat on: the first screen, another tunnel, somebody who shoots or no longer
        const now = `${calm} ${mood.air.root} ${mood.air.chords} ${foe === undefined ? '' : foe < 1 ? 'comes' : 'shoots'}`;
        if (now !== was) {
          fresh = was !== '';
          if (was !== 'cheer') cheering = false;
          was = now;
          opening = !calm && foe === undefined;
          air = mood.air;
          n = heard = 0;
        } else if (opening && n === HOOK.length * BAR) {
          // And on into the tune
          opening = cheering = fresh = false;
          n = 0;
        }
      }
      const a = air ?? mood.air, s = n % BAR, bar = Math.floor(n / BAR) % 8;
      if (s === 0) {
        parts = calm ? 0 : partsAt(at);
        chord = foe === undefined && !opening ? a.chords[bar] : 0;
      }
      const beat = 60 / (calm ? CALM.tempo : tempoAt(at, a, mood.quick)), step = beat / 4;
      const notes: Note[] = [];
      if (calm) {
        if (heard++ < CALM.rounds * ROUND) {
          notes.push(...tune(a, bar, s, step, 0.18), ...louder(0.8, bass(a, s, step)));
          if (s % 2 === 0 && a.ripple[s >> 1] !== '.') notes.push(beep(pitch(noteOf(a, chordOf(chord, Number(a.ripple[s >> 1])) - 7)), step * 1.6, 0.13, 0, undefined, 'triangle'));
        }
      } else if (foe !== undefined) notes.push(...hunted(a, foe, step));
      else if (dazed) {
        // Your head is ringing: a heartbeat, and the rest a long way off
        notes.push(...bass(a, s, step), ...ripple(a, s, step), ...(s % 8 === 0 || s % 8 === 3 ? DRUMS.k : []));
      } else {
        notes.push(...bass(a, s, step), ...ripple(a, s, step), ...drums(a, bar, s));
        if (opening) notes.push(...tune(a, bar, s, step, TUNE[parts] * 1.2, 0, HOOK));
        else notes.push(...tune(a, bar, s, step, TUNE[parts], Math.floor(n / ROUND)));
        // An octave up as well, and bells
        if (cheering) notes.push(...tune({ ...a, root: a.root + 12, wave: 'sine' }, bar, s, step, 0.1, 0, HOOK).slice(0, 1), ...(s % 2 ? [] : [plucked(beep(pitch(noteOf(a, chordOf(0, 3 + (s >> 1) % 4) + 7)), step * 1.5, 0.05, 0, undefined, 'sine'))]));
        if (closing) notes.push(...closer(a, s, step, closing));
      }
      if (n === 0 && fresh && !calm) notes.push(foe !== undefined && foe < 1 ? { ...CRASH, long: 0.5 } : CRASH);
      const { swing = 0 } = a, off = calm ? 0 : swing;
      n++;
      return { long: step * (s % 2 ? 1 - off : 1 + off), notes, dull: !!dazed && foe === undefined };
    }
  };
};
