// How a sound is written down: a list of notes. sounds.ts and voices.ts are
// made of them, and speaker.ts plays them. Pure.

/** One note: when it starts and how long it lasts, in seconds, and its pitch, sliding to `to` if there is one. Noise has no pitch: with one, only what is above it is heard, as a cymbal is, and with 0 only what is low */
export interface Note { at: number; long: number; from: number; to?: number; wave: 'square' | 'triangle' | 'sine' | 'noise'; loud: number; /** Dies away like a string, however short: one that holds and stops is a beep */ plucked?: true; /** Trembles a little once it has been held, as a singer's does */ sways?: true }

export const beep = (from: number, long: number, loud = 0.5, at = 0, to?: number, wave: Note['wave'] = 'square'): Note => ({ at, long, from, to, wave, loud });
/** Notes one after another, each so long */
export const tune = (pitches: readonly number[], each: number, loud = 0.5, wave: Note['wave'] = 'square') => pitches.map((p, i) => beep(p, each * 0.9, loud, i * each, undefined, wave));
/** The same, that much later */
export const later = (by: number, notes: readonly Note[]) => notes.map(n => ({ ...n, at: n.at + by }));
/** A breath of noise: a splash, a scrape, paper */
export const hiss = (long: number, loud: number, at = 0) => beep(0, long, loud, at, undefined, 'noise');

/** A moment of music, how long it is until the next, in seconds, and whether it is heard as if through a wall */
export interface Moment { long: number; notes: readonly Note[]; dull?: boolean }
/** Music under a game. speaker.ts asks for the next moment just before it is to be heard, so it can follow whatever is going on */
export interface Band { next: () => Moment }
