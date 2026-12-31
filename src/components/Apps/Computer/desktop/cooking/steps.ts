// The things a hand does in Cooking Alex: thirteen of them make every dish
// (menu.ts). Each is a small game of its own, by finger, mouse or keys, that
// ends with how well it went, from 0 to 1. How things look is in art.ts.
// Pure but for the pen, with tests (cooking.test.ts).
import type { Pen } from '../pen';
import { isGivenUp } from '../program';
import type { SoundName } from '../sounds';
import * as art from './art';
import { gradeOf, HELPS, PERFECT, SAYS, wholeOf, type Does, type Task } from './menu';
import { createBursts, settingOf, spit, steam } from './setting';

/** Where it is done: the counter, under a strip of wall */
export const AREA = { w: 240, h: 162, wall: 24 };
const MID = { x: 120, y: 95 };

export interface Kitchen {
  play: (sound: SoundName) => void;
  held: ReadonlySet<string>;
  /** How good the tool is, from 0: how it looks, and by HELPS how much easier it is */
  level: number;
  /** In Dinner Rush: fewer of everything */
  quick: boolean;
  random: () => number;
}
export type Way = 'Left' | 'Right' | 'Up' | 'Down';
/** What a perfect cook would do now, for the tests and for computer-bots.mjs */
export type Want = { press: [x: number, y: number] } | { hold: boolean } | { drag: [x: number, y: number] } | { swipe: Way } | undefined;
export interface Step {
  step: (dt: number) => void;
  down?: (x: number, y: number) => void;
  move?: (x: number, y: number) => void;
  up?: (x: number, y: number) => void;
  key?: (key: string) => void;
  done: () => boolean;
  score: () => number;
  draw: (pen: Pen) => void;
  want: () => Want;
}

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));
/** All right up to `full` away, and worth nothing from `none` */
const near = (off: number, full: number, none: number) => clamp(1 - (off - full) / (none - full));
/** Whatever wasn't got to is worth nothing */
const outOf = (many: number, scores: readonly number[]) => wholeOf([...scores, ...Array<number>(Math.max(0, many - scores.length)).fill(0)]);
const ARROW: Record<string, Way> = { ArrowLeft: 'Left', a: 'Left', ArrowRight: 'Right', d: 'Right', ArrowUp: 'Up', w: 'Up', ArrowDown: 'Down', s: 'Down' };
const isPress = (key: string) => key === ' ' || key === 'Enter';

/** A word over each thing done, that floats up and goes */
const createWords = ({ play }: Kitchen) => {
  let list: { x: number; y: number; grade: number; age: number }[] = [];
  return {
    say: (x: number, y: number, score: number) => {
      const grade = gradeOf(score);
      // In place of one still there
      list = list.filter(w => Math.abs(w.x - x) > 30 || Math.abs(w.y - w.age * 16 - y) > 14);
      list.push({ x: clamp(x, 30, AREA.w - 30), y, grade, age: 0 });
      play((['nope', 'soso', 'nice', 'nice', 'spotOn'] as const)[grade]);
    },
    step: (dt: number) => {
      list.forEach(w => { w.age += dt; });
      list = list.filter(w => w.age < 0.8);
    },
    draw: (pen: Pen) => list.forEach(({ x, y, grade, age }) => {
      if (grade === PERFECT) art.rainbow(pen, SAYS[grade], x, y - age * 16, age);
      else art.word(pen, SAYS[grade], x, y - age * 16, (['red', 'white', 'yellow', 'lime'] as const)[grade]);
    })
  };
};
/** Held down, by the pointer or the space bar. A space bar still down from the step before doesn't count */
const createGrip = ({ held }: Kitchen) => {
  let pointer = false, bar = false, lost = false;
  return {
    down: () => { pointer = true; },
    /** Given up, it is only let go of: the pour can go on where it was */
    up: (x: number, y: number) => {
      pointer = false;
      lost = isGivenUp(x, y);
    },
    key: (key: string) => { if (isPress(key)) bar = held.has(key); },
    on: () => {
      if (bar && !held.has(' ') && !held.has('Enter')) bar = false;
      return pointer || bar;
    },
    isLost: () => lost,
    find: () => { lost = false; }
  };
};
/** A step that is only work: all right if it is done in time, less if it was slow */
const forTime = (part: number, time: number, par: number, limit: number) => (part < 1 ? part * 0.55 : clamp(1 - Math.max(0, time - par) / (limit - par) * 0.6));

type Make = (kitchen: Kitchen, task: Task) => Step;

