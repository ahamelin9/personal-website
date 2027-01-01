// What each opponent says (cast.ts): as a game against them begins, and when
// they are tapped. Frogger's characters have one too. A second at the most, and none like another. All made up
// for them. Pure.
import { beep, hiss, later, tune, type Note } from './notes';

export const VOICES = {
  // ---- Checkers
  snail: [beep(150, 0.55, 0.45, 0, 210, 'triangle'), beep(210, 0.4, 0.4, 0.5, 140, 'triangle')],
  duck: [0, 0.2, 0.36].map(at => beep(420, 0.12, 0.35, at, 250)),
  cat: [beep(520, 0.2, 0.4, 0, 900, 'triangle'), beep(900, 0.38, 0.4, 0.19, 480, 'triangle')],
  owl: [beep(370, 0.16, 0.5, 0, 350, 'sine'), beep(390, 0.5, 0.5, 0.26, 330, 'sine')],
  robot: tune([740, 370, 988, 554, 1109], 0.085, 0.28),
  // ---- Chess
  jester: tune([659, 784, 659, 988, 880, 1319], 0.075, 0.35, 'triangle'),
  knight: [...tune([392, 392, 523], 0.11, 0.38), beep(659, 0.3, 0.38, 0.35)],
  queen: [beep(523, 0.18, 0.4, 0, undefined, 'sine'), beep(784, 0.18, 0.4, 0.17, undefined, 'sine'), beep(698, 0.14, 0.4, 0.35, undefined, 'sine'), beep(1047, 0.42, 0.4, 0.5, undefined, 'sine')],
  wizard: [beep(294, 0.45, 0.3, 0, 1175, 'sine'), ...later(0.42, tune([1568, 1865, 2093, 2489], 0.07, 0.24, 'sine'))],
  dragon: [beep(75, 0.75, 0.6, 0, 130), hiss(0.7, 0.75, 0.3), beep(130, 0.5, 0.4, 0.45, 60)],
  // ---- Connect 4
  starfish: tune([880, 1175, 1480], 0.13, 0.3, 'sine'),
  crab: [0, 0.09, 0.27, 0.36].map((at, i) => beep(i % 2 ? 1250 : 950, 0.03, 0.4, at)),
  pufferfish: [beep(140, 0.5, 0.42, 0, 560, 'triangle'), beep(900, 0.05, 0.4, 0.54, 300), hiss(0.2, 0.35, 0.56)],
  shark: [0, 0.34, 0.56, 0.74].map((at, i) => beep(98 + i * 5, 0.13, 0.5, at, 78)),
  octopus: [196, 247, 220, 277, 247, 311, 277, 349].map((p, i) => beep(p, 0.08, 0.42, i * 0.09, p * 1.35, 'triangle')),
  // ---- Pong
  turtle: [beep(175, 0.32, 0.5, 0, undefined, 'triangle'), beep(147, 0.45, 0.5, 0.42, undefined, 'triangle')],
  penguin: [beep(330, 0.1, 0.4, 0, 620), beep(330, 0.1, 0.4, 0.16, 620), beep(620, 0.28, 0.4, 0.32, 260)],
  frog: [0, 0.05, 0.1, 0.32, 0.37, 0.42].map(at => beep(at < 0.3 ? 165 : 220, 0.04, 0.55, at, at < 0.3 ? 220 : 300)),
  rabbit: [beep(700, 0.06, 0.38, 0, 1200, 'triangle'), beep(800, 0.06, 0.38, 0.12, 1350, 'triangle'), beep(900, 0.08, 0.38, 0.24, 1700, 'triangle')],
  cheetah: [beep(200, 0.3, 0.42, 0, 1000), hiss(0.35, 0.5, 0.18), beep(1000, 0.25, 0.32, 0.3, 700)],
  // ---- Chain Reaction
  hamster: [0, 0.07, 0.14, 0.26, 0.33].map((at, i) => beep(1150 + (i % 3) * 180, 0.05, 0.34, at, 1500 + (i % 2) * 260, 'triangle')),
  parrot: [beep(880, 0.13, 0.36, 0, 620), beep(1250, 0.2, 0.36, 0.15, 740), beep(880, 0.13, 0.26, 0.5, 620), beep(1250, 0.2, 0.26, 0.65, 740)],
  raccoon: [hiss(0.08, 0.35), beep(480, 0.07, 0.36, 0.1, 380, 'triangle'), beep(520, 0.07, 0.36, 0.2, 400, 'triangle'), hiss(0.06, 0.3, 0.32), beep(700, 0.14, 0.34, 0.38, 1020, 'triangle')],
  vampire: [beep(440, 0.28, 0.4, 0, 415), beep(415, 0.16, 0.38, 0.3), beep(330, 0.5, 0.4, 0.47, 311)],
  genie: [beep(330, 0.3, 0.34, 0, 1320, 'sine'), ...later(0.28, tune([1109, 1319, 1397, 1661, 1760], 0.08, 0.3, 'triangle'))],
  // ---- Pool
  mole: [hiss(0.06, 0.3), hiss(0.06, 0.3, 0.12), beep(560, 0.1, 0.36, 0.24, 760, 'triangle'), beep(660, 0.16, 0.36, 0.38, 520, 'triangle')],
  bulldog: [beep(150, 0.14, 0.5, 0, 220), beep(220, 0.1, 0.44, 0.13, 120), beep(160, 0.14, 0.5, 0.36, 235), beep(235, 0.14, 0.44, 0.49, 115)],
  pirate: [beep(196, 0.5, 0.42, 0, 262), beep(203, 0.5, 0.3, 0.03, 250), beep(262, 0.3, 0.42, 0.48, 165)],
  moose: [beep(117, 0.3, 0.5, 0, 175, 'triangle'), beep(175, 0.6, 0.5, 0.28, 131, 'triangle'), beep(350, 0.6, 0.2, 0.28, 262)],
  lion: [beep(110, 0.3, 0.5, 0, 262), hiss(0.55, 0.45, 0.15), beep(262, 0.55, 0.46, 0.28, 98)],
  // ---- Cups
  gnome: tune([784, 988, 880, 1175, 1047], 0.09, 0.32, 'triangle'),
  pelican: [beep(300, 0.1, 0.42, 0, 210), hiss(0.06, 0.4, 0.1), beep(300, 0.1, 0.42, 0.2, 210), hiss(0.06, 0.4, 0.3), beep(260, 0.2, 0.42, 0.4, 170)],
  bear: [beep(131, 0.35, 0.5, 0, 110), beep(165, 0.5, 0.5, 0.38, 98)],
  seal: [0, 0.17, 0.34].map(at => beep(330, 0.13, 0.4, at, 245)).concat([hiss(0.08, 0.3, 0.52), hiss(0.08, 0.3, 0.64)]),
  ninja: [hiss(0.1, 0.45), beep(1400, 0.1, 0.24, 0.02, 2400, 'sine'), hiss(0.06, 0.5, 0.22), beep(494, 0.22, 0.38, 0.28, undefined, 'triangle')],
  // ---- Frogger's, for whoever gets across as them (hoppers.ts)
  cactus: [...tune([330, 330, 440], 0.09, 0.4, 'triangle'), beep(554, 0.25, 0.4, 0.29, undefined, 'triangle')],
  sheep: [beep(392, 0.09, 0.34, 0, 370), beep(410, 0.09, 0.34, 0.08, 370), beep(410, 0.09, 0.34, 0.16, 365), beep(405, 0.2, 0.34, 0.24, 330)],
  unicorn: [...tune([1047, 1319, 1568], 0.08, 0.28, 'sine'), beep(1568, 0.35, 0.28, 0.25, 2093, 'sine')],
  fox: [0, 0.16, 0.32].map((at, i) => beep(620 + i * 60, 0.08, 0.36, at, 940 + i * 60)),
  snowman: [hiss(0.12, 0.35), ...later(0.12, tune([784, 988, 1175, 988], 0.1, 0.26, 'sine'))],
  dinosaur: [beep(180, 0.5, 0.5, 0, 90), beep(186, 0.45, 0.35, 0.04, 84), beep(70, 0.2, 0.5, 0.5, 50, 'triangle')],
  golden: [...[0, 0.06, 0.12].map(at => beep(196, 0.045, 0.45, at, 262)), ...later(0.24, tune([1047, 1319, 1568, 2093], 0.07, 0.3, 'triangle'))],
  alien: [beep(500, 0.16, 0.32, 0, 1300, 'sine'), beep(1300, 0.16, 0.32, 0.15, 700, 'sine'), beep(700, 0.26, 0.32, 0.3, 1900, 'sine')]
} as const satisfies Record<string, Note[]>;
