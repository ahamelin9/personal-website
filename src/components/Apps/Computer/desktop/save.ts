// What the computer keeps between visits, in this browser only: the note, the
// painting, the best scores, the levels reached, the games last played, those of
// Solitaire and on a board left part way, and whether the sound is off. Pure; scene.ts
// stores it. What is read back may be old or damaged, so nothing is trusted.
import { blankPaper } from './paint';
import { INKS } from './pen';
import { readGame } from './solitaire';
import { BOARD_GAMES, createDisk, GAMES, LEVEL_GAMES, RECENT, TIMED, type Disk, type GameId, type KeptBoard } from './program';

/** Its name in localStorage */
export const DISK_KEY = 'computer-disk-v1';

const whole = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : undefined);

const record = (v: unknown) => (typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>;

/** Its moves are only numbers here; board.ts plays them again, and drops a game with one that couldn't be made */
const readBoard = (v: unknown): KeptBoard | undefined => {
  const { two, level, moves } = record(v);
  return Array.isArray(moves) && moves.length > 0 && moves.length <= 1000 && moves.every(m => whole(m) === m)
    ? { two: two === true, level: Math.min(99, Math.max(1, whole(level) ?? 1)), moves } : undefined;
};

export const packDisk = ({ note, painting, best, levels, bestFrom, wins, solitaire, boards, recent, muted }: Disk) => {
  const white = INKS.indexOf('white'), painted = painting?.some(ink => ink !== white);
  // One hexadecimal digit for each dot: there are sixteen colours
  return JSON.stringify({ note, best, levels, bestFrom, wins, solitaire, boards, recent, muted, painting: painted ? Array.from(painting!, ink => ink.toString(16)).join('') : undefined });
};

export const unpackDisk = (text: string | null): Disk => {
  const disk = createDisk();
  if (!text) return disk;
  let kept: Partial<Record<keyof Disk, unknown>>;
  try {
    const read: unknown = JSON.parse(text);
    if (typeof read !== 'object' || read === null) return disk;
    kept = read;
  } catch {
    return disk;
  }
  if (typeof kept.note === 'string') disk.note = kept.note.slice(0, 4000);
  disk.muted = kept.muted === true;
  const best = record(kept.best);
  for (const game of LEVEL_GAMES) disk.best[game] = whole(best[game]) ?? 0;
  for (const game of TIMED) disk.best[game] = whole(best[game]);
  const levels = record(kept.levels);
  for (const game of LEVEL_GAMES) disk.levels[game] = { reached: Math.min(99, Math.max(1, whole(record(levels[game]).reached) ?? 1)) };
  const from = record(kept.bestFrom);
  for (const game of LEVEL_GAMES) {
    const list = from[game];
    if (Array.isArray(list)) disk.bestFrom[game] = list.slice(0, 99).map(points => whole(points) ?? 0);
  }
  disk.wins = whole(kept.wins) ?? 0;
  disk.solitaire = readGame(kept.solitaire);
  for (const game of BOARD_GAMES) {
    const board = readBoard(record(kept.boards)[game]);
    if (board) disk.boards[game] = board;
  }
  // Topped up with the usual ones if there are too few
  const played = Array.isArray(kept.recent) ? kept.recent.filter((id): id is GameId => GAMES.includes(id as GameId)) : [];
  disk.recent = [...new Set([...played, ...disk.recent])].slice(0, RECENT);
  const paper = blankPaper();
  if (typeof kept.painting === 'string' && kept.painting.length === paper.length && /^[0-9a-f]+$/.test(kept.painting)) {
    disk.painting = paper.map((_, i) => parseInt((kept.painting as string)[i], 16));
  }
  return disk;
};

/** Another tab may have done better since: the best of both */
export const keepBest = (disk: Disk, other: Disk) => {
  for (const game of LEVEL_GAMES) disk.best[game] = Math.max(disk.best[game], other.best[game]);
  for (const game of LEVEL_GAMES) disk.levels[game].reached = Math.max(disk.levels[game].reached, other.levels[game].reached);
  for (const game of LEVEL_GAMES) other.bestFrom[game].forEach((points, i) => { disk.bestFrom[game][i] = Math.max(disk.bestFrom[game][i] ?? 0, points); });
  disk.wins = Math.max(disk.wins, other.wins);
  for (const game of TIMED) {
    const times = [disk.best[game], other.best[game]].filter(t => t !== undefined);
    if (times.length) disk.best[game] = Math.min(...times);
  }
};
