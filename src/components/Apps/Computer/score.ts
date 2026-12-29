// Draws a piece (pieces.ts) as sheet music on a canvas: for the pages on the
// 3D piano's stand, and for the strip over the keys (SheetMusic.tsx). The
// clefs and all else are drawn here, as no computer is sure to have a font with
// them. Everything is measured in spaces: the gap between two lines of a staff.
import { nameOf, type Mark, type Piece, type Sign, type Staff, type Step, type Voice } from './pieces';

/** How tall a row is, and where in it each staff begins: both, or a tune's one, with room over it for its endings */
const BOTH = { high: 21.6, treble: 3.5, bass: 13.6 }, ONE = { high: 12.6, treble: 4.3, bass: 0 };
const stavesOf = (piece: Piece): Staff[] => (piece.voices.some(v => v.staff === 'bass') ? ['treble', 'bass'] : ['treble']);
/** The letters on the bottom lines: E4 and G2 */
const BOTTOM = { treble: 30, bass: 18 };
/** A stem on a note off the staff is shorter, or it would run into the next row */
const CLEF = 3.4, SIGN = 0.95, TIME = 2.1, STEM = 3.3, SHORT = 2.4;
/** The letters a key's sharps are on in the treble, from the first, and its flats. The bass has them two lines lower */
const SHARPS = [38, 35, 39, 36, 33, 37, 34], FLATS = [34, 37, 33, 36, 32, 35, 31], LOWER = 14;
/** The room round a bar's notes, for a sign and for a repeat's dots; and how far short of the end a last row may stop */
const LEAD = 1.35, TAIL = 0.35, FOR_SIGN = 0.75, FOR_REPEAT = 1.1, LOOSE = 1.6;

/** The notes' letters: their size, and from one to the next under it when a chord has several */
const LETTER = 1.9, UNDER = 1.7;

export interface Inks { ink: string; mark: string }

// ---- Which way the stems go, and what shares a beam
const upOf = ({ staff, stem }: Voice, marks: Mark[]) => {
  if (stem) return stem === 'up';
  const letters = marks.flatMap(m => m.notes.map(n => n.letter));
  return letters.reduce((sum, l) => sum + l, 0) / letters.length < BOTTOM[staff] + 4;
};
const short = (m?: Mark) => !!m && m.notes.length > 0 && (m.shown ?? m.long) < 1;
const groupsOf = (marks: Mark[]) => {
  const groups: Mark[][] = [];
  for (let i = 0; i < marks.length; i += groups.at(-1)!.length) {
    let end = i + 1;
    while (marks[end - 1].joined && short(marks[end - 1]) && short(marks[end])) end++;
    groups.push(marks.slice(i, end));
  }
  return groups;
};

// ---- The letters
/** What is struck at each moment of a bar on a staff, the highest first. One tied from the note before isn't */
const lettersOf = (piece: Piece, staff: Staff, bar: number) => {
  const at = new Map<number, { letter: number; name: string }[]>();
  for (const { bars } of piece.voices.filter(v => v.staff === staff)) {
    let held = !!bars[bar - 1]?.at(-1)?.tied;
    for (const m of bars[bar]) {
      if (!held) for (const n of m.notes) at.set(m.at, [...(at.get(m.at) ?? []).filter(o => o.letter !== n.letter), { letter: n.letter, name: nameOf(n) }]);
      held = m.tied;
    }
  }
  return new Map([...at].map(([time, all]) => [time, all.sort((a, b) => b.letter - a.letter).map(n => n.name)]));
};
/** How far a staff's notes and stems go over its top line and under it in some bars, and the most letters one moment has */
const reachOf = (piece: Piece, staff: Staff, bars: number[]) => {
  let over = 0, under = 4, most = 1;
  for (const v of piece.voices) if (v.staff === staff) for (const bar of bars) for (const group of groupsOf(v.bars[bar])) {
    const ys = group.flatMap(m => m.notes.map(n => 4 - (n.letter - BOTTOM[staff]) / 2));
    if (!ys.length) continue;
    // A beam may lean, so it can end up further out than a stem does
    const up = upOf(v, group), stem = group.length > 1 ? 4 : STEM, tie = group.some(m => m.tied) ? 1.3 : 0.5;
    const high = Math.min(...ys), low = Math.max(...ys);
    over = Math.max(over, (up ? stem : tie) - high);
    under = Math.max(under, up ? low + tie : low + (group.length === 1 && low > 4 ? SHORT : stem));
  }
  for (const bar of bars) for (const names of lettersOf(piece, staff, bar).values()) most = Math.max(most, names.length);
  return { over, under, most };
};