/** The knife goes along by itself: a press is a cut */
const chop: Make = (kitchen, { of, n = 5 }) => {
  const { play, quick, level, random } = kitchen, words = createWords(kitchen), bits = createBursts();
  const cuts = quick ? Math.min(n, 4) : n, { from, to } = art.CHOPPED, gap = (to - from) / (cuts + 1), pace = quick ? 78 : 62;
  const marks = Array.from({ length: cuts }, (_, i) => from + gap * (i + 1) + (random() - 0.5) * gap * 0.3);
  const got: { score: number; x?: number }[] = [];
  let x = from - 24, fell = 1, slips = 0, after = 0;
  const cut = () => {
    if (got.length === cuts || x < from - 6) return;
    fell = 0;
    const off = Math.abs(x - marks[got.length]);
    if (off > Math.min(15, gap * 0.55)) {
      slips++;
      play('nope');
      return;
    }
    const score = near(off, 2.5 + HELPS[level], 12);
    got.push({ score, x });
    play('chop');
    bits.add(x + 2, 118, art.fleshOf(of), 20);
    words.say(x, 62, score);
  };
  return {
    step: dt => {
      words.step(dt);
      bits.step(dt);
      fell += dt * 7;
      if (got.length === cuts) after += dt;
      else x += pace * dt;
      if (got.length < cuts && x > marks[got.length] + 15) {
        words.say(marks[got.length], 62, 0);
        got.push({ score: 0 });
      }
    },
    down: cut,
    key: key => { if (isPress(key)) cut(); },
    done: () => after > 0.4,
    // One slip is enough for it not to be perfect
    score: () => clamp(outOf(cuts, got.map(g => g.score)) - slips * 0.11),
    draw: pen => {
      art.board(pen);
      art.chopped(pen, of, marks, got.map(g => g.x));
      art.knife(pen, x, 84 + 26 * Math.max(0, 1 - Math.abs(fell - 0.5) * 2), level);
      bits.draw(pen);
      words.draw(pen);
    },
    want: () => (got.length < cuts && x >= marks[got.length] - 0.6 ? { press: [MID.x, MID.y] } : undefined)
  };
};

/** A needle swings: a press in the middle of it is a clean crack */
const crack: Make = (kitchen, { n = 3 }) => {
  const { play, quick, level } = kitchen, words = createWords(kitchen), eggs = quick ? 2 : n, scores: number[] = [];
  const zone = 0.1 + HELPS[level] * 0.03;
  let time = 0, wait = 0;
  const at = () => Math.sin(time * (2.5 + scores.length * 0.35));
  const press = () => {
    if (wait > 0 || scores.length === eggs) return;
    const score = near(Math.abs(at()), zone, 0.75);
    scores.push(score);
    play('crack');
    words.say(MID.x, 46, score);
    wait = 0.55;
  };
  return {
    step: dt => {
      words.step(dt);
      if (wait > 0) wait -= dt;
      else time += dt;
    },
    down: press,
    key: key => { if (isPress(key)) press(); },
    done: () => scores.length === eggs && wait <= 0,
    score: () => outOf(eggs, scores),
    draw: pen => {
      art.bowl(pen, MID.x, 96, 38, level, 'mist');
      // The last one is still on its way down
      const fall = wait > 0 ? Math.min(1, (0.55 - wait) / 0.22) ** 2 : 1;
      scores.forEach((score, i) => {
        const part = i === scores.length - 1 ? fall : 1, to = { x: MID.x - 16 + i * 16, y: 94 + (i % 2) * 7 };
        art.yolk(pen, MID.x + (to.x - MID.x) * part, 66 + (to.y - 66) * part, score < 0.6);
      });
      for (let i = scores.length + 1; i < eggs; i++) art.egg(pen, 22 + i * 15, 128);
      if (wait > 0) art.shells(pen, MID.x, 58 - wait * 6);
      else if (scores.length < eggs) art.egg(pen, MID.x, 56);
      art.gauge(pen, 60, 146, 120, at() / 2 + 0.5, 0.5 - zone / 2, 0.5 + zone / 2);
      words.draw(pen);
    },
    want: () => (wait <= 0 && scores.length < eggs && Math.abs(at()) < zone * 0.7 ? { press: [MID.x, MID.y] } : undefined)
  };
};

