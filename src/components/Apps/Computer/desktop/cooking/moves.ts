// Four more things a hand does in Cooking Alex (Alex, 2026-12-31: other kinds
// of game, not only other food): keeping time, following a line, catching what
// was tossed, and crushing. Built as the ones in steps.ts are, and drawn by
// moves-art.ts. Pure but for the pen.
import { ARROW, clamp, createWords, forTime, isPress, MID, near, outOf, type Make } from './hands';
import { HELPS, wholeOf } from './menu';
import * as art from './moves-art';
import { GAP, LINES } from './pastry';
import { createBursts } from './setting';

/** They come along one after another, some of them close together: a press as each is in the ring */
export const beat: Make = (kitchen, { of, n = 8 }) => {
  const { play, quick, level, random } = kitchen, words = createWords(kitchen), flour = createBursts(), many = quick ? 5 : n;
  const right = 0.075 + HELPS[level] * 0.016, LATE = 0.24, pace = quick ? 0.55 : 0.66, scores: number[] = [];
  // A quick one never comes straight after another
  const beats = [quick ? 0.9 : 1.3];
  for (let i = 1, close = false; i < many; i++) {
    close = !close && i > 1 && random() < 0.45;
    beats.push(beats[i - 1] + (close ? 0.36 : pace));
  }
  let time = 0, after = 0, hit = 0, slips = 0;
  const settle = (score: number) => {
    scores.push(score);
    words.say(MID.x, 48, score);
  };
  const press = () => {
    if (scores.length === many) return;
    const off = Math.abs(time - beats[scores.length]);
    if (off > LATE) {
      slips++;
      play('nope');
      return;
    }
    hit = 1;
    play('thump');
    for (const d of [-44, 44]) flour.add(MID.x + d, 92, 'white', 20);
    settle(near(off, right, LATE + 0.02));
  };
  return {
    step: dt => {
      words.step(dt);
      flour.step(dt);
      time += dt;
      hit = Math.max(0, hit - dt * 5);
      if (scores.length === many) after += dt;
      else if (time > beats[scores.length] + LATE) settle(0);
    },
    down: press,
    key: key => { if (isPress(key)) press(); },
    done: () => after > 0.45,
    score: () => clamp(outOf(many, scores) - slips * 0.11),
    draw: pen => {
      art.beaten(pen, of, scores.length / many, hit, level);
      flour.draw(pen);
      art.lane(pen, beats.map((at, i) => ({ in: at - time, score: scores[i] })), hit);
      words.draw(pen);
    },
    want: () => (scores.length < many && time >= beats[scores.length] - 0.008 ? { press: [MID.x, MID.y] } : undefined)
  };
};

