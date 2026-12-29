// Who there is to play against: five, each harder to beat than the last. And
// the first screen of a game for two, which asks whether that is the computer
// or somebody beside you (Alex, 2026-12-29). Pure but for the pen.
import type { createLevels } from './levels';
import type { Ink, Pen } from './pen';

interface Opponent { name: string; rows: readonly string[]; key: Record<string, Ink> }
export const OPPONENTS: readonly Opponent[] = [
  { name: 'Snail', key: { k: 'black', o: 'orange', b: 'brown', l: 'yellow', w: 'white' }, rows: [
    '................', '.....kkkk....k.k', '....koooook..k.k', '...kobbbbook.k.k', '..kobboooobokkkk', '..koboobboboklwk', '..kobobbobobklkk', '..koboboobobklll', '..kobbobbbookllk', '...kobbboooklllk', '...kkoooookllllk', '..kllkkkkkllllk.', '.kllllllllllllk.', 'kkkkkkkkkkkkkk..'] },
  { name: 'Duck', key: { k: 'black', y: 'yellow', o: 'orange', w: 'white' }, rows: [
    '......kkkkk.....', '.....kyyyyyk....', '....kyyyyyyyk...', '....kyykyykyk...', '....kyykyykyk...', '....kyooooyyk...', '...kkoooooook...', '..kyyykkkkkyk...', '.kyyyyyyyyyyyk..', 'kyykyyyyyyykyyk.', 'kykkyyyyyyykkyk.', '.k.kyyyyyyyk.k..', '....kyyyyyk.....', '.....ookoo......'] },
  { name: 'Cat', key: { k: 'black', g: 'slate', p: 'pink', y: 'lime', w: 'white' }, rows: [
    'kk..........kk..', 'kgk........kgk..', 'kpgk......kgpk..', 'kpggkkkkkkggpk..', 'kggggggggggggk..', 'kggggggggggggk..', 'kgyykggggyykgk..', 'kgyykggggyykgk..', 'kggggggggggggk..', 'kgwwwwppwwwwgk..', '.kwwwwkkwwwwk...', '.kgwwkwwkwwgk...', '..kkgwwwwgkk....', '....kkkkkk......'] },
  { name: 'Owl', key: { k: 'black', b: 'brown', m: 'mist', y: 'yellow', o: 'orange' }, rows: [
    'kk..........kk..', 'kbkkkkkkkkkkbk..', 'kbbbbbbbbbbbbk..', 'kbyyyybbyyyybk..', 'kyyyyyyyyyyyyk..', 'kyykkyyyykkyyk..', 'kyykkyooykkyyk..', 'kbyyyyooyyyybk..', 'kbbyyboobyybbk..', 'kbbbmmmmmmbbbk..', 'kbbmbmmbmmbbbk..', '.kbbmmbmmbbbk...', '..kkbbbbbbkk....', '....oo..oo......'] },
  { name: 'Robot', key: { k: 'black', s: 'silver', r: 'red', w: 'white', b: 'sky' }, rows: [
    '......rr........', '......kk........', '..kkkkkkkkkk....', '.kssssssssssk...', '.kskkkkkkkksk...', 'kkskbbkkbbkskk..', 'kskkbbkkbbkksk..', 'kskkkkkkkkkksk..', 'kksssssssssskk..', '.kswkwkwkwksk...', '.kskwkwkwkwsk...', '.kssssssssssk...', '..kkkkkkkkkk....', '....kk..kk......'] }
];
/** The last one, however many times it is beaten */
export const opponentAt = (level: number) => OPPONENTS[Math.min(OPPONENTS.length, level) - 1];
export const drawOpponent = (pen: Pen, level: number, x: number, y: number) => {
  const { rows, key } = opponentAt(level);
  pen.sprite(rows, x, y, key);
};
/** After a tie, which is rare, all five hop across from the left, once, as everybody won (Alex wanted something hidden there). Seconds it takes */
export const PARADE = 7;
export const drawParade = (pen: Pen, time: number, wide: number, y: number) => {
  if (time >= PARADE) return;
  const gap = 25, along = (time / PARADE) * (wide + gap * OPPONENTS.length);
  // The Robot leads, so that the Snail is last
  OPPONENTS.forEach((_, i) => drawOpponent(pen, i + 1, Math.round(along - (OPPONENTS.length - i) * gap), Math.round(y - Math.abs(Math.sin(time * 6 + i * 0.9)) * 7)));
};
/** What the level select shows of them */
export const opponentLevels = {
  last: OPPONENTS.length,
  tally: 'Times beaten',
  goal: (level: number) => `beat the ${opponentAt(level).name}`,
  picture: { w: 16, h: 14, draw: (pen: Pen, level: number) => drawOpponent(pen, level, 0, 0) }
};

export type Choice = 'keep' | 'computer' | 'two';
const BOX = { w: 132, line: 23 };

/** `middle` and `top`: where it stands; the button for the levels goes 67 under that. `kept` says whether a game was left part way */
export const createOpening = (title: string, levels: ReturnType<typeof createLevels>, middle: number, top: number, kept: () => boolean) => {
  const left = Math.round(middle - BOX.w / 2);
  const choices = (): { choice: Choice; label: string }[] => [
    ...(kept() ? [{ choice: 'keep' as const, label: 'Go on with your game' }] : []),
    { choice: 'computer', label: `Play the ${opponentAt(levels.at()).name}` },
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
