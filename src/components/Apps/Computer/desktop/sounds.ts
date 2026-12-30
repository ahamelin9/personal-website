// The small desktop's sounds, as short lists of notes: beeps and sweeps like
// the ones games of the time made, all made up for it. Pure: speaker.ts
// plays them.

/** One note: when it starts and how long it lasts, in seconds, and its pitch, sliding to `to` if there is one */
export interface Note { at: number; long: number; from: number; to?: number; wave: 'square' | 'triangle' | 'sine' | 'noise'; loud: number }

export const beep = (from: number, long: number, loud = 0.5, at = 0, to?: number, wave: Note['wave'] = 'square'): Note => ({ at, long, from, to, wave, loud });
/** Notes one after another, each so long */
export const tune = (pitches: number[], each: number, loud = 0.5, wave: Note['wave'] = 'square') => pitches.map((p, i) => beep(p, each * 0.9, loud, i * each, undefined, wave));

export const SOUNDS = {
  // Starting up: a soft chord that opens out from the bottom
  chime: [147, 220, 294, 440, 587].map((p, i) => beep(p, 2 - i * 0.12, 0.42, i * 0.05, undefined, i % 2 ? 'triangle' : 'sine')),
  over: tune([392, 330, 262, 196], 0.13, 0.45),
  level: tune([392, 494, 587, 784], 0.08, 0.45),
  // Snake
  bite: [beep(330, 0.07, 0.45, 0, 660)],
  // Bricks
  bat: [beep(220, 0.05, 0.4)],
  brick: [beep(523, 0.05, 0.4), beep(784, 0.05, 0.3, 0.03)],
  miss: [beep(240, 0.3, 0.45, 0, 90)],
  // Mines
  click: [beep(900, 0.02, 0.25)],
  boom: [beep(0, 0.7, 0.9, 0, undefined, 'noise'), beep(110, 0.5, 0.6, 0, 35, 'triangle')],
  // Pac-Man: the two halves of a munch, by turns
  munch: [beep(250, 0.055, 0.55, 0, 420, 'triangle')],
  crunch: [beep(420, 0.055, 0.55, 0, 250, 'triangle')],
  power: [0, 1, 2].map(i => beep(180, 0.1, 0.4, i * 0.11, 420)),
  gulp: [beep(200, 0.26, 0.45, 0, 1300)],
  cherry: tune([660, 880, 1175], 0.06, 0.4),
  ready: tune([330, 415, 494, 415, 554, 659], 0.15, 0.35),
  caught: [0, 1, 2, 3, 4].map(i => beep(700 - i * 110, 0.17, 0.42, 0.3 + i * 0.18, 380 - i * 70)),
  // Tetris
  turn: [beep(480, 0.03, 0.25)],
  land: [beep(130, 0.08, 0.6, 0, 60, 'triangle')],
  row: tune([523, 659, 784], 0.07, 0.45),
  four: tune([523, 659, 784, 1047, 784, 1047], 0.07, 0.5),
  // Word Processor: a key, a guess that won't do, and each letter as it turns over
  tap: [beep(1150, 0.018, 0.22), beep(500, 0.03, 0.2, 0.012, 380, 'triangle')],
  nope: [beep(170, 0.09, 0.4), beep(150, 0.12, 0.4, 0.11)],
  inplace: [beep(880, 0.11, 0.4, 0, undefined, 'triangle')],
  elsewhere: [beep(587, 0.1, 0.4, 0, undefined, 'triangle')],
  absent: [beep(262, 0.08, 0.35, 0, undefined, 'triangle')],
  solved: tune([523, 659, 784, 1047, 1319], 0.09, 0.4),
  // Space Invaders
  shot: [beep(980, 0.09, 0.3, 0, 260)],
  blast: [beep(0, 0.16, 0.5, 0, undefined, 'noise'), beep(190, 0.14, 0.35, 0, 60, 'triangle')],
  // Frogger
  hop: [beep(300, 0.05, 0.4, 0, 520, 'triangle')],
  splash: [beep(0, 0.35, 0.4, 0, undefined, 'noise'), beep(420, 0.3, 0.35, 0, 110, 'triangle')],
  // Mini Golf
  putt: [beep(700, 0.03, 0.5, 0, 420, 'triangle')],
  cup: [beep(300, 0.05, 0.45, 0, 220, 'triangle'), beep(260, 0.05, 0.4, 0.07, 190, 'triangle'), ...tune([523, 659, 784], 0.08, 0.35).map(n => ({ ...n, at: n.at + 0.18 }))],
  boing: [beep(210, 0.16, 0.5, 0, 620, 'triangle')],
  warp: [beep(1400, 0.14, 0.3, 0, 240, 'sine'), beep(240, 0.18, 0.3, 0.14, 1400, 'sine')],
  launch: [beep(170, 0.24, 0.3, 0, 900), beep(0, 0.2, 0.25, 0, undefined, 'noise')],
  ghost: [beep(330, 0.5, 0.35, 0, 620, 'sine'), beep(620, 0.6, 0.35, 0.5, 260, 'sine')],
  thrown: [beep(200, 0.3, 0.4, 0, 1100, 'triangle'), beep(520, 0.08, 0.3, 0.3), beep(390, 0.12, 0.3, 0.39)],
  // Things in the room
  switch: [beep(1500, 0.012, 0.3), beep(900, 0.02, 0.2, 0.012)],
  whoosh: [beep(0, 0.9, 0.5, 0, undefined, 'noise'), beep(160, 0.9, 0.2, 0, 330, 'triangle')],
  squawk: [beep(520, 0.12, 0.35, 0, 380, 'triangle'), beep(560, 0.12, 0.35, 0.2, 360, 'triangle'), beep(500, 0.2, 0.35, 0.4, 330, 'triangle')],
  shimmer: tune([784, 988, 1175, 1568, 1976], 0.11, 0.25, 'sine'),
  cha: [0, 0.32, 0.64, 0.8, 0.96, 1.28, 1.6, 1.76, 1.92].map((at, i) => beep(i % 5 > 1 ? 392 : 294, 0.09, 0.35, at, undefined, 'triangle')),
  burner: [beep(0, 0.7, 0.22, 0, undefined, 'noise'), beep(0, 0.8, 0.26, 1.2, undefined, 'noise')],
  page: [beep(0, 0.09, 0.22, 0, undefined, 'noise'), beep(196, 0.07, 0.25, 0.05, 150, 'triangle')]
} as const satisfies Record<string, Note[]>;
export type SoundName = keyof typeof SOUNDS;