const LIMIT = { stir: 14, roll: 13, cover: 14 };
/** Round and round. Too fast and it splashes */
const stir: Make = (kitchen, { of, n = 1 }) => {
  const { play, quick, level } = kitchen, things = quick && n > 1 ? n - 1 : n;
  const turns = (n > 1 ? 1.8 * things : quick ? 3.5 : 6) * (1 - HELPS[level] * 0.13), WHOLE = Math.PI * 2;
  let last: number | undefined, turned = 0, angle = 0, time = 0, recent = 0, splashes = 0, calm = 0, key: Way | undefined, heard = 0;
  const ROUND: Way[] = ['Up', 'Right', 'Down', 'Left'];
  const turn = (by: number) => {
    turned += Math.abs(by);
    angle += by;
    recent += Math.abs(by);
    if (turned - heard > Math.PI) {
      heard = turned;
      play('stir');
    }
  };
  const angleOf = (x: number, y: number) => Math.atan2(y - MID.y, x - MID.x);
  const part = () => clamp(turned / (turns * WHOLE));
  return {
    step: dt => {
      time += dt;
      calm -= dt;
      recent *= Math.exp(-dt * 4);
      // As fast as three turns a second for a while
      if (recent > (WHOLE * 3) / 4 && calm <= 0 && n === 1) {
        splashes++;
        calm = 0.7;
        play('splat');
      }
    },
    down: (x, y) => { last = angleOf(x, y); },
    move: (x, y) => {
      if (last === undefined || Math.hypot(x - MID.x, y - MID.y) < 7) return;
      const now = angleOf(x, y);
      let by = now - last;
      if (by > Math.PI) by -= WHOLE;
      if (by < -Math.PI) by += WHOLE;
      last = now;
      if (Math.abs(by) < 2) turn(by);
    },
    up: () => { last = undefined; },
    key: pressed => {
      const way = ARROW[pressed];
      if (!way || way === key) return;
      const by = key === undefined ? 1 : (ROUND.indexOf(way) - ROUND.indexOf(key) + 4) % 4;
      key = way;
      if (by !== 2) turn((by === 3 ? -1 : 1) * WHOLE / 4);
    },
    done: () => part() >= 1 || time > LIMIT.stir,
    score: () => clamp(forTime(part(), time, LIMIT.stir * 0.5, LIMIT.stir) - splashes * 0.12),
    draw: pen => {
      art.stirred(pen, of, MID.x, MID.y, angle, part(), level, things);
      if (settingOf('stir', of).is === 'hob') steam(pen, MID.x, 78, time, 60);
      if (calm > 0.3) art.splash(pen, MID.x, MID.y, calm);
      art.bar(pen, 60, 150, 120, part());
    },
    // Two turns a second, the way a clock goes
    want: () => {
      const a = (last ?? 0) + 0.21;
      return { drag: [MID.x + Math.cos(a) * 30, MID.y + Math.sin(a) * 30] };
    }
  };
};

/** Held until it is just right, and then let go: a pour, a basket in the oil, a hot press */
const hold: Make = (kitchen, { of, n = 1 }) => {
  const { play, quick, level, random } = kitchen, words = createWords(kitchen), grip = createGrip(kitchen);
  const many = quick ? Math.min(2, n) : n, goals = Array.from({ length: many }, () => (of === 'broth' ? 0.74 : 0.62 + random() * 0.16));
  const right = 0.034 + HELPS[level] * 0.014, full = Array<number>(many).fill(0), scores: number[] = [];
  // How far down each basket or lid is, from 0 to 1
  const dips = Array<number>(many).fill(0);
  let going = false, after = 0, heard = 0, time = 0;
  const settle = () => {
    const i = scores.length, score = near(Math.abs(full[i] - goals[i]), right, 0.24);
    going = false;
    scores.push(score);
    words.say(art.heldAt(of, i, many), 56, score);
  };
  return {
    step: dt => {
      words.step(dt);
      time += dt;
      const i = scores.length;
      dips.forEach((dip, j) => { dips[j] = clamp(dip + (going && j === i ? dt : -dt) * 7); });
      if (i === many) {
        after += dt;
        return;
      }
      if (grip.on()) {
        if (!going) {
          going = true;
          heard = 0;
        }
        if ((heard -= dt) <= 0) {
          play(of === 'batter' || of === 'broth' ? 'pouring' : 'sizzle');
          heard = 0.28;
        }
        full[i] += dt * (quick ? 0.5 : 0.4) * (0.7 + full[i] * 0.6);
        if (full[i] >= 1.05) settle();
      } else if (going) {
        if (grip.isLost()) {
          going = false;
          grip.find();
        } else settle();
      }
    },
    down: grip.down,
    up: grip.up,
    key: grip.key,
    done: () => after > 0.4,
    score: () => outOf(many, scores),
    draw: pen => {
      art.held(pen, of, full, goals, right, scores.length, going, level, dips, time);
      words.draw(pen);
    },
    want: () => (scores.length < many ? { hold: full[scores.length] < goals[scores.length] - 0.004 } : undefined)
  };
};

