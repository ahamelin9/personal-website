// Trick Shots: one cup, somewhere new each time, in places all over and out of this
// world (Alex, 2027-01-02, after the paper toss of the first phones with games).
// tour.ts has what comes after what, toss.ts the ball in the air, near.ts and far.ts
// the places. This is the playing of it, and the picture.
import { drawStar } from '../../daily';
import { textWidth } from '../../font';
import { dollars } from '../../hall/purse';
import { LOCK } from '../../levels';
import type { Ink, Pen } from '../../pen';
import type { Host, PointerKind } from '../../program';
import { disc } from '../../shapes';
import { hopSound } from '../../sounds';
import { ballOf, drawBall } from '../balls';
import { BANNER, drawBanner } from '../banner';
import { climbOf, createGrab } from '../grab';
import { ARM, learned, type Flick } from '../hand';
import { cupOf, drawCup } from '../looks';
import { createSheet } from '../paint';
import { CUP, BALL } from '../flight';
import type { Stop } from './stop';
import { aimed, fly, HAND, hidden, move, needs, timeTo, worldOf, type Ball, type Cup, type World } from './toss';
import { BALLS, cupOn, HOLES, HOT, isCarried, keep, lapOf, missed, onwards, rideAt, sank, setOut, STOPS, stopOf, type Sunk, type Tour } from './tour';
import { groundAt, LEVEL, see, VIEW } from './view';

const { w: W, h: H } = VIEW, MIDDLE = LEVEL.x, TOP = 12;
/** Seconds: after a cup and after a miss, for a place to slide in, for the postcard of one that is done, for the last ball to be looked at, and for a ball to lie about */
const TAKES = { in: 0.75, missed: 0.4, slide: 0.7, card: 2, last: 1.3, stray: 2.3, drop: 0.3 };
/** A postcard on the first screen, and the one of a place that is done */
const CARD = { w: 35, h: 27, across: 6, gap: 3 }, POST = { w: 112, h: 88 };
const GREY: Partial<Record<Ink, Ink>> = { red: 'slate', orange: 'silver', yellow: 'mist', green: 'slate', lime: 'silver', teal: 'slate', sky: 'silver', blue: 'slate', purple: 'slate', pink: 'silver', brown: 'slate', black: 'slate', white: 'mist', slate: 'slate' };
const FLAME = { rows: ['..r..', '.rr..', '.ror.', 'rooyr', 'royyr', '.ryr.'], key: { r: 'red', o: 'orange', y: 'yellow' } as Record<string, Ink> };

/** A place is painted once, the first time it is looked at */
const PAINTED = new Map<Stop, { full: Uint8Array; card: Uint8Array; grey: Uint8Array; post: Uint8Array }>();
const painted = (stop: Stop) => {
  let one = PAINTED.get(stop);
  if (!one) {
    const sheet = createSheet(W, H);
    stop.paint(sheet);
    PAINTED.set(stop, (one = { full: sheet.dots, card: sheet.small(CARD.w, CARD.h), grey: sheet.small(CARD.w, CARD.h, GREY), post: sheet.small(POST.w, POST.h) }));
  }
  return one;
};

