// Pool (Alex, 2027-01-01): eight-ball against five characters, each at a table
// in a place of their own, for more money each time. Or two people at one
// table, for fun. Slide anywhere on the table to aim, then pull the cue back
// along the bottom, to the left, and let go: nothing there is ever under the finger.
// table.ts rolls the balls, rules.ts says what it means, brain.ts plays for the
// characters, places.ts and looks.ts are the picture, and hall/ has the money.
import { dollars, FREE } from '../hall/purse';
import { createSitting, type Icon } from '../hall/sitting';
import { textWidth } from '../font';
import { drawCharacter, opponentAt } from '../opponents';
import type { Ink, Pen } from '../pen';
import { isGivenUp, type Host, type Program } from '../program';
import { disc } from '../shapes';
import { knockSound, railSound } from '../sounds';
import { ponder, WITS, type Plan } from './brain';
import { DESIGNS, drawDesign, drawSample, lookOf, RAIL } from './designs';
import { BALLS, ballsOf, cueOf, CUES, drawBall, drawCue, drawFlatCue, GIFT_KEY, GIFTS } from './looks';
import { HALLS, WALL } from './places';
import { giftOf, HELD, kindFor, leftFor, mayHit, newGame, POWERS, settle, type Game, type Player, type Power } from './rules';
import { FOOT, HARD, isFree, move, nearestFree, isStill, POCKETS, R, rack, roll, sightline, finish, TABLE, type Roll } from './table';