interface Row { high: number; treble: number; bass: number; lanes?: { treble: number; bass: number } }
/** How tall a piece's rows are and where in one each staff begins, and with letters, the line that those under each staff start on */
export const rowOf = (piece: Piece, letters = false): Row => {
  const plain = stavesOf(piece).length > 1 ? BOTH : ONE;
  if (!letters) return plain;
  const all = Array.from({ length: piece.bars }, (_, bar) => bar), half = LETTER / 2;
  const treble = plain.treble + reachOf(piece, 'treble', all).under + half + 0.2;
  const endOf = (bars: number[]) => treble + (reachOf(piece, 'treble', bars).most - 1) * UNDER + half + 0.3;
  if (!plain.bass) return { ...plain, high: Math.max(plain.high, endOf(all)), lanes: { treble, bass: 0 } };
  // The lower staff is only as far down as its own notes need in the bars that have the most letters over them
  const lower = reachOf(piece, 'bass', all), bass = Math.max(plain.bass, ...all.map(bar => endOf([bar]) + reachOf(piece, 'bass', [bar]).over)), under = bass + lower.under + half + 0.2;
  return { ...plain, bass, high: Math.max(bass + plain.high - plain.bass, under + (lower.most - 1) * UNDER + half + 0.3), lanes: { treble, bass: under } };
};

/** What a row has before its first bar */
const headOf = (piece: Piece, first: boolean) => 0.6 + CLEF + Math.abs(piece.key) * SIGN + (first ? TIME : 0) + 0.5;

/** Where in a bar each moment goes: close together for short notes, but never in proportion, or a long one would waste the page */
const layBar = (piece: Piece, bar: number, letters: boolean) => {
  const marks = piece.voices.flatMap(v => v.bars[bar]), here = piece.signs?.[bar];
  const times = [...new Set(marks.map(m => m.at))].sort((a, b) => a - b), end = Math.max(0, ...marks.map(m => m.at + m.long));
  const at = new Map<number, number>(), named = letters ? stavesOf(piece).map(staff => lettersOf(piece, staff, bar)) : [];
  /** Half of what a moment's letters take up across */
  const half = (time: number) => Math.max(0, ...named.flatMap(names => names.get(time) ?? []).map(name => (name.length > 1 ? 1.15 : 0.75)));
  let x = LEAD + (here?.from ? FOR_REPEAT : 0);
  times.forEach((time, i) => {
    if (marks.some(m => m.at === time && m.notes.some(n => n.sign))) x += FOR_SIGN;
    at.set(time, x);
    x += Math.max(1.8, half(time) + half(times[i + 1]) + 0.3, 2.9 * ((times[i + 1] ?? end) - time) ** 0.6);
  });
  return { at, wide: Math.max(x, 5) + TAIL + (here?.to ? FOR_REPEAT : 0) };
};
/** The most bars to a row that no row of the piece is crowded by */
const barsThatFit = (piece: Piece, wide: number, letters = false) => {
  const widths = Array.from({ length: piece.bars }, (_, bar) => layBar(piece, bar, letters).wide);
  for (let bars = piece.bars; bars > 1; bars--) {
    let fits = true;
    for (let from = 0; from < piece.bars && fits; from += bars) fits = widths.slice(from, from + bars).reduce((sum, w) => sum + w, 0) <= wide - headOf(piece, !from) - 0.4;
    if (fits) return bars;
  }
  return 1;
};

