// The music that can go on the piano's stand, and following along as it is
// played. Only what is free for anyone to print: a visitor's own goes up as a
// picture, which never leaves their browser (SheetMusic.tsx). Folk tunes come
// from a search, and are read into the same shape by abc.ts.
// Pure, with tests (pieces.test.ts).

export type Staff = 'treble' | 'bass';
export type Sign = 'sharp' | 'natural' | 'flat';
/** One note, chord or rest. `letter` counts the white notes from C0, whatever sharps the key gives them */
export interface Mark {
  /** In beats from the start of its bar */
  at: number;
  long: number;
  /** None is a rest */
  notes: { letter: number; note: number; sign?: Sign }[];
  /** Goes on into the next one of its voice, not struck again */
  tied: boolean;
  /** Its length as printed, when it is played shorter, as in a triplet */
  shown?: number;
  /** Shares a beam with the next */
  joined?: boolean;
  /** The first of a triplet or the like: its figure, and how many it is over */
  tuplet?: { figure: number; marks: number };
}
/** What is printed at the ends of a bar: a repeat from it or back from its end, a double line, which time round it is for */
export interface BarSigns { from?: boolean; to?: boolean; double?: boolean; ending?: number[] }
export interface Voice { staff: Staff; stem?: 'up' | 'down'; bars: Mark[][] }
export interface Piece {
  id: string;
  title: string;
  by: string;
  how: string;
  /** The time signature, and the quarter notes in a bar of it */
  time: [number, number];
  beats: number;
  /** How many sharps are in the key, or flats if less than none */
  key: number;
  voices: Voice[];
  bars: number;
  signs?: BarSigns[];
  /** The bars as they are played, when that isn't once through */
  order?: number[];
}

/** Letters to an octave, and the letters in the order a key sharpens them. Flats come the other way */
export const OCTAVE = 7, SEMITONES = [0, 2, 4, 5, 7, 9, 11];
const SHARPENED = [3, 0, 4, 1, 5, 2, 6];
/** What a key does to a letter: 1 sharpens it, -1 flattens it */
export const alteredBy = (key: number, letter: number) => {
  const place = SHARPENED.indexOf(letter % OCTAVE);
  return place < key ? 1 : place >= OCTAVE + key ? -1 : 0;
};

/** What a note is called, as printed under it: F♯ in a key that sharpens it, though the staff shows a plain F */
export const nameOf = ({ letter, note }: { letter: number; note: number }) => {
  const step = letter % OCTAVE, by = note - 12 * (Math.floor(letter / OCTAVE) + 1) - SEMITONES[step];
  return `${'CDEFGAB'[step]}${by > 0 ? '♯' : by < 0 ? '♭' : ''}`;
};

/**
 * A voice, written out: bars divided by |, and in them `F#5:1` (a note and its
 * beats), `B3+D4+F#4:2` (a chord), `r:1` (a rest) and `s:1` (nothing printed).
 * A ~ after it ties it to the next. A sharp is always written, key or not.
 */
const voice = (staff: Staff, key: number, text: string, stem?: 'up' | 'down'): Voice => ({
  staff, stem,
  bars: text.split('|').map(bar => {
    let at = 0;
    const marks: Mark[] = [];
    for (const word of bar.trim().split(/\s+/)) {
      const [names, beats] = word.replace('~', '').split(':'), long = Number(beats);
      if (names !== 's') marks.push({
        at, long, tied: word.endsWith('~'),
        notes: names === 'r' ? [] : names.split('+').map(name => {
          const step = 'CDEFGAB'.indexOf(name[0]), sharp = name[1] === '#', octave = Number(name.at(-1));
          return { letter: octave * OCTAVE + step, note: 12 * (octave + 1) + SEMITONES[step] + +sharp, sign: +sharp === alteredBy(key, step) ? undefined : sharp ? 'sharp' as const : 'natural' as const };
        })
      });
      at += long;
    }
    // Two halves of one beat are joined
    marks.forEach((m, i) => { m.joined = m.long === 0.5 && Number.isInteger(m.at) && marks[i + 1]?.long === 0.5; });
    return marks;
  })
});
const piece = (about: Omit<Piece, 'voices' | 'bars' | 'time'>, voices: [Staff, string, ('up' | 'down')?][]): Piece => {
  const all = voices.map(([staff, text, stem]) => voice(staff, about.key, text, stem));
  return { ...about, time: [about.beats, 4], voices: all, bars: all[0].bars.length };
};
const times = (n: number, text: string) => Array(n).fill(text).join('|');

