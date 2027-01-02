// Pool (Alex, 2027-01-01): eight-ball or nine-ball against five characters, each at a table
// in a place of their own, for more money each time. Or two people at one
// table, for fun, or the day's challenge alone (challenge.ts). Slide anywhere on the table to aim, then pull the cue back
// along the bottom, to the left, and let go: nothing there is ever under the finger.
// table.ts rolls the balls, rules.ts says what it means, brain.ts plays for the
// characters, places.ts and looks.ts are the picture, and hall/ has the money.
import { drawStar } from '../daily';
import { dollars, FREE } from '../hall/purse';
import { createSitting, type Icon } from '../hall/sitting';
import { textWidth } from '../font';
import { drawCharacter, opponentAt } from '../opponents';
import type { Ink, Pen } from '../pen';
import { isGivenUp, type Host, type Program } from '../program';
import { disc } from '../shapes';
import { knockSound, railSound } from '../sounds';
import { dayOf } from '../words/rules';
import { begin, challengeOf, HINT, judge, PRIZES, RING, SAYS, starsFor, TRIES, type Challenge, type Try } from './challenge';
import { ponder, WITS, type Plan } from './brain';
import { DESIGNS, drawDesign, drawSample, lookOf, RAIL } from './designs';
import { BALLS, ballsOf, cueOf, CUES, drawBall, drawCue, drawFlatCue, GIFT_KEY, GIFTS, inkOf } from './looks';
import { HALLS, WALL } from './places';
import { giftOf, HELD, kindFor, leftFor, lowestOf, mayHit, newGame, POWERS, settle, type Game, type Player, type Power } from './rules';
import { CUSHION, FOOT, HARD, isFree, move, nearestFree, isStill, POCKETS, R, rack, rackNine, roll, sightline, finish, TABLE, type Roll } from './table';