/** How to fill a space: the biggest that shows enough at once to read ahead, and as many rows of that as there is room for */
export const fitScore = (piece: Piece, width: number, height: number, letters = false) => {
  const { high } = rowOf(piece, letters), enough = Math.min(piece.bars, 6);
  const ways = [1, 2, 3, 4].map(rows => {
    const space = Math.min(9, height / (rows * high));
    return { rows, space, bars: barsThatFit(piece, width / space, letters) };
    // Any smaller and it can't be read, so better one row than two
  }).filter(({ rows, space }) => rows === 1 || space >= 5.2);
  const shows = (way: { rows: number; bars: number }) => Math.min(piece.bars, way.rows * way.bars);
  return ways.reduce((best, way) => (shows(best) < enough ? shows(way) > shows(best) : shows(way) >= enough && way.space >= best.space) ? way : best);
};

type Pen = CanvasRenderingContext2D;
/** The hooks on a note's stem, or beams over it: one for an eighth, two for a sixteenth */
const hooksOf = (long: number) => (long >= 1 ? 0 : Math.ceil(-Math.log2(long)));

const trebleClef = (c: Pen) => {
  // From its middle, on the G line, round and up through the loop and down to the ball. y is up
  c.lineWidth = 0.27;
  c.beginPath();
  c.moveTo(0.1, -0.45);
  c.bezierCurveTo(-0.75, -0.3, -0.7, 0.85, 0.22, 0.85);
  c.bezierCurveTo(1.35, 0.85, 1.35, -1.02, 0.1, -1.02);
  c.bezierCurveTo(-1.55, -1.02, -1.75, 0.75, -0.75, 1.8);
  c.bezierCurveTo(-0.05, 2.6, 0.75, 3.1, 0.75, 4.1);
  c.bezierCurveTo(0.75, 5.15, 0.2, 5.2, -0.02, 4.45);
  c.bezierCurveTo(-0.25, 3.6, 0.1, 1.5, 0.42, -1.6);
  c.bezierCurveTo(0.55, -2.75, -0.7, -2.85, -0.82, -2.1);
  c.stroke();
  c.beginPath();
  c.ellipse(-0.6, -2.05, 0.33, 0.33, 0, 0, Math.PI * 2);
  c.fill();
};
const bassClef = (c: Pen) => {
  c.lineWidth = 0.3;
  c.beginPath();
  c.moveTo(-0.95, 0.05);
  c.bezierCurveTo(-0.95, 1.25, 1.2, 1.4, 1.15, -0.25);
  c.bezierCurveTo(1.1, -1.5, -0.1, -2.2, -1.1, -2.65);
  c.stroke();
  for (const [x, y, r] of [[-0.68, 0, 0.36], [1.75, 0.5, 0.2], [1.75, -0.5, 0.2]]) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
};
const sign = (c: Pen, kind: Sign, x: number, y: number) => {
  const bar = (x0: number, y0: number, x1: number, y1: number, wide: number) => {
    c.lineWidth = wide;
    c.beginPath();
    c.moveTo(x + x0, y + y0);
    c.lineTo(x + x1, y + y1);
    c.stroke();
  };
  if (kind === 'sharp') {
    bar(-0.17, 1.3, -0.17, -1.4, 0.1);
    bar(0.17, 1.4, 0.17, -1.3, 0.1);
    bar(-0.42, 0.28, 0.42, 0.55, 0.28);
    bar(-0.42, -0.55, 0.42, -0.28, 0.28);
  } else if (kind === 'flat') {
    bar(-0.3, 1.75, -0.3, -0.55, 0.13);
    c.lineWidth = 0.2;
    c.beginPath();
    c.moveTo(x - 0.3, y + 0.25);
    c.bezierCurveTo(x + 0.15, y + 0.75, x + 0.75, y + 0.2, x - 0.3, y - 0.55);
    c.stroke();
  } else {
    bar(-0.25, 1.4, -0.25, -0.75, 0.1);
    bar(0.25, 0.75, 0.25, -1.4, 0.1);
    bar(-0.25, 0.38, 0.25, 0.6, 0.26);
    bar(-0.25, -0.6, 0.25, -0.38, 0.26);
  }
};