/** In the pan: each is turned when it is golden, and taken off when the other side is */
const cook: Make = (kitchen, { of, n = 1 }) => {
  const { play, level, quick, random } = kitchen, words = createWords(kitchen), many = quick ? Math.min(2, n) : n, bursts = createBursts();
  const GOLD = { from: 0.6, to: 0.72 + HELPS[level] * 0.045 };
  const things = Array.from({ length: many }, (_, i) => ({ done: -0.06 * i, pace: (quick ? 0.32 : 0.26) * (0.85 + random() * 0.4), side: 0, scores: [] as number[], up: 1, first: 0, /** Dropped in, one after another */ into: -0.35 * i }));
  const spot = (i: number): [number, number] => art.PANNED[many][i];
  let heard = 0, time = 0;
  const flip = (i: number) => {
    const it = things[i];
    // Just turned: a second tap by mistake
    if (it.side > 1 || it.done < 0.12) return;
    const score = it.done < GOLD.from ? near(GOLD.from - it.done, 0.01, 0.3) : it.done <= GOLD.to ? 1 : near(it.done - GOLD.to, 0.01, 0.28);
    it.scores.push(score);
    words.say(spot(i)[0], spot(i)[1] - 18, score);
    play('flip');
    it.first = it.side ? it.first : it.done;
    if (!it.side) it.done = 0;
    it.side++;
    it.up = 0;
  };
  /** The one most in need of it */
  const next = () => things.reduce((best, it, i) => (it.side < 2 && (best < 0 || it.done > things[best].done) ? i : best), -1);
  return {
    step: dt => {
      words.step(dt);
      bursts.step(dt);
      time += dt;
      if ((heard -= dt) <= 0) {
        play('sizzle');
        heard = 0.55;
      }
      things.forEach((it, i) => {
        const [x, y] = spot(i), was = it.into, turning = it.up < 1;
        it.into += dt * 4;
        it.up += dt * 3;
        if ((was < 1 && it.into >= 1) || (turning && it.up >= 1 && it.side < 2)) bursts.add(x, y + 6, 'yellow', 24);
        if (it.side < 2 && it.up >= 1 && it.into >= 1) it.done += dt * it.pace;
      });
      things.forEach((it, i) => { if (it.side < 2 && it.done > 1.25) flip(i); });
    },
    down: (x, y) => {
      const close = things.map((it, i) => ({ i, far: it.side > 1 ? Infinity : Math.hypot(x - spot(i)[0], y - spot(i)[1]) })).sort((a, b) => a.far - b.far)[0];
      if (close.far < 34) flip(close.i);
    },
    key: key => { if (isPress(key) && next() >= 0) flip(next()); },
    done: () => things.every(it => it.side > 1 && it.up > 2.2),
    score: () => outOf(many * 2, things.flatMap(it => it.scores)),
    draw: pen => {
      art.pan(pen, MID.x, MID.y, level);
      things.forEach((it, i) => {
        const [x, y] = spot(i), off = it.side > 1 && it.up > 1;
        // Tossed as it is turned, and off to a plate once both sides are done
        const up = it.into < 1 ? (1 - Math.max(0, it.into) ** 2) * 90 : it.up < 1 ? Math.sin(it.up * Math.PI) * 20 : off ? (it.up - 1) ** 2 * 170 : 0;
        if (it.into < 0 || (off && it.up > 2)) return;
        if (it.into >= 1 && it.up >= 1 && !off) spit(pen, x, y, of === 'steak' ? 40 : of === 'sandwich' ? 32 : 24, of === 'sandwich' ? 28 : 18, time + i);
        art.panned(pen, of, x, y - up, it.side ? (it.up < 0.5 ? it.first : it.first * 0.98) : 0, it.up);
        if (it.side < 2 && it.up >= 1 && it.into >= 1) {
          if (it.done > 0.3 && it.done <= GOLD.to) steam(pen, x, y - 14, time + i, 18, 2, 18);
          art.gauge(pen, x - 16, y + 19, 32, clamp(it.done, 0, 1), GOLD.from, GOLD.to);
          if (it.done > GOLD.to) art.smoke(pen, x, y - 16, it.done * 6);
        }
      });
      bursts.draw(pen);
      words.draw(pen);
    },
    want: () => {
      const i = next();
      return i >= 0 && things[i].done >= GOLD.from + 0.04 ? { press: spot(i) } : undefined;
    }
  };
};

/** One look at the clock, and one chance */
const bake: Make = (kitchen, { of }) => {
  const { play, level, quick, random } = kitchen, words = createWords(kitchen);
  const from = 0.6 + random() * 0.18, wide = 0.06 + HELPS[level] * 0.022;
  let at = 0, score: number | undefined, after = 0, tick = 0, into = 0, time = 0;
  /** Once it is in and the door is shut */
  const take = () => {
    if (score !== undefined || at < 0.08) return;
    score = at < from ? near(from - at, 0.002, 0.2) : at <= from + wide ? 1 : near(at - from - wide, 0.002, 0.16);
    play('ding');
    words.say(MID.x, 60, score);
  };
  return {
    step: dt => {
      words.step(dt);
      time += dt;
      if (score !== undefined) {
        after += dt / (quick ? 0.75 : 1.2);
        return;
      }
      if (into < 1) {
        into += dt / (quick ? 0.6 : 1.1);
        if (into >= 1) play('shut');
        return;
      }
      at += dt * (quick ? 0.3 : 0.22) * (0.75 + at * 0.6);
      if (Math.floor(at * 16) !== tick) {
        tick = Math.floor(at * 16);
        play('tick');
      }
      if (at >= 1) take();
    },
    down: take,
    key: key => { if (isPress(key)) take(); },
    done: () => after > 1,
    score: () => score ?? 0,
    draw: pen => {
      art.oven(pen, of, at, from, wide, score !== undefined ? 1 - after : into, level);
      // Straight out of it
      if (after > 0.35) steam(pen, 82, 100, time, 50, 4, 30);
      else if (at > 0.35 && score === undefined) steam(pen, 82, 32, time, 80, 2, 16);
      words.draw(pen);
    },
    want: () => (score === undefined && at >= from + wide * 0.35 ? { press: [MID.x, MID.y] } : undefined)
  };
};