const W = WALL.w, NAMES = { y: WALL.h, h: 12 }, TOP = NAMES.y + NAMES.h, DECK = { y: TOP + TABLE.h + RAIL * 2, h: 32 }, H = DECK.y + DECK.h;
/** The corner of the cloth */
const X = RAIL, Y = TOP + RAIL;
/** Where the cue is pulled back, and how far that is at the hardest */
const PULL = { x: 84, w: W - 84 - 4, long: 84 };
const SPIN = { x: 15, y: DECK.y + 16, r: 11 }, SLOT = { x: 31, y: DECK.y + 4, w: 24, gap: 26 };
/** Seconds they think, aim and pull back, and that a ball takes to go down */
const THINKS = 0.5, AIMS = 0.8, DRAWS = 0.35, SINKS = 0.28;
/** Degrees for a press of an arrow, and a second of holding it */
const FINE = 0.4, TURNS = 26;
/** Dollars in the golden pocket at the free table, and what part of a bet anywhere else */
const TIP = 5;
const GOLDEN: Icon = { rows: ['..xxxxx..', '.xxyyyxx.', 'xxkkkkkxx', 'xykkkkkyx', 'xykkkkkyx', 'xykkkkkyx', 'xxkkkkkxx', '.xxyyyxx.', '..xxxxx..'], key: { x: 'orange', y: 'yellow', k: 'black' } };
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
  const hall = () => HALLS[sitting.at() - 1], cue = () => cueOf(kept.cue), two = () => sitting.two(), theirs = () => !!game?.turn && !two();
  const look = () => lookOf(kept.cloth, hall().look);
  /** What the golden pocket pays at this table, a fifth of the bet: none for two people, who play for no money */
  const tip = () => (two() ? 0 : Math.max(TIP, hall().bet / TIP));
  const mine = () => !!game && !game.over && !rolling && !sinking.length && !theirs();
  const { tell, nameOf, foe } = { tell: (text: string, says?: string, icon?: Power | Icon) => sitting.tell(text, says, typeof icon === 'string' ? { rows: GIFTS[icon].rows, key: GIFT_KEY } : icon), nameOf: (by: Player) => sitting.nameOf(by), foe: () => sitting.foe() };
  const store = () => { kept.left = game && !game.over ? { at: sitting.at(), two: two(), sunk, game } : undefined; };

  /** The next turn begins: whoever it is looks at the ball nearest to what they want */
  const turn = () => {
    pull = spin = 0;
    chosen = plan = lifted = undefined;
    time = 0;
    thought = undefined;
    if (!game || game.over) return;
    if (theirs()) thought = ponder(game, WITS[sitting.at() - 1], random);
    else {
      if (game.jinxed === game.turn) tell(two() ? `${nameOf(game.turn)} is jinxed!` : 'You are jinxed!', 'No line to aim by, this once', 'jinx');
      const near = game.balls.filter(b => !b.in && b.n && mayHit(game!, game!.turn, b.n)).sort((a, b) => Math.hypot(a.x - game!.balls[0].x, a.y - game!.balls[0].y) - Math.hypot(b.x - game!.balls[0].x, b.y - game!.balls[0].y))[0];
      const aim = game.breaking ? FOOT : near ?? FOOT;
      angle = Math.atan2(aim.y - game.balls[0].y, aim.x - game.balls[0].x);
    }
  };
  const start = (first: Player) => {
    game = newGame(random, first);
    for (const by of two() ? [0, 1] as const : [0] as const) if (cue().gift) game.powers[by].push(POWERS[Math.floor(random() * POWERS.length)]);
    rolling = undefined;
    sinking = [];
    sunk = 0;
    tell(`${nameOf(first)} break${two() || first ? 's' : ''}`, sitting.pot() ? `${dollars(sitting.pot())} to the winner` : undefined);
    tell(tip() ? `Golden pocket: ${dollars(tip())}` : 'Golden pocket', tip() ? 'And a power, if you sink one in it' : 'Sink one in it for a power', GOLDEN);
    turn();
    store();
  };
  const shoot = (hard: number) => {
    if (!game) return;
    used = theirs() ? plan?.power : chosen;
    const strong = theirs() ? 1 : cue().hard ?? 1;
    rolling = roll(game.balls, { angle, hard: hard * strong, spin: theirs() ? plan?.spin : spin }, giftOf(used));
    play(hard > 0.6 ? 'cueHard' : 'cue');
    pull = 0;
    thought = undefined;
  };
  /** They all lie still */
  const rest = () => {
    if (!game || !rolling) return;
    const was = game, { game: next, events } = settle(was, rolling, random, used), by = was.turn;
    if (!by) sunk += rolling.potted.filter(n => n && n !== 8 && next.low !== undefined && mayHit({ low: next.low, balls: was.balls }, 0, n)).length;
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
  const choosePower = (slot: number) => {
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
  const ringAt = (pen: Pen, x: number, y: number, ink: Ink) => {
    for (let i = 0; i < 20; i++) pen.rect(Math.round(x + Math.cos((i / 10) * Math.PI) * R - 0.5), Math.round(y + Math.sin((i / 10) * Math.PI) * R - 0.5), 1, 1, ink);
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
    const wrong = end.meets && !mayHit(game, game.turn, end.meets.n);
    ringAt(pen, end.x, end.y, wrong ? 'red' : ink);
    if (!end.meets) return;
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
    const balls = (rolling ?? game)?.balls ?? shownRack, aiming = game && !rolling && !game.over;
    for (const b of balls) if (!b.in) disc(pen, b.x + 1, b.y + 2, 4, 'black');
    for (const b of balls) if (!b.in) drawBall(pen, kept.balls, b);
    for (const { n, x, y, pocket, time } of sinking) {
      const part = Math.min(1, time / SINKS), to = POCKETS[pocket], px = x + (to.x - x) * part, py = y + (to.y - y) * part;
      if (part < 0.5) drawBall(pen, kept.balls, { n, x: px, y: py });
      else disc(pen, px, py, 4 * (1.5 - part), n ? 'slate' : 'silver');
    }
    if (!aiming || !game || sinking.length) return;
    const [white] = game.balls;
    if (theirs() && !plan) return;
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
    if (!game || game.over || rolling || sinking.length || hold?.is === 'white') return;
    const [white] = game.balls;
    if (theirs() && !plan) return;
    drawCue(pen, theirs() ? CUES[[0, 1, 2, 3, 5][sitting.at() - 1]] : cue(), white.x, white.y, angle, R + 3 + pull * 22);
  };
  /** Who is playing, and the seven of each: those they have sunk, and a hollow for each still to go (Alex) */
  const drawNames = (pen: Pen) => {
    pen.rect(0, NAMES.y, W, NAMES.h, 'black');
    if (!game) return;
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
  const drawWall = (pen: Pen) => {
    pen.within(0, 0, W, WALL.h, pen => {
      hall().wall(pen, clock);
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
    for (let i = 0; i < HELD; i++) {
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
  const shownRack = rack(() => 0.4);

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
      const { winner, why } = game?.over ?? { winner: 0, why: '' };
      return { by: why === 'sank the 8' ? winner : winner ? 0 : 1, text: why };
    },
    start,
    resume: left => {
      sunk = left.sunk;
      game = { ...left.game, balls: left.game.balls.map(b => ({ ...b })) };
      turn();
    },
    drop: () => {
      game = rolling = thought = plan = undefined;
      sinking = [];
      sunk = 0;
    },
    rules: drawRules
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
        const theirPower = y < WALL.h && x >= 224 && !two() ? game?.powers[1][Math.floor((x - 224) / 15)] : undefined;
        if (theirPower) {
          // Those beside them were a riddle (Alex)
          sitting.hush();
          tell(`The ${foe().name} has a ${GIFTS[theirPower].name}`, GIFTS[theirPower].says, theirPower);
          play('tick');
        } else if (y < WALL.h && x > 196 && !two()) sitting.talker.say(sitting.at());
        else if (!mine()) {
          // It is being played
        } else if (y >= DECK.y) {
          const slot = slotAt(x, y);
          if (x < SLOT.x - 2) turnSpin();
          else if (slot !== undefined) choosePower(slot);
          else hold = { is: 'pull', x };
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
        else pull = Math.min(1, Math.max(0, (Math.abs(x - hold.x) - 3) / PULL.long));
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
