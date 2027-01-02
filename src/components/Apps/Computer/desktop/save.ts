// What the computer keeps between visits, in this browser only: the note, the
// painting, the best scores, the levels reached, the games last played, those of
// Solitaire and on a board left part way, and whether the sound is off. Pure; scene.ts
// stores it. What is read back may be old or damaged, so nothing is trusted.
import { CHIPS, DECKS, isWon } from './chain/looks';
import { SPECIALS } from './chain/rules';
import { DISHES, hasPaint, hasStyle, PAINTS, STYLES, WARES as FOR_COOKING } from './cooking/menu';
import { HOLES, NINE } from './courses';
import { LEVELS } from './crossings';
import { HOPPERS } from './hoppers';
import { WARES } from './market';
import { blankPaper } from './paint';
import { INKS } from './pen';
import { readGame } from './solitaire';
import { isTheirs, OUTFITS, PEOPLE, WARES as FOR_TUNNELS } from './tunnel/people';
import { LENGTHS } from './words/library';
import { TRIES } from './words/rules';
import { isTheme } from './words/themes';
import { RUNGS } from './cast';
import { isTheirs as isPaid, isWare, type Ware } from './hall/purse';
import { THROWN } from './cups/balls';
import { ARM } from './cups/hand';
import { CUPS } from './cups/looks';
import { ALL, BALLS as EACH_TURN, type Game as CupsGame } from './cups/rules';
import { TOPS } from './cups/tops';
import { STOPS } from './cups/tricks/tour';
import { DESIGNS } from './pool/designs';
import { BALLS, CUES } from './pool/looks';
import { HELD, POWERS, type Power } from './pool/rules';
import { BOARD_GAMES, createDisk, DONE, GAMES, LEVEL_GAMES, RECENT, TIMED, type Disk, type GameId, type KeptBoard, type LevelGame, type WordsKept } from './program';

/** Coins for a crossing done before Frogger had any */
const FOUND = 3;
/** What it keeps for these is games won */
const VERSUS = new Set<LevelGame>([...BOARD_GAMES, 'pong']);
const whole = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : undefined);

