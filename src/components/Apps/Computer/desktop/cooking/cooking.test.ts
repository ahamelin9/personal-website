import { describe, expect, it } from 'vitest';
import { CASTS } from '../cast';
import { textWidth } from '../font';
import type { Pen } from '../pen';
import { createDisk, GONE } from '../program';
import { keepBest, packDisk, unpackDisk } from '../save';
import { dayOf } from '../words/rules';
import { drawBook, FACTS, PAGES, PAPER, TABS } from './book';
import { createCooking } from './cooking';
import { buy, canCook, dailyOf, DISHES, FINEST, GUESTS, hasPaint, hasStyle, keepDish, LAST, levelOf, moneyOf, percentOf, starsFor, starsOf, stillToWin, TOOLS, STYLES, TROPHY_PAYS, WARES, type Task } from './menu';
import { DAILY, guestsIn, isClosed, newShift, paidFor, SEATS, serve, stepShift } from './rush';
import { drawSetting, settingOf, steam } from './setting';
import { HOW, STEPS, type Step } from './steps';

const dice = (n: number) => {
  let s = n * 7919;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
/** Draws nothing, but minds what it is asked to */
const minding = () => {
  const fine = (...n: number[]) => { if (!n.every(Number.isFinite)) throw new Error(`drawn at ${n.join(', ')}`); };
  const pen: Pen = { rect: (x, y, w, h) => fine(x, y, w, h), frame: (x, y, w, h) => fine(x, y, w, h), box: (x, y, w, h) => fine(x, y, w, h), text: (_t, x, y) => fine(x, y), middle: (_t, x, y) => fine(x, y), button: (_l, x, y) => fine(x, y), sprite: (_r, x, y) => fine(x, y), picture: () => {}, within: (x, y, w, h, draw) => { fine(x, y, w, h); draw(pen); } };
  return pen;
};
const SWIPE = { Left: [-30, 0], Right: [30, 0], Up: [0, -30], Down: [0, 30] } as const;
/** Does what a perfect cook would, moment by moment */
const createHands = () => {
  let down = false, frames = 0;
  return (it: { down?: (x: number, y: number) => void; move?: (x: number, y: number) => void; up?: (x: number, y: number) => void }, want: ReturnType<Step['want']>) => {
    frames++;
    if (!want) {
      if (down) it.up?.(120, 95);
      down = false;
      return;
    }
    if ('press' in want) {
      it.down?.(...want.press);
      it.up?.(...want.press);
    } else if ('hold' in want) {
      if (want.hold !== down) (want.hold ? it.down : it.up)?.(120, 95);
      down = want.hold;
    } else if ('drag' in want) {
      (down ? it.move : it.down)?.(...want.drag);
      down = true;
    } else if (frames % 8 === 0) {
      const [x, y] = SWIPE[want.swipe];
      it.down?.(120, 95);
      it.move?.(120 + x, 95 + y);
      it.up?.(120 + x, 95 + y);
    }
  };
};
const kitchen = (n = 1, more: { level?: number; quick?: boolean; held?: Set<string> } = {}) => ({ play: () => {}, held: new Set<string>(), level: 0, quick: false, random: dice(n), ...more });
const play = (step: Step, each: () => void, most = 60) => {
  let time = 0;
  for (; !step.done() && time < most; time += 1 / 60) {
    step.step(1 / 60);
    each();
  }
  return time;
};
const TASKS = [...new Map(DISHES.flatMap(d => (d.tasks as readonly Task[]).map(t => [`${t.does} ${t.of}`, t] as const)))];

describe('each step', () => {
  it.each(TASKS)('%s can be done perfectly, however good the tool and however quick it has to be, and drawn all the way', (_name, task) => {
    const pen = minding();
    for (const quick of [false, true]) for (let level = 0; level <= FINEST; level++) {
      const step = STEPS[task.does](kitchen(level + 2, { level, quick }), task), hands = createHands();
      let n = 0;
      const time = play(step, () => {
        hands(step, step.want());
        if (n++ % 20 === 0) step.draw(pen);
      });
      expect(step.done()).toBe(true);
      expect(time).toBeLessThan(quick ? 14 : 22);
      expect(starsFor(step.score())).toBe(3);
    }
  });
  it.each(TASKS.filter(([, t]) => t.does !== 'decorate'))('%s is over by itself if nothing is done, with no stars', (_name, task) => {
    // Bread, basket or batter is waited for, as nothing goes wrong until it is held; so is a pile, until something is dropped, and an egg
    const waits = ['hold', 'stack', 'crack'].includes(task.does), step = STEPS[task.does](kitchen(), task);
    play(step, () => {}, 40);
    expect(step.done()).toBe(!waits);
    expect(starsFor(step.score())).toBeLessThan(task.does === 'cook' ? 2 : 1);
  });
  it('says how for every one, with a finger and without', () => {
    expect(Object.keys(HOW).sort()).toEqual(Object.keys(STEPS).sort());
  });
  it('goes by keys alone too', () => {
    const held = new Set<string>(), press = (step: Step, key: string) => { held.add(key); step.key?.(key); held.delete(key); };
    const ARROWS = { Left: 'ArrowLeft', Right: 'ArrowRight', Up: 'ArrowUp', Down: 'ArrowDown' } as const;
    for (const [name, task] of TASKS) {
      if (task.does === 'decorate') continue;
      const step = STEPS[task.does](kitchen(3, { held }), task);
      let n = 0, x = 0, y = 0;
      play(step, () => {
        const want = step.want();
        n++;
        if (!want || (task.does !== 'cover' && task.does !== 'stir' && 'swipe' in want && n % 8)) return;
        if ('press' in want) press(step, ' ');
        else if ('swipe' in want) press(step, ARROWS[want.swipe]);
        else if ('hold' in want) {
          if (want.hold && !held.has(' ')) { held.add(' '); step.key?.(' '); }
          if (!want.hold) held.delete(' ');
        } else if (task.does === 'stir') {
          if (n % 8 === 0) press(step, ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'][(n / 8) % 4]);
        } else if (n % 3 === 0) {
          // To and fro, a row at a time
          const across = 16;
          if (x < across) { x++; press(step, y % 2 ? 'ArrowLeft' : 'ArrowRight'); }
          else { x = 0; y++; press(step, y > 9 ? 'ArrowUp' : 'ArrowDown'); }
        }
      });
      expect(`${name} ${step.done()}`).toBe(`${name} true`);
      if (task.does !== 'cover') expect(`${name} ${starsFor(step.score())}`).toBe(`${name} 3`);
      held.clear();
    }
  });
  it('goes on pouring after a press is given up, and does not mark it', () => {
    const step = STEPS.hold(kitchen(), { does: 'hold', of: 'broth', says: '', n: 1 });
    step.down?.(120, 95);
    for (let i = 0; i < 20; i++) step.step(1 / 60);
    step.up?.(GONE, GONE);
    for (let i = 0; i < 60; i++) step.step(1 / 60);
    expect(step.done()).toBe(false);
    const hands = createHands();
    play(step, () => hands(step, step.want()));
    expect(starsFor(step.score())).toBe(3);
  });
});

describe('where it is done', () => {
  it('has a place in every kitchen for every step, whatever its colours', () => {
    const pen = minding();
    for (const { id: style } of STYLES) for (const { tasks } of DISHES) for (const { does, of } of tasks) for (const time of [0, 7.3]) {
      drawSetting(pen, settingOf(does, of), { style, wall: 'mist', counter: 'brown' }, { time, level: 2, room: does !== 'place' });
      steam(pen, 120, 60, time);
    }
  });
  it('puts what is fried over a flame, and nothing else', () => {
    const hot = DISHES.flatMap(d => d.tasks as readonly Task[]).filter(t => settingOf(t.does, t.of).is === 'hob');
    expect(new Set(hot.map(t => t.does))).toEqual(new Set(['cook', 'stir', 'hold']));
    expect(settingOf('stir', 'batter').is).toBe('top');
  });
  it('starts the clock of the oven only once its door is shut, and a tap before that is no mistake', () => {
    const step = STEPS.bake({ play: () => {}, held: new Set(), level: 0, quick: false, random: () => 0.5 }, { does: 'bake', of: 'pizza', says: '' });
    for (let i = 0; i < 60; i++) {
      step.down!(120, 95);
      step.step(1 / 60);
    }
    expect(step.want()).toBeUndefined();
    let seconds = 0;
    while (!step.want() && seconds < 20) {
      step.step(1 / 60);
      seconds += 1 / 60;
    }
    expect(seconds).toBeGreaterThan(1.5);
    step.down!(120, 95);
    expect(step.score()).toBe(1);
  });
});

describe('marks, trophies and money', () => {
  it('is 100 only with three stars for every step', () => {
    expect(percentOf([1, 0.95, 0.9])).toBe(100);
    expect(percentOf([1, 1, 0.89])).toBeLessThan(100);
    expect(percentOf([0, 0])).toBe(0);
    expect(percentOf([])).toBe(0);
  });
  it('shows all three stars for a whole dish only when it is perfect', () => {
    expect([undefined, 0, 39, 40, 74, 75, 99, 100].map(p => starsOf(p))).toEqual([0, 0, 0, 1, 1, 2, 2, 3]);
  });
  it('gives a trophy, and something for it, once for each dish', () => {
    const { cooking } = createDisk();
    expect(keepDish(cooking, 'pizza', 80)).toBe(false);
    expect(keepDish(cooking, 'pizza', 100)).toBe(true);
    expect(keepDish(cooking, 'pizza', 100)).toBe(false);
    expect(keepDish(cooking, 'pizza', 50)).toBe(false);
    expect(cooking.marks.pizza).toBe(100);
    expect(moneyOf(cooking)).toBe(TROPHY_PAYS);
  });
  it('has the last dish only for every other trophy, and never for money', () => {
    const { cooking } = createDisk();
    cooking.earned = 99999;
    for (const { id } of WARES) buy(cooking, id);
    expect(canCook(cooking, LAST)).toBe(false);
    expect(DISHES.at(-1)!.id).toBe(LAST);
    DISHES.slice(0, -1).forEach(d => keepDish(cooking, d.id, 100));
    expect(stillToWin(cooking)).toBe(0);
    expect(canCook(cooking, LAST)).toBe(true);
  });
  it('sells each thing once, for what it costs, and only with the money', () => {
    const { cooking } = createDisk();
    expect(buy(cooking, 'dish-fries')).toBe(false);
    cooking.earned = 95;
    expect(buy(cooking, 'dish-fries')).toBe(true);
    expect(buy(cooking, 'dish-fries')).toBe(false);
    expect(buy(cooking, 'knife-1')).toBe(true);
    expect(buy(cooking, 'nothing')).toBe(false);
    expect([moneyOf(cooking), levelOf(cooking, 'knife'), levelOf(cooking, 'pan')]).toEqual([5, 1, 0]);
    expect(new Set(WARES.map(w => w.id)).size).toBe(WARES.length);
  });
  it('has every character of the other games as a customer, who likes a dish of their own', () => {
    expect(GUESTS.length).toBe(Object.values(CASTS).flat().length);
    expect(new Set(GUESTS.map(g => g.likes)).size).toBe(DISHES.length);
  });
});

describe('Dinner Rush', () => {
  const { cooking } = createDisk();
  const run = (is: number, serving: number | undefined, seed = 1) => {
    const shift = newShift(is), random = dice(seed);
    let time = 0, wait = 0, most = 0;
    for (; !isClosed(shift) && time < 900; time += 0.1) {
      stepShift(shift, cooking, 0.1, random);
      most = Math.max(most, guestsIn(shift).length);
      const seat = shift.seats.findIndex(Boolean);
      if (serving !== undefined && seat >= 0 && (wait += 0.1) > 20) {
        serve(shift, seat, serving);
        wait = 0;
      }
    }
    return { shift, time, most };
  };
  it('closes when its time is up, with nobody left waiting', () => {
    expect(run(0, 90).time).toBeCloseTo(180, 0);
    expect(run(1, 90).time).toBeCloseTo(420, 0);
  });
  it('fills the counter, but no more, and nobody waits for ever', () => {
    const { shift, most } = run(0, undefined);
    expect(most).toBe(SEATS);
    expect(shift.gone).toBeGreaterThan(3);
    expect(shift.money).toBe(0);
  });
  it('only asks for what can be made, and everyone there is somebody else', () => {
    for (let seed = 1; seed < 20; seed++) {
      const shift = newShift(0), random = dice(seed);
      for (let i = 0; i < 300; i++) {
        stepShift(shift, cooking, 0.1, random);
        const here = guestsIn(shift);
        expect(new Set(here.map(g => g.who)).size).toBe(here.length);
        expect(here.every(g => canCook(cooking, g.dish))).toBe(true);
      }
    }
  });
  it('keeps whoever is being cooked for, however long it takes', () => {
    const shift = newShift(0), random = dice(4);
    while (!guestsIn(shift).length) stepShift(shift, cooking, 0.1, random);
    const seat = shift.seats.findIndex(Boolean);
    for (let i = 0; i < 2500; i++) stepShift(shift, cooking, 0.1, random, seat);
    expect(shift.left).toBeLessThan(0);
    expect(shift.seats[seat]).toBeDefined();
    expect(serve(shift, seat, 100)!.pay).toBeGreaterThan(0);
    expect(isClosed(shift)).toBe(true);
  });
  it('pays more for better, for quicker, for perfect and for what they like most', () => {
    const guest = { who: 0, dish: 'pie', waits: 40, most: 60, here: 0 } as const, tip = (g: Partial<typeof guest> | { waits: number } | { dish: 'spaghetti' }, percent: number) => paidFor({ ...guest, ...g }, percent);
    const all = (p: { pay: number; tip: number }) => p.pay + p.tip;
    expect(all(tip({}, 90))).toBeGreaterThan(all(tip({}, 60)));
    expect(all(tip({ waits: 55 }, 90))).toBeGreaterThan(all(tip({ waits: 5 }, 90)));
    expect(tip({}, 100).tip).toBeGreaterThan(tip({}, 99).tip * 1.8);
    expect(tip({}, 20).tip).toBe(0);
    const liked = GUESTS.findIndex(g => g.likes === 'pie');
    expect(paidFor({ ...guest, who: liked }, 90).tip).toBeGreaterThan(tip({}, 90).tip);
  });
});

describe('the game', () => {
  const open = (change?: (kept: ReturnType<typeof createDisk>['cooking']) => void, seed = 3) => {
    const disk = createDisk(), heard: string[] = [];
    change?.(disk.cooking);
    const game = createCooking({ disk, held: new Set(), play: name => heard.push(name), finger: true, pick: () => {} }, dice(seed));
    const tap = (x: number, y: number) => {
      game.pointer!('down', x, y, false);
      game.pointer!('up', x, y, false);
    };
    const wait = (seconds: number) => { for (let i = 0; i < seconds * 60; i++) game.step!(1 / 60); };
    const pen = minding();
    /** Until it is somewhere else, or for so long */
    const cook = () => {
      const hands = createHands(), at = (kind: 'down' | 'move' | 'up') => (x: number, y: number) => game.pointer!(kind, x, y + 14, false);
      for (let i = 0; i < 12000 && game.now().scene === 'cook'; i++) {
        game.step!(1 / 60);
        hands({ down: at('down'), move: at('move'), up: at('up') }, game.now().want);
        if (i % 30 === 0) game.draw(pen);
      }
    };
    return { disk, heard, game, tap, wait, cook, pen };
  };
  it('makes a pizza, for a trophy', () => {
    const { disk, heard, game, tap, wait, cook, pen } = open();
    tap(40, 146);
    expect(game.now().scene).toBe('menu');
    // The first in the contents, and then its page
    tap(26, 34);
    tap(175, 165);
    cook();
    expect([game.now().scene, game.now().percent]).toEqual(['made', 100]);
    wait(1.5);
    game.draw(pen);
    expect(heard).toContain('perfect');
    expect(disk.cooking).toMatchObject({ trophies: ['pizza'], marks: { pizza: 100 }, earned: TROPHY_PAYS });
    tap(170, 165);
    expect(game.now().scene).toBe('cook');
  });
  it('only turns to a dish at a tap, and buys it at a press of its own', () => {
    const { disk, tap, game } = open(kept => { kept.earned = 40; });
    tap(40, 146);
    tap(15, 8);
    tap(170, 35);
    expect(disk.cooking.bought).toEqual([]);
    tap(175, 165);
    expect(disk.cooking.bought).toEqual(['dish-fries']);
    // The last can't be bought
    tap(15, 8);
    tap(215, 135);
    tap(175, 165);
    expect([game.now().scene, disk.cooking.bought.length]).toEqual(['menu', 1]);
  });
  it('runs a short shift to its end, and keeps what was made', () => {
    const { disk, game, tap, wait, cook, pen } = open();
    tap(120, 146);
    tap(60, 90);
    for (let i = 0; i < 2000 && game.now().scene !== 'closed'; i++) {
      const seat = game.now().shift!.seats.findIndex(g => g && g.here > 0.5);
      if (seat >= 0) tap(41 + seat * 79, 60);
      game.draw(pen);
      cook();
      wait(0.2);
    }
    const { shift } = game.now();
    expect(game.now().scene).toBe('closed');
    expect(shift!.served).toBeGreaterThan(5);
    expect(disk.cooking.best).toEqual([shift!.money, 0]);
    expect(disk.cooking.earned).toBe(shift!.money + disk.cooking.trophies.length * TROPHY_PAYS);
    game.draw(pen);
  });
  it('can stop a dish and close early, by a tap or by Backspace', () => {
    const { game, tap, wait } = open();
    tap(120, 146);
    tap(60, 90);
    wait(2);
    tap(120, 60);
    expect(game.now().scene).toBe('cook');
    tap(225, 7);
    expect(game.now().scene).toBe('counter');
    expect(guestsIn(game.now().shift!).length).toBeGreaterThan(0);
    tap(120, 165);
    expect(game.now().scene).toBe('closed');
    for (let i = 0; i < 3; i++) game.key!('Backspace');
    expect(game.now().scene).toBe('title');
  });
  it('can be played by keys from start to finish', () => {
    const { game } = open();
    game.key!('Enter');
    expect(game.now().scene).toBe('menu');
    // Pizza's page, and the one before it in the book
    game.key!('Enter');
    game.key!('ArrowRight');
    game.key!('ArrowLeft');
    game.key!('Enter');
    expect(game.now()).toMatchObject({ scene: 'cook', dish: 'pizza' });
    game.key!('Backspace');
    expect(game.now().scene).toBe('menu');
    // Up from the first chapter is the contents: along from pancakes to the burger, which nobody has to learn
    for (let i = 0; i < 3; i++) game.key!('ArrowUp');
    game.key!('ArrowRight');
    game.key!('Enter');
    game.key!('Enter');
    expect(game.now()).toMatchObject({ scene: 'cook', dish: 'burger' });
  });
  it('upgrades a tool, changes kitchen and paints it, and only counts as going on while something moves', () => {
    const { disk, game, tap, wait, pen } = open(kept => { kept.earned = 1000; });
    expect(game.playing!()).toBe(false);
    tap(200, 146);
    tap(30, 60);
    tap(175, 165);
    tap(175, 165);
    expect(levelOf(disk.cooking, 'knife')).toBe(FINEST);
    tap(90, 8);
    tap(120, 60);
    tap(175, 165);
    tap(150, 8);
    tap(210, 45);
    tap(220, 68);
    expect(disk.cooking.look.counter).toBe('brown');
    tap(175, 165);
    expect(disk.cooking.look).toEqual({ style: 'cottage', wall: 'mist', counter: 'sky' });
    game.draw(pen);
    wait(1);
    expect(game.step!(1 / 60)).toBe('rest');
  });
  it('draws every screen in every kitchen', () => {
    for (const style of ['flat', 'cottage', 'diner', 'seaside', 'rooftop', 'palace']) {
      const { game, tap, wait, pen } = open(kept => { kept.look.style = style; kept.earned = 500; });
      wait(0.5);
      game.draw(pen);
      for (const x of [30, 90, 150]) {
        tap(200, 146);
        tap(x, 8);
        game.draw(pen);
        tap(25, 165);
      }
    }
  });
});

describe('the dish of the day', () => {
  const some = ['dish-ramen', 'dish-pie'];
  const daysOf = (bought: string[], from = 20000) => {
    const { cooking } = createDisk();
    cooking.bought = bought;
    return Array.from({ length: 400 }, (_, i) => dailyOf(cooking, from + i));
  };
  it('is always one they can make, never two days running, and each has its turn', () => {
    for (const bought of [[], some, WARES.map(w => w.id)]) {
      const days = daysOf(bought), can = DISHES.map(d => d.id).filter(id => canCook({ ...createDisk().cooking, bought }, id));
      expect(new Set(days)).toEqual(new Set(can));
      expect(days.every((id, i) => id !== days[i - 1])).toBe(true);
    }
  });
  it('mostly stays as it was when a dish is learned', () => {
    const before = daysOf(some), after = daysOf([...some, 'dish-steak']);
    expect(before.filter((id, i) => id === after[i]).length).toBeGreaterThan(250);
  });
  it('is asked for more than any other, by one at a time, and pays double without the tip', () => {
    const { cooking } = createDisk();
    cooking.bought = WARES.map(w => w.id);
    const shift = newShift(1, 'pie'), random = dice(5), asked: string[] = [];
    let seen: unknown[] = [];
    while (shift.left > 0) {
      stepShift(shift, cooking, 0.1, random);
      const here = guestsIn(shift);
      for (const g of here) if (!seen.includes(g)) asked.push(g.dish);
      seen = here;
      // Two may still both like it, but it is not what the day is for
      if (here.length === 3) serve(shift, 0, 90);
    }
    expect(asked.filter(id => id === 'pie').length / asked.length).toBeGreaterThan(0.15);
    const guest = { who: 0, dish: 'pie', waits: 40, most: 60, here: 0 } as const, usual = paidFor(guest, 100), today = paidFor(guest, 100, 'pie');
    expect(today).toEqual({ pay: usual.pay * DAILY.times, tip: usual.tip });
    expect(paidFor(guest, 100, 'ramen')).toEqual(usual);
  });
  it('is on the board, which opens the book at it, and stays the same for a shift that goes past midnight', () => {
    let day = new Date(2027, 4, 1, 23, 59);
    const disk = createDisk(), pen = minding(), game = createCooking({ disk, held: new Set(), play: () => {}, finger: true, pick: () => {} }, dice(2), () => day);
    const tap = (x: number, y: number) => { for (const kind of ['down', 'up'] as const) game.pointer!(kind, x, y, false); };
    const today = dailyOf(disk.cooking, dayOf(day));
    game.draw(pen);
    tap(200, 50);
    expect(game.now().scene).toBe('menu');
    game.draw(pen);
    tap(143, 166);
    expect(game.now()).toMatchObject({ scene: 'cook', dish: today });
    // To its page, the contents, and the title
    for (let i = 0; i < 3; i++) game.key!('Backspace');
    tap(120, 146);
    game.draw(pen);
    tap(60, 90);
    day = new Date(2027, 4, 2, 0, 1);
    game.step!(1);
    expect(game.now().shift!.daily).toBe(today);
    // Served, it has its star, for the day they opened
    const hands = createHands(), at = (kind: 'down' | 'move' | 'up') => (x: number, y: number) => game.pointer!(kind, x, y + 14, false);
    for (let i = 0; i < 20000 && !disk.daily.cooking && game.now().scene !== 'closed'; i++) {
      const seat = game.now().shift!.seats.findIndex(g => g && g.here > 0.5);
      if (game.now().scene === 'counter' && seat >= 0) tap(41 + seat * 79, 60);
      game.step!(1 / 60);
      if (game.now().scene === 'cook') hands({ down: at('down'), move: at('move'), up: at('up') }, game.now().want);
    }
    expect(disk.daily.cooking).toEqual({ day: dayOf(new Date(2027, 4, 1)) });
  });
});

describe('the book', () => {
  it('has a page for every dish, once, and something to say about each', () => {
    expect([...PAGES].sort()).toEqual(DISHES.map(d => d.id).sort());
    for (const { id } of DISHES) expect(FACTS[id].length).toBeGreaterThan(20);
    expect(PAGES.at(-1)).toBe(LAST);
    // Every tab has room for its name, and the money has room beside them
    for (const { name, w } of TABS) expect(textWidth(name, true), name).toBeLessThanOrEqual(w - 4);
    expect(TABS.at(-1)!.x + TABS.at(-1)!.w).toBeLessThan(236 - textWidth('$9999', true));
  });
  it('keeps all of it on the paper, however it stands', () => {
    const { cooking } = createDisk();
    const over: string[] = [];
    let id = '';
    const fits = (text: string, x: number, y: number, wide: number, left: number) => { if (x < left || x + wide > (left > 100 ? PAPER.right : 117) || y + 8 > PAPER.foot) over.push(`${id}: ${text}`); };
    const pen: Pen = { ...minding(), text: (t, x, y, _i, bold) => fits(t, x, y, textWidth(t, bold), x > 118 ? PAPER.x : 4), middle: (t, x, y, _i, bold) => fits(t, x - textWidth(t, bold) / 2, y, textWidth(t, bold), 4) };
    for (const rich of [false, true]) {
      if (rich) Object.assign(cooking, { bought: WARES.map(w => w.id), trophies: [...PAGES], marks: Object.fromEntries(PAGES.map(p => [p, 100])) });
      for (id of PAGES) drawBook(pen, cooking, id as (typeof PAGES)[number], id as (typeof PAGES)[number], rich ? undefined : 'Win the others first');
    }
    expect(over).toEqual([]);
  });
  it('turns by a swipe, and a page on its way over can be drawn', () => {
    const disk = createDisk(), heard: string[] = [], pen = minding(), game = createCooking({ disk, held: new Set(), play: name => heard.push(name), finger: true, pick: () => {} });
    game.key!('Enter');
    // Pancakes, the first in the book
    game.pointer!('down', 73, 34, false);
    game.pointer!('up', 73, 34, false);
    heard.length = 0;
    const swipe = (from: number, to: number) => {
      game.pointer!('down', from, 80, false);
      game.pointer!('move', to, 82, false);
      game.pointer!('up', to, 82, false);
      for (let i = 0; i < 30; i++) {
        game.step!(1 / 60);
        game.draw(pen);
      }
    };
    // There is nothing before the first
    swipe(80, 160);
    expect(heard).toEqual([]);
    swipe(160, 80);
    swipe(80, 160);
    expect(heard).toEqual(['page', 'page']);
    // One that begins on an arrow turns one page, not two
    swipe(232, 150);
    expect(heard).toHaveLength(3);
    swipe(8, 90);
    expect(heard).toHaveLength(4);
  });
  it('is opened at its contents, and turned by the arrows on its edges', () => {
    const disk = createDisk(), heard: string[] = [], game = createCooking({ disk, held: new Set(), play: name => heard.push(name), finger: true, pick: () => {} });
    const tap = (x: number, y: number) => { for (const kind of ['down', 'up'] as const) game.pointer!(kind, x, y, false); };
    const cooks = () => {
      tap(175, 165);
      const { scene, dish } = game.now();
      tap(225, 7);
      return scene === 'cook' && dish;
    };
    tap(40, 146);
    // Nothing is marked to be cooked in the contents
    expect(cooks()).toBe(false);
    tap(73, 34);
    // No page before the first
    tap(8, 86);
    expect(cooks()).toBe('pancakes');
    for (let i = 0; i < 2; i++) tap(232, 86);
    expect(cooks()).toBe('burger');
    for (let i = 0; i < 2; i++) tap(8, 86);
    expect(cooks()).toBe('pancakes');
    // Back is to the contents, and then out
    tap(28, 165);
    expect(game.now().scene).toBe('menu');
    expect(cooks()).toBe(false);
    tap(28, 165);
    expect(game.now().scene).toBe('title');
  });
});

describe('what is kept', () => {
  it('comes back as it was, and nothing that was never bought', () => {
    const disk = createDisk();
    Object.assign(disk.cooking, { earned: 700, bought: ['dish-tacos', 'style-diner', 'paint-pink', 'knife-1'], trophies: ['pizza'], marks: { pizza: 100, tacos: 71 }, best: [120, 300], look: { style: 'diner', wall: 'pink', counter: 'mist' } });
    const again = unpackDisk(packDisk(disk)).cooking;
    expect(again).toMatchObject({ earned: 700, trophies: ['pizza'], marks: { pizza: 100, tacos: 71 }, best: [120, 300], look: { style: 'diner', wall: 'pink', counter: 'mist' } });
    expect([...again.bought].sort()).toEqual(['dish-tacos', 'knife-1', 'paint-pink', 'style-diner']);
    const odd = unpackDisk(JSON.stringify({ cooking: { earned: 'lots', bought: ['dish-tacos', 'a yacht'], trophies: 'all', marks: { pizza: 900, soup: 3 }, best: [null], look: { style: 'palace', wall: 'red', counter: 4 } } })).cooking;
    expect(odd).toEqual({ earned: 0, bought: ['dish-tacos'], trophies: [], marks: { pizza: 100 }, best: [0, 0], look: { style: 'flat', wall: 'mist', counter: 'brown' } });
    expect(hasStyle(odd, 'palace') || hasPaint(odd, 'red')).toBe(false);
  });
  it('puts two tabs together', () => {
    const one = createDisk(), two = createDisk();
    Object.assign(one.cooking, { earned: 100, bought: ['dish-fries'], trophies: ['pizza'], marks: { pizza: 100, burger: 60 }, best: [90, 0] });
    Object.assign(two.cooking, { earned: 150, bought: ['pan-1'], trophies: ['burger'], marks: { burger: 100 }, best: [40, 200] });
    keepBest(one, two);
    expect(one.cooking).toMatchObject({ earned: 150, bought: ['dish-fries', 'pan-1'], trophies: ['pizza', 'burger'], marks: { pizza: 100, burger: 100 }, best: [90, 200] });
  });
  it('has something to help with every step', () => {
    const helped = TOOLS.flatMap(t => [...t.helps]);
    expect([...helped].sort()).toEqual(Object.keys(STEPS).sort());
  });
});
