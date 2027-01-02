// Cups (Alex, 2027-01-01): throw a ball across the table into the other side's
// cups, against five characters in places of their own, or two people for fun.
// Flick the ball up: the longer the flick the further it goes, and a short one
// comes off the table, which takes two. Whoever throws stands at the near end.
// flight.ts is the ball in the air, rules.ts says what it means, brain.ts
// throws for the characters, and hall/ has the money, the shop and the rest.
import { textWidth } from '../font';
import { dollars } from '../hall/purse';
import { createSitting, type Icon } from '../hall/sitting';
import { drawCharacter, opponentAt } from '../opponents';
import type { Ink, Pen } from '../pen';
import { isGivenUp, type Host, type Program } from '../program';
import { disc } from '../shapes';
import { hopSound } from '../sounds';
import { think, WITS } from './brain';
import { BALL, bounceAt, finish, fly, HAND, landing, move, TABLE, throwAt, type Flight, type Spot, type Throw } from './flight';
import { ballOf, CUPS, cupOf, drawBall, drawCup, drawSmall, drawTop, see, sizeAt, THROWN, TOPS, type Look } from './looks';
import { GROUNDS, SCENE } from './places';
import { ALL, newGame, onFire, settle, targets, type Game, type Player } from './rules';

const W = SCENE.w, H = 202, MIDDLE = W / 2, NAMES = 12;
/** Where the far end is as you throw, and as they do, when the near cups come into view */
const FAR = { ours: 96, theirs: 53 };
/** Seconds: to turn from one to the other, after a ball, for them to think and to swing, and for a cup to be drunk up */
const TURNS = 0.55, PAUSE = 0.6, MISSED = 0.35, THINKS = 0.65, SWINGS = 0.3, DRINKS = 0.75;
/** A flick: dots for the least and how many more for a whole throw's worth. Held longer than this and the hand shakes */
const FLICK = { least: 9, most: 105, base: 0.52, per: 134 }, STEADY = 0.6;
/** What a cup pays at the free place: there are more of them than balls, and they go faster */
const EACH = 1;
const FLAME: Icon = { rows: ['....r....', '...rr.r..', '..rrr.rr.', '.rrorrrr.', '.roooorr.', 'rrooyoorr', 'rroyyyorr', '.royyyor.', '..rryrr..'], key: { r: 'red', o: 'orange', y: 'yellow' } };