/** Held to turn the flame up: the needle has to be kept in the green */
const simmer: Make = (kitchen, { of }) => {
  const { play, level, quick } = kitchen, grip = createGrip(kitchen), need = quick ? 3 : 4.5, limit = need + 9;
  const half = 0.1 + HELPS[level] * 0.03, green = { from: 0.6 - half, to: 0.6 + half };
  let heat = 0.12, speed = 0, good = 0, out = 0, time = 0, reached = false, heard = 0;
  return {
    step: dt => {
      time += dt;
      speed += ((grip.on() ? 0.42 : -0.34) - speed) * Math.min(1, dt * 4);
      heat = clamp(heat + speed * dt);
      if ((heat === 0 && speed < 0) || (heat === 1 && speed > 0)) speed = 0;
      const right = heat >= green.from && heat <= green.to;
      reached ||= right;
      if (right) good += dt;
      else if (reached) out += dt;
      if ((heard -= dt) <= 0) {
        play(heat > green.to ? 'sizzle' : 'bubble');
        heard = heat > 0.35 ? 0.3 : 0.6;
      }
    },
    down: grip.down,
    up: grip.up,
    key: grip.key,
    done: () => good >= need || time > limit,
    score: () => clamp(Math.min(1, good / need) - Math.max(0, out - 0.5) * 0.13),
    draw: pen => {
      art.pot(pen, of, MID.x, 92, heat, green.to, time, level, grip.on());
      if (heat > 0.25) steam(pen, MID.x, 52, time, 60, heat > green.to ? 5 : 3, 20);
      art.gauge(pen, 50, 30, 140, heat, green.from, green.to);
      art.bar(pen, 60, 150, 120, good / need);
    },
    want: () => ({ hold: heat + speed * 0.22 < 0.6 })
  };
};

/** The pin goes up and down, and then from side to side */
const roll: Make = (kitchen) => {
  const { play, quick, level } = kitchen, each = Math.max(2, (quick ? 3 : 5) - [0, 1, 1, 2][level]), flour = createBursts();
  let from: { x: number; y: number } | undefined, strokes = 0, way = 0, time = 0, pin = 0;
  const across = () => strokes >= each, part = () => strokes / (each * 2);
  /** One the other way from the last */
  const stroke = (to: number) => {
    if (to === way || part() >= 1) return;
    way = to;
    strokes++;
    // Turned round for the other way: either will do first
    if (strokes === each) way = 0;
    for (const d of [-34, 34]) flour.add(MID.x + (across() ? to * 40 : d), MID.y + (across() ? d : to * 34), 'white', 18);
    play('rollPin');
  };
  return {
    step: dt => {
      time += dt;
      flour.step(dt);
      if (!from) pin += (way * 20 - pin) * Math.min(1, dt * 12);
    },
    down: (x, y) => { from = { x, y }; },
    move: (x, y) => {
      if (!from) return;
      const by = across() ? x - from.x : y - from.y;
      pin = clamp((across() ? x - MID.x : y - MID.y), -46, 46);
      if (Math.abs(by) < 26) {
        // It has turned back: measured from there
        if (Math.sign(by) === way) from = { x, y };
        return;
      }
      stroke(Math.sign(by));
      from = { x, y };
    },
    up: () => { from = undefined; },
    key: key => {
      const to = ARROW[key];
      if (to && (to === 'Left' || to === 'Right') === across()) stroke(to === 'Right' || to === 'Down' ? 1 : -1);
    },
    done: () => part() >= 1 || time > LIMIT.roll,
    score: () => forTime(part(), time, LIMIT.roll * 0.45, LIMIT.roll),
    draw: pen => {
      art.dough(pen, MID.x, MID.y, Math.min(strokes, each) / each, Math.max(0, strokes - each) / each);
      art.pin(pen, MID.x + (across() ? pin : 0), MID.y + (across() ? 0 : pin), across(), level);
      flour.draw(pen);
      if (Math.floor(time * 2.5) % 2 === 0) art.arrows(pen, across() ? 'across' : 'down');
      art.bar(pen, 60, 150, 120, part());
    },
    want: () => ({ swipe: across() ? (way > 0 ? 'Left' : 'Right') : way > 0 ? 'Up' : 'Down' })
  };
};