const W = WALL.w, MIDDLE = W / 2, NAMES = { y: WALL.h, h: 12 }, TOP = NAMES.y + NAMES.h, DECK = { y: TOP + TABLE.h + RAIL * 2, h: 32 }, H = DECK.y + DECK.h;
/** The corner of the cloth */
const X = RAIL, Y = TOP + RAIL;
/** Where the cue is pulled back: on the left, as it is pulled to the left (Alex), and how far that is at the hardest */
const PULL = { x: 4, w: W - 84 - 4, long: 84 };
const SLOT = { x: 176, y: DECK.y + 4, w: 24, gap: 26 }, SPIN = { x: 241, y: DECK.y + 16, r: 11 };
/** Seconds they think, aim and pull back, and that a ball takes to go down */
const THINKS = 0.5, AIMS = 0.8, DRAWS = 0.35, SINKS = 0.28;
/** Degrees for a press of an arrow, and a second of holding it */
const FINE = 0.4, TURNS = 26;
/** Dollars in the golden pocket at the free table, and what part of a bet anywhere else */
const TIP = 5;
const GOLDEN: Icon = { rows: ['..xxxxx..', '.xxyyyxx.', 'xxkkkkkxx', 'xykkkkkyx', 'xykkkkkyx', 'xykkkkkyx', 'xxkkkkkxx', '.xxyyyxx.', '..xxxxx..'], key: { x: 'orange', y: 'yellow', k: 'black' } };
const BULB: Icon = { rows: ['..kkkkk..', '.kyyyyyk.', 'kyywyyyyk', 'kywyyyyyk', 'kyyyyyyyk', '.kyykyyk.', '..kykyk..', '..ksssk..', '...kkk...'], key: { k: 'black', y: 'yellow', w: 'white', s: 'silver' } };
export const createPool = (host: Host, random: () => number = Math.random): Program => {
  const { disk, held, play, finger } = host;
  const kept = disk.pool;
  /** None before one is begun */
  let game: Game | undefined, rolling: Roll | undefined, used: Power | undefined;
  let angle = 0, pull = 0, spin: -1 | 0 | 1 = 0, chosen: Power | undefined;
  /** Where the white ball was before a free hand moved it, to go back to if they think again */
  let lifted: { x: number; y: number } | undefined;
  /** What a press that is still down is doing */
  let hold: { is: 'aim'; x: number; y: number; moved: boolean } | { is: 'white' } | { is: 'pull'; x: number } | undefined;
  /** The one who isn't here plays */
  let thought: Generator<undefined, Plan> | undefined, plan: Plan | undefined, time = 0, from = 0;
  let sinking: { n: number; x: number; y: number; pocket: number; time: number }[] = [], gleam: { pocket: number; time: number } | undefined;
  let sunk = 0, clock = 0;
  /** The day's challenge: what it is, this try, where the last one left it to begin again, and whether its line is shown */
  let day: (Challenge & { day: number }) | undefined, now: Try | undefined, missed = 0, hinted = false;
  const today = () => dayOf(new Date()), solo = () => sitting.solo();
  /** What is played: these at a table with somebody, and the day's */
  const TABS = ['8-ball', '9-ball', 'Daily'];
  let tab = kept.nine ? 1 : 0;
  const daily = () => (kept.day?.day === today() ? kept.day : undefined);
  const hall = () => HALLS[sitting.at() - 1], cue = () => cueOf(kept.cue), two = () => sitting.two(), theirs = () => !!game?.turn && !two();
  const look = () => lookOf(kept.cloth, hall().look);
  /** What the golden pocket pays at this table, a fifth of the bet: none for two people, who play for no money */
  const tip = () => (two() ? 0 : Math.max(TIP, hall().bet / TIP));
  const mine = () => !!game && !game.over && !rolling && !sinking.length && !theirs() && !missed && sitting.state() === 'on';
  const { tell, nameOf, foe } = { tell: (text: string, says?: string, icon?: Power | Icon) => sitting.tell(text, says, typeof icon === 'string' ? { rows: GIFTS[icon].rows, key: GIFT_KEY } : icon), nameOf: (by: Player) => sitting.nameOf(by), foe: () => sitting.foe() };
  const store = () => { if (!solo()) kept.left = game && !game.over ? { at: sitting.at(), two: two(), sunk, game } : undefined; };

  /** The next turn begins: whoever it is looks at the ball nearest to what they want */
  const turn = () => {
    pull = spin = 0;
    chosen = plan = lifted = undefined;
    time = 0;
    thought = undefined;
    if (!game || game.over) return;
    if (solo()) {
      const near = day?.goal === 'tiptoe' ? 8 : lowestOf(game.balls) ?? 1;
      angle = Math.atan2(game.balls[near].y - game.balls[0].y, game.balls[near].x - game.balls[0].x);
    } else if (theirs()) thought = ponder(game, WITS[sitting.at() - 1], random);
    else {
      if (game.jinxed === game.turn) tell(two() ? `${nameOf(game.turn)} is jinxed!` : 'You are jinxed!', 'No line to aim by, this once', 'jinx');
      const near = game.balls.filter(b => !b.in && b.n && mayHit(game!, game!.turn, b.n)).sort((a, b) => Math.hypot(a.x - game!.balls[0].x, a.y - game!.balls[0].y) - Math.hypot(b.x - game!.balls[0].x, b.y - game!.balls[0].y))[0];
      const aim = game.breaking ? FOOT : near ?? FOOT;
      angle = Math.atan2(aim.y - game.balls[0].y, aim.x - game.balls[0].x);
    }
  };
  const start = (first: Player) => {
    game = newGame(random, first, tab === 1);
    for (const by of two() ? [0, 1] as const : [0] as const) if (cue().gift) game.powers[by].push(POWERS[Math.floor(random() * POWERS.length)]);
    rolling = undefined;
    sinking = [];
    sunk = 0;
    tell(`${nameOf(first)} break${two() || first ? 's' : ''}`, sitting.pot() ? `${dollars(sitting.pot())} to the winner` : undefined);
    tell(tip() ? `Golden pocket: ${dollars(tip())}` : 'Golden pocket', tip() ? 'And a power, if you sink one in it' : 'Sink one in it for a power', GOLDEN);
    turn();
    store();
  };
  /** All of it as it was this morning */
  const lay = () => {
    if (!day) return;
    now = begin(day);
    missed = 0;
    game = { balls: now.balls, turn: 0, breaking: false, hand: false, row: 0, gold: day.pocket ?? -1, powers: [[], []], ...(day.goal === 'tiptoe' && { low: 0 }) };
    rolling = undefined;
    sinking = [];
    turn();
  };
  const startDay = () => {
    day = { ...challengeOf(today()), day: today() };
    if (!daily()) kept.day = { day: day.day, tries: 0 };
    hinted = false;
    lay();
    play('open');
  };
  /** A try that came to nothing. They are counted until it has been done, and after that it is only for fun */
  const miss = (why: string) => {
    if (kept.day && !kept.day.stars) kept.day.tries++;
    sitting.hush();
    tell(why, kept.day?.stars ? 'Once more' : kept.day?.tries === HINT ? 'Tap the bulb if you want a hint' : `That was try ${kept.day?.tries}`);
    play('soso');
    missed = 1.1;
  };
  const restDay = () => {
    if (!day || !now || !game || !rolling) return;
    const went = judge(day, now, rolling);
    rolling = undefined;
    now = went.now;
    game = { ...game, balls: now.balls };
    if (went.lost) miss(went.lost);
    else if (went.won) {
      const before = kept.day?.stars, tries = (kept.day?.tries ?? 0) + 1;
      if (!before) kept.day = { day: day.day, tries, stars: starsFor(tries) };
      sitting.done(before ? 0 : PRIZES[starsFor(tries) - 1]);
    } else turn();
  };
  const shoot = (hard: number) => {
    if (!game) return;
    used = theirs() ? plan?.power : chosen;
    // The day's is the same for everybody, whatever they have bought
    const strong = theirs() || solo() ? 1 : cue().hard ?? 1;
    rolling = roll(game.balls, { angle, hard: hard * strong, spin: theirs() ? plan?.spin : spin }, giftOf(used));
    play(hard > 0.6 ? 'cueHard' : 'cue');
    pull = 0;
    thought = undefined;
  };
  /** They all lie still */
  const rest = () => {
    if (solo()) {
      restDay();
      return;
    }
    if (!game || !rolling) return;
    const was = game, { game: next, events } = settle(was, rolling, random, used), by = was.turn;
    if (!by) sunk += rolling.potted.filter(n => was.nine ? n && n !== 9 : n && n !== 8 && next.low !== undefined && mayHit({ low: next.low, balls: was.balls }, 0, n)).length;
    game = next;
    rolling = undefined;
    for (const event of events) {
      if (event.is === 'low') {
        const kinds = ballsOf(kept.balls).kinds;
        tell(`${nameOf(by)} ${two() || by ? 'has' : 'have'} ${kinds[kindFor(next, by)!].toLowerCase()}`);
      } else if (event.is === 'foul') {
        tell(event.why, two() || !next.turn ? `${two() ? `${nameOf(next.turn)}: put` : 'Put'} the white ball anywhere` : `The ${foe().name} puts the white ball down`);
        play('soso');
      } else if (event.is === 'gold') {
        const won = events.find(e => e.is === 'power' && e.gold), paid = by ? 0 : tip();
        disk.purse.won += paid;
        tell(`${by || two() ? `${nameOf(by)}: golden` : 'Golden'} pocket!${paid ? ` +${dollars(paid)}` : ''}`, won?.is === 'power' ? `And a power: ${GIFTS[won.power].name}` : undefined, won?.is === 'power' ? won.power : GOLDEN);
        play(paid ? 'cash' : 'surprise');
      } else if (event.is === 'power') {
        if (event.gold) continue;
        tell(`${two() || by ? `${nameOf(by)}: ` : ''}${GIFTS[event.power].name}!`, 'A power, for two in a row', event.power);
        play('surprise');
      } else if (event.is === 'more' && event.why === 'again') tell('Second try!', `${nameOf(by)} ${two() || by ? 'goes' : 'go'} again`);
    }
    turn();
    store();
    if (next.over) sitting.finished(next.over.winner);
  };
  // ---- What can be pressed
  const slotAt = (x: number, y: number) => (y >= DECK.y ? Array.from({ length: HELD }, (_, i) => i).find(i => x >= SLOT.x + i * SLOT.gap - 1 && x < SLOT.x + i * SLOT.gap + SLOT.w + 1) : undefined);
  /** The day's: a hint for who has tried it a few times, and from the beginning again */
  const help = (slot: number) => {
    if (!mine() || !day || !now) return;
    sitting.hush();
    if (slot) {
      if (now.used) miss('From the start');
      else {
        play('click');
        lay();
      }
    } else if (!daily()?.stars && (daily()?.tries ?? 0) < HINT) tell('A hint?', `Only after ${HINT} tries`, BULB);
    else {
      const [{ hard, spin = 0 }] = day.way;
      if (now.used) lay();
      hinted = !hinted;
      play(hinted ? 'power' : 'click');
      if (hinted) tell('Along the purple line', `${hard < 0.35 ? 'Gently' : hard < 0.65 ? 'Pull about half way' : 'Good and hard'}${spin > 0 ? ', and roll on' : spin ? ', and come back' : ''}`, BULB);
    }
  };
  const choosePower = (slot: number) => {
    if (solo()) {
      help(slot);
      return;
    }
    const power = game?.powers[game.turn][slot];
    if (!power || !mine()) return;
    if (lifted) Object.assign(game!.balls[0], lifted);
    chosen = chosen === power ? undefined : power;
    lifted = chosen === 'hand' ? { x: game!.balls[0].x, y: game!.balls[0].y } : undefined;
    play(chosen ? 'power' : 'click');
    if (chosen) {
      sitting.hush();
      tell(GIFTS[chosen].name, GIFTS[chosen].says, chosen);
    }
  };
  const turnSpin = () => {
    spin = spin === 0 ? 1 : spin === 1 ? -1 : 0;
    play('tick');
    sitting.hush();
    tell(spin > 0 ? 'Rolls on' : spin ? 'Comes back' : 'Stops there', 'after it hits a ball');
  };
  const movable = () => !!game && !theirs() && (game.hand || chosen === 'hand');
  const putWhite = (x: number, y: number) => {
    if (!game) return;
    const px = Math.min(TABLE.w - R - 1, Math.max(R + 1, x)), py = Math.min(TABLE.h - R - 1, Math.max(R + 1, y));
    Object.assign(game.balls[0], isFree(game.balls, px, py) ? { x: px, y: py } : nearestFree(game.balls, px, py));
  };

  // ---- The picture
  const drawTable = (pen: Pen) => {
    drawDesign(pen, look(), 0, TOP, clock);
    POCKETS.forEach(({ x, y, side }, i) => {
      const px = X + x + (side ? 0 : x < 0 ? 2 : -2), py = Y + y + (side ? 0 : y < 0 ? 2 : -2), gold = game && !game.over && game.gold === i;
      // The one that gives a power glows
      if (gold) disc(pen, px, py, side ? 9 : 10, Math.floor(clock * 2.5) % 2 ? 'yellow' : 'orange');
      disc(pen, px, py, side ? 7 : 8, 'black');
    });
  };
  const dotted = (pen: Pen, x0: number, y0: number, x1: number, y1: number, ink: Ink, gap = 4) => {
    const far = Math.hypot(x1 - x0, y1 - y0);
    for (let d = gap; d < far; d += gap) pen.rect(Math.round(x0 + ((x1 - x0) * d) / far), Math.round(y0 + ((y1 - y0) * d) / far), 1, 1, ink);
  };
  const ringAt = (pen: Pen, x: number, y: number, ink: Ink, r = R) => {
    const many = Math.round(r * 4.5);
    for (let i = 0; i < many; i++) pen.rect(Math.round(x + Math.cos((i / many) * Math.PI * 2) * r - 0.5), Math.round(y + Math.sin((i / many) * Math.PI * 2) * r - 0.5), 1, 1, ink);
  };
  /** The line to aim by. `hard`: how far the cue is pulled back, for the long look */
  const drawLine = (pen: Pen, power: Power | undefined, hard: number) => {
    if (!game) return;
    const [white] = game.balls, ink = look().line, gift = giftOf(power), end = sightline(game.balls, angle);
    if (game.jinxed === game.turn && !theirs()) {
      // Only which way the cue points
      dotted(pen, white.x, white.y, white.x + Math.cos(angle) * 16, white.y + Math.sin(angle) * 16, ink);
      return;
    }
    if (power === 'look' && !theirs()) {
      // All of it, as it would go at that strength
      const paths = new Map<number, { x: number; y: number }>();
      finish(roll(game.balls, { angle, hard: (hard || 0.5) * (cue().hard ?? 1), spin }, gift), r => {
        for (const b of r.balls) {
          const was = paths.get(b.n);
          if (b.in || (was && Math.hypot(b.x - was.x, b.y - was.y) < 5) || (!b.vx && !b.vy)) continue;
          paths.set(b.n, { x: b.x, y: b.y });
          pen.rect(Math.round(b.x), Math.round(b.y), 2, 2, b.n ? (b.n === 8 ? 'black' : 'yellow') : ink);
        }
      });
      return;
    }
    dotted(pen, white.x, white.y, end.x, end.y, ink);
    const wrong = end.meets && !(solo() && day?.goal !== 'tiptoe') && !mayHit(game, game.turn, end.meets.n);
    ringAt(pen, end.x, end.y, wrong ? 'red' : ink);
    if (!end.meets) {
      // Off the cushion is the whole of this one, so a little of what comes after is shown
      if (day?.goal === 'wall' && solo()) {
        const flat = end.y <= R + 0.1 || end.y >= TABLE.h - R - 0.1, vx = Math.cos(angle) * (flat ? 1 : -CUSHION), vy = Math.sin(angle) * (flat ? -CUSHION : 1), far = Math.hypot(vx, vy);
        dotted(pen, end.x, end.y, end.x + (vx / far) * 46, end.y + (vy / far) * 46, ink);
      }
      return;
    }
    if (wrong) {
      for (let i = -2; i < 3; i++) for (const s of [1, -1]) pen.rect(Math.round(end.x) + i, Math.round(end.y) + i * s, 1, 1, 'red');
      return;
    }
    // Where the ball goes, and the white one
    const dx = end.meets.x - end.x, dy = end.meets.y - end.y, far = Math.hypot(dx, dy) || 1, long = cue().long, part = (Math.cos(angle) * dx + Math.sin(angle) * dy) / far;
    dotted(pen, end.meets.x, end.meets.y, end.meets.x + (dx / far) * (R + long), end.meets.y + (dy / far) * (R + long), ink, 2);
    const sx = Math.cos(angle) - (dx / far) * part, sy = Math.sin(angle) - (dy / far) * part, side = Math.hypot(sx, sy);
    if (side > 0.1) dotted(pen, end.x, end.y, end.x + (sx / side) * (R + long * 0.5 * side), end.y + (sy / side) * (R + long * 0.5 * side), ink, 3);
  };
  const drawBalls = (pen: Pen) => {
    const balls = (rolling ?? game)?.balls ?? (tab === 1 ? shownNine : shownRack), aiming = game && !rolling && !game.over && !missed && sitting.state() === 'on';
    if (solo() && day?.ring) for (const r of [RING, RING - 1, 3]) ringAt(pen, day.ring.x, day.ring.y, r === 3 || Math.floor(clock * 2) % 2 ? 'white' : 'yellow', r);
    for (const b of balls) if (!b.in) disc(pen, b.x + 1, b.y + 2, 4, 'black');
    for (const b of balls) if (!b.in) drawBall(pen, kept.balls, b);
    for (const { n, x, y, pocket, time } of sinking) {
      const part = Math.min(1, time / SINKS), to = POCKETS[pocket], px = x + (to.x - x) * part, py = y + (to.y - y) * part;
      if (part < 0.5) drawBall(pen, kept.balls, { n, x: px, y: py });
      else disc(pen, px, py, 4 * (1.5 - part), n ? 'slate' : 'silver');
    }
    if (!aiming || !game || sinking.length) return;
    const [white] = game.balls, next = (game.nine || (solo() && day?.goal === 'order')) && !theirs() ? lowestOf(game.balls) : undefined;
    // The one whose turn it is to be hit
    if (next) ringAt(pen, game.balls[next].x, game.balls[next].y, look().line, 7 + Math.abs(Math.sin(clock * 3)) * 1.5);
    if (theirs() && !plan) return;
    if (solo() && hinted && day && !now?.used) {
      const [{ angle: way }] = day.way, to = Math.cos(way) * 300, down = Math.sin(way) * 300;
      dotted(pen, white.x, white.y, white.x + to, white.y + down, 'purple', 2);
    }
    const power = theirs() ? plan?.power : chosen;
    drawLine(pen, power, pull);
    if (power && power !== 'look') ringAt(pen, white.x, white.y, Math.floor(clock * 6) % 2 ? 'yellow' : 'orange');
    if (movable()) {
      // Arrows round it: it can be moved
      const far = 8 + Math.round(Math.abs(Math.sin(clock * 4)) * 2), { line } = look();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = 0; i < 3; i++) pen.rect(Math.round(white.x) + dx * (far + i) - (dy ? 2 - i : 0), Math.round(white.y) + dy * (far + i) - (dx ? 2 - i : 0), dy ? 5 - i * 2 : 1, dx ? 5 - i * 2 : 1, line);
    }
  };
  const drawStick = (pen: Pen) => {
    if (!game || game.over || rolling || sinking.length || missed || sitting.state() !== 'on' || hold?.is === 'white') return;
    const [white] = game.balls;
    if (theirs() && !plan) return;
    drawCue(pen, theirs() ? CUES[[0, 1, 2, 3, 5][sitting.at() - 1]] : cue(), white.x, white.y, angle, R + 3 + pull * 22);
  };
  /** Who is playing, and the seven of each: those they have sunk, and a hollow for each still to go (Alex) */
  const drawNames = (pen: Pen) => {
    pen.rect(0, NAMES.y, W, NAMES.h, 'black');
    if (!game) return;
    if (solo()) {
      drawDay(pen);
      return;
    }
    if (game.nine) {
      drawNine(pen, game);
      return;
    }
    const ends = [0, W];
    for (const by of [0, 1] as const) {
      const name = nameOf(by), wide = textWidth(name, true), kind = kindFor(game, by), left = new Set(leftFor(game, by).map(b => b.n)), x = by ? W - 4 - wide : 4, y = NAMES.y + 6;
      pen.text(name, x, NAMES.y + 3, game.turn === by && !game.over ? 'yellow' : 'silver', true);
      const from = by ? x - 8 : x + wide + 8, along = (i: number) => from + (by ? -i : i) * 9;
      for (let i = 0; i < 7; i++) {
        const n = kind === undefined ? undefined : i + 1 + kind * 8;
        if (n === undefined || left.has(n)) {
          disc(pen, along(i), y, 3.5, 'slate');
          disc(pen, along(i), y, 2.5, 'black');
        } else drawBall(pen, kept.balls, { n, x: along(i) + 0.5, y: y + 0.5 }, true);
      }
      // All of them: only the 8 is left
      const last = kind !== undefined && !left.size;
      // On something pale, as it is black and so is the strip
      if (last && (game.over || Math.floor(clock * 3) % 2)) {
        const eight = along(7) + (by ? -2 : 2);
        pen.rect(eight - 5, NAMES.y + 1, 11, 10, 'silver');
        drawBall(pen, kept.balls, { n: 8, x: eight + 0.5, y: y + 0.5 }, true);
      }
      ends[by] = along(last ? 7 : 6) + (by ? -8 : 8);
    }
    if (sitting.pot()) pen.middle(dollars(sitting.pot()), (ends[0] + ends[1]) / 2, NAMES.y + 3, 'lime', true);
  };
  /** Nobody's balls: those still there, in the order they have to go */
  const drawNine = (pen: Pen, { balls, turn, over }: Game) => {
    const y = NAMES.y + 6, wide = [0, 1].map(by => textWidth(nameOf(by as Player), true)), pot = sitting.pot() ? dollars(sitting.pot()) : '', next = lowestOf(balls);
    pen.text(nameOf(0), 4, NAMES.y + 3, !turn && !over ? 'yellow' : 'silver', true);
    pen.text(nameOf(1), W - 4 - wide[1], NAMES.y + 3, turn && !over ? 'yellow' : 'silver', true);
    if (pot) pen.text(pot, 12 + wide[0], NAMES.y + 3, 'lime', true);
    const from = Math.max(wide[0] + 20 + textWidth(pot, true), MIDDLE - 44);
    for (let n = 1; n <= 9; n++) {
      const x = from + (n - 1) * 11;
      if (n === next && !over) pen.rect(x - 5, NAMES.y + 1, 11, 10, 'silver');
      if (balls[n].in) disc(pen, x, y, 1, 'slate');
      else {
        // The 8 is as black as what is behind it
        if (n === 8) disc(pen, x, y, 5, 'slate');
        drawBall(pen, kept.balls, { n, x: x + 0.5, y: y + 0.5 }, true);
      }
    }
  };
  /** The day's: what it is called, which try this is, and the shots that are left of it */
  const drawDay = (pen: Pen) => {
    if (!day || !now) return;
    const { name, shots: all } = SAYS[day.goal], left = all - now.used - (rolling ? 1 : 0), says = kept.day?.stars ? 'Done today' : `Try ${(kept.day?.tries ?? 0) + (missed ? 0 : 1)}`;
    pen.text(name, 4, NAMES.y + 3, 'yellow', true);
    pen.middle(says, MIDDLE, NAMES.y + 3, 'silver', true);
    for (let i = 0; i < all; i++) {
      disc(pen, W - 9 - i * 11, NAMES.y + 6, 4, 'slate');
      if (i < left) drawBall(pen, kept.balls, { n: 0, x: W - 9 - i * 11 + 0.5, y: NAMES.y + 6.5 }, true);
    }
  };
  /** And on its first screen: the table, small, and what it pays */
  const drawToday = (pen: Pen, { x, y, w }: { x: number; y: number; w: number }) => {
    const it = challengeOf(today()), { name, says } = SAYS[it.goal], had = daily(), part = 3, tw = Math.round(TABLE.w / part) + 8, th = Math.round(TABLE.h / part) + 8, mid = x + tw + 6 + (w - tw - 6) / 2;
    drawSample(pen, look(), x, y, tw, th);
    const at = ({ x: px, y: py }: { x: number; y: number }) => [x + 4 + Math.round(px / part), y + 4 + Math.round(py / part)] as const;
    if (it.pocket !== undefined) disc(pen, ...at(POCKETS[it.pocket]), 4, 'yellow');
    for (const p of POCKETS) disc(pen, ...at(p), 2, 'black');
    if (it.ring) ringAt(pen, ...at(it.ring), 'white', RING / part);
    // The white one is the one to look for, and has to show on a pale cloth too
    for (const b of it.balls) if (!b.in) {
      if (!b.n) disc(pen, ...at(b), 3, 'black');
      disc(pen, ...at(b), 2, b.n ? inkOf(b.n) : 'white');
    }
    pen.middle(new Date().toLocaleDateString('en-US', { weekday: 'long' }), mid, y + 1, 'slate');
    pen.middle(name, mid, y + 13, 'black', true);
    if (had?.stars) for (let i = 0; i < 3; i++) drawStar(pen, Math.round(mid) - 25 + i * 20, y + 25, i < had.stars ? 'got' : 'missed');
    else {
      const tries = had?.tries ?? 0, stars = starsFor(tries + 1);
      pen.middle(`${stars} star${stars > 1 ? 's' : ''}: ${dollars(PRIZES[stars - 1])}`, mid, y + 25, 'green', true);
      pen.middle(stars === 1 ? `After ${tries} tries` : `In ${(stars === 3 ? TRIES.three : TRIES.two) - tries} more tr${(stars === 3 ? TRIES.three : TRIES.two) - tries > 1 ? 'ies' : 'y'}`, mid, y + 36, 'slate');
    }
    pen.middle(says, x + w / 2, y + 57, 'black');
  };
  const drawWall = (pen: Pen) => {
    pen.within(0, 0, W, WALL.h, pen => {
      hall().wall(pen, clock);
      if (solo() && game && day) {
        // Nobody to play, so what to do is up there instead
        pen.box(40, 5, 211, 17, 'white');
        pen.middle(SAYS[day.goal].says, 145, 10, 'black');
        return;
      }
      if (two() && game) return;
      drawCharacter(pen, foe(), 206, 13 - sitting.talker.up());
      // What they have up their sleeve is there for all to see
      game?.powers[1].forEach((power, i) => {
        pen.box(224 + i * 15, 12, 14, 14, plan?.power === power ? 'yellow' : 'mist');
        pen.sprite(GIFTS[power].rows, 227 + i * 15, 15, GIFT_KEY);
      });
    });
  };
  const drawDeck = (pen: Pen) => {
    pen.rect(0, DECK.y, W, DECK.h, 'mist');
    pen.rect(0, DECK.y, W, 1, 'white');
    const usable = mine(), low = !usable;
    // The white ball, where it is struck
    disc(pen, SPIN.x, SPIN.y, SPIN.r + 1, 'slate');
    disc(pen, SPIN.x, SPIN.y, SPIN.r, low ? 'silver' : 'white');
    disc(pen, SPIN.x, SPIN.y - spin * 6, 3, low ? 'slate' : 'red');
    if (solo()) for (const [i, { rows, key }] of [BULB, { rows: GIFTS.again.rows, key: GIFT_KEY }].entries()) {
      const ready = i || kept.day?.stars || (kept.day?.tries ?? 0) >= HINT, on = !i && hinted;
      pen.box(SLOT.x + i * SLOT.gap, SLOT.y, SLOT.w, SLOT.w, on ? 'yellow' : usable && ready ? 'white' : 'silver', on);
      pen.sprite(rows, SLOT.x + i * SLOT.gap + 8, SLOT.y + 8, ready ? key : { ...key, y: 'mist' });
    }
    else     for (let i = 0; i < HELD; i++) {
      const x = SLOT.x + i * SLOT.gap, power = game && !theirs() ? game.powers[game.turn][i] : game?.powers[0][i], on = !!power && power === chosen;
      pen.box(x, SLOT.y, SLOT.w, SLOT.w, on ? 'yellow' : power && usable ? 'white' : 'silver', !power || on);
      if (power) pen.sprite(GIFTS[power].rows.flatMap(row => { const big = [...row].map(c => c + c).join(''); return [big, big]; }), x + 3, SLOT.y + 3, GIFT_KEY);
    }
    // The cue, and behind it how hard
    const { x, w, long } = PULL, y = DECK.y + 4;
    pen.box(x, y, w, 24, 'silver', true);
    for (let i = 0; i < long; i += 4) if (i < pull * long) pen.rect(x + w - 6 - i, y + 3, 3, 18, i < long * 0.45 ? 'lime' : i < long * 0.78 ? 'yellow' : 'red');
    pen.within(x + 1, y + 1, w - 2, 22, pen => {
      drawFlatCue(pen, cue(), 6 - Math.round(pull * long), 11, w - 14, true);
      if (!usable || hold?.is === 'pull' || (sinceShot > 2 && !finger)) return;
      // Which way it goes, until it has been done
      if (shots < 3) for (let i = 0; i < 3; i++) pen.sprite(['..x', '.xx', 'xxx', '.xx', '..x'], 112 - i * 7 - (Math.floor(clock * 4) % 3), 1, { x: 'purple' });
    });
  };
  /** How many shots they have taken since it was opened, and how long ago the last was */
  let shots = 0, sinceShot = 0;
  const drawNineRules = (pen: Pen) => {
    pen.text('Whoever sinks the 9 has won.', 9, 20, 'black', true);
    for (let n = 1; n <= 9; n++) {
      if (n > 1) pen.text('>', 14 + (n - 1) * 24, 41, 'slate');
      drawBall(pen, kept.balls, { n, x: 30 + (n - 1) * 24, y: 44 }, true);
    }
    ['The white ball has to hit the lowest one first,', 'which has a ring round it. After that anything', 'that goes in is good, and you go again.'].forEach((text, i) => pen.text(text, 9, 58 + i * 11, 'black'));
    pen.text('So the 9 can go in at any time:', 9, 98, 'black', true);
    pen.text('knock it in off another ball, and that\'s it!', 9, 109, 'black');
    ['Hit the wrong one first, or sink the white,', 'and they put the white ball where they like.'].forEach((text, i) => pen.text(text, 9, 127 + i * 11, 'black'));
    pen.text('Powers and the gold pocket are as in 8-ball.', 9, 156, 'slate');
  };
  const drawDayRules = (pen: Pen) => {
    pen.text('A new one each day, for everybody.', 9, 20, 'black', true);
    ['Nobody to play and nothing to bet: only you', 'and a table that is set up for you. If it goes', 'wrong it is all put back, as often as you like.'].forEach((text, i) => pen.text(text, 9, 34 + i * 11, 'black'));
    ([[3, `In ${TRIES.three} tries`], [2, `In ${TRIES.two}`], [1, 'In any more']] as const).forEach(([many, text], i) => {
      for (let s = 0; s < 3; s++) drawStar(pen, 20 + s * 14, 74 + i * 15, s < many ? 'got' : 'missed');
      pen.text(text, 72, 77 + i * 15, 'black');
      pen.text(dollars(PRIZES[many - 1]), 150, 77 + i * 15, 'green', true);
    });
    pen.sprite(BULB.rows, 20, 126, BULB.key);
    pen.text(`A hint, after ${HINT} tries`, 40, 127, 'black');
    pen.sprite(GIFTS.again.rows, 20, 142, GIFT_KEY);
    pen.text('From the start again', 40, 143, 'black');
    pen.text('Every day of the week has its own kind.', 9, 161, 'slate');
  };
  const drawRules = (pen: Pen) => {
    const lines: [string, boolean?][] = [['Sink your seven balls, and then the 8.', true], ['The first ball in says which kind is yours.'], [`${finger ? 'Slide' : 'Press'} on the table to aim. Pull the cue at the`], ['bottom back to the left, and let go.']];
    lines.forEach(([text, bold], i) => pen.text(text, 9, 20 + i * 11, 'black', bold));
    disc(pen, 19, 76, 9, 'slate');
    disc(pen, 19, 76, 8, 'white');
    disc(pen, 19, 71, 2, 'red');
    pen.text('The white ball: tap it to roll on', 34, 69, 'black');
    pen.text('after a hit, or to come back.', 34, 80, 'black');
    pen.text('Powers, for one shot each:', 9, 96, 'black', true);
    POWERS.forEach((power, i) => {
      pen.sprite(GIFTS[power].rows, 9, 108 + i * 12, GIFT_KEY);
      pen.text(GIFTS[power].name, 24, 109 + i * 12, 'black');
      pen.text(GIFTS[power].says, 92, 109 + i * 12, 'slate');
    });
    pen.text('Win one with two in a row, or in the', 9, 169, 'black');
    disc(pen, 216, 172, 6, 'yellow');
    disc(pen, 216, 172, 4, 'black');
    pen.text('too.', 226, 169, 'black');
  };
  /** What is on the table before anybody plays */
  const shownRack = rack(() => 0.4), shownNine = rackNine(() => 0.4);

  const aimAt = (x: number, y: number) => {
    const [white] = game!.balls, dx = x - X - white.x, dy = y - Y - white.y;
    if (Math.hypot(dx, dy) > 3) angle = Math.atan2(dy, dx);
  };
  const sitting: ReturnType<typeof createSitting> = createSitting({
    host, game: 'pool', width: W, height: H, purseAt: DECK.y + 12, title: 'Places', kept, each: FREE.each, one: 'ball',
    places: HALLS.map(({ name, bet, wall, look }, i) => ({
      name, bet,
      draw: (pen, { w, h }) => {
        // The middle of its wall, and the edge of its table
        pen.within(0, 0, w, 28, pen => pen.within(-96, 0, W, 28, pen => wall(pen, 1)));
        drawCharacter(pen, opponentAt('pool', i + 1), w - 19, 13);
        drawSample(pen, look, 0, 28, w, h - 22);
      }
    })),
    shelves: [
      { name: 'Cues', wares: CUES, across: 2, using: () => kept.cue, use: id => { kept.cue = id; play('click'); }, draw: (pen, ware, { w, h }) => drawFlatCue(pen, cueOf(ware.id), 4, Math.round(h / 2), w - 8) },
      {
        name: 'Balls', wares: BALLS, across: 3, using: () => kept.balls, use: id => { kept.balls = id; play('click'); },
        draw: (pen, ware, { w, h }) => {
          pen.rect(2, 2, w - 4, h - 3, look().ink);
          [3, 11, 8, 13, 6].forEach((n, i) => drawBall(pen, ware.id, { n, x: w / 2 + [-20, -10, 0, 10, 20][i], y: h / 2 + (i % 2 ? 6 : -5) }, true));
        }
      },
      {
        name: 'Tables', wares: DESIGNS, across: 4, using: () => kept.cloth, use: id => { kept.cloth = id; play('click'); },
        draw: (pen, ware, { w, h }) => {
          drawSample(pen, lookOf(ware.id, hall().look), 0, 0, w, h);
          drawBall(pen, kept.balls, { n: 0, x: Math.round(w / 2) + 0.5, y: Math.round(h / 2) + 0.5 }, true);
        }
      }
    ],
    sunk: () => sunk,
    // Somebody sank the 8, or spoiled it
    why: () => {
      const { by, why } = game?.over ?? { by: 0 as const, why: '' };
      return { by, text: why };
    },
    start,
    resume: left => {
      sunk = left.sunk;
      tab = left.game.nine ? 1 : 0;
      game = { ...left.game, balls: left.game.balls.map(b => ({ ...b })) };
      turn();
    },
    drop: () => {
      game = rolling = thought = plan = undefined;
      sinking = [];
      // A try that was begun and left is one all the same
      if (now?.used && !missed && kept.day && !kept.day.stars) kept.day.tries++;
      sunk = missed = 0;
      day = now = undefined;
    },
    rules: pen => (tab === 2 || solo() ? drawDayRules(pen) : (game ? game.nine : tab === 1) ? drawNineRules(pen) : drawRules(pen)),
    settle: () => {
      if (!rolling) return;
      finish(rolling);
      rest();
    },
    tabs: { names: TABS, on: () => tab, go: i => { tab = i; if (i < 2) kept.nine = i === 1; } },
    alone: {
      on: () => tab === 2, label: () => (daily()?.stars ? 'Play it again, for fun' : daily()?.tries ? `Try ${daily()!.tries + 1}` : 'Play today\'s challenge'), draw: drawToday, start: startDay,
      end: () => {
        const { tries = 1, stars = 1 } = kept.day ?? {};
        return { title: `${SAYS[day!.goal].name}: done!`, text: tries === 1 ? 'At the very first try' : `It took ${tries} tries`, paid: 0, stars, says: 'Another one tomorrow' };
      }
    }
  });
  return {
    width: W,
    height: H,
    loud: true,
    ...sitting.program,
    pad: { ways: ['Left', 'Right'], acts: [{ label: 'Shoot', key: ' ' }] },
    key: key => {
      const plain = key.toLowerCase(), enter = key === ' ' || key === 'Enter';
      if (sitting.key(key)) return;
      if (!mine()) return;
      if (key === 'ArrowLeft' || key === 'ArrowRight') angle += ((key === 'ArrowLeft' ? -1 : 1) * FINE * Math.PI) / 180;
      else if (key === 'ArrowUp' || key === 'ArrowDown') pull = Math.min(1, Math.max(0, pull + (key === 'ArrowDown' ? 0.1 : -0.1)));
      else if (plain === 's') turnSpin();
      else if (plain === '1' || plain === '2') choosePower(Number(plain) - 1);
      else if (enter) {
        shots++;
        sinceShot = 0;
        shoot(Math.max(0.08, pull || 0.55));
      }
    },
    pointer: (kind, x, y) => {
      if (sitting.pointer(kind, x, y)) {
        hold = undefined;
        return;
      }
      if (kind === 'down') {
        hold = undefined;
        const theirPower = y < WALL.h && x >= 224 && !two() && !solo() ? game?.powers[1][Math.floor((x - 224) / 15)] : undefined;
        if (theirPower) {
          // Those beside them were a riddle (Alex)
          sitting.hush();
          tell(`The ${foe().name} has a ${GIFTS[theirPower].name}`, GIFTS[theirPower].says, theirPower);
          play('tick');
        } else if (y < WALL.h && x > 196 && !two() && !solo()) sitting.talker.say(sitting.at());
        else if (!mine()) {
          // It is being played
        } else if (y >= DECK.y) {
          const slot = slotAt(x, y);
          if (x > SLOT.x + HELD * SLOT.gap) turnSpin();
          else if (slot !== undefined) choosePower(slot);
          else if (x < SLOT.x - 2) hold = { is: 'pull', x };
        } else if (y >= TOP) {
          const [white] = game!.balls;
          sitting.hush();
          if (movable() && Math.hypot(x - X - white.x, y - Y - white.y) < (finger ? 16 : 9)) {
            hold = { is: 'white' };
            play('lift');
          } else {
            hold = { is: 'aim', x, y, moved: false };
            if (!finger) aimAt(x, y);
          }
        }
        return;
      }
      if (!hold) return;
      const gone = isGivenUp(x, y);
      if (!game || !mine()) {
        hold = undefined;
        return;
      }
      if (hold.is === 'white' && !gone) {
        // Above the finger, so that it can be seen
        putWhite(x - X, y - Y - (finger ? 14 : 0));
        if (kind === 'up') play('set');
      } else if (hold.is === 'aim' && !gone) {
        if (!finger) aimAt(x, y);
        else if (kind === 'move' && (hold.moved || Math.hypot(x - hold.x, y - hold.y) > 3)) {
          // It turns as far round the white ball as the finger does, and a slow one turns it finely
          const [white] = game.balls, far = (px: number, py: number) => Math.atan2(py - Y - white.y, px - X - white.x), by = far(x, y) - far(hold.x, hold.y), fast = Math.hypot(x - hold.x, y - hold.y);
          const turned = Math.atan2(Math.sin(by), Math.cos(by)), near = Math.min(1, Math.hypot(x - X - white.x, y - Y - white.y) / 26);
          if (hold.moved) angle += turned * near * Math.min(1, 0.35 + fast / 7);
          hold = { ...hold, x, y, moved: true };
        } else if (kind === 'up' && !hold.moved) aimAt(x, y);
      } else if (hold.is === 'pull') {
        if (gone) pull = 0;
        else pull = Math.min(1, Math.max(0, (Math.abs(x - hold.x) - 3) / (x < hold.x ? Math.min(PULL.long, Math.max(36, hold.x - 8)) : PULL.long)));
        if (kind === 'up' && !gone) {
          if (pull > 0.05) {
            shots++;
            sinceShot = 0;
            shoot(pull);
          } else pull = 0;
        }
      }
      if (kind === 'up') hold = undefined;
    },
    step: dt => {
      clock += dt;
      sinceShot += dt;
      sitting.step(dt);
      // What moves on the wall goes on, whoever's turn it is
      if (sitting.waits()) return 'changed';
      for (const one of sinking) one.time += dt;
      sinking = sinking.filter(one => one.time < SINKS);
      if (gleam && (gleam.time += dt) > 0.6) gleam = undefined;
      if (!game || game.over) return 'changed';
      if (missed) {
        missed = Math.max(0, missed - dt);
        if (!missed) lay();
        return 'changed';
      }
      if (rolling) {
        const heard = move(rolling, dt), loudest = (is: 'ball' | 'rail') => Math.max(0, ...heard.flatMap(h => (h.is === is ? [h.hard] : [])));
        const ball = loudest('ball'), rail = loudest('rail');
        if (ball) play(knockSound(ball / (HARD * 0.6)));
        if (rail) play(railSound(rail / (HARD * 0.6)));
        for (const h of heard) if (h.is === 'in') {
          const b = rolling.balls.find(one => one.n === h.n)!;
          sinking.push({ n: h.n, x: b.x, y: b.y, pocket: h.pocket, time: 0 });
          if (h.pocket === game.gold && h.n) gleam = { pocket: h.pocket, time: 0 };
          play(h.n ? 'pocket' : 'miss');
        }
        if (isStill(rolling)) rest();
        return 'changed';
      }
      if (sinking.length) return 'changed';
      if (!theirs()) {
        const way = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft'));
        if (way) {
          time += dt;
          if (time > 0.25) angle += (way * TURNS * Math.min(1, time - 0.2) * dt * Math.PI) / 180;
        } else time = 0;
        return 'changed';
      }
      // Theirs: a little thought at a time, then round to it, back, and off
      time += dt;
      if (!plan) {
        for (let i = 0; i < 2 && thought && !plan; i++) {
          const { done, value } = thought.next();
          if (done) plan = value;
        }
        if (!plan) return 'changed';
        if (plan.from) Object.assign(game.balls[0], plan.from);
        if (plan.power) {
          sitting.hush();
          tell(`${foe().name}: ${GIFTS[plan.power].name}!`, GIFTS[plan.power].says.replace('their next', 'your next').replace('Put ', 'Puts '), plan.power);
          play('power');
        }
        from = plan.angle + (random() < 0.5 ? -1 : 1) * 0.5;
        angle = from;
        time = plan.power ? -0.7 : Math.min(time, THINKS) - THINKS;
        return 'changed';
      }
      const part = Math.min(1, Math.max(0, time / AIMS));
      angle = from + (plan.angle - from) * (1 - (1 - part) ** 3);
      if (time > AIMS) pull = Math.min(1, (time - AIMS) / DRAWS) * plan.hard;
      if (time > AIMS + DRAWS) shoot(plan.hard);
      return 'changed';
    },
    draw: pen => {
      if (sitting.reading()) {
        sitting.draw(pen);
        return;
      }
      drawWall(pen);
      drawTable(pen);
      // After it, as the pockets stick out
      drawNames(pen);
      pen.within(X, Y, TABLE.w, TABLE.h, drawBalls);
      pen.within(0, TOP, W, TABLE.h + RAIL * 2, pen => pen.within(X, RAIL, W, H, pen => drawStick(pen)));
      if (gleam) {
        const { x, y } = POCKETS[gleam.pocket];
        for (let i = 0; i < 8; i++) {
          const far = 8 + gleam.time * 40, a = (i / 4) * Math.PI;
          pen.rect(Math.round(X + x + Math.cos(a) * far), Math.round(Y + y + Math.sin(a) * far), 2, 2, i % 2 ? 'yellow' : 'white');
        }
      }
      if (game) drawDeck(pen);
      else pen.rect(0, DECK.y, W, DECK.h, 'mist');
      sitting.draw(pen);
    }
  };
};