export const createCups = (host: Host, random: () => number = Math.random): Program => {
  const { disk, held, play, finger } = host, kept = disk.cups;
  let game: Game | undefined, flight: Flight | undefined, clock = 0, wait = 0, pan = 0, turned = 0;
  /** A flick on its way: where it began, where it is, and for how long */
  let hold: { x: number; y: number; nowX: number; nowY: number; time: number } | undefined;
  /** By the keys: across, and how far it is drawn */
  let keyed: { x: number; y: number } | undefined;
  /** Where the last one that missed came down, by whom */
  let mark: { spot: Spot; by: Player } | undefined;
  let plan: Throw | undefined, swing = 0, shots = 0;
  let going: { spot: Spot; of: Player; time: number }[] = [], drops: { x: number; y: number; vx: number; vy: number; time: number; ink: Ink }[] = [], tail: { x: number; y: number }[] = [];
  const ground = () => GROUNDS[sitting.at() - 1], ball = () => ballOf(kept.ball), two = () => sitting.two(), theirs = () => !!game?.turn && !two();
  const top = (): Look => TOPS.find(t => t.id === kept.top && t.price) ?? ground().top;
  const mine = () => !!game && sitting.state() === 'on' && !flight && wait <= 0 && !theirs();
  const far = () => FAR.ours + (FAR.theirs - FAR.ours) * pan * pan * (3 - 2 * pan);
  const store = () => { kept.left = game && game.winner === undefined ? { at: sitting.at(), two: two(), sunk: sunk(), game } : undefined; };
  const sunk = () => (game ? ALL - game.cups[1].length : 0);
  /** From where whoever throws stands to where it is on the screen: what they throw is the other way round */
  const spotAt = ({ x, u }: Spot, h: number, by: Player) => (by && !two() ? see(-x, TABLE.long - u, h, far()) : see(x, u, h, far()));

  const begin = (first: Player) => {
    game = newGame(first);
    if (ball().warm) {
      game.row[0] = 1;
      if (two()) game.row[1] = 1;
    }
    flight = hold = keyed = mark = plan = undefined;
    going = [];
    drops = [];
    tail = [];
    wait = swing = 0;
    pan = first && !two() ? 1 : 0;
    sitting.tell(`${sitting.nameOf(first)} start${two() || first ? 's' : ''}`, 'Two balls each turn');
    store();
  };
  /** What a flick means, as it would go now */
  const aimed = (): Throw | undefined => {
    const by = hold ? { x: hold.nowX - hold.x, y: hold.y - hold.nowY } : keyed;
    if (!by || by.y < FLICK.least) return undefined;
    const long = Math.min(FLICK.most, by.y), held = hold?.time ?? 0, shake = Math.min(1, Math.max(0, held - STEADY) * 0.6);
    const hard = FLICK.base + long / FLICK.per + Math.sin(held * 9) * 0.05 * shake;
    // It comes down on the line that the finger draws across the screen
    const { u } = landing({ aside: 0, hard }), from = see(0, HAND.u, HAND.h, FAR.ours), to = see(0, u, 0, FAR.ours);
    return { hard, aside: ((by.x / by.y) * (from.y - to.y)) / to.s / (u - HAND.u) + Math.sin(held * 7) * 0.09 * shake };
  };
  /** A throw that is nearly right is put some of the way right, by the ball */
  const gripped = (thrown: Throw): Throw => {
    const cups = targets(game!), ways = [...cups.map(c => throwAt(c)), ...cups.map(bounceAt).filter((t, i) => finish(fly(t), cups).into === i)];
    let best: Throw | undefined, near = 1;
    for (const way of ways) {
      const off = Math.hypot((way.hard - thrown.hard) / 0.06, (way.aside - thrown.aside) / 0.12);
      if (off < near) [near, best] = [off, way];
    }
    const { grip } = ball();
    return best ? { hard: thrown.hard + (best.hard - thrown.hard) * grip, aside: thrown.aside + (best.aside - thrown.aside) * grip } : thrown;
  };
  const toss = (thrown: Throw) => {
    flight = fly(thrown);
    tail = [];
    mark = undefined;
    play('toss');
  };
  const splash = (spot: Spot, by: Player) => {
    const at = spotAt(spot, 16, by);
    for (let i = 0; i < 9; i++) drops.push({ x: at.x, y: at.y, vx: (random() - 0.5) * 70, vy: -40 - random() * 60, time: 0, ink: i % 3 ? ground().drink : 'white' });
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
      mark = { spot: { x: f.x, u: f.u }, by };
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
    else if (two() && has('turn')) sitting.tell(`${sitting.nameOf(next.turn)}'s turn`);
    plan = undefined;
    swing = 0;
    store();
  };

  // ---- The picture
  const drawFloor = (pen: Pen, at: number) => {
    const { floor, bits } = ground();
    pen.rect(0, at, W, H - at, floor);
    for (let i = 0; i < 26; i++) {
      const y = at + 3 + ((i * i * 5) % 150);
      if (y < H) pen.rect((i * 83) % W, y, 3, 1, bits);
    }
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
    const cup = cupOf(kept.cups), { drink } = ground(), deep = (z: number) => 236 / (286 + z);
    const all = [
      // Those at the far end: of whoever isn't throwing, if two people are playing
      ...(game ? game.cups[two() ? (game.turn ? 0 : 1) : 1] : newGame().cups[1]).map(s => ({ x: s.x, z: s.u, slide: 0 })),
      // And yours at the near end, which come up as they are thrown at
      ...(game && !two() && pan > 0 ? game.cups[0].map(s => ({ x: -s.x, z: TABLE.long - s.u, slide: (1 - pan) * 70 })) : [])
    ].sort((a, b) => b.z - a.z);
    const draw = ({ x, z, slide }: (typeof all)[number]) => {
      const p = see(x, z, 0, at);
      if (p.y + slide - 30 < H) drawCup(pen, cup, drink, p.x, p.y + slide, p.s, deep(z));
    };
    const f = flight, by = game?.turn ?? 0, ballZ = f && (by && !two() ? TABLE.long - f.u : f.u);
    for (const c of all) if (ballZ === undefined || c.z >= ballZ) draw(c);
    if (f) drawFlying(pen, f, by);
    for (const c of all) if (ballZ !== undefined && c.z < ballZ) draw(c);
  };
  const drawFlying = (pen: Pen, f: Flight, by: Player) => {
    const p = spotAt(f, f.h, by), on = Math.abs(f.x) < TABLE.half && f.u < TABLE.long && f.u > 0, under = spotAt(f, 0, by), wide = BALL * 2 * p.s, fire = game && onFire(game), trail = fire ? (['orange', 'yellow', 'red'] as const) : ball().trail;
    if (on && f.h > 0) for (const [dy, part] of [[0, 1], [1, 0.6]]) pen.rect(Math.round(under.x - BALL * part * p.s), Math.round(under.y) + dy, Math.round(BALL * 2 * part * p.s), 1, 'black');
    if (trail) tail.forEach((t, i) => disc(pen, t.x, t.y, 1 + (i / tail.length) * wide * 0.45, trail[i % trail.length]));
    drawBall(pen, by && !two() ? THROWN[0] : ball(), p.x, p.y, wide, Math.floor(f.time * 12));
  };
  const drawGoing = (pen: Pen, at: number) => {
    for (const { spot, of, time } of going) {
      const part = Math.min(1, time / DRINKS), from = of || two() ? see(spot.x, spot.u, 0, at) : see(-spot.x, TABLE.long - spot.u, 0, at), mouth = { x: MIDDLE, y: at - 8 };
      // Theirs are drunk up, yours go off towards you
      const ease = part * part, to = two() ? { x: from.x, y: from.y - 50 } : of ? mouth : { x: from.x, y: H + 50 }, s = from.s * (of || two() ? 1 - ease * 0.65 : 1);
      if (part < 1) drawCup(pen, cupOf(kept.cups), ground().drink, from.x + (to.x - from.x) * ease, from.y + (to.y - from.y) * ease - Math.sin(part * Math.PI) * 16, s, 0.5);
    }
    for (const d of drops) pen.rect(Math.round(d.x), Math.round(d.y), 2, 2, d.ink);
  };
  /** The ball in your hand, and where it is going */
  const drawHand = (pen: Pen) => {
    if (!mine() || !game) return;
    const at = see(0, HAND.u, HAND.h, FAR.ours), thrown = aimed(), by = hold ? { x: hold.nowX - hold.x, y: hold.nowY - hold.y } : undefined;
    if (mark && mark.by === game.turn && Math.abs(mark.spot.x) < TABLE.half && mark.spot.u < TABLE.long) {
      // Where the last one went
      const p = see(mark.spot.x, mark.spot.u, 0, FAR.ours);
      for (let i = -2; i < 3; i++) for (const s of [1, -1]) pen.rect(Math.round(p.x) + i, Math.round(p.y) + i * s, 1, 1, top().line);
    }
    if (thrown) {
      // A line of dots that gets hotter the harder it is: no more than its beginning, or there would be nothing left to do
      const strong = (thrown.hard - FLICK.base) / (FLICK.most / FLICK.per), many = 3 + Math.round(strong * 7), to = see(thrown.aside * 90, HAND.u + 90, 0, FAR.ours);
      for (let i = 1; i <= many; i++) {
        const part = i * 0.085, x = at.x + (to.x - at.x) * part * 1.3, y = at.y - 6 - i * 6.5;
        disc(pen, x, y, 2.5, 'black');
        disc(pen, x, y, 1.5, i > 8 ? 'red' : i > 5 ? 'yellow' : 'lime');
      }
    } else if (!hold && shots < 3) {
      const up = (clock * 26) % 26;
      for (let i = 0; i < 2; i++) pen.sprite(['...k...', '..kwk..', '.kwwwk.', 'kwwwwwk', '.kkkkk.'], Math.round(at.x) - 3, Math.round(at.y - 18 - up + i * 7), { k: 'black', w: 'white' });
      pen.box(MIDDLE - 54, 186, 108, 14, 'white');
      pen.middle(finger ? 'Flick the ball up' : 'Drag up, and let go', MIDDLE, 189, 'black');
    }
    const near = by ? { x: Math.max(-9, Math.min(9, by.x * 0.2)), y: Math.max(-12, Math.min(8, by.y * 0.15)) } : { x: 0, y: 0 };
    if (onFire(game)) for (let i = 0; i < 6; i++) disc(pen, at.x + near.x + Math.sin(clock * 9 + i) * 4, at.y + near.y - 3 - ((clock * 30 + i * 4) % 13), 3, i % 2 ? 'orange' : 'yellow');
    drawBall(pen, ball(), at.x + near.x, at.y + near.y, BALL * 2 * sizeAt(HAND.u) * 1.25);
    // And the next one
    if (game.balls > 1) drawBall(pen, ball(), 14, 190, BALL * 2 * 1.5);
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
    pen.text(finger ? 'Flick the ball up to throw it: the longer' : 'Drag up from the ball and let go: the longer', 9, 32, 'black');
    pen.text('you go, the further it flies. Be quick,', 9, 43, 'black');
    pen.text('as your hand soon begins to shake.', 9, 54, 'black');
    const row = (y: number, head: string, says: string, draw: (x: number, y: number) => void) => {
      draw(22, y + 14);
      pen.text(head, 44, y, 'black', true);
      pen.text(says, 44, y + 11, 'slate');
    };
    row(68, 'Off the table', 'A short one that bounces in takes two', (x, y) => {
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
        name: 'Balls', wares: THROWN, across: 3, using: () => kept.ball, use: id => { kept.ball = id; play('click'); },
        draw: (pen, ware, { w, h }) => drawBall(pen, ballOf(ware.id), w / 2, h / 2, Math.min(27, h - 6))
      },
      {
        name: 'Cups', wares: CUPS, across: 3, using: () => kept.cups, use: id => { kept.cups = id; play('click'); },
        draw: (pen, ware, { w, h }) => { for (const [dx, dy] of [[-15, -3], [15, -3], [0, 2]]) drawCup(pen, cupOf(ware.id), ground().drink, w / 2 + dx, h - 7 + dy, Math.min(1.6, h / 26), 0.4); }
      },
      {
        name: 'Table', wares: TOPS, across: 3, using: () => kept.top, use: id => { kept.top = id; play('click'); },
        draw: (pen, ware, { w, h }) => {
          const it = TOPS.find(t => t.id === ware.id)!;
          pen.rect(1, 1, w - 2, h - 1, ground().floor);
          pen.within(1, 1, w - 2, h - 1, pen => pen.within(w / 2 - MIDDLE, 4, W, 300, pen => drawTop(pen, it.price ? it : ground().top, 0, h)));
        }
      }
    ],
    sunk,
    why: () => ({ by: game?.winner ?? 0, text: 'cleared all ten' }),
    start: begin,
    resume: left => {
      game = left.game;
      flight = hold = keyed = mark = plan = undefined;
      going = [];
      pan = game.turn && !left.two ? 1 : 0;
      wait = 0.4;
    },
    drop: () => {
      game = flight = hold = keyed = mark = plan = undefined;
      going = [];
      drops = [];
      pan = 0;
    },
    rules: drawRules,
    settle: () => {
      if (!game || !flight) return;
      finish(flight, targets(game));
      landed();
    }
  });
  const release = () => {
    const thrown = aimed();
    hold = keyed = undefined;
    if (!thrown) return;
    shots++;
    toss(gripped(thrown));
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
        release();
      } else if (key.startsWith('Arrow')) {
        keyed ??= { x: 0, y: 60 };
        if (key === 'ArrowLeft' || key === 'ArrowRight') keyed.x += key === 'ArrowLeft' ? -1 : 1;
        else keyed.y = Math.max(FLICK.least, Math.min(FLICK.most, keyed.y + (key === 'ArrowUp' ? 2 : -2)));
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
          hold = { x, y, nowX: x, nowY: y, time: 0 };
          sitting.hush();
        }
        return;
      }
      if (!hold) return;
      if (!mine()) hold = undefined;
      else if (isGivenUp(x, y)) hold = undefined;
      else {
        hold.nowX = x;
        hold.nowY = y;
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
      if (!game) return 'changed';
      if (hold) hold.time += dt;
      if (keyed && !hold) {
        const across = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft')), along = Number(held.has('ArrowUp')) - Number(held.has('ArrowDown'));
        turned = across || along ? turned + dt : 0;
        if (turned > 0.25) keyed = { x: keyed.x + across * 24 * dt, y: Math.max(FLICK.least, Math.min(FLICK.most, keyed.y + along * 30 * dt)) };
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
      const way = theirs() ? 1 : 0;
      if (pan !== way) {
        pan = way ? Math.min(1, pan + dt / TURNS) : Math.max(0, pan - dt / TURNS);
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
      pen.within(0, at - SCENE.h, W, SCENE.h, pen => ground().scene(pen, clock));
      drawFloor(pen, at);
      if (!(two() && game)) drawFoe(pen, at);
      drawTop(pen, top(), at, H);
      drawCups(pen, at);
      drawGoing(pen, at);
      if (game) drawHand(pen);
      else {
        pen.rect(0, H - 20, W, 20, 'mist');
        pen.rect(0, H - 20, W, 1, 'white');
      }
      drawNames(pen);
      sitting.draw(pen);
    }
  };
};