const CELL = 4;
/** Every bit of it is gone over: sauce on, or peel off */
const cover: Make = (kitchen, { of }) => {
  const { play, quick, level, random } = kitchen, on = art.COVERED[of], brush = 10 + HELPS[level] * 2, enough = quick ? 0.86 : 0.94;
  const cells: { x: number; y: number; on: boolean; mixed: number }[] = [];
  for (let y = -60; y < 60; y += CELL) for (let x = -90; x < 90; x += CELL) if (on.inside(x + CELL / 2, y + CELL / 2)) cells.push({ x: MID.x + x, y: MID.y + y, on: false, mixed: random() });
  let last: { x: number; y: number } | undefined, time = 0, count = 0, heard = 0, rubbed = 0, hand = { x: MID.x, y: MID.y };
  const dab = (x: number, y: number) => {
    const before = count;
    for (const c of cells) if (!c.on && Math.hypot(c.x + CELL / 2 - x, c.y + CELL / 2 - y) < brush) {
      c.on = true;
      count++;
    }
    if (count - heard > 34 || (before === 0 && count)) {
      heard = count;
      play(on.scatter ? 'shake' : on.off ? 'peel' : 'spread');
    }
  };
  /** All the way there, however fast the finger was */
  const go = (x: number, y: number) => {
    const from = last ?? { x, y }, steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / 6));
    for (let i = 1; i <= steps; i++) dab(from.x + ((x - from.x) * i) / steps, from.y + ((y - from.y) * i) / steps);
    last = hand = { x, y };
    rubbed = 0.15;
  };
  const part = () => Math.min(1, count / cells.length / enough);
  return {
    step: dt => {
      time += dt;
      rubbed -= dt;
    },
    down: (x, y) => {
      last = undefined;
      go(x, y);
    },
    move: (x, y) => { if (last) go(x, y); },
    up: () => { last = undefined; },
    key: key => {
      const way = ARROW[key], by = brush * 1.2;
      if (!way) return;
      last = hand;
      go(clamp(hand.x + (way === 'Left' ? -by : way === 'Right' ? by : 0), 40, 200), clamp(hand.y + (way === 'Up' ? -by : way === 'Down' ? by : 0), 40, 150));
      last = undefined;
    },
    done: () => part() >= 1 || time > LIMIT.cover,
    score: () => forTime(part(), time, LIMIT.cover * 0.5, LIMIT.cover),
    draw: pen => {
      on.under(pen, MID.x, MID.y);
      for (const c of cells) if (c.on !== !!on.off) on.dot(pen, c.x, c.y, CELL, c.mixed);
      on.over?.(pen, MID.x, MID.y, part());
      art.spreader(pen, on.tool, hand.x, hand.y + (rubbed > 0 && on.tool === 'shaker' ? Math.sin(time * 50) * 3 : 0), level);
      art.bar(pen, 60, 150, 120, part());
    },
    want: () => {
      const c = cells.filter(c => !c.on).sort((a, b) => Math.hypot(a.x - hand.x, a.y - hand.y) - Math.hypot(b.x - hand.x, b.y - hand.y))[0];
      return c && { drag: [c.x + 2, c.y + 2] };
    }
  };
};

/** One at a time, where each is to go */
const place: Make = (kitchen, { of, n = 6 }) => {
  const { play, quick, level, random } = kitchen, words = createWords(kitchen), many = quick ? Math.min(n, 4) : n, spots = art.spotsFor(of, many, random);
  const lasts = (quick ? 1.7 : 2.2) + HELPS[level] * 0.2, put: ({ x: number; y: number } | undefined)[] = [], scores: number[] = [];
  let left = lasts, after = 0, fell = 1;
  const settle = (score: number, at?: { x: number; y: number }) => {
    const spot = spots[scores.length];
    put.push(at);
    fell = 0;
    scores.push(score);
    words.say(MID.x + spot.x, MID.y + spot.y - 16, score);
    left = lasts;
  };
  const drop = (x: number, y: number) => {
    const spot = spots[scores.length];
    if (!spot) return;
    const off = Math.hypot(x - MID.x - spot.x, y - MID.y - spot.y);
    // Nowhere near: not meant for it
    if (off > 40) return;
    play('plop');
    const pull = off < 9 ? 0.5 : 1;
    settle(near(off, 6 + HELPS[level] * 1.5, 28), { x: spot.x + (x - MID.x - spot.x) * pull, y: spot.y + (y - MID.y - spot.y) * pull });
  };
  return {
    step: dt => {
      words.step(dt);
      fell = Math.min(1, fell + dt * 7);
      if (scores.length === many) after += dt;
      else if ((left -= dt) <= 0) settle(0);
    },
    down: drop,
    key: key => {
      const spot = spots[scores.length];
      // By a key it is a matter of being quick
      if (isPress(key) && spot) drop(MID.x + spot.x + Math.max(0, 1 - left / lasts - 0.45) * 40, MID.y + spot.y);
    },
    done: () => after > 0.45,
    score: () => outOf(many, scores),
    draw: pen => {
      // The last one comes down from the hand
      art.placed(pen, of, MID.x, MID.y, put.map((p, i) => p && (i === put.length - 1 ? { x: p.x, y: p.y - (1 - fell * fell) * 22 } : p)));
      const spot = spots[scores.length];
      if (spot) art.target(pen, of, MID.x + spot.x, MID.y + spot.y, scores.length, left / lasts);
      words.draw(pen);
    },
    want: () => {
      const spot = spots[scores.length];
      return spot && left < lasts - 0.25 ? { press: [MID.x + spot.x, MID.y + spot.y] } : undefined;
    }
  };
};