interface Tricks { host: Host; random: () => number; now: () => number; /** All over, with so much earned */ over: () => void }
export const createTricks = ({ host: { disk, held, play, finger }, random, now, over }: Tricks) => {
  const kept = disk.cups, ball = () => ballOf(kept.ball);
  /** The place marked on the first screen */
  let marked = Math.min(STOPS.length, kept.tour.been) - 1;
  let tour: Tour | undefined, start = 0, best = 0, clock = 0, blown = 0, phase: 'slide' | 'play' | 'in' | 'card' | 'last' = 'slide', since = 0;
  /** The cup was just set down */
  let fresh = true;
  let b: Ball | undefined, climb: ReturnType<typeof climbOf> = () => 0, strays: { b: Ball; cup: Cup; world: World; time: number }[] = [], tail: { x: number; y: number }[] = [];
  let keyed: { slope: number; hard: number } | undefined, turned = 0, flicks = 0;
  let note = { text: '', time: 9 }, pops: { text: string; x: number; y: number; time: number; ink: Ink }[] = [], drops: { x: number; y: number; vx: number; vy: number; time: number; ink: Ink }[] = [];
  /** The place that was just done, and what it meant */
  let done: { stop: Stop; from: Tour; place: Sunk['place'] } | undefined, from: Stop | undefined;
  const to = (next: typeof phase) => { phase = next; since = 0; fresh = true; };
  const world = () => worldOf(stopOf(tour!), tour!.wind), cup = (at = clock) => cupOn(tour!, at);
  const mine = () => !!tour && phase === 'play' && !b && since > TAKES.drop;
  const say = (text: string) => { note = { text, time: 0 }; };
  const pop = (text: string, c: Cup, ink: Ink, up = 0) => { const at = see({ ...c, h: c.h + CUP.high }); pops.push({ text, x: at.x, y: Math.max(46, at.y - 12) - up, time: 0, ink }); };

  const begin = (at: number) => {
    tour = setOut(at, !!ball().warm, random);
    start = at;
    best = kept.tour.best;
    b = keyed = done = from = undefined;
    grab.drop();
    strays = [];
    tail = [];
    pops = [];
    drops = [];
    note.time = 9;
    keep(kept.tour, tour);
    play('swish');
    to('slide');
  };
  const toss = (flick: Flick, arm: number) => {
    const w = world(), c = cup(), later = cup(clock + timeTo(c, w));
    b = fly(aimed(flick, arm, c, later, ball().grip, w), w);
    const ahead = { ...b, hits: { ...b.hits } };
    climb = climbOf(ahead, () => see(ahead).y, () => move(ahead, c, w, 1 / 60));
    tail = [];
    flicks++;
    note.time = 9;
    play('toss');
  };
  const grab = createGrab({
    now,
    flick: flick => {
      const arm = kept.arm ?? (finger ? ARM.finger : ARM.mouse), plain = { ...flick, speed: flick.speed / needs(cup()) };
      toss(flick, arm);
      kept.arm = learned(arm, plain, flicks < 5);
    },
    weak: () => say('Quicker! Flick it')
  });
  const byKeys = () => {
    if (!keyed) return;
    const { slope, hard } = keyed;
    grab.still();
    toss({ slope, speed: needs(cup()) * (1 + hard) }, 1);
  };
  /** In a word, so that the next one is better */
  const wrong = ({ near, hits }: Ball) => {
    if (!near) return 'A bit soft';
    const { x, z } = near;
    if (Math.hypot(x, z) < 15 || hits.rim) return 'So close!';
    if (Math.abs(z) > Math.abs(x)) return z > 0 ? 'Too hard' : 'A bit soft';
    return `Too far ${x > 0 ? 'right' : 'left'}${tour!.wind && !isCarried(tour!) ? `: mind the ${stopOf(tour!).blows!.toLowerCase()}` : ''}`;
  };
  const landed = (ball: Ball) => {
    const was = tour!, c = cup();
    b = undefined;
    if (ball.is !== 'in') {
      say(wrong(ball));
      tour = missed(was);
      strays.push({ b: ball, cup: c, world: world(), time: 0 });
      play('drip');
      to(tour.balls ? 'play' : 'last');
      since = tour.balls ? TAKES.drop - TAKES.missed : 0;
      fresh = false;
      return;
    }
    const { tour: next, paid, place } = sank(was, kept.tour, random), at = see({ ...c, h: c.h + CUP.high });
    for (let i = 0; i < 12; i++) drops.push({ x: at.x, y: at.y, vx: (random() - 0.5) * 80, vy: -40 - random() * 70, time: 0, ink: i % 3 ? stopOf(was).drink : 'white' });
    const { rim, wall, down } = ball.hits;
    pop(wall ? 'Off the wall!' : down ? 'Off a bounce!' : rim ? 'Just in!' : 'Swish!', c, 'white', 12);
    pop(`+${dollars(paid)}`, c, next.row >= HOT ? 'orange' : 'lime');
    play(rim || wall ? 'splosh' : 'splashes');
    if (next.row === HOT) play('blaze');
    disk.purse.won += next.earned - was.earned;
    tour = next;
    keep(kept.tour, tour, place && { no: was.at % STOPS.length, clean: place.clean });
    // Till the next one is set down, the old one is still looked at
    done = { stop: stopOf(was), from: was, place };
    to('in');
  };

  // ---- The picture
  const drawStop = (pen: Pen, stop: Stop, wind: number) => {
    pen.picture(painted(stop).full, W, H, 0, 0, true);
    stop.live?.(pen, clock, wind);
  };
  const drawAir = (pen: Pen, { air }: Stop) => {
    if (!air) return;
    const { inks, many, falls, size = 1, long } = air;
    for (let i = 0; i < many; i++) {
      const own = 0.7 + ((i * 7) % 10) / 14, x = (((i * 67.3 + blown * own + Math.sin(clock * 1.3 + i) * 5) % (W + 20)) + W + 20) % (W + 20) - 10, y = (((i * 41.7 + clock * falls * own) % (H - TOP)) + H - TOP) % (H - TOP) + TOP;
      pen.rect(Math.round(x), Math.round(y), long ? size + Math.min(8, Math.round(Math.abs(tour?.wind ?? 0))) : size, long ? 1 : size, inks[i % inks.length]);
    }
  };
  const drawFlying = (pen: Pen, ball_: Ball, c: Cup, w: World, time: number) => {
    if (time > TAKES.stray - 0.5 && Math.floor(time * 14) % 2) return;
    const p = see(ball_), mine = ball_ === b, moved = mine ? grab.beside(climb(ball_.time, p.y)) : { x: 0, y: 0, late: 0 }, wide = Math.max(3, BALL * 2 * p.s * (1 + 0.1 * moved.late)), fire = mine && tour && tour.row >= HOT, trail = fire ? (['orange', 'yellow', 'red'] as const) : mine ? ball().trail : undefined;
    const draw = (pen: Pen) => {
      const over = Math.abs(ball_.x - c.x) < (c.wide ?? 0) && Math.abs(ball_.z - c.z) < 16 && ball_.h >= c.h ? c.h : 0;
      // Its shadow, where there is ground for one
      if (!(w.ends && ball_.z > w.ends) && ball_.h > over + 1) { const under = see({ ...ball_, h: over }); for (const [dy, part] of [[0, 1], [1, 0.6]]) pen.rect(Math.round(under.x - BALL * part * p.s), Math.round(under.y) + dy, Math.max(1, Math.round(BALL * 2 * part * p.s)), 1, 'black'); }
      if (trail) tail.forEach((t, i) => disc(pen, t.x, t.y, 1 + (i / tail.length) * wide * 0.45, trail[i % trail.length]));
      if (ball_.gone !== 'water') drawBall(pen, ball(), p.x + moved.x, p.y + moved.y, wide, Math.floor(ball_.time * 12 * Math.sqrt(w.weighs)));
    };
    const over = hidden(ball_, c), edge = w.ends && ball_.z > w.ends ? Math.round(groundAt(w.ends)) : H;
    const part = (x: number, y: number, wide: number, high: number) => { if (wide > 0 && high > 0) pen.within(x, y, wide, high, inner => draw({ ...inner, rect: (px, py, ...rest) => inner.rect(px - x, py - y, ...rest) })); };
    if (!over && edge === H) draw(pen);
    else if (!over) part(0, 0, W, edge);
    else {
      part(0, 0, W, Math.min(edge, over.y));
      part(0, over.y, over.x, edge - over.y);
      part(over.x + over.w, over.y, W - over.x - over.w, edge - over.y);
    }
  };
  /** The cup and who has it, and the balls behind it and before */
  const drawCupHere = (pen: Pen, of: Tour, gone: number) => {
    const c = cupOn(of, clock), at = see(c), stop = stopOf(of), all = [...strays.map(s => ({ ...s })), ...(b ? [{ b, cup: c, world: world(), time: 0 }] : [])];
    for (const s of all) if (s.b.z > c.z) drawFlying(pen, s.b, s.cup, s.world, s.time);
    if (isCarried(of)) { const { x, y, way } = rideAt(of, clock); stop.ride.draw(pen, Math.round(x), Math.round(y), way, clock); }
    // It comes down from above, with a little squash, and goes off upwards
    const falls = phase === 'play' && fresh && since < TAKES.drop ? (1 - since / TAKES.drop) ** 2 * 60 : 0, off = gone > 0.3 ? ((gone - 0.3) / 0.45) ** 2 * 230 : 0;
    if (at.y - off > -30) drawCup(pen, cupOf(kept.cups), stop.drink, Math.round(at.x), Math.round(at.y - falls - off), at.s, 0.34);
    for (const s of all) if (s.b.z <= c.z) drawFlying(pen, s.b, s.cup, s.world, s.time);
  };
  const drawHand = (pen: Pen) => {
    if (!mine() || !tour) return;
    const near = grab.at(), wide = BALL * 2 * HAND.s;
    if (keyed) for (let i = 1; i <= 8; i++) { const y = HAND.y - 6 - i * 7.5, strong = keyed.hard; disc(pen, HAND.x + keyed.slope * (HAND.y - y), y, 2.5, 'black'); disc(pen, HAND.x + keyed.slope * (HAND.y - y), y, 1.5, strong > 0.15 ? 'red' : strong < -0.15 ? 'sky' : 'lime'); }
    else if (!grab.held() && flicks < 3) { const up = (clock * 26) % 26; for (let i = 0; i < 2; i++) pen.sprite(['...k...', '..kwk..', '.kwwwk.', 'kwwwwwk', '.kkkkk.'], HAND.x - 3, Math.round(HAND.y - 19 - up + i * 7), { k: 'black', w: 'white' }); }
    if (tour.row >= HOT) for (let i = 0; i < 6; i++) disc(pen, HAND.x + near.x + Math.sin(clock * 9 + i) * 4, HAND.y + near.y - 3 - ((clock * 30 + i * 4) % 13), 3, i % 2 ? 'orange' : 'yellow');
    drawBall(pen, ball(), HAND.x + near.x, HAND.y + near.y, wide);
  };
  const drawNote = (pen: Pen) => {
    const says = phase === 'last' ? 'That was the last ball' : b || grab.held() || phase !== 'play' ? '' : note.time < 2.4 ? note.text : flicks < 3 && !keyed ? (finger ? 'Flick the ball at the cup' : 'Flick it with the mouse') : '';
    if (!says) return;
    const wide = textWidth(says) + 14;
    pen.box(MIDDLE - Math.round(wide / 2), 187, wide, 14, 'white');
    pen.middle(says, MIDDLE, 190, 'black');
  };
  /** Which way it blows, and how hard: an arrow for every three */
  const drawWind = (pen: Pen, of: Tour) => {
    const { wind } = of, { blows, wind: most } = stopOf(of);
    if (!most) return;
    const much = Math.abs(wind), says = much ? `${blows} ${much}` : `No ${blows!.toLowerCase()}`, arrows = Math.ceil(much / 3), word = textWidth(says, true), wide = word + 12 + arrows * 7, x = MIDDLE - Math.round(wide / 2), left = wind < 0;
    pen.box(x, TOP + 3, wide, 14, 'white');
    pen.frame(x, TOP + 3, wide, 14, 'black');
    pen.text(says, x + 6 + (left ? arrows * 7 : 0), TOP + 7, 'black', true);
    const moves = Math.floor(clock * 4) % 3;
    for (let i = 0; i < arrows; i++) pen.sprite(left ? ['...x', '..xx', '.xxx', 'xxxx', '.xxx', '..xx', '...x'] : ['x...', 'xx..', 'xxx.', 'xxxx', 'xxx.', 'xx..', 'x...'], left ? x + 5 + i * 7 : x + 9 + word + i * 7, TOP + 7, { x: (left ? arrows - 1 - i : i) === moves ? 'orange' : much > 6 ? 'red' : 'blue' });
  };
  const drawHead = (pen: Pen, of: Tour) => {
    pen.rect(0, 0, W, TOP, 'black');
    const says = `Sunk ${of.sunk}`;
    pen.text(says, 4, 3, of.sunk > best ? 'lime' : 'yellow', true);
    if (of.row > 2) pen.sprite(FLAME.rows, 8 + textWidth(says, true), 3, of.row >= HOT ? FLAME.key : { r: 'slate', o: 'orange', y: 'orange' });
    pen.middle(stopOf(of).name, MIDDLE, 3, 'white', true);
    for (let i = 0; i < BALLS; i++) { const x = W - 8 - i * 9; if (i < of.balls) drawBall(pen, ball(), x, 6, 7); else pen.rect(x - 1, 5, 2, 2, 'slate'); }
    // The cups of this place
    pen.rect(W - 33, TOP, 33, 8, 'black');
    for (let i = 0; i < HOLES; i++) pen.rect(W - 30 + i * 7, TOP + 1, 5, 4, i < of.hole ? 'lime' : i === of.hole ? 'yellow' : 'slate');
  };
  /** A postmark, dated by what it was worth */
  const drawStamp = (pen: Pen, x: number, y: number, clean: boolean) => {
    const ink = clean ? 'yellow' : 'red';
    disc(pen, x, y, 17, 'black'); disc(pen, x, y, 16, ink); disc(pen, x, y, 13, 'black'); disc(pen, x, y, 12, 'white');
    for (let i = 0; i < 3; i++) for (let d = 0; d < 26; d++) pen.rect(x + 17 + d, Math.round(y - 6 + i * 6 + Math.sin(d / 3) * 1.5), 1, 2, ink);
    if (clean) drawStar(pen, x - 5, y - 6); else pen.sprite(['.......x', '......xx', 'x....xx.', 'xx..xx..', '.xxxx...', '..xx....'], x - 4, y - 3, { x: 'green' });
  };
  const drawCard = (pen: Pen) => {
    if (!done) return;
    const { stop } = done, place = done.place!, up = Math.min(1, since / 0.25), out = Math.max(0, since - TAKES.card + 0.2) / 0.2, x = MIDDLE - POST.w / 2, y = Math.round(40 + (1 - up) ** 2 * 170 - out * 210);
    pen.rect(x - 4, y - 3, POST.w + 12, POST.h + 32, 'black');
    pen.box(x - 6, y - 6, POST.w + 12, POST.h + 32, 'white');
    pen.frame(x - 7, y - 7, POST.w + 14, POST.h + 34, 'black');
    pen.picture(painted(stop).post, POST.w, POST.h, x, y, true);
    pen.middle(place.clean ? 'Not one miss!' : 'Place cleared', MIDDLE, y + POST.h + 4, 'black', true);
    const says = [place.first ? `+${dollars(place.first)}` : '', place.ball ? 'one more ball' : ''].filter(Boolean).join(' and ');
    pen.middle(says || 'On to the next', MIDDLE, y + POST.h + 15, place.first ? 'green' : 'slate');
    if (since > 0.6) drawStamp(pen, x + 22, y + 21, place.clean);
  };
  const cards = (x: number, y: number) => STOPS.map((stop, i) => ({ stop, i, x: x + (i % CARD.across) * (CARD.w + CARD.gap), y: y + 11 + Math.floor(i / CARD.across) * (CARD.h + 2), w: CARD.w, h: CARD.h }));
  const isOpen = (i: number) => i < kept.tour.been;
  let box = { x: 0, y: 0 };
  return {
    going: () => tour !== undefined,
    isReady: () => isOpen(marked),
    label: () => (isOpen(marked) ? (marked ? 'Start here' : 'Play') : 'Not been there yet'),
    start: () => begin(marked),
    drop: () => {
      tour = b = undefined;
      strays = [];
      grab.drop();
      marked = Math.min(STOPS.length, kept.tour.been) - 1;
    },
    /** What the end says of it */
    end: () => {
      const { sunk, earned, at } = tour!, far = at - start;
      return { title: `${sunk} cup${sunk === 1 ? '' : 's'} sunk`, text: sunk > best ? 'Your best yet!' : `Your best is ${best}`, earned, says: far > 0 ? `You got to ${stopOf({ at }).name}` : 'The next one will go in' };
    },
    /** The postcards, where the places of Cups would be */
    drawFirst: (pen: Pen, { x, y, w }: { x: number; y: number; w: number }) => {
      box = { x, y };
      const stop = STOPS[marked], { best: most } = kept.tour;
      pen.text(isOpen(marked) ? stop.name : `Clear ${STOPS[marked - 1].name} first`, x, y, isOpen(marked) ? 'black' : 'slate', true);
      if (isOpen(marked)) { const says = most ? `Best: ${most} cup${most > 1 ? 's' : ''}` : stop.says; pen.text(says, x + w - textWidth(says), y, 'slate'); }
      // One more of them painted each time, so that it opens at once
      let left = 1;
      for (const { stop, i, x: cx, y: cy } of cards(x, y)) {
        const in_ = isOpen(i), stamp = kept.tour.stamps[i] ?? 0;
        if (PAINTED.has(stop) || left-- > 0) pen.picture(painted(stop)[in_ ? 'card' : 'grey'], CARD.w, CARD.h, cx, cy, true);
        else pen.rect(cx, cy, CARD.w, CARD.h, 'silver');
        pen.frame(cx, cy, CARD.w, CARD.h, 'black');
        if (!in_) { pen.rect(cx + CARD.w - 11, cy + 2, 9, 10, 'mist'); pen.sprite(LOCK, cx + CARD.w - 10, cy + 3, { x: 'slate' }); }
        if (stamp > 1) drawStar(pen, cx + CARD.w - 12, cy + 1);
        else if (stamp) { disc(pen, cx + CARD.w - 7, cy + 7, 5, 'black'); disc(pen, cx + CARD.w - 7, cy + 7, 4, 'white'); pen.sprite(['....x', '...x.', 'x.x..', '.x...'], cx + CARD.w - 9, cy + 5, { x: 'green' }); }
        if (i === marked) for (const d of [0, 1]) pen.frame(cx - 1 + d, cy - 1 + d, CARD.w + 2 - d * 2, CARD.h + 2 - d * 2, d ? 'white' : 'purple');
      }
    },
    pressFirst: (x: number, y: number) => {
      const card = cards(box.x, box.y).find(c => x >= c.x - 1 && y >= c.y - 1 && x < c.x + c.w + 2 && y < c.y + c.h + 1);
      if (!card) return;
      marked = card.i;
      play(isOpen(marked) ? 'click' : 'nope');
    },
    keyFirst: (key: string) => {
      const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -CARD.across, ArrowDown: CARD.across }[key], next = marked + (by ?? 0);
      if (!by || next < 0 || next >= STOPS.length) return;
      marked = next;
      play('click');
    },
    key: (key: string) => {
      if (!mine()) return;
      keyed ??= { slope: 0, hard: 0 };
      if (key === ' ' || key === 'Enter') byKeys();
      else if (key === 'ArrowLeft' || key === 'ArrowRight') keyed.slope += key === 'ArrowLeft' ? -0.02 : 0.02;
      else if (key === 'ArrowUp' || key === 'ArrowDown') keyed.hard = Math.max(-0.5, Math.min(0.8, keyed.hard + (key === 'ArrowUp' ? 0.05 : -0.05)));
    },
    pointer: (kind: PointerKind, x: number, y: number) => {
      if (kind !== 'down') grab.move(kind, x, y, mine());
      else if (mine()) {
        keyed = undefined;
        grab.down(x, y);
      }
    },
    hush: () => grab.drop(),
    step: (dt: number) => {
      clock += dt;
      if (!tour) return;
      since += dt;
      note.time += dt;
      blown += tour.wind * 13 * dt;
      grab.step(dt);
      for (const p of pops) p.time += dt;
      pops = pops.filter(p => p.time < 1.1);
      for (const d of drops) {
        d.time += dt;
        d.vy += 260 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
      }
      drops = drops.filter(d => d.time < 0.7);
      for (const s of strays) {
        s.time += dt;
        for (const { is, hard } of move(s.b, s.cup, s.world, dt)) if (is === 'water') play('plop'); else if (hard > 0.2) play(is === 'rim' ? 'rim' : hopSound(hard * 0.6));
      }
      strays = strays.filter(s => s.time < TAKES.stray && s.b.gone !== 'water');
      if (keyed && !grab.held()) {
        const side = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft'));
        turned = side ? turned + dt : 0;
        if (turned > 0.25) keyed.slope += side * 0.5 * dt;
        keyed.slope = Math.max(-1.6, Math.min(1.6, keyed.slope));
      }
      if (b) {
        const flying = b;
        for (const { is, hard } of move(flying, cup(), world(), dt)) play(is === 'rim' ? 'rim' : is === 'water' ? 'plop' : hopSound(hard));
        const at = see(flying);
        tail = [...tail, { x: at.x, y: at.y }].slice(-9);
        if (flying.is !== 'up') landed(flying);
      } else if (phase === 'slide' && since > BANNER) to('play');
      else if (phase === 'in' && since > TAKES.in) {
        strays = [];
        if (done?.place) {
          play(done.place.clean ? 'best' : 'four');
          to('card');
        } else {
          done = undefined;
          to('play');
        }
      } else if (phase === 'card' && since > TAKES.card) {
        from = done!.stop;
        done = undefined;
        tour = onwards(tour, random);
        play('swish');
        to('slide');
      } else if (phase === 'last' && since > TAKES.last) over();
    },
    draw: (pen: Pen) => {
      if (!tour) {
        drawStop(pen, STOPS[isOpen(marked) ? marked : 0], 0);
        return;
      }
      const shown = phase === 'in' || phase === 'card' ? done!.from : tour, stop = stopOf(shown), slid = phase === 'slide' && from ? Math.min(1, since / TAKES.slide) : 1, off = Math.round((1 - slid * slid * (3 - 2 * slid)) * W);
      if (off) pen.within(off - W, 0, W, H, pen => drawStop(pen, from!, 0));
      const scene = (pen: Pen) => {
        drawStop(pen, stop, shown.wind);
        drawAir(pen, stop);
        if (phase !== 'slide' && phase !== 'card') drawCupHere(pen, shown, phase === 'in' ? since : 0);
      };
      if (off) pen.within(off, 0, W, H, scene);
      else scene(pen);
      for (const d of drops) pen.rect(Math.round(d.x), Math.round(d.y), 2, 2, d.ink);
      drawHand(pen);
      for (const { text, x, y, time, ink } of pops) {
        const wide = textWidth(text, true), at = Math.max(wide / 2 + 3, Math.min(W - wide / 2 - 3, x)), rise = y - Math.min(10, time * 26);
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) pen.middle(text, at + dx, Math.round(rise + dy), 'black', true);
        pen.middle(text, at, Math.round(rise), ink, true);
      }
      drawHead(pen, { ...shown, sunk: tour.sunk, balls: phase === 'card' ? tour.balls : shown.balls, row: tour.row });
      if (phase === 'play' || phase === 'in') drawWind(pen, shown);
      drawNote(pen);
      if (phase === 'card') drawCard(pen);
      if (phase === 'slide') drawBanner(pen, { time: since, name: stop.name, says: lapOf(tour) ? 'Round again, and it is harder' : stop.says, ink: 'purple', edge: 'pink' }, 84);
    }
  };
};