/** Along a line, and the nearer it the better. Lifted, it goes on from where it was */
export const trace: Make = (kitchen, { of, n = 1 }) => {
  const { play, quick, level } = kitchen, words = createWords(kitchen), lines = LINES[of].slice(0, quick && n > 1 ? n - 1 : n), LIMIT = quick ? 11 : 16;
  /** So far off, and it isn't meant for it */
  const STRAY = 30, TAKES = 12, AHEAD = 13, PART = 36;
  const parts = lines.map(line => Math.max(1, Math.round(line.length / PART))), offs: number[][] = lines.map(() => []), scores: number[] = [];
  /** They have hold of it. Until then it is only on its way there, as from one line to the next */
  let has = false;
  let on = 0, at = 0, last: { x: number; y: number } | undefined, hand = { x: MID.x + lines[0][0].x, y: MID.y + lines[0][0].y }, time = 0, after = 0, wrong = 0, heard = 0;
  /** By its worst half, or a straight line through a zigzag would do. Part by part, so that one wobble isn't all of it */
  const marked = (i: number) => Array.from({ length: parts[i] }, (_, j) => {
    const each = lines[i].length / parts[i], mine = offs[i].slice(Math.round(j * each), Math.round((j + 1) * each)).sort((a, b) => b - a), worst = mine.slice(0, Math.ceil(mine.length / 2));
    return mine.length < each * 0.6 ? 0 : near(worst.reduce((a, b) => a + b, 0) / worst.length, 6.5 + HELPS[level] * 1.6, 26);
  });
  const reach = (to: number, off: (i: number) => number) => {
    const line = lines[on];
    for (; at < to; at++) offs[on].push(off(at));
    if ((heard += 1) % 9 === 0) play('spread');
    if (at < line.length - 2) return;
    while (offs[on].length < line.length) offs[on].push(off(line.length - 1));
    const got = marked(on);
    scores.push(...got);
    words.say(MID.x + line.at(-1)!.x, MID.y + line[Math.floor(line.length / 2)].y - 14, wholeOf(got));
    on++;
    at = 0;
    has = false;
  };
  const dab = (x: number, y: number) => {
    const line = lines[on];
    if (!line) return;
    const far = (i: number) => Math.hypot(MID.x + line[i].x - x, MID.y + line[i].y - y);
    has ||= far(at) < TAKES;
    if (!has) return;
    let best = at;
    for (let i = at; i < Math.min(line.length, at + AHEAD); i++) if (far(i) < far(best)) best = i;
    if (far(best) > STRAY) has = false;
    else if (best > at) reach(best, far);
  };
  /** All the way there, however fast the finger was */
  const go = (x: number, y: number) => {
    const from = last ?? { x, y }, steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / GAP));
    for (let i = 1; i <= steps; i++) dab(from.x + ((x - from.x) * i) / steps, from.y + ((y - from.y) * i) / steps);
    last = hand = { x, y };
  };
  const next = () => {
    const line = lines[on];
    if (!line) return;
    const to = line[Math.min(line.length - 1, at + 4)], [dx, dy] = [to.x - line[at].x, to.y - line[at].y];
    return { x: MID.x + to.x, y: MID.y + to.y, dx, dy };
  };
  const WAYS = { Left: [-1, 0], Right: [1, 0], Up: [0, -1], Down: [0, 1] } as const;
  return {
    step: dt => {
      words.step(dt);
      time += dt;
      if (on === lines.length || time > LIMIT) after += dt;
    },
    down: (x, y) => {
      last = undefined;
      const tip = lines[on]?.[at];
      // A finger is put down near enough to it
      has = !!tip && Math.hypot(MID.x + tip.x - x, MID.y + tip.y - y) < 24;
      go(x, y);
    },
    move: (x, y) => { if (last) go(x, y); },
    up: () => { last = undefined; },
    key: key => {
      const way = ARROW[key], to = next();
      if (!way || !to) return;
      if ((WAYS[way][0] * to.dx + WAYS[way][1] * to.dy) / (Math.hypot(to.dx, to.dy) || 1) < 0.35) {
        wrong++;
        return;
      }
      hand = { x: to.x, y: to.y };
      reach(Math.min(lines[on].length - 1, at + 4), () => 0);
    },
    done: () => after > 0.45,
    score: () => clamp(outOf(parts.reduce((a, b) => a + b, 0), scores) - wrong * 0.02),
    draw: pen => {
      art.traced(pen, of, MID.x, MID.y, lines, on, at, { hand, time, level });
      words.draw(pen);
    },
    want: () => {
      const to = next();
      return to && time <= LIMIT ? { drag: [to.x, to.y], way: Math.abs(to.dx) > Math.abs(to.dy) ? (to.dx < 0 ? 'Left' : 'Right') : to.dy < 0 ? 'Up' : 'Down' } : undefined;
    }
  };
};

