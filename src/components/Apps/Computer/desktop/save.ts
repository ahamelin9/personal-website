// What the computer keeps between visits, in this browser only: the note, the
// painting, the best scores and whether the sound is off. Pure; scene.ts
// stores it. What is read back may be old or damaged, so nothing is trusted.
import { blankPaper } from './paint';
import { INKS } from './pen';
import { createDisk, type Disk } from './program';

/** Its name in localStorage */
export const DISK_KEY = 'computer-disk-v1';

const whole = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : undefined);

export const packDisk = ({ note, painting, best, muted }: Disk) => {
  const white = INKS.indexOf('white'), painted = painting?.some(ink => ink !== white);
  // One hexadecimal digit for each dot: there are sixteen colours
  return JSON.stringify({ note, best, muted, painting: painted ? Array.from(painting!, ink => ink.toString(16)).join('') : undefined });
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
  for (const game of ['snake', 'bricks', 'pacman', 'tetris'] as const) disk.best[game] = whole(best[game]) ?? 0;
  disk.best.mines = whole(best.mines);
  const paper = blankPaper();
  if (typeof kept.painting === 'string' && kept.painting.length === paper.length && /^[0-9a-f]+$/.test(kept.painting)) {
    disk.painting = paper.map((_, i) => parseInt((kept.painting as string)[i], 16));
  }
  return disk;
};

/** Another tab may have done better since: the best of both */
export const keepBest = (disk: Disk, other: Disk) => {
  for (const game of ['snake', 'bricks', 'pacman', 'tetris'] as const) disk.best[game] = Math.max(disk.best[game], other.best[game]);
  const times = [disk.best.mines, other.best.mines].filter(t => t !== undefined);
  if (times.length) disk.best.mines = Math.min(...times);
};
