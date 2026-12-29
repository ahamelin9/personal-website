// What the computer keeps between visits, in this browser only: the note, the
// painting, the best scores, the levels reached, a game of
// Solitaire left part way and whether the sound is off. Pure; scene.ts
// stores it. What is read back may be old or damaged, so nothing is trusted.
import { blankPaper } from './paint';
import { INKS } from './pen';
import { readGame } from './solitaire';
import { createDisk, LEVEL_GAMES, TIMED, type Disk } from './program';

/** Its name in localStorage */
export const DISK_KEY = 'computer-disk-v1';

const whole = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : undefined);

export const packDisk = ({ note, painting, best, levels, bestFrom, wins, solitaire, muted }: Disk) => {
  const white = INKS.indexOf('white'), painted = painting?.some(ink => ink !== white);
  // One hexadecimal digit for each dot: there are sixteen colours
  return JSON.stringify({ note, best, levels, bestFrom, wins, solitaire, muted, painting: painted ? Array.from(painting!, ink => ink.toString(16)).join('') : undefined });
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
  const best = (typeof kept.best === 'object' && kept.best !== null ? kept.best : {}) as Record<string, unknown>;
  for (const game of LEVEL_GAMES) disk.best[game] = whole(best[game]) ?? 0;
  for (const game of TIMED) disk.best[game] = whole(best[game]);
  const levels = (typeof kept.levels === 'object' && kept.levels !== null ? kept.levels : {}) as Record<string, { at?: unknown; reached?: unknown } | null | undefined>;
  for (const game of LEVEL_GAMES) {
    const reached = Math.min(99, Math.max(1, whole(levels[game]?.reached) ?? 1));
    disk.levels[game] = { reached, at: Math.min(reached, Math.max(1, whole(levels[game]?.at) ?? 1)) };
  }
  const from = (typeof kept.bestFrom === 'object' && kept.bestFrom !== null ? kept.bestFrom : {}) as Record<string, unknown>;
  for (const game of LEVEL_GAMES) {
    const list = from[game];
    if (Array.isArray(list)) disk.bestFrom[game] = list.slice(0, 99).map(points => whole(points) ?? 0);
  }
  disk.wins = whole(kept.wins) ?? 0;
  disk.solitaire = readGame(kept.solitaire);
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
