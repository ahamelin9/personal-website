// Cups (Alex, 2027-01-01): throw a ball across the table into the other side's
// cups, against five characters in places of their own, or two people for fun.
// Flick the ball up: the quicker, the further it goes (hand.ts), and a soft one
// comes off the table, which takes two. Whoever throws stands at the near end, and
// with two people the table turns round between them. flight.ts is the ball in the air, rules.ts says what it means, brain.ts
// throws for the characters, and hall/ has the money, the shop and the rest.
import { glyph, textWidth } from '../font';
import { dollars } from '../hall/purse';
import { createSitting, type Icon } from '../hall/sitting';
import { drawCharacter, opponentAt } from '../opponents';
import type { Ink, Pen } from '../pen';
import { isGivenUp, type Host, type Program } from '../program';
import { disc } from '../shapes';
import { hopSound } from '../sounds';
import { ballOf, drawBall, THROWN } from './balls';
import { think, WITS } from './brain';
import { BALL, finish, FLOOR, fly, HAND, move, TABLE, tumble, type Flight, type Spot, type Throw } from './flight';
import { ARM, asideFor, flicked, helped, learned, thrown, type Touch } from './hand';
import { CUPS, cupOf, drawCup, drawSmall, MIDDLE, see, sizeAt, turnedBy } from './looks';
import { GROUNDS, SCENE } from './places';
import { ALL, newGame, onFire, settle, targets, type Game, type Player } from './rules';
import { drawSample, drawTop, TOPS, type Look } from './tops';

const W = SCENE.w, H = 202, NAMES = 12;
/** Where the far end is as you throw, and as they do, when the near cups come into view */
const FAR = { ours: 96, theirs: 53 };
/** Seconds: to turn from one to the other, after a ball, for them to think and to swing, and for a cup to be drunk up */
const TURNS = 0.55, PAUSE = 0.6, MISSED = 0.35, THINKS = 0.65, SWINGS = 0.3, DRINKS = 0.75;
/** With the keys, how far it is drawn back: dots for the least and the most, and for a whole throw's worth */
const DRAWN = { least: 9, most: 105, base: 0.52, per: 134 };
/** Seconds: for the table to turn round to the next player, what is said of it on a banner, and for one that missed to lie about */
const ROUND = 1.15, BANNER = 1.9, STRAY = 2.4;
/** How far the ball goes along with the finger, and how long it takes to get from there on to its way */
const REACH = { across: 86, up: 84, down: 12 }, LIFT = 0.2;
/** What a cup pays at the free place: there are more of them than balls, and they go faster */
const EACH = 1;
const FLAME: Icon = { rows: ['....r....', '...rr.r..', '..rrr.rr.', '.rrorrrr.', '.roooorr.', 'rrooyoorr', 'rroyyyorr', '.royyyor.', '..rryrr..'], key: { r: 'red', o: 'orange', y: 'yellow' } };

/** When the finger really was there, not when a busy phone got round to saying so, which would make a flick quicker or slower than it was */
const touched = () => ((globalThis as { event?: Event }).event?.timeStamp || performance.now()) / 1000;

