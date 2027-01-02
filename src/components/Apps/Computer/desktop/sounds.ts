// The small desktop's sounds, as short lists of notes: beeps and sweeps like
// the ones games of the time made, all made up for it. Pure: speaker.ts
// plays them.

import { beep, hiss, later, tune, type Note } from './notes';
import type { Ink } from './pen';
import { VOICES } from './voices';

export { beep, tune, type Note } from './notes';

/** Paint: each colour is a note, dark to bright, on a scale with no two that clash, so any picture sounds all right */
const SCALE: Record<Ink, number> = {
  black: 196, brown: 220, purple: 262, blue: 294, slate: 330, green: 392, teal: 440, red: 523,
  orange: 587, pink: 659, silver: 784, sky: 880, lime: 1047, mist: 1175, yellow: 1319, white: 1568
};
/** A phone's speaker hardly plays what is under 400, so the dark ones have the same note an octave up as well, and the darkest two octaves */
const inks = Object.fromEntries(Object.entries(SCALE).map(([ink, pitch]) => [`ink-${ink}`, [beep(pitch, 0.13, 0.3, 0, undefined, 'triangle'), ...(pitch < 400 ? [beep(pitch * 2, 0.13, 0.3 - pitch / 2000, 0, undefined, 'triangle')] : []), ...(pitch < 250 ? [beep(pitch * 4, 0.13, 0.08, 0, undefined, 'triangle')] : [])]])) as Record<`ink-${Ink}`, Note[]>;

// ---- What is put down sounds of what it is made of (Alex, 2026-12-30), and of how hard it lands. Never low
// alone: a phone's speaker hardly plays what is under 400 (computer-loudness.mjs, the know-how skill)
const each = <N extends string, K extends number>(name: N, of: readonly K[], notes: (n: number) => Note[]) =>
  Object.fromEntries(of.map(n => [`${name}-${n}`, notes(n)])) as Record<`${N}-${K}`, Note[]>;
const ROWS = [1, 2, 3, 4, 5, 6] as const, KNOCKS = [1, 2, 3] as const, RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] as const;
/** Plastic on plastic, after a fall of so many rows, and then its rattle */
const discs = each('disc', ROWS, n => {
  const clack = (loud: number, at: number) => [beep(760 - n * 45, 0.024, loud, at, 380 - n * 20, 'triangle'), hiss(0.016, loud * 0.6, at)];
  return [...clack(0.3 + n * 0.05, 0), ...clack(0.14 + n * 0.02, 0.07), ...(n > 2 ? clack(0.05 + n * 0.015, 0.115) : [])];
});
/** A golf ball off a wall */
const tocks = each('tock', KNOCKS, n => [beep(560 + n * 60, 0.03, 0.1 + n * 0.13, 0, 330 + n * 30, 'triangle')]);
/** A card home: up a scale from the ace to the king */
const STEPS = [0, 2, 4, 5, 7, 9, 11];
const homes = each('home', RANKS, n => [hiss(0.025, 0.22), beep(523 * 2 ** ((STEPS[(n - 1) % 7] + 12 * Math.floor((n - 1) / 7)) / 12), 0.1, 0.32, 0.015, undefined, 'triangle')]);
/** A chain, link by link: each a step up, and the last rings */
const LINKS = [1, 2, 3, 4, 5] as const;
const links = each('link', LINKS, n => [beep([523, 659, 784, 988, 1319][n - 1], n === 5 ? 0.5 : 0.12, 0.36, 0, undefined, 'triangle'), hiss(0.014, 0.3), ...(n === 5 ? tune([1568, 2093, 2637], 0.07, 0.18, 'sine') : [])]);
const nearest = <K extends number>(of: readonly K[], n: number) => of[Math.min(of.length, Math.max(1, n)) - 1];
/** Ball against ball, and against the side, by how hard */
const HITS = [1, 2, 3, 4] as const;
const knocks = each('knock', HITS, n => [beep(2100, 0.022, n * 0.16, 0, 1500, 'triangle'), hiss(0.012, n * 0.1)]);
const rails = each('rail', HITS, n => [beep(330, 0.05, n * 0.16, 0, 200, 'triangle'), beep(660, 0.03, n * 0.11, 0, 400, 'triangle')]);
const hops = each('hop', HITS, n => [beep(1500, 0.03, n * 0.14, 0, 1050, 'triangle'), hiss(0.01, n * 0.1)]);
export const hopSound = (part: number) => `hop-${nearest(HITS, Math.ceil(part * 3))}` as const;
export const knockSound = (part: number) => `knock-${nearest(HITS, Math.ceil(part * HITS.length))}` as const;
export const railSound = (part: number) => `rail-${nearest(HITS, Math.ceil(part * HITS.length))}` as const;
export const discSound = (rows: number) => `disc-${nearest(ROWS, rows)}` as const;
/** `part`: how hard, up to 1 */
export const tockSound = (part: number) => `tock-${nearest(KNOCKS, Math.ceil(part * KNOCKS.length))}` as const;
export const linkSound = (n: number) => `link-${nearest(LINKS, n)}` as const;
export const homeSound = (rank: number) => `home-${nearest(RANKS, rank)}` as const;