/** A burger is a lot of these in a row, all of them to be perfect, so there is more room in each than in most (`near`).
 * Each layer swings in from a side, one and then the other, and drops at a press. From the middle, all the waiting was for it to come back (2026-12-31) */
const stack: Make = (kitchen, { of }) => {
  const { play, quick, level } = kitchen, words = createWords(kitchen), puffs = createBursts(), all = art.STACKED[of];
  // The top is always the top
  const layers = quick && all.length > 4 ? [...all.slice(0, 3), all.at(-1)!] : all;
  const FLOOR = 142, put: { x: number; y: number; off: boolean }[] = [], scores: number[] = [];
  const aside = () => (scores.length % 2 ? 0.5 : -0.5) * Math.PI - 0.5;
  let turn = aside(), falling: { x: number; y: number; speed: number } | undefined, after = 0;
  const top = () => FLOOR - layers.slice(0, scores.length).reduce((sum, l, i) => sum + (put[i].off ? 0 : l.h), 0);
  const swing = () => MID.x + Math.sin(turn) * 62;
  const drop = () => {
    if (falling || scores.length === layers.length) return;
    falling = { x: swing(), y: 38, speed: 40 };
  };
  return {
    step: dt => {
      words.step(dt);
      puffs.step(dt);
      if (scores.length === layers.length) {
        after += dt;
        return;
      }
      if (!falling) {
        turn += dt * (2.1 + scores.length * 0.12);
        return;
      }
      falling.speed += 620 * dt;
      falling.y += falling.speed * dt;
      const layer = layers[scores.length], floor = top() - layer.h;
      if (falling.y < floor) return;
      const off = Math.abs(falling.x - MID.x), fell = off > 32, score = near(off, 5.5 + HELPS[level] * 2, 28);
      put.push({ x: falling.x, y: fell ? FLOOR - layer.h : floor, off: fell });
      scores.push(score);
      words.say(falling.x, floor - 10, score);
      for (const d of [-34, 34]) puffs.add(falling.x + d, fell ? FLOOR : floor + layer.h, 'white', 10);
      play(fell ? 'splat' : 'plop');
      falling = undefined;
      turn = aside();
    },
    down: drop,
    key: key => { if (isPress(key)) drop(); },
    done: () => after > 0.5,
    score: () => outOf(layers.length, scores),
    draw: pen => {
      art.standing(pen, of, MID.x, FLOOR);
      put.forEach((p, i) => layers[i].draw(pen, p.x, p.y));
      const layer = layers[scores.length];
      if (layer) {
        // Where it ought to land. Edged, so that it shows on any wall: it was only white, and lost on a white one
        for (let y = 46; y < top() - 4; y += 7) {
          pen.rect(MID.x - 1, y - 1, 3, 5, 'black');
          pen.rect(MID.x, y, 1, 3, 'white');
        }
        layer.draw(pen, falling?.x ?? swing(), falling?.y ?? 38);
      }
      puffs.draw(pen);
      words.draw(pen);
    },
    want: () => (!falling && scores.length < layers.length && Math.abs(swing() - MID.x) < 2.5 ? { press: [MID.x, MID.y] } : undefined)
  };
};

/** The way the arrow says */
const fold: Make = (kitchen, { of, n = 6 }) => {
  const { play, quick, level, random } = kitchen, words = createWords(kitchen), many = quick ? Math.min(4, n) : n, lasts = (quick ? 1.8 : 2.3) + HELPS[level] * 0.25;
  const ALL: Way[] = ['Left', 'Right', 'Up', 'Down'], ways: Way[] = [];
  // Never the same twice running, or it isn't clear that there is a new one
  while (ways.length < many) ways.push(ALL.filter(w => w !== ways.at(-1))[Math.floor(random() * (ways.length ? 3 : 4))]);
  const scores: number[] = [];
  let from: { x: number; y: number } | undefined, left = lasts, after = 0, wrong = 0, shown = 0;
  const settle = (score: number) => {
    scores.push(score);
    words.say(MID.x, 52, score);
    left = lasts;
    wrong = 0;
  };
  const go = (way: Way) => {
    if (scores.length === many) return;
    if (way === ways[scores.length]) {
      settle(clamp(1 - wrong * 0.45));
      play('fold');
    } else {
      wrong++;
      play('nope');
    }
  };
  return {
    step: dt => {
      words.step(dt);
      shown = Math.min(scores.length / many, shown + dt * 1.4);
      if (scores.length === many) after += dt;
      else if ((left -= dt) <= 0) settle(0);
    },
    down: (x, y) => { from = { x, y }; },
    move: (x, y) => {
      if (!from) return;
      const dx = x - from.x, dy = y - from.y;
      if (Math.hypot(dx, dy) < 18) return;
      from = undefined;
      go(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'Left' : 'Right') : dy < 0 ? 'Up' : 'Down');
    },
    up: () => { from = undefined; },
    key: key => { if (ARROW[key]) go(ARROW[key]); },
    done: () => after > 0.45,
    score: () => outOf(many, scores),
    draw: pen => {
      art.folded(pen, of, MID.x, MID.y, shown);
      if (scores.length < many) art.bigArrow(pen, ways[scores.length], MID.x, MID.y, left / lasts);
      words.draw(pen);
    },
    want: () => (scores.length < many && left < lasts - 0.2 ? { swipe: ways[scores.length] } : undefined)
  };
};