const record = (v: unknown) => (typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>;

/** Its moves are only numbers here; board.ts plays them again, and drops a game with one that couldn't be made */
const readBoard = (v: unknown): KeptBoard | undefined => {
  const { two, level, moves } = record(v);
  return Array.isArray(moves) && moves.length > 0 && moves.length <= 1000 && moves.every(m => whole(m) === m)
    ? { two: two === true, level: Math.min(99, Math.max(1, whole(level) ?? 1)), moves } : undefined;
};

const readCooking = (v: unknown): Disk['cooking'] => {
  const { earned, bought, trophies, marks, best, look } = record(v), { cooking } = createDisk(), most = record(marks), looks = record(look), dishes = DISHES.map(d => d.id);
  const those = <T extends string>(of: readonly T[], v: unknown) => (Array.isArray(v) ? of.filter(id => v.includes(id)) : []);
  cooking.earned = whole(earned) ?? 0;
  cooking.bought = those(FOR_COOKING.map(w => w.id), bought);
  cooking.trophies = those(dishes, trophies);
  for (const id of dishes) if (whole(most[id])) cooking.marks[id] = Math.min(100, whole(most[id])!);
  if (Array.isArray(best)) cooking.best = [0, 1].map(i => whole(best[i]) ?? 0);
  // Only what is theirs
  const style = STYLES.find(s => s.id === looks.style), [wall, counter] = [looks.wall, looks.counter].map(ink => PAINTS.find(p => p === ink && hasPaint(cooking, p)));
  if (style && hasStyle(cooking, style.id)) cooking.look.style = style.id;
  if (wall) cooking.look.wall = wall;
  if (counter) cooking.look.counter = counter;
  return cooking;
};

const readTunnel = (v: unknown): Disk['tunnel'] => {
  const { far, earned, bought, who, wears } = record(v), { tunnel } = createDisk();
  Object.assign(tunnel, { far: whole(far) ?? 0, earned: whole(earned) ?? 0 });
  if (Array.isArray(bought)) tunnel.bought = FOR_TUNNELS.map(w => w.id).filter(id => bought.includes(id));
  // Only what is theirs
  if (PEOPLE.some(p => p.id === who && isTheirs(tunnel, p))) tunnel.who = who as string;
  if (OUTFITS.some(o => o.id === wears && isTheirs(tunnel, o))) tunnel.wears = wears as string;
  return tunnel;
};

const readChain = (v: unknown, disk: Disk): Disk['chain'] => {
  const { deck, chips, knack, left } = record(v), { chain } = disk, { brings } = record(left), isKnack = (id: unknown) => SPECIALS.some(s => s === id), board = readBoard(left), seed = record(left).seed, [mine, theirs] = Array.isArray(chips) ? chips : [];
  const chipOf = (id: unknown) => CHIPS.find(c => c.id === id && isWon(disk, c))?.id;
  chain.deck = DECKS.find(d => d.id === deck && isWon(disk, d))?.id ?? chain.deck;
  // Two alike couldn't be told apart
  const [one, two] = [chipOf(mine) ?? chain.chips[0], chipOf(theirs) ?? chain.chips[1]];
  if (one !== two) chain.chips = [one, two];
  if (isKnack(knack) && isWon(disk, { from: SPECIALS.findIndex(s => s === knack) + 1 })) chain.knack = knack as string;
  if (board && whole(seed) === seed) chain.left = { ...board, seed: seed as number, ...(Array.isArray(brings) ? { brings: [0, 1].map(i => (isKnack(brings[i]) ? brings[i] as string : null)) } : {}) };
  return chain;
};

const readPurse = (v: unknown): Disk['purse'] => {
  const { won, lost, bought } = record(v);
  return { won: whole(won) ?? 0, lost: whole(lost) ?? 0, bought: Array.isArray(bought) ? [...new Set(bought.filter(isWare))] : [] };
};
/** What is used, if it is theirs, and where they last were */
const paidFor = (purse: Disk['purse'], list: readonly Ware[], id: unknown) => list.find(w => w.id === id && isPaid(purse, w))?.id;
const placeOf = (at: unknown) => Math.min(RUNGS, Math.max(1, whole(at) ?? 1));
const isSpot = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 400;
/** A game of Pool left part way, or none if there is anything odd about it */
const readRack = (v: unknown): Disk['pool']['left'] => {
  const { at, two, sunk, game } = record(v), { nine, balls, turn, low, breaking, hand, row, gold, powers, jinxed } = record(game), is = (n: unknown, most: number) => whole(n) !== undefined && (n as number) <= most;
  if (!is(at, RUNGS) || !at || !is(sunk, 99) || !Array.isArray(balls) || balls.length !== 16 || !is(turn, 1) || !(low === undefined || is(low, 1)) || !is(row, 99) || !is(gold, 5)) return undefined;
  if (!balls.map(record).every((b, n) => b.n === n && isSpot(b.x) && isSpot(b.y)) || record(balls[0]).in || record(balls[nine === true ? 9 : 8]).in || !Array.isArray(powers) || powers.length !== 2) return undefined;
  const held = powers.map(list => (Array.isArray(list) ? list.filter((p): p is Power => POWERS.includes(p as Power)).slice(0, HELD) : [])) as [Power[], Power[]];
  return {
    at: at as number, two: two === true, sunk: sunk as number,
    game: {
      ...(nine === true && { nine }),
      balls: balls.map(record).map((b, n) => ({ n, x: b.x as number, y: b.y as number, vx: 0, vy: 0, rolled: 0, ...(b.in === true && { in: true }) })),
      turn: turn as 0 | 1, ...(low !== undefined && { low: low as 0 | 1 }), breaking: breaking === true, hand: hand === true, row: row as number, gold: gold as number, powers: held, ...((jinxed === 0 || jinxed === 1) && { jinxed })
    }
  };
};
/** A game of Cups left part way */
const readCupsGame = (v: unknown): Disk['cups']['left'] => {
  const { at, two, sunk, game } = record(v), { cups, turn, balls, sunk: went, row, put } = record(game), is = (n: unknown, least: number, most: number) => whole(n) !== undefined && (n as number) >= least && (n as number) <= most;
  const pair = (list: unknown, ok: (one: unknown) => boolean) => Array.isArray(list) && list.length === 2 && list.every(ok);
  if (!is(at, 1, RUNGS) || !is(sunk, 0, ALL) || !is(turn, 0, 1) || !is(balls, 1, EACH_TURN) || !is(went, 0, EACH_TURN) || !pair(row, n => is(n, 0, 99)) || !pair(put, n => is(n, 1, ALL))) return undefined;
  if (!pair(cups, list => Array.isArray(list) && list.length > 0 && list.length <= ALL && list.map(record).every(c => isSpot(c.x) && isSpot(c.u)))) return undefined;
  return { at: at as number, two: two === true, sunk: sunk as number, game: { cups: cups as CupsGame['cups'], turn: turn as 0 | 1, balls: balls as number, sunk: went as number, row: row as [number, number], put: put as [number, number] } };
};
const readCups = (v: unknown, { purse, cups }: Disk): Disk['cups'] => {
  const { ball, cups: kind, top, at, left, arm, tour } = record(v), { best, been, stamps } = record(tour);
  return { ball: paidFor(purse, THROWN, ball) ?? cups.ball, cups: paidFor(purse, CUPS, kind) ?? cups.cups, top: paidFor(purse, TOPS, top) ?? cups.top, at: placeOf(at), tour: { best: whole(best) ?? 0, been: Math.min(STOPS.length, Math.max(1, whole(been) ?? 1)), stamps: Array.isArray(stamps) ? stamps.slice(0, STOPS.length).map(n => Math.min(2, whole(n) ?? 0)) : [] }, left: readCupsGame(left), ...(typeof arm === 'number' && arm >= ARM.least && arm <= ARM.most && { arm }) };
};
const readPool = (v: unknown, { purse, pool }: Disk): Disk['pool'] => {
  const { cue, balls, cloth, at, left, nine, day } = record(v), { day: when, tries, stars } = record(day);
  return { cue: paidFor(purse, CUES, cue) ?? pool.cue, balls: paidFor(purse, BALLS, balls) ?? pool.balls, cloth: paidFor(purse, DESIGNS, cloth) ?? pool.cloth, at: placeOf(at), left: readRack(left), ...(nine === true && { nine }), ...(whole(when) && { day: { day: whole(when)!, tries: whole(tries) ?? 0, ...(whole(stars) && { stars: Math.min(3, whole(stars)!) }) } }) };
};

const readDaily = (v: unknown): Disk['daily'] => Object.fromEntries((['cooking', 'mines', 'tunnel'] as const).flatMap(game => {
  const { day, best } = record(record(v)[game]);
  return whole(day) ? [[game, { day: whole(day)!, ...(whole(best) !== undefined && { best: whole(best) }) }]] : [];
}));

const isWord = (v: unknown): v is string => typeof v === 'string' && /^[a-z]{4,7}$/.test(v);
const isGuesses = (v: unknown): v is string[] => Array.isArray(v) && v.length <= TRIES && v.every(isWord);
const readWords = (v: unknown): WordsKept => {
  const { played, today, free, theme, length, streak, streakDay, longest } = record(v), words = createDisk().words;
  if (Array.isArray(played)) {
    const list = played.map(record).filter(p => isWord(p.word)).map(p => ({ word: p.word as string, tries: Math.min(TRIES, whole(p.tries) ?? 0), day: whole(p.day) ?? 0 }));
    words.played = [...new Map(list.map(p => [p.word, p])).values()];
  }
  const day = record(today), left = record(free);
  if (whole(day.day) && isGuesses(day.guesses)) words.today = { day: whole(day.day)!, guesses: day.guesses };
  if (isWord(left.word) && isGuesses(left.guesses)) words.free = { word: left.word, guesses: left.guesses };
  if (isTheme(theme)) words.theme = theme;
  words.length = LENGTHS.find(n => n === length) ?? 0;
  words.streak = whole(streak) ?? 0;
  words.streakDay = whole(streakDay) ?? 0;
  words.longest = Math.max(words.streak, whole(longest) ?? 0);
  return words;
};

export const packDisk = ({ note, painting, best, levels, bests, shots, frogger, cooking, tunnel, chain, purse, pool, cups, words, daily, wins, solitaire, boards, recent, muted, tuneless, larger }: Disk) => {
  const white = INKS.indexOf('white'), painted = painting?.some(ink => ink !== white);
  // One hexadecimal digit for each dot: there are sixteen colours
  return JSON.stringify({ note, best, levels, bests, shots, frogger, cooking, tunnel, chain, purse, pool, cups, words, daily, wins, solitaire, boards, recent, muted, tuneless, larger, painting: painted ? Array.from(painting!, ink => ink.toString(16)).join('') : undefined });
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
  if (typeof kept.larger === 'boolean') disk.larger = kept.larger;
  if (typeof kept.tuneless === 'boolean') disk.tuneless = kept.tuneless;
  const best = record(kept.best);
  for (const game of LEVEL_GAMES) disk.best[game] = whole(best[game]) ?? 0;
  for (const game of TIMED) disk.best[game] = whole(best[game]);
  const levels = record(kept.levels);
  for (const game of LEVEL_GAMES) disk.levels[game] = { reached: Math.min(99, Math.max(1, whole(record(levels[game]).reached) ?? 1)) };
  // Kept as `bestFrom` until 2026-12-30: for a game with a score, that of a whole
  // game by the level it began at, which says nothing about any one level now
  const bests = record(kept.bests), old = record((kept as Record<string, unknown>).bestFrom);
  for (const game of LEVEL_GAMES) {
    const list = bests[game] ?? (VERSUS.has(game) ? old[game] : undefined);
    if (Array.isArray(list)) disk.bests[game] = list.slice(0, 99).map(points => whole(points) ?? 0);
  }
  if (Array.isArray(kept.shots)) disk.shots = kept.shots.slice(0, HOLES.length).map(n => Math.min(DONE, whole(n) ?? 0));
  else if (disk.best.golf) {
    // From when there were nine holes: those before the furthest were done, and the ninth most likely
    const { reached } = disk.levels.golf;
    disk.shots = Array.from({ length: reached >= NINE ? NINE : reached - 1 }, () => DONE);
    disk.bests.golf = [disk.best.golf];
  }
  const { done, far, who, earned, bought } = record(kept.frogger);
  if (Array.isArray(done)) {
    const crossed = done.slice(0, LEVELS).map(d => d === true);
    disk.frogger = {
      done: crossed, far: whole(far) ?? 0, who: Math.min(HOPPERS.length - 1, whole(who) ?? 0),
      // From before there were coins: some for each crossing done already
      earned: whole(earned) ?? crossed.filter(Boolean).length * FOUND,
      bought: Array.isArray(bought) ? WARES.map(w => w.id).filter(id => bought.includes(id)) : []
    };
  }
  else {
    // From before it had worlds: those scores were for a game that went on for ever, and nobody would beat them now
    disk.best.frogger = 0;
    disk.bests.frogger = [];
    disk.levels.frogger = { reached: 1 };
  }
  disk.cooking = readCooking(kept.cooking);
  disk.tunnel = readTunnel(kept.tunnel);
  disk.chain = readChain(kept.chain, disk);
  disk.purse = readPurse(kept.purse);
  disk.pool = readPool(kept.pool, disk);
  disk.cups = readCups(kept.cups, disk);
  disk.words = readWords(kept.words);
  disk.daily = readDaily(kept.daily);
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
  for (const game of LEVEL_GAMES) other.bests[game].forEach((points, i) => { disk.bests[game][i] = Math.max(disk.bests[game][i] ?? 0, points); });
  other.shots.forEach((n, i) => { disk.shots[i] = Math.min(disk.shots[i] || n, n || disk.shots[i] || 0); });
  other.frogger.done.forEach((done, i) => { disk.frogger.done[i] = done || !!disk.frogger.done[i]; });
  disk.frogger.far = Math.max(disk.frogger.far, other.frogger.far);
  disk.frogger.earned = Math.max(disk.frogger.earned, other.frogger.earned);
  disk.frogger.bought = [...new Set([...disk.frogger.bought, ...other.frogger.bought])];
  const mine = disk.cooking, { earned, bought, trophies, marks, best } = other.cooking;
  mine.earned = Math.max(mine.earned, earned);
  mine.bought = [...new Set([...mine.bought, ...bought])];
  mine.trophies = [...new Set([...mine.trophies, ...trophies])];
  for (const [id, percent] of Object.entries(marks)) mine.marks[id] = Math.max(mine.marks[id] ?? 0, percent);
  mine.best = mine.best.map((most, i) => Math.max(most, best[i] ?? 0));
  disk.tunnel.far = Math.max(disk.tunnel.far, other.tunnel.far);
  disk.tunnel.earned = Math.max(disk.tunnel.earned, other.tunnel.earned);
  disk.tunnel.bought = [...new Set([...disk.tunnel.bought, ...other.tunnel.bought])];
  disk.purse.won = Math.max(disk.purse.won, other.purse.won);
  disk.purse.lost = Math.max(disk.purse.lost, other.purse.lost);
  disk.purse.bought = [...new Set([...disk.purse.bought, ...other.purse.bought])];
  const mineTour = disk.cups.tour, { best: most, been, stamps } = other.cups.tour;
  mineTour.best = Math.max(mineTour.best, most);
  mineTour.been = Math.max(mineTour.been, been);
  mineTour.stamps = Array.from({ length: Math.max(mineTour.stamps.length, stamps.length) }, (_, i) => Math.max(mineTour.stamps[i] ?? 0, stamps[i] ?? 0));
  // Pool's challenge: the later day, and of one day the one that is done, or further on
  const [mineToday, there] = [disk.pool.day, other.pool.day];
  if (there && (!mineToday || there.day > mineToday.day || (there.day === mineToday.day && (there.stars ?? 0) * 1000 + there.tries > (mineToday.stars ?? 0) * 1000 + mineToday.tries))) disk.pool.day = there;
  // Words: whatever was played there too, and today's as far as it got
  const ours = disk.words, theirs = other.words, had = new Set(ours.played.map(p => p.word));
  const more = theirs.played.filter(p => !had.has(p.word));
  if (more.length) ours.played = [...ours.played, ...more].sort((a, b) => a.day - b.day);
  if (theirs.today && (!ours.today || theirs.today.day > ours.today.day || (theirs.today.day === ours.today.day && theirs.today.guesses.length > ours.today.guesses.length))) ours.today = theirs.today;
  if (theirs.streakDay > ours.streakDay) Object.assign(ours, { streak: theirs.streak, streakDay: theirs.streakDay });
  ours.longest = Math.max(ours.longest, theirs.longest);
  for (const game of ['cooking', 'mines'] as const) {
    const [a, b] = [disk.daily[game], other.daily[game]];
    if (b && (!a || b.day > a.day || (b.day === a.day && (b.best ?? Infinity) < (a.best ?? Infinity)))) disk.daily[game] = b;
  }
  // Feet, so here the most is the best
  const [a, b] = [disk.daily.tunnel, other.daily.tunnel];
  if (b && (!a || b.day > a.day || (b.day === a.day && (b.best ?? 0) > (a.best ?? 0)))) disk.daily.tunnel = b;
  disk.wins = Math.max(disk.wins, other.wins);
  for (const game of TIMED) {
    const times = [disk.best[game], other.best[game]].filter(t => t !== undefined);
    if (times.length) disk.best[game] = Math.min(...times);
  }
};
