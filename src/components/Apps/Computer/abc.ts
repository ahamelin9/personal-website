// Reads a tune written in ABC, the letters folk musicians share tunes in
// (abcnotation.com/wiki/abc:standard:v2.1), into the shape the sheet music is
// drawn and followed from (pieces.ts). It knows what a single tune uses:
// lengths, triplets, ties, repeats and endings, keys and signs. Ornaments,
// chord names and words are left out. Pure, with tests (abc.test.ts).
import { OCTAVE, SEMITONES, alteredBy, type BarSigns, type Mark, type Piece, type Sign } from './pieces';
import { HIGHEST, LOWEST } from './music';

export interface Tune {
  name: string;
  /** jig, reel… which says how it is counted: The Session gives no time signature */
  type: string;
  /** Such as Gmajor or Edorian */
  key: string;
  abc: string;
  /** Whose it is, when that is known */
  by?: string;
}

const TIMES: Record<string, [number, number]> = {
  jig: [6, 8], 'slip jig': [9, 8], slide: [12, 8], polka: [2, 4], waltz: [3, 4], mazurka: [3, 4], 'three-two': [3, 2]
};
/** How many sharps a scale from C has, or flats if less than none */
const MODES: Record<string, number> = { lyd: 1, maj: 0, ion: 0, mix: -1, dor: -2, min: -3, aeo: -3, m: -3, phr: -4, loc: -5 };
const FIFTHS = 'FCGDAEB';