/** Hop, hop, leap, and down again */
const hook = ([a, b, c, d, e]: readonly number[], each: number, loud: number): Note[] => [
  ...[a, b].map((p, i) => beep(p, each * 0.8, loud, i * each, undefined, 'triangle')),
  beep(c, each * 1.45, loud * 1.15, each * 2, undefined, 'triangle'), beep(d, each * 0.5, loud, each * 3.5, undefined, 'triangle'),
  beep(e, 0.4, loud, each * 4, undefined, 'triangle')
];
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
  // The steel of a maze, about to go, and going
  creak: [0, 1, 2].map(i => beep(620, 0.09, 0.3, i * 0.17, 470, 'triangle')),
  crumble: [...[820, 690, 760, 560, 610, 450].map((p, i) => beep(p, 0.07, 0.3 - i * 0.03, i * 0.055, p * 0.6, 'triangle')), hiss(0.35, 0.3)],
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
  // A thud, with a knock on top for a phone to play
  land: [beep(130, 0.08, 0.6, 0, 60, 'triangle'), beep(560, 0.03, 0.34, 0, 280, 'triangle')],
  // A wooden piece put down, one that knocks another off, and a card
  set: [beep(500, 0.035, 0.5, 0, 270, 'triangle'), hiss(0.012, 0.28)],
  take: [beep(690, 0.028, 0.5, 0, 340, 'triangle'), hiss(0.018, 0.4), beep(400, 0.045, 0.42, 0.06, 210, 'triangle')],
  card: [hiss(0.032, 0.34), beep(300, 0.03, 0.24, 0.022, 200, 'triangle')],
  row: tune([523, 659, 784], 0.07, 0.45),
  four: tune([523, 659, 784, 1047, 784, 1047], 0.07, 0.5),
  // Word Processor: a key, a guess that won't do, and each letter as it turns over
  tap: [beep(1150, 0.018, 0.22), beep(500, 0.03, 0.2, 0.012, 380, 'triangle')],
  nope: [beep(170, 0.09, 0.4), beep(150, 0.12, 0.4, 0.11)],
  inplace: [beep(880, 0.11, 0.4, 0, undefined, 'triangle')],
  elsewhere: [beep(587, 0.1, 0.4, 0, undefined, 'triangle')],
  absent: [beep(262, 0.08, 0.35, 0, undefined, 'triangle'), beep(524, 0.08, 0.18, 0, undefined, 'triangle')],
  solved: tune([523, 659, 784, 1047, 1319], 0.09, 0.4),
  // Space Invaders
  shot: [beep(980, 0.09, 0.3, 0, 260)],
  blast: [beep(0, 0.16, 0.5, 0, undefined, 'noise'), beep(190, 0.14, 0.35, 0, 60, 'triangle')],
  // Frogger
  hop: [beep(300, 0.05, 0.4, 0, 520, 'triangle')],
  splash: [beep(0, 0.35, 0.4, 0, undefined, 'noise'), beep(420, 0.3, 0.35, 0, 110, 'triangle')],
  // Its creatures, as they see you (hoppers.ts)
  honk: [beep(330, 0.14, 0.4, 0, 290), beep(350, 0.2, 0.4, 0.2, 280)],
  rattle: [0, 0.06, 0.12, 0.18, 0.24, 0.3].map(at => hiss(0.035, 0.6, at)),
  zap: [beep(1200, 0.07, 0.28, 0, 300), beep(1500, 0.07, 0.28, 0.09, 260), beep(900, 0.14, 0.28, 0.18, 120)],
  groan: [beep(170, 0.5, 0.45, 0, 95, 'triangle'), beep(174, 0.5, 0.3, 0.03, 90)],
  blorp: [beep(150, 0.13, 0.5, 0, 420, 'triangle'), beep(420, 0.16, 0.45, 0.14, 130, 'triangle')],
  // A train is coming
  crossing: [0, 0.22, 0.44].map((at, i) => beep(i % 2 ? 740 : 880, 0.14, 0.26, at, undefined, 'triangle')),
  bump: [beep(150, 0.05, 0.45, 0, 95, 'triangle'), beep(480, 0.03, 0.32, 0, 300, 'triangle')],
  slide: [beep(900, 0.13, 0.2, 0, 1500, 'sine')],
  // How everyone but the frog hops
  hopDuck: [beep(360, 0.06, 0.34, 0, 300), beep(300, 0.04, 0.3, 0.05, 420, 'triangle')],
  hopPenguin: [beep(240, 0.06, 0.45, 0, 380, 'triangle')],
  hopCactus: [beep(180, 0.05, 0.5, 0, 260, 'triangle'), hiss(0.03, 0.25)],
  hopCrab: [beep(980, 0.02, 0.32), beep(1240, 0.02, 0.32, 0.045)],
  hopSheep: [beep(420, 0.07, 0.36, 0, 640, 'sine')],
  hopAlien: [beep(620, 0.08, 0.3, 0, 1240, 'sine')],
  hopKnight: [beep(1400, 0.03, 0.2, 0, 1100, 'triangle'), beep(210, 0.05, 0.4, 0.01, 330, 'triangle')],
  hopUnicorn: tune([1319, 1760], 0.045, 0.24, 'sine'),
  hopRobot: [beep(440, 0.03, 0.26), beep(660, 0.03, 0.26, 0.04)],
  hopFox: [beep(460, 0.04, 0.36, 0, 760, 'triangle')],
  hopCat: [beep(280, 0.05, 0.3, 0, 420, 'sine'), beep(560, 0.05, 0.14, 0, 840, 'sine')],
  hopSnowman: [hiss(0.05, 0.4), beep(260, 0.05, 0.3, 0.01, 330, 'sine')],
  hopWizard: [beep(520, 0.09, 0.26, 0, 1560, 'sine'), beep(1980, 0.05, 0.16, 0.08, undefined, 'sine')],
  hopDinosaur: [beep(110, 0.08, 0.55, 0, 70, 'triangle'), hiss(0.04, 0.25)],
  hopGolden: [beep(300, 0.05, 0.36, 0, 520, 'triangle'), beep(2093, 0.12, 0.18, 0.04, undefined, 'sine')],
  // Coins, a gem, and something bought
  coin: [beep(1175, 0.05, 0.3, 0, undefined, 'triangle'), beep(1760, 0.16, 0.3, 0.05, undefined, 'triangle')],
  gem: tune([1047, 1397, 1760, 2349], 0.06, 0.3, 'triangle'),
  buy: [hiss(0.05, 0.45), beep(620, 0.05, 0.3, 0.02), ...later(0.12, tune([1568, 2093], 0.09, 0.32, 'triangle')), beep(2637, 0.4, 0.2, 0.3, undefined, 'sine')],
  // Its new creatures
  troll: [beep(98, 0.2, 0.5, 0, 82), beep(110, 0.2, 0.5, 0.24, 87), beep(87, 0.42, 0.55, 0.48, 58)],
  alarm: [0, 0.18, 0.36].flatMap(at => [beep(988, 0.08, 0.28, at), beep(740, 0.08, 0.28, at + 0.09)]),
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
  page: [beep(0, 0.09, 0.22, 0, undefined, 'noise'), beep(196, 0.07, 0.25, 0.05, 150, 'triangle')],
  mug: [beep(1870, 0.32, 0.3, 0, undefined, 'sine'), beep(2790, 0.2, 0.16, 0, undefined, 'sine')],
  // Somebody knocks back
  knock: [0, 0.17, 0.34].map(at => beep(190, 0.06, 0.85, at, 95, 'triangle')).concat([1.05, 1.22].map(at => beep(150, 0.06, 0.45, at, 80, 'triangle'))),
  sofa: [hiss(0.4, 0.55), beep(130, 0.28, 0.5, 0, 62, 'triangle')],
  leaves: [0, 0.09, 0.2, 0.28].map((at, i) => hiss(0.09, 0.62 - i * 0.09, at)),
  // The wall clock wound on: clicks that go quickest halfway, as its hands do. And the drawer of watches
  wind: [...Array.from({ length: 22 }, (_, i) => beep(1500 + (i % 2) * 260, 0.01, 0.17, 0.9 + 0.86 * Math.sin((i / 21 - 0.5) * Math.PI) * Math.abs(Math.sin((i / 21 - 0.5) * Math.PI)) ** 0.6, undefined, 'triangle')), beep(1175, 0.35, 0.2, 1.8, undefined, 'sine')],
  drawer: [hiss(0.3, 0.3), beep(430, 0.05, 0.3, 0.36, 260, 'triangle'), hiss(0.03, 0.3, 0.36)],
  shutDrawer: [hiss(0.26, 0.26), beep(480, 0.05, 0.4, 0.3, 240, 'triangle'), hiss(0.04, 0.45, 0.3)],
  clasp: [beep(2300, 0.03, 0.2, 0, undefined, 'triangle'), beep(3100, 0.06, 0.16, 0.05, undefined, 'sine')],
  // The 3D keyboard and mouse, and a new colour for the case
  clack: [beep(620, 0.014, 0.3, 0, 300, 'triangle'), hiss(0.02, 0.35)],
  teal: tune([392, 587, 784], 0.07, 0.3, 'sine'),
  grape: tune([330, 494, 659], 0.07, 0.3, 'sine'),
  strawberry: tune([523, 659, 1047], 0.07, 0.3, 'sine'),
  tangerine: tune([440, 659, 880], 0.07, 0.3, 'sine'),
  graphite: tune([294, 440, 587], 0.07, 0.3, 'sine'),
  // ---- The small desktop: heard all the time, so short and soft
  tick: [beep(1300, 0.012, 0.16)],
  open: [beep(440, 0.05, 0.24, 0, undefined, 'triangle'), beep(659, 0.09, 0.24, 0.05, undefined, 'triangle')],
  shut: [beep(659, 0.05, 0.24, 0, undefined, 'triangle'), beep(440, 0.09, 0.24, 0.05, undefined, 'triangle')],
  // Games: the rocket on its icon, going up
  games: tune([392, 494, 587, 784, 988], 0.045, 0.24, 'triangle'),
  drop: [beep(210, 0.05, 0.4, 0, 130, 'triangle'), beep(600, 0.028, 0.28, 0, 360, 'triangle')],
  wait: tune([587, 440], 0.09, 0.3, 'triangle'),
  onward: tune([440, 587], 0.09, 0.3, 'triangle'),
  // The sound is on again
  hello: tune([784, 1047], 0.08, 0.35, 'triangle'),
  // The starting chord, closing back up
  goodbye: [587, 440, 294, 220, 147].map((p, i) => beep(p, 1.1 - i * 0.08, 0.4, i * 0.14, undefined, i % 2 ? 'triangle' : 'sine')),
  // ---- What the games share
  best: [...tune([523, 659, 784], 0.09, 0.42), beep(1047, 0.16, 0.42, 0.27), beep(880, 0.08, 0.4, 0.45), beep(1047, 0.45, 0.42, 0.54), ...later(0.56, tune([1568, 2093, 1568, 2093], 0.1, 0.16, 'sine'))],
  count: [beep(523, 0.09, 0.35)],
  go: [beep(1047, 0.2, 0.35)],
  versus: tune([392, 523, 392, 659], 0.09, 0.38),
  // Everybody hops across after a tie, and this goes round as they do (opponents.ts, MARCH)
  parade: [...[523, 0, 659, 523, 784, 0, 659, 0, 698, 587, 698, 880, 784, 0, 392, 0].flatMap((p, i) => (p ? [beep(p, 0.1, 0.32, i * 0.13)] : [])), ...[0, 2, 4, 6, 8, 10, 12, 14].map(i => beep(i % 4 ? 196 : 131, 0.09, 0.45, i * 0.13, undefined, 'triangle'))],
  // ---- Each game as it starts. Pac-Man has `ready`, and a game against somebody has their voice
  goSnake: [beep(330, 0.09, 0.36), beep(392, 0.09, 0.36, 0.1), beep(330, 0.09, 0.36, 0.2), beep(494, 0.2, 0.36, 0.3, 659)],
  goBricks: tune([262, 330, 392, 523, 392, 523], 0.065, 0.36),
  goTetris: [...tune([440, 523, 494, 659], 0.1, 0.34), beep(587, 0.22, 0.34, 0.4)],
  goInvaders: [beep(110, 0.12, 0.5), beep(104, 0.12, 0.5, 0.16), beep(98, 0.12, 0.5, 0.32), beep(196, 0.3, 0.32, 0.48, 1100)],
  goFrogger: [392, 494, 440, 587].map((p, i) => beep(p, 0.08, 0.42, i * 0.12, p * 1.4, 'triangle')),
  // Its worlds: the first has the one above, and Mountain and Space those of golf's
  west: [[392, 0], [523, 0.12], [392, 0.24], [523, 0.36], [392, 0.48], [311, 0.72], [349, 0.86]].map(([p, at]) => beep(p, 0.11, 0.36, at, undefined, 'triangle')),
  sea: [294, 370, 440, 554, 440, 587].map((p, i) => beep(p, 0.34, 0.3, i * 0.13, p * 1.04, 'sine')),
  dream: [[784, 0], [659, 0.18], [523, 0.36], [587, 0.54], [784, 0.72]].map(([p, at]) => beep(p, 0.5, 0.26, at, undefined, 'sine')),
  castle: [[392, 0], [392, 0.14], [523, 0.22], [523, 0.4], [659, 0.48], [587, 0.62], [784, 0.76]].map(([p, at]) => beep(p, 0.13, 0.34, at)),
  wood: [[659, 0], [784, 0.13], [988, 0.26], [880, 0.39], [1319, 0.52], [1175, 0.72]].map(([p, at]) => beep(p, 0.3, 0.24, at, undefined, 'triangle')),
  neon: [110, 165, 220, 165, 262, 220, 330, 440].map((p, i) => beep(p, 0.09, 0.36, i * 0.1, p * 1.01)),
  goSkiing: [...tune([1175, 988, 880, 784], 0.08, 0.3, 'triangle'), hiss(0.5, 0.35, 0.3)],
  // Cooking Alex: how well a thing went, then what each is made of (cooking/steps.ts)
  goCooking: [[523, 0], [659, 0.1], [784, 0.2], [659, 0.3], [880, 0.4], [784, 0.56], [1047, 0.68]].map(([p, at]) => beep(p, 0.1, 0.34, at, undefined, 'triangle')),
  spotOn: tune([1047, 1568], 0.05, 0.3, 'triangle'),
  nice: [beep(988, 0.08, 0.3, 0, undefined, 'triangle')],
  soso: [beep(587, 0.09, 0.3, 0, 523, 'triangle')],
  chop: [beep(820, 0.02, 0.4, 0, 420, 'triangle'), hiss(0.02, 0.35), beep(460, 0.04, 0.4, 0.018, 260, 'triangle')],
  crack: [hiss(0.02, 0.5), hiss(0.03, 0.35, 0.04), beep(1500, 0.02, 0.25, 0, 700, 'triangle')],
  stir: [hiss(0.07, 0.14), beep(520, 0.07, 0.16, 0, 640, 'sine')],
  splat: [hiss(0.08, 0.45), beep(480, 0.12, 0.36, 0, 180, 'triangle')],
  pouring: [beep(560, 0.24, 0.2, 0, 700, 'sine'), hiss(0.24, 0.12)],
  sizzle: [hiss(0.26, 0.17)],
  flip: [beep(500, 0.09, 0.32, 0, 1100, 'sine'), hiss(0.12, 0.3, 0.09)],
  ding: [beep(1976, 0.5, 0.32, 0, undefined, 'sine'), beep(2960, 0.3, 0.12, 0, undefined, 'sine')],
  bubble: [beep(420, 0.05, 0.24, 0, 760, 'sine'), beep(520, 0.05, 0.2, 0.09, 900, 'sine')],
  rollPin: [hiss(0.16, 0.24), beep(440, 0.14, 0.2, 0, 360, 'triangle')],
  shake: [hiss(0.03, 0.4), hiss(0.03, 0.28, 0.06)],
  peel: [hiss(0.1, 0.32), beep(900, 0.08, 0.12, 0, 1300, 'sine')],
  spread: [hiss(0.12, 0.18), beep(480, 0.1, 0.14, 0, 420, 'sine')],
  plop: [beep(420, 0.07, 0.4, 0, 880, 'sine')],
  fold: [hiss(0.08, 0.26), beep(660, 0.07, 0.28, 0.02, 990, 'triangle')],
  // Dough or butter hit with a pin, and the last of a cracker going to crumbs
  thump: [beep(520, 0.09, 0.46, 0, 210, 'triangle'), hiss(0.05, 0.3)],
  crackle: [hiss(0.03, 0.42), hiss(0.03, 0.34, 0.045), hiss(0.04, 0.26, 0.09), beep(900, 0.05, 0.24, 0, 480, 'triangle')],
  // Full marks for all of it, the money for it, and a customer who waited too long
  perfect: [...tune([784, 988, 1175, 1568, 1175, 1568], 0.085, 0.38, 'triangle'), beep(1976, 0.5, 0.34, 0.51, undefined, 'triangle'), ...later(0.56, tune([2349, 2637, 3136, 2637, 3136], 0.075, 0.14, 'sine'))],
  cash: [hiss(0.03, 0.4), beep(1319, 0.07, 0.3, 0.03, undefined, 'triangle'), beep(1760, 0.22, 0.3, 0.1, undefined, 'triangle')],
  huff: [beep(620, 0.12, 0.34, 0, 520, 'triangle'), beep(500, 0.24, 0.34, 0.15, 340, 'triangle')],
  // Tunnel Hopper: each hop, which never stops, so softly; and a tile that gives way
  // Tunnel Hopper: whoever shoots, coming in…
  'comes-saucer': [0, 0.14, 0.28, 0.42].map((at, i) => beep(i % 2 ? 1180 : 760, 0.15, 0.32, at, i % 2 ? 760 : 1180, 'triangle')),
  'comes-yeti': [beep(300, 0.5, 0.42, 0, 130, 'triangle'), beep(820, 0.29, 0.26, 0.02, 520), beep(620, 0.29, 0.24, 0.3, 330), hiss(0.4, 0.3, 0.05)],
  'comes-gummy': [[330, 494], [294, 440], [392, 587]].map(([from, to], i) => beep(from, 0.15, 0.42, i * 0.17, to, 'triangle')),
  'comes-monkey': [0, 0.09, 0.18, 0.27, 0.38].map((at, i) => beep(620 + i * 90, 0.07, 0.24, at, 980 + i * 90)),
  'comes-angler': [beep(420, 0.55, 0.4, 0, 230, 'triangle'), ...[0.1, 0.24, 0.4].map((at, i) => beep(700 + i * 160, 0.07, 0.26, at, 1200 + i * 160, 'sine'))],
  'comes-spook': [beep(440, 0.32, 0.4, 0, 740, 'sine'), beep(740, 0.4, 0.4, 0.3, 392, 'sine')],
  'comes-drone': [beep(988, 0.09, 0.26), beep(988, 0.09, 0.26, 0.13), beep(1480, 0.2, 0.26, 0.26)],
  'comes-imp': [hiss(0.3, 0.34), ...[0.05, 0.15, 0.25, 0.35].map((at, i) => beep([740, 622, 740, 880][i], 0.08, 0.26, at))],
  'comes-cuckoo': [beep(1047, 0.16, 0.42, 0, undefined, 'triangle'), beep(831, 0.24, 0.42, 0.2, undefined, 'triangle')],
  'comes-bug': [1300, 420, 1700, 560, 990, 330].map((from, i) => beep(from, 0.05, 0.24, i * 0.07)),
  // …and gone again; what only just missed, a head that has cleared, a fall, a hard knock, the next tunnel and further than ever
  relief: [...tune([659, 784, 988], 0.07, 0.3, 'triangle'), beep(1319, 0.3, 0.3, 0.21, undefined, 'triangle')],
  near: [beep(1400, 0.13, 0.2, 0, undefined, 'noise'), beep(900, 0.12, 0.08, 0, 480, 'sine')],
  awake: [beep(523, 0.09, 0.3, 0, 784, 'triangle'), beep(1047, 0.18, 0.28, 0.1, undefined, 'triangle')],
  tumble: [beep(1150, 0.6, 0.32, 0, 190, 'triangle')],
  wham: [hiss(0.18, 0.5), beep(420, 0.2, 0.42, 0, 110), beep(1500, 0.12, 0.2, 0, undefined, 'noise')],
  rush: [beep(900, 0.7, 0.2, 0, undefined, 'noise'), beep(330, 0.5, 0.2, 0, 1320, 'sine')],
  // All three are the hook its music begins with (tunnel/airs.ts): passing your best, the end, and the end past it
  further: hook([494, 587, 988, 880, 784], 0.09, 0.32),
  'tunnel-over': later(0.3, [...hook([466, 587, 932, 880, 784], 0.17, 0.3), beep(196, 0.7, 0.3, 0.85, undefined, 'triangle'), beep(466, 0.7, 0.16, 0.85, undefined, 'triangle')]),
  'tunnel-best': later(0.25, [...hook([494, 587, 988, 880, 784], 0.13, 0.36), ...hook([392, 494, 784, 740, 587], 0.13, 0.22), beep(196, 0.6, 0.3, 0.65, undefined, 'triangle'), ...later(0.75, tune([1568, 1976, 2349, 3136], 0.08, 0.16, 'sine'))]),
  bounce: [beep(540, 0.05, 0.13, 0, 760, 'sine')],
  snap: [hiss(0.03, 0.4), beep(700, 0.05, 0.3, 0.01, 380, 'triangle'), hiss(0.05, 0.25, 0.05)],
  // ---- And what single games were missing
  hold: [beep(330, 0.05, 0.32, 0, 494, 'triangle'), beep(494, 0.05, 0.28, 0.06, 392, 'triangle')],
  // Chain Reaction: gold that was hiding something, a spark on its way, a chip turned over
  surprise: [beep(784, 0.07, 0.34, 0, 1175, 'triangle'), ...later(0.08, tune([1319, 1760, 2093], 0.07, 0.3, 'triangle'))],
  spark: [beep(700, 0.42, 0.28, 0, 2200, 'sine'), hiss(0.3, 0.12, 0.05)],
  turnover: [0, 0.16, 0.32].map((at, i) => beep(520 + i * 120, 0.07, 0.34, at, 900 + i * 160, 'triangle')),
  // Pool: the cue, a ball against a ball or the side, from soft to hard, and one going down
  cue: [beep(900, 0.03, 0.4, 0, 420, 'triangle'), hiss(0.02, 0.3)],
  cueHard: [beep(1250, 0.04, 0.62, 0, 380, 'triangle'), hiss(0.04, 0.55)],
  ...knocks,
  ...rails,
  pocket: [hiss(0.05, 0.35), beep(520, 0.08, 0.5, 0.03, 300, 'triangle'), beep(440, 0.07, 0.42, 0.14, 260, 'triangle'), beep(380, 0.07, 0.34, 0.23, 230, 'triangle')],
  // Cups: a ball away, on the table, on a rim, in a drink, and in two; a miss; on fire; and a cup drunk up
  toss: [hiss(0.1, 0.34), beep(420, 0.1, 0.24, 0, 900, 'triangle')],
  ...hops,
  rim: [beep(1250, 0.035, 0.44, 0, 900, 'triangle'), beep(1850, 0.05, 0.24, 0.02, 1500, 'triangle')],
  splosh: [beep(950, 0.05, 0.46, 0, 320, 'triangle'), beep(420, 0.12, 0.46, 0.05, 1050, 'triangle'), hiss(0.14, 0.24, 0.05)],
  splashes: [0, 0.14].flatMap((at, i) => [beep(950 + i * 180, 0.05, 0.46, at, 320, 'triangle'), beep(420 + i * 120, 0.12, 0.46, at + 0.05, 1050 + i * 350, 'triangle'), hiss(0.14, 0.24, at + 0.05)]),
  // The table turning round to the next player
  swish: [hiss(0.3, 0.26, 0.05), beep(210, 0.5, 0.26, 0, 640, 'triangle'), beep(660, 0.14, 0.24, 0.62, 880, 'triangle')],
  drip: [beep(520, 0.1, 0.34, 0, 300, 'triangle'), beep(330, 0.14, 0.34, 0.1, 210, 'triangle')],
  blaze: [hiss(0.5, 0.26), beep(260, 0.45, 0.2, 0, 1050), ...later(0.3, tune([988, 1319, 1568], 0.08, 0.3, 'triangle'))],
  slurp: [0, 0.13].map(at => beep(260, 0.09, 0.5, at, 540, 'triangle')),
  // Space Invaders: their feet, which never stop, so softly; and a saucer
  left: [beep(98, 0.06, 0.2)],
  right: [beep(82, 0.06, 0.2)],
  saucer: [0, 1, 2, 3].flatMap(i => [beep(620, 0.12, 0.2, i * 0.24, 820), beep(820, 0.12, 0.2, i * 0.24 + 0.12, 620)]),
  growl: [beep(70, 0.6, 0.6, 0, 115), beep(74, 0.6, 0.5, 0.02, 100), hiss(0.5, 0.4, 0.1)],
  // Picking up a piece, a check, and one that reaches the far side
  lift: [beep(330, 0.03, 0.26, 0, 440, 'triangle'), beep(660, 0.03, 0.2, 0, 880, 'triangle')],
  check: tune([784, 622, 784], 0.08, 0.38),
  crown: tune([659, 831, 988, 1319], 0.07, 0.36, 'triangle'),
  flag: [beep(700, 0.04, 0.3, 0, 1000, 'triangle')],
  unflag: [beep(900, 0.04, 0.3, 0, 560, 'triangle')],
  clear: tune([523, 587, 659, 784, 880], 0.035, 0.26, 'triangle'),
  shuffle: [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3].map(at => hiss(0.03, 0.4, at)).concat([beep(150, 0.06, 0.45, 0.4, 80, 'triangle')]),
  ace: [...tune([784, 988, 1175, 1568], 0.07, 0.36), ...later(0.3, tune([1175, 1568, 1976, 2349], 0.08, 0.24, 'sine'))],
  // ---- Mini Golf's worlds, in their order (golf.ts, TUNES)
  park: tune([523, 659, 587, 784, 659, 1047], 0.1, 0.36, 'triangle'),
  beach: [[392, 0], [523, 0.18], [659, 0.27], [587, 0.45], [784, 0.54], [659, 0.72]].map(([p, at]) => beep(p, 0.11, 0.38, at, undefined, 'triangle')),
  snow: [[1319, 0], [1568, 0.12], [1976, 0.24], [1760, 0.42], [2349, 0.56]].map(([p, at]) => beep(p, 0.42, 0.24, at, undefined, 'sine')),
  volcano: [beep(65, 0.8, 0.55, 0, 98), hiss(0.7, 0.55, 0.1), ...later(0.45, tune([196, 233, 294], 0.12, 0.36))],
  haunted: [[440, 415], [311, 294], [349, 330], [220, 196]].map(([from, to], i) => beep(from, 0.32, 0.36, i * 0.24, to, 'sine')),
  toys: tune([1047, 784, 1175, 784, 1319, 1175, 1047, 1568], 0.075, 0.26, 'triangle'),
  space: [beep(220, 0.5, 0.3, 0, 1320, 'sine'), beep(1320, 0.4, 0.26, 0.45, 660, 'sine'), beep(990, 0.4, 0.22, 0.7, 1980, 'sine')],
  // ---- The programs
  bell: [beep(2093, 0.45, 0.26, 0, undefined, 'sine')],
  rub: [beep(560, 0.022, 0.3, 0, 400, 'triangle')],
  scrub: [hiss(0.09, 0.4), hiss(0.07, 0.3, 0.1)],
  pour: [beep(260, 0.32, 0.32, 0, 780, 'sine'), hiss(0.18, 0.22, 0.05)],
  sweep: [hiss(0.4, 0.45), beep(900, 0.35, 0.2, 0, 200, 'sine')],
  ...inks,
  ...discs,
  ...tocks,
  ...homes,
  ...links,
  ...VOICES
} as const satisfies Record<string, Note[]>;
export type SoundName = keyof typeof SOUNDS;