/** What was put on a cake, for its picture afterwards: which of `art.TREATS`, and where from its middle */
export interface Treat { is: number; x: number; y: number }
const TREATS_MOST = 30;
/** As many as anyone likes, anywhere on it: there is no wrong way to do this one */
const decorate = (kitchen: Kitchen, { of }: Task): Step & { made: Treat[] } => {
  const { play, quick } = kitchen, least = quick ? 3 : 5, made: Treat[] = [], tray = art.TREATS[of === 'wedding' ? 'wedding' : 'birthday'];
  let picked = 0, over = false, time = 0, hand = { x: MID.x, y: 80 };
  const boxAt = (i: number) => ({ x: 8 + i * 26, y: 137, w: 24, h: 22 });
  const DONE = { x: 170, y: 137, w: 62, h: 22 };
  const put = (x: number, y: number) => {
    if (made.length >= TREATS_MOST || y > 132 || y < 26) return;
    made.push({ is: picked, x: Math.round(x - MID.x), y: Math.round(y - 80) });
    play('plop');
  };
  const press = (x: number, y: number) => {
    if (y >= 134) {
      const i = tray.findIndex((_, i) => x >= boxAt(i).x - 1 && x < boxAt(i).x + 25);
      if (i >= 0) {
        picked = i;
        play('tick');
      } else if (x >= DONE.x - 3) {
        over = made.length >= least;
        play(over ? 'ding' : 'nope');
      }
      return;
    }
    put(x, y);
  };
  return {
    made,
    step: dt => { time += dt; },
    down: press,
    key: key => {
      const way = ARROW[key];
      if (way) hand = { x: clamp(hand.x + (way === 'Left' ? -8 : way === 'Right' ? 8 : 0), 50, 190), y: clamp(hand.y + (way === 'Up' ? -8 : way === 'Down' ? 8 : 0), 34, 126) };
      else if (key === ' ') put(hand.x, hand.y);
      else if (key === 'Enter') press(DONE.x + 9, DONE.y + 5);
      else if (/^[1-6]$/.test(key)) picked = Number(key) - 1;
    },
    // Only Dinner Rush can't wait
    done: () => over || (quick && time > 16),
    score: () => Math.min(1, made.length / least),
    draw: pen => {
      art.finished(pen, of === 'wedding' ? 'wedding' : 'birthday', MID.x, 80, made);
      tray.forEach((treat, i) => {
        const b = boxAt(i);
        pen.box(b.x, b.y, b.w, b.h, picked === i ? 'yellow' : 'mist', picked === i);
        treat(pen, b.x + 12, b.y + 11);
      });
      pen.button(made.length < least ? `${least - made.length} more` : 'Done', DONE.x, DONE.y, DONE.w, DONE.h);
      if (hand.x !== MID.x || hand.y !== 80) for (const r of [6, 2]) pen.frame(hand.x - r, hand.y - r, r * 2, r * 2, 'purple');
    },
    want: () => (made.length < least ? { press: [MID.x - 24 + made.length * 12, 96] } : { press: [DONE.x + 20, DONE.y + 10] })
  };
};

export const STEPS: Record<Does, Make> = { chop, crack, stir, hold, cook, bake, simmer, roll, cover, place, stack, fold, decorate };
/** Said while it is done: with a finger, and otherwise */
export const HOW: Record<Does, [string, string]> = {
  chop: ['Tap when the knife is on a line', 'Click or space when the knife is on a line'],
  crack: ['Tap when it is in the green', 'Click or space when it is in the green'],
  stir: ['Go round and round', 'Hold and go round, or arrows in turn'],
  hold: ['Hold, and let go in the green', 'Hold, and let go in the green'],
  cook: ['Tap each when it is golden', 'Click each when it is golden'],
  bake: ['Tap when the hand is in the green', 'Click or space when the hand is in the green'],
  simmer: ['Hold to heat it: stay in the green', 'Hold to heat it: stay in the green'],
  roll: ['Roll the way the arrows go', 'Drag the way the arrows go, or arrow keys'],
  cover: ['Rub it all over', 'Drag all over it, or arrow keys'],
  place: ['Tap where each one goes', 'Click where each one goes'],
  stack: ['Tap to drop it in the middle', 'Click or space to drop it in the middle'],
  fold: ['Swipe the way it points', 'Arrow keys, or drag the way it points'],
  decorate: ['Pick one, and tap the cake', 'Pick one, and click the cake']
};
