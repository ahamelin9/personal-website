// Playing against the computer: a level is one of the game's five characters
// (cast.ts), each harder to beat than the last. And the first screen of a game
// for two, which asks whether that is the computer or somebody beside you
// (Alex, 2026-12-29). Pure but for the pen.
import { CASTS, RUNGS, type Character, type Versus } from './cast';
import type { createLevels } from './levels';
import type { Ink, Pen } from './pen';
import type { SoundName } from './sounds';
import type { VOICES } from './voices';

/** The last one, however many times it is beaten */
export const opponentAt = (game: Versus, level: number) => CASTS[game][Math.min(RUNGS, level) - 1];
export const drawCharacter = (pen: Pen, { rows, key }: Character, x: number, y: number) => pen.sprite(rows, x, y, key);
/** Who is up, on the first screen: only the one, as five in a column looked like something to choose from (Alex) */
export const drawNext = (pen: Pen, game: Versus, level: number, middle: number, y: number, ink: Ink = 'black', soft: Ink = 'slate', up = 0) => {
  const who = opponentAt(game, level);
  drawCharacter(pen, who, middle - 8, y - up);
  pen.middle(who.name, middle, y + 18, ink, true);
  pen.middle(`Level ${level}`, middle, y + 30, soft);
};
/** After a tie, which is rare, all of them hop across from the left, once, as everybody won (Alex wanted something hidden there). Seconds it takes */
export const PARADE = 7;
export const drawParade = (pen: Pen, cast: readonly Character[], time: number, wide: number, y: number) => {
  if (time >= PARADE) return;
  const gap = 25, along = (time / PARADE) * (wide + gap * cast.length);
  // The best leads, so that the slowest is last
  cast.forEach((who, i) => drawCharacter(pen, who, Math.round(along - (cast.length - i) * gap), Math.round(y - Math.abs(Math.sin(time * 6 + i * 0.9)) * 7)));
};
/** How long its tune is: it goes round until they are all across */
const MARCH = 2.1;
/** Whether the tune begins as `time` goes on by `dt` */
export const marches = (time: number, dt: number) => time < PARADE - 1 && (!time || Math.floor(time / MARCH) !== Math.floor((time + dt) / MARCH));

/** What they say (voices.ts): as a game against them begins, and whenever they are tapped, when they hop too */
export const voiceOf = (game: Versus, level: number) => opponentAt(game, level).name.toLowerCase() as keyof typeof VOICES;
const HOP = 0.45;
export const createTalker = (game: Versus, play: (name: SoundName) => void) => {
  let time = HOP;
  return {
    say: (level: number) => {
      time = 0;
      play(voiceOf(game, level));
    },
    /** True while they hop, so there is something new to draw */
    step: (dt: number) => {
      if (time >= HOP) return false;
      time += dt;
      return true;
    },
    /** How far up they are, in dots */
    up: () => (time >= HOP ? 0 : Math.round(Math.abs(Math.sin((time / HOP) * Math.PI * 2)) * 4))
  };
};
/** What the level select shows of them */
export const opponentLevels = (game: Versus) => ({
  last: RUNGS,
  tally: 'Times beaten',
  goal: (level: number) => `beat the ${opponentAt(game, level).name}`,
  picture: { w: 16, h: 14, draw: (pen: Pen, level: number) => drawCharacter(pen, opponentAt(game, level), 0, 0) }
});

export type Choice = 'keep' | 'computer' | 'two';
const BOX = { w: 132, line: 23 };

/** `middle` and `top`: where it stands; the button for the levels goes 67 under that. `kept` says whether a game was left part way */
export const createOpening = (title: string, levels: ReturnType<typeof createLevels>, middle: number, top: number, kept: () => boolean) => {
  const left = Math.round(middle - BOX.w / 2);
  const choices = (): { choice: Choice; label: string }[] => [
    ...(kept() ? [{ choice: 'keep' as const, label: 'Go on with your game' }] : []),
    { choice: 'computer', label: 'Play the computer' },
    { choice: 'two', label: '2 players' }
  ];
  let down: Choice | undefined;
  return {
    draw: (pen: Pen) => {
      const list = choices(), up = kept() ? BOX.line : 0;
      pen.box(left, top - up, BOX.w, 21 + 2 * BOX.line + 23 + up, 'mist');
      pen.frame(left, top - up, BOX.w, 21 + 2 * BOX.line + 23 + up, 'black');
      pen.middle(title, middle, top - up + 7, 'black', true);
      list.forEach(({ choice, label }, i) => pen.button(label, left + 8, top - up + 20 + i * BOX.line, BOX.w - 16, 20, down === choice));
      levels.draw(pen);
    },
    /** What was chosen, as the press lets go */
    pointer: (kind: 'down' | 'move' | 'up', x: number, y: number): Choice | undefined => {
      if (kind === 'down' && levels.press(x, y)) return undefined;
      const list = choices(), from = top - (kept() ? BOX.line : 0) + 20, i = Math.floor((y - from) / BOX.line);
      const on = Math.abs(x - middle) < BOX.w / 2 - 6 ? list[i]?.choice : undefined;
      if (kind === 'down') down = on;
      if (kind !== 'up') return undefined;
      const chosen = on === down ? on : undefined;
      down = undefined;
      return chosen;
    },
    key: (key: string): Choice | undefined => (key === ' ' || key === 'Enter' ? choices()[0].choice : key === '1' ? 'computer' : key === '2' ? 'two' : undefined)
  };
};