/** Up out of the wok it goes, a bit at a time, and the wok has to be there when it comes down. Pizza dough is one thing, thrown again and again */
export const toss: Make = (kitchen, { of, n = 9 }) => {
  const { play, quick, level, random, held } = kitchen, words = createWords(kitchen), bits = createBursts(), one = of === 'dough', many = quick ? (one ? 3 : 5) : n;
  const FLIES = (quick ? 1.1 : 1.3) + (one ? 0.1 : 0), EVERY = one ? FLIES + 0.35 : quick ? 0.75 : 0.88, room = 15 + HELPS[level] * 3, MOST = 76;
  let side = random() < 0.5 ? -1 : 1;
  const things = Array.from({ length: many }, (_, i) => {
    // Mostly from one side to the other, and never where it stands at first
    if (random() < 0.75) side = -side;
    return { at: 0.5 + i * EVERY, to: MID.x + side * (42 + random() * (MOST - 42)), from: MID.x, up: false, score: undefined as number | undefined };
  });
  let x = MID.x, to = MID.x, time = 0, after = 0, heard = 0, jolt = 0;
  const part = (i: number) => (time - things[i].at) / FLIES;
  const isOver = () => things.every(t => t.score !== undefined);
  const go = (where: number) => { to = clamp(where, 28, 212); };
  return {
    step: dt => {
      words.step(dt);
      bits.step(dt);
      time += dt;
      jolt = Math.max(0, jolt - dt * 6);
      const keys = (held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0);
      if (keys) go(to + keys * 230 * dt);
      x += (to - x) * Math.min(1, dt * 24);
      if (!one && (heard -= dt) <= 0) {
        play('sizzle');
        heard = 0.6;
      }
      things.forEach((it, i) => {
        if (!it.up && time >= it.at) {
          Object.assign(it, { up: true, from: x });
          jolt = 1;
          play('flip');
        }
        if (it.score !== undefined || part(i) < 1) return;
        it.score = near(Math.abs(x - it.to), room, 44);
        const caught = it.score > 0;
        play(caught ? 'plop' : 'splat');
        bits.add(it.to, caught ? art.RIM : 138, caught ? 'white' : 'yellow', 18);
        words.say(it.to, 82, it.score);
      });
      if (isOver()) after += dt;
    },
    down: go,
    move: go,
    key: key => { if (ARROW[key] === 'Left' || ARROW[key] === 'Right') go(to + (ARROW[key] === 'Left' ? -10 : 10)); },
    done: () => after > 0.5,
    score: () => outOf(many, things.flatMap(t => (t.score === undefined ? [] : [t.score]))),
    draw: pen => {
      art.tossed(pen, of, x, things.flatMap((it, i) => (it.up && it.score === undefined ? [{ from: it.from, to: it.to, part: part(i), kind: i }] : [])), things.filter(it => it.score).length, { level, time, jolt });
      bits.draw(pen);
      words.draw(pen);
    },
    want: () => {
      const it = things.find(t => t.up && t.score === undefined);
      return it && { drag: [it.to, 120], way: Math.abs(it.to - to) < 6 ? undefined : it.to < to ? 'Left' : 'Right' };
    }
  };
};

const SPOTS = [[-58, -20], [44, 18], [-14, 22], [18, -20], [60, -20], [-56, 20], [-20, -18]] as const;
/** As fast as they can: all of them, down to crumbs */
export const crush: Make = (kitchen, { of }) => {
  const { play, quick, level, random } = kitchen, bits = createBursts(), LIMIT = 14, need = level > 1 ? 2 : 3, room = 19 + HELPS[level] * 2;
  // In a bowl there is less room for them
  const soft = of === 'avocado', by = soft ? 0.62 : 1;
  const things = SPOTS.slice(0, quick ? 5 : 7).map(([dx, dy]) => ({ x: MID.x + dx * by + Math.round((random() - 0.5) * 8), y: MID.y + dy * by * 1.15 + Math.round((random() - 0.5) * 6), hits: 0, shook: 0 }));
  let time = 0, after = 0, hand = { x: MID.x + 40, y: MID.y - 10 }, fell = 0, spent = 0;
  const left = () => things.filter(t => t.hits < need), part = () => things.reduce((sum, t) => sum + t.hits, 0) / (things.length * need);
  const press = (x: number, y: number) => {
    if (!left().length) return;
    hand = { x, y };
    fell = 1;
    const far = (t: { x: number; y: number }) => Math.hypot(t.x - x, t.y - y), close = left().sort((a, b) => far(a) - far(b))[0];
    if (far(close) > room) {
      play('tick');
      return;
    }
    close.hits++;
    close.shook = 1;
    const last = close.hits === need;
    play(soft ? (last ? 'splat' : 'plop') : last ? 'crackle' : 'crunch');
    bits.add(close.x, close.y, soft ? 'lime' : last ? 'yellow' : 'orange', last ? 24 : 14);
  };
  return {
    step: dt => {
      bits.step(dt);
      time += dt;
      fell = Math.max(0, fell - dt * 6);
      for (const t of things) t.shook = Math.max(0, t.shook - dt * 5);
      if (left().length) spent = time;
      else after += dt;
    },
    down: press,
    key: key => { const [next] = left(); if (isPress(key) && next) press(next.x, next.y); },
    done: () => after > 0.4 || time > LIMIT,
    score: () => forTime(part(), spent, 7.5, LIMIT),
    draw: pen => {
      art.crushed(pen, of, MID.x, MID.y, things.map(t => ({ ...t, part: t.hits / need })), { hand, fell, level });
      bits.draw(pen);
      art.bar(pen, 60, 150, 120, part());
    },
    want: () => { const [next] = left(); return next && { press: [next.x, next.y] }; }
  };
};