/** The sharps in a key, or the flats as less than none. C major when it makes no sense of it */
export const readKey = (key: string): number => {
  const [, letter, sign, mode] = /^\s*([A-G])([#b]?)\s*([a-z]*)/i.exec(key) ?? [];
  if (!letter) return 0;
  const name = mode.toLowerCase();
  const count = FIFTHS.indexOf(letter.toUpperCase()) - 1 + (sign === '#' ? 7 : sign === 'b' ? -7 : 0) + (MODES[name.slice(0, 3)] ?? MODES[name] ?? 0);
  return Math.max(-7, Math.min(7, count));
};

/** The lengths one note can have on paper, in quarter notes. Any other is a few of them, tied */
const LENGTHS = [6, 4, 3, 2, 1.5, 1, 0.75, 0.5, 0.375, 0.25, 0.1875, 0.125], TINY = 0.001;
const inLengths = (long: number): number[] => {
  const parts: number[] = [];
  for (let left = Math.min(long, 48); left > 0.12;) {
    const part = LENGTHS.find(l => l <= left + TINY) ?? 0.125;
    parts.push(part);
    left -= part;
  }
  return parts.length ? parts : [0.125];
};
/** `3/2`, `/`, `//`, `/4`, or nothing at all */
const readLength = (text: string) => {
  const [, over, slashes, under] = /^(\d*)(\/*)(\d*)$/.exec(text) ?? [];
  return Number(over || 1) / (under ? Number(under) || 1 : 2 ** (slashes?.length ?? 0));
};

/** The bars in the order they are played, repeats and all */
export const playOrder = (signs: BarSigns[]): number[] => {
  const order: number[] = [];
  let start = 0, round = 1, back = false;
  for (let bar = 0; bar < signs.length && order.length < 1000;) {
    const here = signs[bar];
    if (here.from && !back) [start, round] = [bar, 1];
    back = false;
    if (here.ending && !here.ending.includes(round)) {
      // Past the ending that isn't for this time round
      const next = signs.findIndex((s, i) => i > bar && (s.ending?.includes(round) || s.from));
      if (next < 0) break;
      bar = next;
      continue;
    }
    order.push(bar);
    if (here.to && round === 1) [bar, round, back] = [start, 2, true];
    else {
      // A part that ends here starts the next, whether or not that says so
      if (here.to || here.double) [start, round] = [bar + 1, 1];
      bar++;
    }
  }
  return order;
};

/** What a tune is made of. In order: whatever could be read as something else comes after it */
const WORDS = new RegExp([
  String.raw`(?<skip>%[^\n]*|"[^"\n]*"|\{[^}\n]*\}|![A-Za-z<>().+\d]+!|\+[A-Za-z<>().\d]+\+)`,
  String.raw`\[?(?<field>[KLM]):\s*(?<value>[^\]\n]*)\]?`,
  String.raw`(?<other>^[A-Za-z]:[^\n]*|\[[A-Za-z]:[^\]\n]*\])`,
  String.raw`(?<line>:*\|[|\]:]*|::+|\[\||:\])\s*(?:\[?(?<ending>\d[\d,-]*))?`,
  String.raw`\[(?<numbered>\d[\d,-]*)`,
  String.raw`\((?<tuplet>\d)(?::(?<into>\d?))?(?::(?<count>\d?))?`,
  String.raw`\[(?<chord>[^\]\n|]+)\](?<chordLong>\d*\/*\d*)`,
  String.raw`(?<note>(?:\^{1,2}|_{1,2}|=)?[A-Ga-g][,']*)(?<long>\d*\/*\d*)`,
  String.raw`(?<rest>[zxZ])(?<restLong>\d*\/*\d*)`,
  String.raw`(?<tie>-)`,
  String.raw`(?<broken>>+|<+)`,
  String.raw`(?<space>\s+)`
].join('|'), 'gm');

/** One sound of a tune as it is read, before it is known how it is drawn */
interface Sound { long: number; notes: { letter: number; by: number }[]; tied: boolean; joined: boolean; tuplet?: { figure: number; into: number; marks: number }; first?: boolean }

const endingsOf = (text: string): number[] => text.split(',').flatMap(part => {
  const [a, b = a] = part.split('-').map(Number);
  return Array.from({ length: Math.max(0, Math.min(9, b) - a + 1) }, (_, i) => a + i);
});

/** Nothing if there is no tune in it, or one a piano hasn't the keys for */
export const readTune = (id: string, tune: Tune): Piece | undefined => {
  let time = TIMES[tune.type.toLowerCase()] ?? [4, 4], unit = 0.5;
  const key = readKey(tune.key);
  let now = key;
  const bars: Sound[][] = [[]], signs: BarSigns[] = [{}];
  /** What the signs so far in this bar did to a letter */
  let bent = new Map<number, number>();
  let tuplet: { figure: number; into: number; marks: number; left: number } | undefined, broken = 1;

  const readNote = (text: string) => {
    const [, sign, name, octaves] = /^(\^{1,2}|_{1,2}|=)?([A-Ga-g])([,']*)$/.exec(text)!;
    const lower = name >= 'a', ups = [...octaves].reduce((sum, o) => sum + (o === "'" ? 1 : -1), 0);
    const letter = (4 + +lower + ups) * OCTAVE + 'CDEFGAB'.indexOf(name.toUpperCase());
    if (sign) bent.set(letter, sign === '=' ? 0 : sign[0] === '^' ? sign.length : -sign.length);
    return { letter, by: bent.get(letter) ?? alteredBy(now, letter) };
  };
  const add = (notes: Sound['notes'], long: number) => {
    const sound: Sound = { long: long * unit * broken, notes, tied: false, joined: true };
    broken = 1;
    if (tuplet) {
      sound.tuplet = { figure: tuplet.figure, into: tuplet.into, marks: tuplet.marks };
      sound.first = tuplet.left === tuplet.marks;
      if (!--tuplet.left) tuplet = undefined;
    }
    bars.at(-1)!.push(sound);
  };
  const last = () => bars.at(-1)!.at(-1);
  const newBar = () => {
    if (!bars.at(-1)!.length) return;
    bars.push([]);
    signs.push({});
    bent = new Map();
  };

  for (const { groups } of tune.abc.replace(/\r/g, '').matchAll(WORDS)) {
    const g = groups!;
    if (g.field) {
      if (g.field === 'K') now = readKey(g.value);
      else if (g.field === 'L') unit = 4 * readLength(g.value.trim().replace(/^1(?=\/)/, '')) || unit;
      else if (/^\d+\/\d+$/.test(g.value.trim())) time = g.value.trim().split('/').map(Number) as [number, number];
    } else if (g.line || g.numbered) {
      const line = g.line ?? '', before = bars.at(-1)!.length ? signs.at(-1)! : signs.at(-2);
      if (before && line) {
        if (line.startsWith(':')) before.to = true;
        if (/\|\||\]/.test(line)) before.double = true;
      }
      newBar();
      if (/[|:]:$/.test(line)) signs.at(-1)!.from = true;
      const ending = g.ending ?? g.numbered;
      if (ending) signs.at(-1)!.ending = endingsOf(ending);
      tuplet = undefined;
    } else if (g.tuplet) {
      const figure = Number(g.tuplet);
      if (figure < 2) continue;
      // How many it is played in the time of, unless it says
      const usual = { 2: 3, 3: 2, 4: 3, 6: 2, 8: 3 }[figure] ?? (time[1] === 8 ? 3 : 2), marks = Number(g.count) || figure;
      tuplet = { figure, into: Number(g.into) || usual, marks, left: marks };
    } else if (g.chord) {
      const inside = [...g.chord.matchAll(/((?:\^{1,2}|_{1,2}|=)?[A-Ga-g][,']*)(\d*\/*\d*)/g)];
      if (inside.length) add(inside.map(n => readNote(n[1])).sort((a, b) => a.letter - b.letter), readLength(g.chordLong) * readLength(inside[0][2]));
    } else if (g.note) add([readNote(g.note)], readLength(g.long));
    else if (g.rest) add([], g.rest === 'Z' ? (time[0] * 4) / time[1] / unit : readLength(g.restLong));
    else {
      const sound = last();
      if (!sound) continue;
      if (g.tie) sound.tied = true;
      else if (g.broken) {
        // The first of the two gets what the second gives up, or the other way round
        const less = 0.5 ** g.broken.length, more = 2 - less;
        sound.long *= g.broken[0] === '>' ? more : less;
        broken = g.broken[0] === '>' ? less : more;
      } else if (g.space) sound.joined = false;
    }
  }
  if (!bars.at(-1)!.length) {
    bars.pop();
    signs.pop();
  }

  const drawn = bars.map(bar => {
    let at = 0;
    /** What is printed so far in this bar */
    const shown = new Map<number, number>(), marks: Mark[] = [];
    bar.forEach((sound, i) => {
      const squeeze = sound.tuplet ? sound.tuplet.into / sound.tuplet.figure : 1, parts = inLengths(sound.long);
      parts.forEach((part, p) => {
        const long = part * squeeze, ends = p === parts.length - 1;
        marks.push({
          at, long, tied: sound.notes.length > 0 && (!ends || sound.tied),
          shown: sound.tuplet && part,
          joined: ends && i < bar.length - 1 && sound.joined,
          tuplet: sound.first && !p && parts.length === 1 ? { figure: sound.tuplet!.figure, marks: sound.tuplet!.marks } : undefined,
          notes: sound.notes.map(({ letter, by }) => {
            const plain = by === (shown.get(letter) ?? alteredBy(key, letter)), sign: Sign = by > 0 ? 'sharp' : by < 0 ? 'flat' : 'natural';
            shown.set(letter, by);
            return { letter, note: 12 * (Math.floor(letter / OCTAVE) + 1) + SEMITONES[letter % OCTAVE] + by, sign: plain ? undefined : sign };
          })
        });
        at += long;
      });
    });
    return marks;
  });
  const notes = drawn.flat().flatMap(m => m.notes);
  // A tie only holds the same notes on: any other is a slur
  drawn.flat().forEach((mark, i, all) => {
    const next = all[i + 1];
    if (mark.tied && mark.notes.map(n => n.note).join() !== next?.notes.map(n => n.note).join()) mark.tied = false;
  });
  if (!notes.length || notes.some(n => n.note < LOWEST || n.note > HIGHEST)) return undefined;
  return {
    id, title: tune.name, by: tune.by ?? `Traditional ${tune.type}`.trim(), how: '', time, beats: (time[0] * 4) / time[1], key,
    voices: [{ staff: 'treble', bars: drawn }], bars: drawn.length, signs, order: playOrder(signs)
  };
};