export interface Shown {
  /** Which bar is first, and how many */
  from: number;
  bars: number;
  /** The width, and the size of a space, in the canvas's own units */
  width: number;
  space: number;
  /** What to play next */
  step?: Step;
  /** Each note's letter, printed under the staff */
  letters?: boolean;
}

/** One row of a piece, its top left at the pen's origin */
export const drawRow = (c: Pen, piece: Piece, { from, bars, width, space, step, letters = false }: Shown, { ink, mark }: Inks) => {
  const ROW = rowOf(piece, letters), staves = stavesOf(piece), foot = ROW[staves.at(-1)!] + 4;
  c.save();
  c.scale(space, space);
  const wide = width / space, head = headOf(piece, from === 0), laid = Array.from({ length: bars }, (_, i) => layBar(piece, from + i, letters));
  const needed = laid.reduce((sum, b) => sum + b.wide, 0), ends = from + bars === piece.bars;
  // A last row that isn't full stops short, not stretched to the edge
  const stretch = Math.min((wide - head - 0.4) / needed, ends && from ? LOOSE : Infinity);
  /** The bar lines, from the one before the first bar */
  const lines = [head];
  for (const b of laid) lines.push(lines.at(-1)! + b.wide * stretch);
  c.fillStyle = c.strokeStyle = ink;
  c.lineCap = 'round';
  /** Down the page, where a letter is */
  const down = (staff: Staff, letter: number) => ROW[staff] + 4 - (letter - BOTTOM[staff]) / 2;
  /** Across it, a time in a bar */
  const across = (bar: number, at: number) => (bar < from + bars ? lines[bar - from] + (laid[bar - from].at.get(at) ?? LEAD) * stretch : lines[bars] + LEAD);
  /** Draws with up being up, from a point */
  const upright = (x: number, y: number, draw: (c: Pen) => void) => {
    c.save();
    c.translate(x, y);
    c.scale(1, -1);
    draw(c);
    c.restore();
  };

  // ---- What to play next
  if (step && step.bar >= from && step.bar < from + bars) {
    c.fillStyle = mark;
    c.beginPath();
    c.roundRect(across(step.bar, step.at) - 1, ROW.treble - 2, 2, (letters ? ROW.high - 0.1 : foot + 2) - ROW.treble + 2, 0.8);
    c.fill();
    c.fillStyle = ink;
  }

  // ---- The staves
  c.lineWidth = 0.11;
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();
  };
  const left = 0.6, right = lines[bars];
  for (const staff of staves) for (let i = 0; i < 5; i++) line(left, ROW[staff] + i, right, ROW[staff] + i);
  c.lineWidth = 0.14;
  const thick = (x: number) => c.fillRect(x, ROW.treble - 0.05, 0.4, foot + 0.1 - ROW.treble);
  const dots = (x: number) => {
    for (const staff of staves) for (const y of [1.5, 2.5]) {
      c.beginPath();
      c.arc(x, ROW[staff] + y, 0.21, 0, Math.PI * 2);
      c.fill();
    }
  };
  for (let i = 0; i <= bars; i++) {
    const x = i ? lines[i] : left, before = i ? piece.signs?.[from + i - 1] : undefined, after = piece.signs?.[from + i], end = i === bars && ends;
    if (before?.to || end) {
      thick(x - 0.35);
      line(x - 0.7, ROW.treble, x - 0.7, foot);
      if (before?.to) dots(x - 1.15);
    } else {
      line(x, ROW.treble, x, foot);
      if (before?.double) line(x - 0.45, ROW.treble, x - 0.45, foot);
    }
    if (i < bars && after?.from) {
      // After the clef and key, on the first of a row
      const start = i ? x : head;
      thick(start - 0.05);
      line(start + 0.7, ROW.treble, start + 0.7, foot);
      dots(start + 1.15);
    }
    if (i < bars && after?.ending) {
      const over = ROW.treble - 3.3, start = i ? x : head;
      line(start + 0.2, over + 1.5, start + 0.2, over);
      line(start + 0.2, over, lines[i + 1] - 0.5, over);
      c.font = '1.7px Georgia, "Times New Roman", serif';
      c.textAlign = 'left';
      c.textBaseline = 'alphabetic';
      c.fillText(`${after.ending.join(', ')}.`, start + 0.6, over + 1.7);
    }
  }
  upright(2.4, down('treble', 32), trebleClef);
  if (staves.length > 1) {
    // The brace that joins them
    const top = ROW.treble, low = foot, mid = (top + low) / 2;
    c.beginPath();
    c.moveTo(0.5, top);
    c.bezierCurveTo(-0.45, top + 2, 0.55, mid - 2, -0.25, mid);
    c.bezierCurveTo(0.55, mid + 2, -0.45, low - 2, 0.5, low);
    c.bezierCurveTo(-0.1, low - 2, 0.85, mid + 2, -0.25, mid);
    c.bezierCurveTo(0.85, mid - 2, -0.1, top + 2, 0.5, top);
    c.fill();
    upright(2.2, down('bass', 24), bassClef);
  }
  for (const staff of staves) {
    for (let i = 0; i < Math.abs(piece.key); i++) upright(CLEF + 1.1 + i * SIGN, down(staff, (piece.key > 0 ? SHARPS : FLATS)[i] - (staff === 'bass' ? LOWER : 0)), p => sign(p, piece.key > 0 ? 'sharp' : 'flat', 0, 0));
    if (from) continue;
    c.font = 'bold 2.7px Georgia, "Times New Roman", serif';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    for (const [i, figure] of piece.time.entries()) c.fillText(`${figure}`, CLEF + 1.6 + Math.abs(piece.key) * SIGN, ROW[staff] + 1.92 + i * 2);
  }

  // ---- The notes
  const drawMark = (v: Voice, bar: number, m: Mark, up: boolean, beam?: { y: number }) => {
    const x = across(bar, m.at), staff = v.staff, long = m.shown ?? m.long;
    if (!m.notes.length) {
      if (long >= piece.beats) {
        // A whole bar's hangs from the second line, in the middle. A voice under another's rest leaves it to that one
        c.fillRect((lines[bar - from] + lines[bar - from + 1]) / 2 - 0.6, ROW[staff] + 1, 1.2, 0.5);
        return;
      }
      if (long >= 2) {
        // A half's sits on the middle line
        c.fillRect(x - 0.6, ROW[staff] + 1.5, 1.2, 0.5);
        return;
      }
      if (long < 1) {
        // A stroke, with a hook for each time it is halved
        const hooks = hooksOf(long);
        c.lineWidth = 0.15;
        line(x + 0.35, ROW[staff] + 1.2, x - 0.1, ROW[staff] + 2.4 + hooks * 0.6);
        for (let i = 0; i < hooks; i++) {
          const y = ROW[staff] + 1.4 + i;
          c.beginPath();
          c.arc(x - 0.4 - i * 0.2, y, 0.26, 0, Math.PI * 2);
          c.fill();
          c.beginPath();
          c.moveTo(x - 0.4 - i * 0.2, y + 0.2);
          c.quadraticCurveTo(x, y + 0.45, x + 0.32 - i * 0.2, y - 0.1);
          c.stroke();
        }
        return;
      }
      // Under whatever the voice above it plays at the same moment
      const above = v.stem === 'down' ? piece.voices.filter(o => o !== v && o.staff === staff).flatMap(o => o.bars[bar].filter(n => n.at === m.at).flatMap(n => n.notes.map(({ letter }) => down(staff, letter)))) : [];
      const middle = v.stem === 'down' ? Math.max(ROW[staff] + 3.4, ...above.map(y => y + 2)) : ROW[staff] + 2;
      upright(x, middle, p => {
        p.lineWidth = 0.2;
        p.beginPath();
        p.moveTo(-0.3, 1.35);
        p.lineTo(0.28, 0.6);
        p.bezierCurveTo(-0.35, 0.1, -0.25, -0.1, 0.35, -0.62);
        p.bezierCurveTo(-0.55, -0.45, -0.45, -1, 0.05, -1.35);
        p.stroke();
        p.lineWidth = 0.42;
        p.beginPath();
        p.moveTo(0.05, 0.62);
        p.lineTo(-0.1, 0.25);
        p.stroke();
      });
      return;
    }
    const ys = m.notes.map(n => down(staff, n.letter)), highest = Math.min(...ys), lowest = Math.max(...ys);
    c.lineWidth = 0.13;
    for (let y = ROW[staff] - 1; y >= highest - 0.01; y--) line(x - 1, y, x + 1, y);
    for (let y = ROW[staff] + 5; y <= lowest + 0.01; y++) line(x - 1, y, x + 1, y);
    m.notes.forEach((n, i) => {
      const y = ys[i];
      c.save();
      c.translate(x, y);
      c.rotate(-0.36);
      c.beginPath();
      if (long >= 2) {
        c.lineWidth = 0.2;
        c.ellipse(0, 0, 0.55, 0.33, 0, 0, Math.PI * 2);
        c.stroke();
      } else {
        c.ellipse(0, 0, 0.66, 0.44, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
      if (Number.isInteger(Math.log2(long / 1.5))) {
        c.beginPath();
        // In a space, never on a line
        c.arc(x + 1.05, Number.isInteger(2 * (n.letter - BOTTOM[staff]) / 4) ? y - 0.5 : y, 0.17, 0, Math.PI * 2);
        c.fill();
      }
      if (n.sign) upright(x - 1.15, y, p => sign(p, n.sign!, 0, 0));
    });
    if (long < 4) {
      const side = up ? 0.58 : -0.58, start = up ? lowest - 0.15 : highest + 0.15, end = beam ? beam.y : up ? Math.min(highest - (highest < ROW[staff] ? SHORT : STEM), ROW[staff] + 2) : Math.max(lowest + (lowest > ROW[staff] + 4 ? SHORT : STEM), ROW[staff] + 2);
      c.lineWidth = 0.13;
      line(x + side, start, x + side, end);
      if (!beam) for (let i = 0; i < hooksOf(long); i++) {
        const y = end + (up ? i : -i) * 0.8;
        c.lineWidth = 0.2;
        c.beginPath();
        c.moveTo(x + side, y);
        c.bezierCurveTo(x + side + 0.1, y + (up ? 1 : -1), x + side + 1.1, y + (up ? 1.2 : -1.2), x + side + 0.75, y + (up ? 2.4 : -2.4));
        c.stroke();
      }
    }
    if (m.tied) {
      // To the next bar's first, or off the end of the row
      const after = v.bars[bar][v.bars[bar].indexOf(m) + 1], to = after ? across(bar, after.at) - 0.7 : Math.min(across(bar + 1, 0) - 0.8, right + 0.2);
      for (const y of ys) {
        // Away from its stem, unless another voice is there
        const over = up && !v.stem ? 1 : -1, y0 = y + over * 0.6;
        c.beginPath();
        c.moveTo(x + 0.7, y0);
        c.quadraticCurveTo((x + 0.7 + to) / 2, y0 + over * 1.35, to, y0);
        c.quadraticCurveTo((x + 0.7 + to) / 2, y0 + over * 1.05, x + 0.7, y0);
        c.fill();
      }
    }
  };
  for (const v of piece.voices) for (let bar = from; bar < from + bars; bar++) {
    const marks = v.bars[bar];
    /** Where the figure of a triplet goes, over or under each of its marks */
    const beside = new Map<Mark, { x: number; y: number }>();
    for (const group of groupsOf(marks)) {
      const up = group.some(m => m.notes.length) && upOf(v, group);
      /** Where a stem on that side of the notes starts from */
      const tips = group.map(m => (m.notes.length ? (up ? Math.min : Math.max)(...m.notes.map(n => down(v.staff, n.letter))) : ROW[v.staff] + 2));
      const xs = group.map(m => across(bar, m.at) + (up ? 0.58 : -0.58)), away = up ? -1 : 1;
      if (group.length === 1) {
        drawMark(v, bar, group[0], up);
        beside.set(group[0], { x: xs[0], y: tips[0] + away * (STEM + 0.9) });
        continue;
      }
      // The beam leans the way the notes go, but not far, and every stem reaches it
      const run = xs.at(-1)! - xs[0], lean = Math.max(-1.1, Math.min(1.1, (tips.at(-1)! - tips[0]) * 0.4)) / run;
      const base = (up ? Math.min : Math.max)(...tips.map((y, n) => y + away * (n && n < tips.length - 1 ? 2.6 : 3) - lean * (xs[n] - xs[0])));
      const beamAt = (x: number) => base + lean * (x - xs[0]);
      const beam = (x0: number, x1: number, level: number) => {
        const [y0, y1] = [x0, x1].map(x => beamAt(x) - away * level * 0.75), deep = -away * 0.45;
        c.beginPath();
        c.moveTo(x0 - 0.06, y0);
        c.lineTo(x1 + 0.06, y1);
        c.lineTo(x1 + 0.06, y1 + deep);
        c.lineTo(x0 - 0.06, y0 + deep);
        c.fill();
      };
      const hooks = group.map(m => hooksOf(m.shown ?? m.long));
      group.forEach((m, n) => {
        drawMark(v, bar, m, up, { y: beamAt(xs[n]) });
        beside.set(m, { x: xs[n], y: beamAt(xs[n]) + away * 0.9 });
        for (let level = 0; level < hooks[n]; level++) {
          if (hooks[n + 1] > level) beam(xs[n], xs[n + 1], level);
          // One on its own among longer ones gets a stub, towards its neighbour
          else if (!(hooks[n - 1] > level)) beam(...(n ? [xs[n] - 1, xs[n]] as const : [xs[n], xs[n] + 1] as const), level);
        }
      });
    }
    marks.forEach((m, i) => {
      if (!m.tuplet) return;
      const [a, b] = [m, marks[Math.min(marks.length, i + m.tuplet.marks) - 1]].map(end => beside.get(end)!);
      c.font = 'italic 1.7px Georgia, "Times New Roman", serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(`${m.tuplet.figure}`, (a.x + b.x) / 2, (a.y + b.y) / 2);
    });
  }

  // ---- Their letters, along one line as a song's words are
  if (ROW.lanes) {
    c.font = `600 ${LETTER}px "Lucida Grande", "Helvetica Neue", Arial, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const staff of staves) for (let bar = from; bar < from + bars; bar++) for (const [at, names] of lettersOf(piece, staff, bar)) {
      names.forEach((name, i) => c.fillText(name, across(bar, at), ROW.lanes![staff] + i * UNDER));
    }
  }
  c.restore();
};

/** The first of a piece on the two pages of an open book, for the stand */
export const drawBook = (c: Pen, piece: Piece, width: number, height: number, inks: Inks & { paper: string; fold: string }) => {
  c.fillStyle = inks.paper;
  c.fillRect(0, 0, width, height);
  const edge = width * 0.035, page = width / 2 - edge * 2, head = height * 0.15, { high } = rowOf(piece), rows = high > 20 ? 3 : 5, space = (height - head - edge) / (rows * high);
  c.fillStyle = inks.ink;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.font = `${height * 0.062}px Georgia, "Times New Roman", serif`;
  c.fillText(piece.title, edge + page / 2, height * 0.085, page);
  c.font = `italic ${height * 0.032}px Georgia, "Times New Roman", serif`;
  c.fillText(piece.by, edge + page / 2, height * 0.135, page);
  const fits = barsThatFit(piece, page / space);
  for (let row = 0; row < rows * 2 && row * fits < piece.bars; row++) {
    const from = row * fits, bars = Math.min(fits, piece.bars - from);
    c.save();
    c.translate(row < rows ? edge : width / 2 + edge, head + (row % rows) * high * space);
    drawRow(c, piece, { from, bars, width: page, space }, inks);
    c.restore();
  }
  // The fold
  const fold = c.createLinearGradient(width / 2 - edge, 0, width / 2 + edge, 0);
  fold.addColorStop(0, 'transparent');
  fold.addColorStop(0.5, inks.fold);
  fold.addColorStop(1, 'transparent');
  c.fillStyle = fold;
  c.fillRect(width / 2 - edge, 0, edge * 2, height);
};