/** The left hands of the two easy ones are Claude's own */
export const PIECES: Piece[] = [
  // From the Mutopia Project's edition, which its typesetter gave to the public domain:
  // mutopiaproject.org, piece 37. The first 21 of its bars, where the first long phrase ends
  piece({ id: 'gymnopedie', title: 'Gymnopédie No. 1 (opening)', by: 'Erik Satie, 1888', how: 'Lent et douloureux', beats: 3, key: 2 }, [
    ['treble', `${times(4, 'r:3')}|s:1 F#5:1 A5:1|G5:1 F#5:1 C#5:1|B4:1 C#5:1 D5:1|A4:3|F#4:3~|F#4:3~|F#4:3~|F#4:3|s:1 F#5:1 A5:1|G5:1 F#5:1 C#5:1|B4:1 C#5:1 D5:1|A4:3|C#5:3|F#5:3|E4:3~|E4:3~|E4:3`, 'up'],
    ['treble', `${times(8, 'r:1 B3+D4+F#4:2|r:1 A3+C#4+F#4:2')}|r:1 A3+C#4+F#4:2|r:1 B3+D4+F#4:2|${times(3, 's:3')}`, 'down'],
    ['bass', `${times(16, 's:3')}|s:3|s:3|r:1 G3+B3:2|r:1 B3+D4+G4:2|r:1 F3+A3+D4:2`, 'up'],
    ['bass', `${times(8, 'G2:3|D2:3')}|F#2:3|B1:3|E2:3|E2:3|D2:3`, 'down']
  ]),
  piece({ id: 'joy', title: 'Ode to Joy', by: 'Ludwig van Beethoven, 1824', how: 'Easy', beats: 4, key: 0 }, [
    ['treble', 'E4:1 E4:1 F4:1 G4:1|G4:1 F4:1 E4:1 D4:1|C4:1 C4:1 D4:1 E4:1|E4:1.5 D4:0.5 D4:2|E4:1 E4:1 F4:1 G4:1|G4:1 F4:1 E4:1 D4:1|C4:1 C4:1 D4:1 E4:1|D4:1.5 C4:0.5 C4:2|'
      + 'D4:1 D4:1 E4:1 C4:1|D4:1 E4:0.5 F4:0.5 E4:1 C4:1|D4:1 E4:0.5 F4:0.5 E4:1 D4:1|C4:1 D4:1 G3:2|E4:1 E4:1 F4:1 G4:1|G4:1 F4:1 E4:1 D4:1|C4:1 C4:1 D4:1 E4:1|D4:1.5 C4:0.5 C4:2'],
    ['bass', 'C3+G3:4|B2+G3:4|C3+G3:4|C3+G3:2 B2+G3:2|C3+G3:4|B2+G3:4|C3+G3:4|B2+G3:2 C3+E3:2|'
      + 'B2+G3:2 C3+G3:2|B2+G3:2 C3+G3:2|B2+G3:2 C3+G3:2|C3:1 D3:1 G2:2|C3+G3:4|B2+G3:4|C3+G3:4|B2+G3:2 C3+E3:2']
  ]),
  piece({ id: 'twinkle', title: 'Twinkle, Twinkle, Little Star', by: 'French tune, 1761', how: 'Easy', beats: 4, key: 0 }, [
    ['treble', 'C4:1 C4:1 G4:1 G4:1|A4:1 A4:1 G4:2|F4:1 F4:1 E4:1 E4:1|D4:1 D4:1 C4:2|G4:1 G4:1 F4:1 F4:1|E4:1 E4:1 D4:2|G4:1 G4:1 F4:1 F4:1|E4:1 E4:1 D4:2|C4:1 C4:1 G4:1 G4:1|A4:1 A4:1 G4:2|F4:1 F4:1 E4:1 E4:1|D4:1 D4:1 C4:2'],
    ['bass', 'C3+E3:2 C3+E3:2|F3+A3:2 C3+E3:2|F3+A3:2 C3+E3:2|G3+B3:2 C3+E3:2|C3+E3:2 F3+A3:2|C3+E3:2 G3+B3:2|C3+E3:2 F3+A3:2|C3+E3:2 G3+B3:2|C3+E3:2 C3+E3:2|F3+A3:2 C3+E3:2|F3+A3:2 C3+E3:2|G3+B3:2 C3+E3:2']
  ])
];

/** Everything struck at one moment. `tune` is the note of the first voice there, if it has one */
export interface Step { bar: number; at: number; notes: number[]; tune?: number }
export const stepsOf = ({ voices, bars, order = Array.from({ length: bars }, (_, i) => i) }: Piece): Step[] => {
  const steps: Step[] = [];
  for (const [turn, bar] of order.entries()) {
    const here = new Map<number, Step>();
    voices.forEach(({ bars: all }, v) => all[bar].forEach((mark, i) => {
      const before = i ? all[bar][i - 1] : all[order[turn - 1]]?.at(-1);
      // Held over from before: not struck again
      if (!mark.notes.length || before?.tied) return;
      const step = here.get(mark.at) ?? { bar, at: mark.at, notes: [] };
      step.notes.push(...mark.notes.map(n => n.note));
      if (!v) step.tune = mark.notes.at(-1)!.note;
      here.set(mark.at, step);
    }));
    steps.push(...[...here.values()].sort((a, b) => a.at - b.at));
  }
  return steps;
};

/**
 * Where in the piece whoever plays is now, after a note: `now` is the step
 * they are to play next. It keeps up with both hands or only the tune, in any
 * octave, waits at a wrong note, and is steps.length at the end.
 */
export const follow = (steps: Step[], now: number, note: number): number => {
  const next = steps.findIndex((s, i) => i >= now && s.tune !== undefined);
  // The tune itself first, or a left hand going on before it would be taken for it
  if (next >= 0 && steps[next].tune === note) return next + 1;
  const same = (a?: number) => a !== undefined && (a - note) % 12 === 0;
  if (next >= 0 && next <= now + 3 && same(steps[next].tune)) return next + 1;
  // One with no tune in it is done at its top note, so a chord is not passed by its first
  for (let i = now; i < Math.min(steps.length, now + 2); i++) if (steps[i].tune === undefined && same(Math.max(...steps[i].notes))) return i + 1;
  return now;
};