export const createCups = (host: Host, random: () => number = Math.random, now = touched): Program => {
  const { disk, held, play, finger } = host, kept = disk.cups;
  let game: Game | undefined, flight: Flight | undefined, clock = 0, wait = 0, pan = 0, turned = 0;
  /** A flick on its way, from where the finger came down */
  let hold: Touch[] | undefined;
  /** Where the ball was let go of, beside where it lies in the hand, and how long ago. It goes on from there, or back */
  let lift = { x: 0, y: 0, time: LIFT };
  /** Of the last throw: what was wrong with it */
  let note = { text: '', time: 0 };
  /** Two players: how far round the table has turned, from where and since when, and whose turn the banner says it is */
  let way = 0, round: { from: number; time: number } | undefined, banner: { by: Player; time: number } | undefined;
  /** Those that missed, till nobody looks */
  let strays: { f: Flight; by: Player; time: number }[] = [];
  /** By the keys: across, and how far it is drawn */
  let keyed: { x: number; y: number } | undefined;
  /** Where the last one that missed came down, by whom */
  let mark: { spot: Spot; by: Player } | undefined;
  let plan: Throw | undefined, swing = 0, shots = 0;
  let going: { spot: Spot; of: Player; time: number }[] = [], drops: { x: number; y: number; vx: number; vy: number; time: number; ink: Ink }[] = [], tail: { x: number; y: number }[] = [];
  const ground = () => GROUNDS[sitting.at() - 1], ball = () => ballOf(kept.ball), two = () => sitting.two(), theirs = () => !!game?.turn && !two();
  const top = (): Look => TOPS.find(t => t.id === kept.top && t.price) ?? ground().top;
  const mine = () => !!game && sitting.state() === 'on' && !flight && wait <= 0 && !theirs() && !round && !(banner && banner.time < ROUND);
  const far = () => FAR.ours + (FAR.theirs - FAR.ours) * pan * pan * (3 - 2 * pan);
  const store = () => { kept.left = game && game.winner === undefined ? { at: sitting.at(), two: two(), sunk: sunk(), game } : undefined; };
  const sunk = () => (game ? ALL - game.cups[1].length : 0);
  /** From where whoever throws stands to where it is on the screen. The other one throws the other way, and with two people the table has turned */
  const spotAt = ({ x, u }: Spot, h: number, by: Player) => {
    const at = by ? { x: -x, z: TABLE.long - u } : { x, z: u }, { x: wx, z } = two() ? turnedBy(at.x, at.z, way) : at;
    return { ...see(wx, z, h, far()), z };
  };
  const facing = () => (two() && game?.turn ? Math.PI : 0);

  const begin = (first: Player) => {
    game = newGame(first);
    if (ball().warm) {
      game.row[0] = 1;
      if (two()) game.row[1] = 1;
    }
    flight = hold = keyed = mark = plan = round = undefined;
    going = [];
    drops = [];
    tail = [];
    strays = [];
    wait = swing = 0;
    way = facing();
    banner = two() ? { by: first, time: 0 } : undefined;
    pan = first && !two() ? 1 : 0;
    if (!two()) sitting.tell(`${sitting.nameOf(first)} start${first ? 's' : ''}`, 'Two balls each turn');
    store();
  };
  /** By the keys */
  const aimed = (): Throw | undefined => {
    if (!keyed || keyed.y < DRAWN.least) return undefined;
    const hard = DRAWN.base + Math.min(DRAWN.most, keyed.y) / DRAWN.per;
    return { hard, aside: asideFor(keyed.x / keyed.y, hard) };
  };
  /** How far the finger has taken the ball */
  const taken = () => {
    const [from, to] = [hold?.[0], hold?.at(-1)];
    return from && to ? { x: Math.max(-REACH.across, Math.min(REACH.across, to.x - from.x)), y: Math.max(-REACH.up, Math.min(REACH.down, to.y - from.y)) } : { x: 0, y: 0 };
  };
  const say = (text: string) => { note = { text, time: 0 }; };
  const toss = (by: Throw) => {
    flight = fly(by);
    tail = [];
    mark = undefined;
    play('toss');
  };
  const splash = (spot: Spot, by: Player) => {
    const at = spotAt(spot, 16, by);
    for (let i = 0; i < 9; i++) drops.push({ x: at.x, y: at.y, vx: (random() - 0.5) * 70, vy: -40 - random() * 60, time: 0, ink: i % 3 ? ground().drink : 'white' });
  };
  /** In a word, so that the next one is better */
  const wrong = (first: Spot, cups: readonly Spot[]) => {
    const near = cups.map(c => ({ dx: first.x - c.x, du: first.u - c.u })).sort((a, b) => Math.hypot(a.dx, a.du) - Math.hypot(b.dx, b.du))[0];
    if (Math.hypot(near.dx, near.du) < 15) return 'So close!';
    return Math.abs(near.du) > Math.abs(near.dx) ? (near.du > 0 ? 'Too hard' : 'A bit soft') : near.dx > 0 ? 'Too far right' : 'Too far left';
  };
  /** The ball is in, or it is not going to be */
  const landed = () => {
    if (!game || !flight) return;
    const was = game, by = was.turn, f = flight, { game: next, events } = settle(was, f);
    flight = undefined;
    game = next;
    const took = events.find(e => e.is === 'in'), has = (is: (typeof events)[number]['is']) => events.some(e => e.is === is), name = sitting.nameOf(by), s = two() || by ? 's' : '';
    wait = took ? PAUSE : MISSED;
    if (took) {
      for (const spot of took.took) going.push({ spot, of: by ? 0 : 1, time: 0 });
      splash(took.took[0], by);
      play(took.took.length > 1 ? 'splashes' : 'splosh');
    } else {
      if (f.first) mark = { spot: f.first, by };
      if (f.first && (two() || !by)) say(wrong(f.first, targets(was)));
      strays.push({ f, by, time: 0 });
      play('drip');
    }
    if (next.winner !== undefined) {
      store();
      sitting.finished(next.winner);
      return;
    }
    // One thing said for each ball: what matters most of it
    const more = took && took.took.length > 1 ? `${took.bounced ? 'Off the table' : 'On fire'}: ${took.took.length} cups` : undefined;
    sitting.hush();
    if (has('fire')) {
      sitting.tell(`${name} ${two() || by ? 'is' : 'are'} on fire!`, 'Each one in takes another with it', FLAME);
      play('blaze');
    } else if (has('back')) {
      sitting.tell('Both in! Balls back', `${name} throw${s} two more`);
      play('surprise');
    } else if (more) sitting.tell(took!.took.length > 2 ? 'Wow!' : 'Two at once!', more, took!.fire ? FLAME : undefined);
    else if (has('warm')) sitting.tell(`${name} ${two() || by ? 'is' : 'are'} warming up`, 'One more in a row for fire', FLAME);
    else if (has('rack')) sitting.tell('Cups together again', `${next.cups[events.find(e => e.is === 'rack')!.of].length} left`);
    plan = undefined;
    swing = 0;
    store();
  };

  // ---- The picture
  /** What is behind it all goes by as the table turns: there is as much of it on the other side */
  const drawBehind = (pen: Pen, at: number) => {
    const by = Math.round((way / Math.PI) * W) % W;
    pen.within(0, at - SCENE.h, W, SCENE.h, pen => { for (const x of by ? [by, by - W] : [0]) pen.within(x, 0, W, SCENE.h, pen => ground().scene(pen, clock)); });
  };
  /** Twice as large as anywhere else, behind the table */
  const drawFoe = (pen: Pen, at: number) => {
    const who = opponentAt('cups', sitting.at()), up = sitting.talker.up() + (swing ? Math.round(Math.sin(Math.min(1, swing / SWINGS) * Math.PI) * 7) : 0), y = at - 36 - up;
    const big = who.rows.flatMap(row => { const wide = [...row].map(c => c + c).join(''); return [wide, wide]; });
    pen.rect(MIDDLE - 11, y + 24, 22, at - y - 22, 'black');
    pen.rect(MIDDLE - 10, y + 25, 20, at - y - 23, ground().top.edge === 'black' ? 'slate' : ground().top.edge);
    pen.sprite(big, MIDDLE - 16, y, who.key);
  };
  const drawCups = (pen: Pen, at: number) => {
    const cup = cupOf(kept.cups), { drink } = ground(), deep = (z: number) => 236 / (286 + z), cups = (game ?? newGame()).cups;
    const all = ([0, 1] as const).flatMap(of => {
      // Those at the near end come up as they are thrown at, or as the table turns, or they would be in front of the hand
      const near = !!of === (two() && Math.cos(way) < 0), slide = near ? (1 - (two() ? Math.min(1, Math.abs(Math.sin(way)) * 2.2) : pan)) * 90 : 0;
      return slide > 89 ? [] : cups[of].map(spot => ({ ...spotAt(spot, 0, of ? 0 : 1), slide }));
    }).sort((a, b) => b.z - a.z || b.x - a.x);
    const draw = ({ x, y, z, s, slide }: (typeof all)[number]) => { if (y + slide - 30 < H && y > at - 9) drawCup(pen, cup, drink, x, y + slide, s, deep(z)); };
    const balls = [...strays.map(({ f, by, time }) => ({ f, by, time, z: spotAt(f, 0, by).z })), ...(flight && game ? [{ f: flight, by: game.turn, time: 0, z: spotAt(flight, 0, game.turn).z }] : [])].sort((a, b) => b.z - a.z);
    for (const c of all) {
      while (balls.length && balls[0].z > c.z) drawFlying(pen, balls.shift()!);
      draw(c);
    }
    for (const b of balls) drawFlying(pen, b);
  };
  const drawFlying = (pen: Pen, { f, by, time }: { f: Flight; by: Player; time: number }) => {
    // It goes when nobody looks any more, and what is under the table is not seen as that turns
    if ((time > STRAY - 0.5 && Math.floor(time * 14) % 2) || (round && f.h < 0)) return;
    const p = spotAt(f, f.h, by), on = Math.abs(f.x) < TABLE.half && f.u < TABLE.long && f.u > 0 && f.h >= 0, under = spotAt(f, on ? 0 : FLOOR, by), mine = f === flight;
    const late = mine && (two() || !by) ? Math.max(0, 1 - f.time / LIFT) ** 2 : 0, wide = BALL * 2 * p.s * (1 + 0.25 * late), fire = mine && game && onFire(game), trail = fire ? (['orange', 'yellow', 'red'] as const) : mine ? ball().trail : undefined;
    const draw = (pen: Pen, off = 0) => {
      if (f.h > (on ? 0 : FLOOR)) for (const [dy, part] of [[0, 1], [1, 0.6]]) pen.rect(Math.round(under.x - off - BALL * part * p.s), Math.round(under.y) + dy, Math.round(BALL * 2 * part * p.s), 1, on && top().ink === 'black' ? 'slate' : 'black');
      if (trail) tail.forEach((t, i) => disc(pen, t.x - off, t.y, 1 + (i / tail.length) * wide * 0.45, trail[i % trail.length]));
      drawBall(pen, by && !two() ? THROWN[0] : ball(), p.x - off + lift.x * late, p.y + lift.y * late, wide, Math.floor(f.time * 12));
    };
    // The table is in front of what is behind it, and of what is down beside it
    const edge = Math.round(TABLE.half * (1 + (p.y - far()) / 236)), side = p.x - MIDDLE;
    if (f.h >= 0 && p.z <= TABLE.long) draw(pen);
    else if (p.z > TABLE.long && Math.abs(side) < TABLE.half + 6) {
      // Whoever stands there is in front of it too
      if (two() || Math.abs(side) > 15 || p.y < far() - 38) pen.within(0, 0, W, Math.round(far()), pen => draw(pen));
    } else if (p.y < far()) draw(pen);
    else if (side > 0) pen.within(MIDDLE + edge, 0, W, H, pen => draw(pen, MIDDLE + edge));
    else pen.within(0, 0, MIDDLE - edge, H, pen => draw(pen));
  };
  const drawGoing = (pen: Pen, at: number) => {
    for (const { spot, of, time } of going) {
      const part = Math.min(1, time / DRINKS), from = spotAt(spot, 0, of ? 0 : 1), mouth = { x: MIDDLE, y: at - 8 };
      // Theirs are drunk up, yours go off towards you
      const ease = part * part, to = two() ? { x: from.x, y: from.y - 50 } : of ? mouth : { x: from.x, y: H + 50 }, s = from.s * (of || two() ? 1 - ease * 0.65 : 1);
      if (part < 1) drawCup(pen, cupOf(kept.cups), ground().drink, from.x + (to.x - from.x) * ease, from.y + (to.y - from.y) * ease - Math.sin(part * Math.PI) * 16, s, 0.5);
    }
    for (const d of drops) pen.rect(Math.round(d.x), Math.round(d.y), 2, 2, d.ink);
  };
  /** The ball in your hand, and where it is going */
  const drawHand = (pen: Pen) => {
    if (!mine() || !game) return;
    const at = see(0, HAND.u, HAND.h, FAR.ours), keys = aimed(), by = taken();
    if (mark && mark.by === game.turn && Math.abs(mark.spot.x) < TABLE.half && mark.spot.u < TABLE.long) {
      // Where the last one went
      const p = see(mark.spot.x, mark.spot.u, 0, FAR.ours);
      for (let i = -2; i < 3; i++) for (const s of [1, -1]) pen.rect(Math.round(p.x) + i, Math.round(p.y) + i * s, 1, 1, top().line);
    }
    if (keys) {
      // A line of dots that gets hotter the harder it is: no more than its beginning, or there would be nothing left to do
      const strong = (keys.hard - DRAWN.base) / (DRAWN.most / DRAWN.per), many = 3 + Math.round(strong * 7), to = see(keys.aside * 90, HAND.u + 90, 0, FAR.ours);
      for (let i = 1; i <= many; i++) {
        const part = i * 0.085, x = at.x + (to.x - at.x) * part * 1.3, y = at.y - 6 - i * 6.5;
        disc(pen, x, y, 2.5, 'black');
        disc(pen, x, y, 1.5, i > 8 ? 'red' : i > 5 ? 'yellow' : 'lime');
      }
    } else if (!hold && shots < 3) {
      const up = (clock * 26) % 26;
      for (let i = 0; i < 2; i++) pen.sprite(['...k...', '..kwk..', '.kwwwk.', 'kwwwwwk', '.kkkkk.'], Math.round(at.x) - 3, Math.round(at.y - 18 - up + i * 7), { k: 'black', w: 'white' });
    }
    const says = hold ? '' : note.time < 2.6 && note.text ? note.text : shots < 3 && !keyed ? (finger ? 'Flick the ball up' : 'Flick it up with the mouse') : '';
    if (says) {
      const wide = textWidth(says) + 14;
      pen.box(MIDDLE - Math.round(wide / 2), 186, wide, 14, 'white');
      pen.middle(says, MIDDLE, 189, 'black');
    }
    // Along with the finger, or on its way back
    const back = Math.max(0, 1 - lift.time / LIFT) ** 2, near = hold ? by : { x: lift.x * back, y: lift.y * back };
    if (onFire(game)) for (let i = 0; i < 6; i++) disc(pen, at.x + near.x + Math.sin(clock * 9 + i) * 4, at.y + near.y - 3 - ((clock * 30 + i * 4) % 13), 3, i % 2 ? 'orange' : 'yellow');
    drawBall(pen, ball(), at.x + near.x, at.y + near.y, BALL * 2 * sizeAt(HAND.u) * 1.25);
    // And the next one
    if (game.balls > 1) drawBall(pen, ball(), 14, 190, BALL * 2 * 1.5);
  };
  /** Twice as large as anything else that is written */
  const large = (pen: Pen, text: string, x: number, y: number, ink: Ink) => {
    for (const letter of text) {
      const { width, runs } = glyph(letter, true);
      for (const [dx, dy, long] of runs) pen.rect(x + dx * 2, y + dy * 2, (long + 1) * 2, 2, ink);
      x += (width + 2) * 2;
    }
  };
  /** Whose turn it is, right across, as the table turns (Alex, 2027-01-02) */
  const drawBanner = (pen: Pen) => {
    if (!banner || banner.time > BANNER || !game) return;
    const { by, time } = banner, opens = Math.min(1, time / 0.16, (BANNER - time) / 0.16), high = Math.round(21 * opens), y = 57, name = sitting.nameOf(by), ease = (n: number) => 1 - (1 - Math.max(0, Math.min(1, n))) ** 3;
    pen.rect(0, y - high - 2, W, high * 2 + 4, 'black');
    pen.rect(0, y - high, W, high * 2, by ? 'orange' : 'blue');
    if (high < 21) return;
    for (let x = -40 + Math.floor((time * 30) % 20); x < W; x += 20) for (const edge of [y - 20, y + 16]) pen.rect(x, edge, 10, 4, by ? 'yellow' : 'sky');
    const wide = textWidth(name, true) * 2, x = Math.round(MIDDLE - wide / 2 - (1 - ease((time - 0.12) / 0.3)) * W);
    for (const [dx, ink] of [[2, 'black'], [0, 'white']] as const) large(pen, name, x + dx, y - 13 + dx, ink);
    const left = game.cups[by ? 0 : 1].length, says = finger && game.cups[0].length + game.cups[1].length < ALL * 2 ? 'Pass the phone over' : `${left} cup${left > 1 ? 's' : ''} to go`;
    pen.middle(says, MIDDLE + (1 - ease((time - 0.24) / 0.3)) * W, y + 5, 'white');
  };
  const drawNames = (pen: Pen) => {
    pen.rect(0, 0, W, NAMES, 'black');
    if (!game) return;
    const cup = cupOf(kept.cups);
    for (const by of [0, 1] as const) {
      const on = game.turn === by && game.winner === undefined, left = game.cups[by].length, name = sitting.nameOf(by), wide = textWidth(name, true);
      if (by) pen.text(name, W - 4 - wide, 3, on ? 'yellow' : 'silver', true);
      else pen.text(name, 4, 3, on ? 'yellow' : 'silver', true);
      const from = wide + 8;
      for (let i = 0; i < left; i++) drawSmall(pen, cup, by ? W - from - 4 - i * 5 : from + i * 5, 4);
      if (game.row[by] > 1) pen.sprite(['..r..', '.rr..', '.ror.', 'rooyr', 'royyr', '.ryr.'], by ? W - from - 11 - left * 5 : from + left * 5 + 2, 3, game.row[by] > 2 ? { r: 'red', o: 'orange', y: 'yellow' } : { r: 'slate', o: 'orange', y: 'orange' });
    }
    if (sitting.pot()) pen.middle(dollars(sitting.pot()), MIDDLE, 3, 'lime', true);
  };
  const drawRules = (pen: Pen) => {
    const cup = cupOf(kept.cups), { drink, called } = ground();
    pen.text('Get a ball in all ten of their cups.', 9, 20, 'black', true);
    pen.text(finger ? 'Flick the ball up, as if you tossed it:' : 'Press on the ball and flick it up, and let go:', 9, 32, 'black');
    pen.text('the way you flick is the way it goes, and', 9, 43, 'black');
    pen.text('the quicker it is, the further it flies.', 9, 54, 'black');
    const row = (y: number, head: string, says: string, draw: (x: number, y: number) => void) => {
      draw(22, y + 14);
      pen.text(head, 44, y, 'black', true);
      pen.text(says, 44, y + 11, 'slate');
    };
    row(68, 'Off the table', 'A soft one that bounces in takes two', (x, y) => {
      for (let i = 0; i < 9; i++) pen.rect(x - 13 + i, y - Math.round(Math.sin((i / 8) * Math.PI) * 9), 1, 1, 'slate');
      drawCup(pen, cup, drink, x + 5, y, 0.8, 0.45);
    });
    row(92, 'Both balls in', 'And you throw two more', (x, y) => { for (const dx of [-7, 5]) drawBall(pen, ball(), x + dx, y - 5, 9); });
    row(116, 'Three in a row', 'On fire: each takes one more, till you miss', (x, y) => pen.sprite(FLAME.rows, x - 5, y - 10, FLAME.key));
    row(140, 'Six left, and three, and one', 'They are put together again', (x, y) => { for (const [dx, dy] of [[-6, 0], [6, 0], [0, 4]]) drawCup(pen, cup, drink, x + dx, y + dy, 0.55, 0.45); });
    pen.text(`Here it is ${called} in them.`, 9, 167, 'black');
  };

  const sitting: ReturnType<typeof createSitting> = createSitting({
    host, game: 'cups', width: W, height: H, purseAt: 188, title: 'Places', kept, each: EACH, one: 'cup', newAt: { x: 3, y: 17 },
    places: GROUNDS.map(({ name, bet, scene, floor, top }, i) => ({
      name, bet,
      draw: (pen, { w, h }) => {
        pen.within(0, 0, w, h - 9, pen => pen.within(-16, h - 9 - SCENE.h + 4, SCENE.w, SCENE.h, pen => scene(pen, 1)));
        pen.rect(0, h - 12, w, 12, floor);
        drawCharacter(pen, opponentAt('cups', i + 1), Math.round(w / 2) - 8, h - 24);
        pen.rect(Math.round(w / 2) - 22, h - 10, 44, 10, top.ink);
        pen.rect(Math.round(w / 2) - 22, h - 10, 44, 1, top.edge);
      }
    })),
    shelves: [
      {
        name: 'Balls', wares: THROWN, across: 5, using: () => kept.ball, use: id => { kept.ball = id; play('click'); },
        draw: (pen, ware, { w, h }) => drawBall(pen, ballOf(ware.id), w / 2, h / 2, Math.min(27, h - 6))
      },
      {
        name: 'Cups', wares: CUPS, across: 3, using: () => kept.cups, use: id => { kept.cups = id; play('click'); },
        draw: (pen, ware, { w, h }) => { for (const [dx, dy] of [[-15, -3], [15, -3], [0, 2]]) drawCup(pen, cupOf(ware.id), ground().drink, w / 2 + dx, h - 8 + dy, Math.min(1.6, h / 31), 0.4); }
      },
      {
        name: 'Table', wares: TOPS, across: 4, using: () => kept.top, use: id => { kept.top = id; play('click'); },
        draw: (pen, ware, { w, h }) => {
          const it = TOPS.find(t => t.id === ware.id)!, wide = w - 6, high = Math.min(h - 6, Math.round(wide * 0.62));
          drawSample(pen, it.price ? it : ground().top, 3, Math.round((h - high) / 2), wide, high, clock);
        }
      }
    ],
    sunk,
    why: () => ({ by: game?.winner ?? 0, text: 'cleared all ten' }),
    start: begin,
    resume: left => {
      game = left.game;
      flight = hold = keyed = mark = plan = round = undefined;
      going = [];
      strays = [];
      way = left.two && game.turn ? Math.PI : 0;
      banner = left.two ? { by: game.turn, time: 0 } : undefined;
      pan = game.turn && !left.two ? 1 : 0;
      wait = 0.4;
    },
    drop: () => {
      game = flight = hold = keyed = mark = plan = round = banner = undefined;
      going = [];
      drops = [];
      strays = [];
      pan = way = 0;
      note.text = '';
    },
    rules: drawRules,
    settle: () => {
      if (!game || !flight) return;
      finish(flight, targets(game));
      landed();
    }
  });
  const throwIt = (by: Throw) => {
    shots++;
    note.text = '';
    toss(helped(by, targets(game!), ball().grip));
  };
  /** The finger is off it */
  const release = () => {
    const path = hold ?? [], moved = taken(), flick = flicked(path, now());
    hold = undefined;
    lift = { ...moved, time: 0 };
    if (!flick) {
      // Taken somewhere and put down again is no throw, but may have been meant for one
      if (moved.y < -14) say('Quicker! Flick it');
      return;
    }
    const arm = kept.arm ?? (finger ? ARM.finger : ARM.mouse);
    throwIt(thrown(flick, arm));
    kept.arm = learned(arm, flick, shots < 5);
  };
  const byKeys = () => {
    const by = aimed();
    keyed = undefined;
    lift.time = LIFT;
    if (by) throwIt(by);
  };
  return {
    width: W,
    height: H,
    loud: true,
    ...sitting.program,
    key: key => {
      if (sitting.key(key) || !mine()) return;
      if (key === ' ' || key === 'Enter') {
        keyed ??= { x: 0, y: 60 };
        byKeys();
      } else if (key.startsWith('Arrow')) {
        keyed ??= { x: 0, y: 60 };
        if (key === 'ArrowLeft' || key === 'ArrowRight') keyed.x += key === 'ArrowLeft' ? -1 : 1;
        else keyed.y = Math.max(DRAWN.least, Math.min(DRAWN.most, keyed.y + (key === 'ArrowUp' ? 2 : -2)));
      }
    },
    pointer: (kind, x, y) => {
      if (sitting.pointer(kind, x, y)) {
        hold = undefined;
        return;
      }
      if (kind === 'down') {
        keyed = undefined;
        if (!two() && Math.abs(x - MIDDLE) < 18 && y > far() - 38 && y < far() - 12) sitting.talker.say(sitting.at());
        else if (mine()) {
          hold = [{ x, y, t: now() }];
          sitting.hush();
        }
        return;
      }
      if (!hold) return;
      if (!mine() || isGivenUp(x, y)) {
        hold = undefined;
        lift.time = LIFT;
      } else {
        const last = hold.at(-1)!;
        // Letting go is not moving
        if (x !== last.x || y !== last.y) hold = [...hold.slice(-40), { x, y, t: now() }];
        if (kind === 'up') release();
      }
    },
    step: dt => {
      clock += dt;
      sitting.step(dt);
      if (sitting.waits()) return 'changed';
      for (const g of going) g.time += dt;
      const gulp = going.filter(g => g.time >= DRINKS);
      if (gulp.length) {
        going = going.filter(g => g.time < DRINKS);
        if (!two() && gulp[0].of) play('slurp');
      }
      for (const d of drops) {
        d.time += dt;
        d.vy += 260 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
      }
      drops = drops.filter(d => d.time < 0.7);
      lift.time += dt;
      note.time += dt;
      if (banner) banner.time += dt;
      for (const stray of strays) {
        stray.time += dt;
        for (const { is, hard } of tumble(stray.f, game?.cups[stray.by ? 0 : 1] ?? [], dt)) if (hard > 0.24) play(is === 'rim' ? 'rim' : hopSound(hard * 0.6));
      }
      strays = strays.filter(stray => stray.time < STRAY);
      if (!game) return 'changed';
      if (round) {
        round.time += dt;
        const part = Math.min(1, round.time / ROUND);
        way = part < 1 ? round.from + Math.PI * part * part * (3 - 2 * part) : facing();
        if (part === 1) round = undefined;
        return 'changed';
      }
      if (keyed && !hold) {
        const across = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft')), along = Number(held.has('ArrowUp')) - Number(held.has('ArrowDown'));
        turned = across || along ? turned + dt : 0;
        if (turned > 0.25) keyed = { x: keyed.x + across * 24 * dt, y: Math.max(DRAWN.least, Math.min(DRAWN.most, keyed.y + along * 30 * dt)) };
      }
      if (flight) {
        const f = flight, by = game.turn;
        for (const { is, hard } of move(f, targets(game), dt)) play(is === 'rim' ? 'rim' : hopSound(hard));
        tail = [...tail, spotAt(f, f.h, by)].slice(-9);
        if (f.done) landed();
        return 'changed';
      }
      if (wait > 0) {
        wait -= dt;
        return 'changed';
      }
      if (game.winner !== undefined) return 'changed';
      if (two() && way !== facing()) {
        round = { from: way, time: 0 };
        banner = { by: game.turn, time: 0 };
        note.text = '';
        play('swish');
        return 'changed';
      }
      const look = theirs() ? 1 : 0;
      if (pan !== look) {
        pan = look ? Math.min(1, pan + dt / TURNS) : Math.max(0, pan - dt / TURNS);
        return 'changed';
      }
      if (theirs()) {
        swing += dt;
        if (!plan && swing > THINKS) {
          plan = think(game, WITS[sitting.at() - 1], random);
          swing = 0.001;
        } else if (plan && swing > SWINGS) {
          toss(plan);
          plan = undefined;
          swing = 0;
        }
      }
      return 'changed';
    },
    draw: pen => {
      if (sitting.reading()) {
        sitting.draw(pen);
        return;
      }
      const at = Math.round(far());
      drawBehind(pen, at);
      if (!(two() && game)) drawFoe(pen, at);
      drawTop(pen, top(), at, H, { way, floor: ground().floor, bits: ground().bits, time: clock });
      drawCups(pen, at);
      drawGoing(pen, at);
      if (game) drawHand(pen);
      else {
        pen.rect(0, H - 20, W, 20, 'mist');
        pen.rect(0, H - 20, W, 1, 'white');
      }
      drawNames(pen);
      drawBanner(pen);
      sitting.draw(pen);
    }
  };
};
