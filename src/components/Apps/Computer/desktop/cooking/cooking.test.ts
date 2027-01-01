import { describe, expect, it } from 'vitest';
import { CASTS } from '../cast';
import { textWidth } from '../font';
import type { Pen } from '../pen';
import { createDisk, GONE } from '../program';
import { keepBest, packDisk, unpackDisk } from '../save';
import { dayOf } from '../words/rules';
import { CELLS, CONTENTS, drawBook, FACTS, PAGES, PAPER, TABS } from './book';
import { createCooking } from './cooking';
import { buy, canAfford, canCook, dailyOf, DISHES, EXTRAS, FINEST, gradeOf, GUESTS, hasPaint, hasStyle, HELPS, keepDish, LAST, levelOf, moneyOf, nextOf, percentOf, PERFECT, starsFor, starsOf, stillToWin, TOOLS, STYLES, TROPHY_PAYS, WARES, wholeOf, type DishId, type Task } from './menu';
import { isFavored, PERKS, todayPays } from './perks';
import { guestsIn, isClosed, newShift, paidFor, SEATS, serve, stepShift, WORTH } from './rush';
import { drawSetting, settingOf, steam } from './setting';
import { cellsOf, drawShelf, offerOf, TABS as SHELVES, viewOf } from './shop';
import type { Step } from './hands';
import { HOW, STEPS } from './steps';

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
/** Finds a dish in the contents, however far down, and taps it */
const tapDish = (game: ReturnType<typeof createCooking>, id: DishId) => {
  const cell = CELLS.find(c => c.id === `dish-${id}`)!, down = Math.min(cell.y, CONTENTS.all - CONTENTS.h);
  game.scroll!(-999);
  game.scroll!(down);
  for (const kind of ['down', 'up'] as const) game.pointer!(kind, cell.x + 20, CONTENTS.y + cell.y - down + 12, false);
};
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
      expect(gradeOf(step.score())).toBe(PERFECT);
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
        } else if (task.does === 'trace' || task.does === 'toss') {
          if (want.way && n % 3 === 0) press(step, ARROWS[want.way]);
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
      if (task.does !== 'cover') expect(`${name} ${gradeOf(step.score())}`).toBe(`${name} ${PERFECT}`);
      held.clear();
    }
  // Every step of every dish at once: seconds, with all the other tests going
  }, 20000);
  it('is not enough to go straight through a zigzag, to tap away without the beat, or to leave the wok where it is', () => {
    const trace = STEPS.trace(kitchen(), { does: 'trace', of: 'mustard', says: '', n: 2 });
    for (const dy of [-27, 27]) {
      trace.down!(62, 95 + dy);
      for (let x = 62; x <= 182; x += 3) { trace.move!(x, 95 + dy); trace.step(1 / 60); }
      trace.up!(182, 95 + dy);
    }
    expect(gradeOf(trace.score())).toBeLessThan(PERFECT);
    const beat = STEPS.beat(kitchen(), { does: 'beat', of: 'dough', says: '' });
    let n = 0;
    play(beat, () => { if (n++ % 9 === 0) beat.down!(120, 95); });
    expect(starsFor(beat.score())).toBeLessThan(2);
  });
  it('lets go of a line and takes hold of it again, and does not mind the way from one to the next', () => {
    const trace = STEPS.trace(kitchen(), { does: 'trace', of: 'crescent', says: '', n: 3 });
    let n = 0;
    play(trace, () => {
      const want = trace.want();
      if (!want || !('drag' in want)) return;
      // Now and then the finger comes up; between the lines it never does
      if (n++ % 25 === 0) trace.up!(0, 0);
      (n % 25 === 1 ? trace.down : trace.move)!(...want.drag);
    });
    expect(gradeOf(trace.score())).toBe(PERFECT);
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
    expect(gradeOf(step.score())).toBe(PERFECT);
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

describe('stacking', () => {
  it('brings each layer in from a side, so pressing over and over is no way to win', () => {
    const task = DISHES.find(d => d.id === 'burger')!.tasks[2], hasty = STEPS.stack(kitchen(), task), careful = STEPS.stack(kitchen(), task), hands = createHands();
    play(hasty, () => hasty.down?.(120, 95));
    expect(starsFor(hasty.score())).toBe(0);
    // And soon over: nobody waits for one to come all the way back
    expect(play(careful, () => hands(careful, careful.want()))).toBeLessThan(10);
    expect(gradeOf(careful.score())).toBe(PERFECT);
  });
});

describe('marks, trophies and money', () => {
  it('is perfect only when every part of it was, and three stars for less', () => {
    expect(gradeOf(wholeOf([1, 0.9, 0.95]))).toBe(PERFECT);
    // By the average it would be
    const almost = wholeOf([1, 1, 1, 1, 0.89]);
    expect([gradeOf(almost), starsFor(almost)]).toEqual([PERFECT - 1, 3]);
    expect(percentOf([1, 1, 1, 1, 1, 1, almost])).toBe(99);
    expect(starsFor(wholeOf([1, 0, 0]))).toBe(1);
  });
  it('is not perfect with a layer dropped to one side, or a slip of the knife', () => {
    const make = (task: Task) => STEPS[task.does]({ play: () => {}, held: new Set(), level: 0, quick: false, random: dice(4) }, task);
    for (const [task, miss] of [[{ does: 'stack', of: 'burger', says: '' }, 13], [{ does: 'chop', of: 'tomato', says: '' }, undefined]] as [Task, number | undefined][]) for (const spoil of [false, true]) {
      const step = make(task);
      let presses = 0, wait = 0;
      for (let t = 0; t < 60 && !step.done(); t += 1 / 120) {
        step.step(1 / 120);
        const press = (step.want() as { press?: [number, number] } | undefined)?.press;
        wait -= 1 / 120;
        // The knife: once more where there is nothing to cut
        if (spoil && !miss && presses === 1 && !press && wait <= 0) {
          presses++;
          step.down?.(...[120, 95] as const);
        }
        if (!press || wait > 0) continue;
        // A layer: one of them a little late
        if (spoil && miss && presses === 2) for (let d = 0; d < miss; d++) step.step(1 / 120);
        step.down?.(...press);
        presses++;
        wait = 0.1;
      }
      expect([task.does, spoil, gradeOf(step.score()) === PERFECT]).toEqual([task.does, spoil, !spoil]);
      expect(starsFor(step.score())).toBe(3);
    }
  });
  it('is 100 only with every step perfect', () => {
    expect(percentOf([1, 0.95, 0.9])).toBe(100);
    expect(percentOf([1, 1, 0.89])).toBeLessThan(100);
    expect(percentOf([0, 0])).toBe(0);
    expect(percentOf([])).toBe(0);
  });
  it('shows three stars for a whole dish that went well, and keeps the trophy for a perfect one', () => {
    expect([undefined, 0, 29, 30, 59, 60, 84, 85, 100].map(p => starsOf(p))).toEqual([0, 0, 0, 1, 1, 2, 2, 3, 3]);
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
  it('has every character of the other games as a customer, and every dish is somebody\'s favorite', () => {
    expect(GUESTS.length).toBe(Object.values(CASTS).flat().length);
    expect(new Set(GUESTS.flatMap(g => g.likes)).size).toBe(DISHES.length);
  });
  it('sells each tool a step at a time, each step a bigger help than the last', () => {
    const { cooking } = createDisk();
    cooking.earned = 9999;
    for (const { id } of TOOLS) {
      expect(canAfford({ ...cooking, bought: [], earned: 100 }, id)).toBe(true);
      for (let level = 1; level <= FINEST; level++) {
        expect(nextOf(cooking, id)!.id).toBe(`${id}-${level}`);
        buy(cooking, `${id}-${level}`);
        expect(levelOf(cooking, id)).toBe(level);
        expect(HELPS[level]).toBeGreaterThan(HELPS[level - 1]);
      }
      expect(nextOf(cooking, id)).toBeUndefined();
      expect(canAfford(cooking, id)).toBe(false);
    }
  });
  it('asks for thirty trophies before the wedding cake', () => {
    expect(DISHES.length).toBe(31);
    expect(stillToWin(createDisk().cooking)).toBe(30);
  });
  it('leaves the wedding cake to whoever has made it, though there are new dishes since', () => {
    const { cooking } = createDisk();
    DISHES.slice(0, 20).forEach(d => keepDish(cooking, d.id, 100));
    expect(canCook(cooking, LAST)).toBe(false);
    keepDish(cooking, LAST, 60);
    expect(canCook(cooking, LAST)).toBe(true);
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
    const liked = GUESTS.findIndex(g => g.likes.includes('pie'));
    expect(paidFor({ ...guest, who: liked }, 90).tip).toBeGreaterThan(tip({}, 90).tip);
  });
  it('goes by the kitchen it is in, and each has something of its own', () => {
    const plain = createDisk().cooking, at = (style: string) => ({ ...plain, bought: WARES.map(w => w.id).filter(id => !id.startsWith('extra-')), look: { ...plain.look, style } });
    const paid = (style: string, dish: DishId, percent = 90, daily?: DishId) => paidFor({ who: 0, dish, waits: 40, most: 60, here: 0 }, percent, daily, at(style));
    expect(new Set(STYLES.map(s => PERKS[s.id].says)).size).toBe(STYLES.length);
    for (const { id } of STYLES) for (const dish of PAGES) {
      const { dishes, pays = 1 } = PERKS[id], usual = paid('flat', dish);
      expect(isFavored(at(id), dish)).toBe(!!dishes?.includes(dish));
      expect(Math.abs(paid(id, dish).pay - usual.pay * (dishes?.includes(dish) ? pays : 1))).toBeLessThanOrEqual(1);
      expect(paid(id, dish).tip).toBe(usual.tip + (PERKS[id].tip ?? 0) + (PERKS[id].quick ?? 0));
    }
    // Nothing for what is hardly eaten
    expect(paid('mountain', 'pie', 20).tip).toBe(0);
    expect(paid('space', 'pie', 100, 'pie').pay).toBe(4 * paid('space', 'pie', 100).pay);
    expect(paid('palace', 'pizza', 100, 'pizza').pay).toBe(2 * paid('palace', 'pizza', 100).pay);
    const slow = (style: string) => paidFor({ who: 0, dish: 'pie', waits: 20, most: 60, here: 0 }, 90, undefined, at(style)).tip;
    expect(slow('truck')).toBe(slow('flat'));
    // And how long they wait
    const waits = (style: string) => {
      const shift = newShift(0, undefined, at(style)), random = dice(6);
      while (!guestsIn(shift).length) stepShift(shift, at(style), 0.1, random);
      return guestsIn(shift)[0].most;
    };
    expect(waits('seaside')).toBeCloseTo(waits('flat') * PERKS.seaside.waits!);
  });
  it('is a little better for each thing on the counter', () => {
    const plain = createDisk().cooking, having = (id: (typeof EXTRAS)[number]['id']) => ({ ...plain, bought: [`extra-${id}`] });
    const guest = { who: GUESTS.findIndex(g => g.likes.includes('pie')), dish: 'pie', waits: 40, most: 60, here: 0 } as const, tip = (id: Parameters<typeof having>[0], percent = 90) => paidFor(guest, percent, undefined, having(id)).tip;
    const usual = paidFor(guest, 90, undefined, plain).tip;
    expect(tip('jar')).toBeGreaterThan(usual * 1.3);
    expect(tip('photos')).toBeGreaterThan(usual * 1.3);
    expect(tip('cat')).toBe(usual);
    expect(tip('cat', 100)).toBe(paidFor(guest, 100, undefined, plain).tip + WORTH.cat);
    expect(newShift(0, undefined, having('clock')).left).toBe(newShift(0).left + WORTH.clock);
    const firstOf = (kept: typeof plain, seed: number) => {
      const shift = newShift(0, 'pizza', kept), random = dice(seed);
      while (!guestsIn(shift).length) stepShift(shift, kept, 0.1, random);
      return guestsIn(shift)[0];
    };
    expect(firstOf(having('radio'), 4).most).toBeGreaterThan(firstOf(plain, 4).most * 1.2);
    const asked = (kept: typeof plain) => Array.from({ length: 200 }, (_, n) => firstOf(kept, n + 1)).filter(g => g.dish === 'pizza').length;
    expect(asked(having('board'))).toBeGreaterThan(asked(plain) + 10);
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
    // Down the contents, to its page
    tapDish(game, 'pizza');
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
    tapDish(game, 'fries');
    expect(disk.cooking.bought).toEqual([]);
    tap(175, 165);
    expect(disk.cooking.bought).toEqual(['dish-fries']);
    // The last can't be bought
    tap(15, 8);
    tapDish(game, LAST);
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
    // The first page, and the one after it in the book
    game.key!('Enter');
    game.key!('ArrowRight');
    game.key!('ArrowLeft');
    game.key!('Enter');
    expect(game.now()).toMatchObject({ scene: 'cook', dish: 'pancakes' });
    game.key!('Backspace');
    expect(game.now().scene).toBe('menu');
    // Up from the first chapter is the contents: down from the pancakes to the burger, and on past what fits, to the pizza
    for (const [downs, dish] of [[2, 'burger'], [2, 'pizza']] as const) {
      game.key!('Backspace');
      while (game.now().scene === 'title') game.key!('Enter');
      for (let i = 0; i < downs; i++) game.key!('ArrowDown');
      game.key!('Enter');
      game.key!('Enter');
      expect(game.now()).toMatchObject({ scene: 'cook', dish });
      game.key!('Backspace');
    }
  });
  it('upgrades a tool, changes kitchen and paints it, and only counts as going on while something moves', () => {
    const { disk, game, tap, wait, pen } = open(kept => { kept.earned = 3000; });
    expect(game.playing!()).toBe(false);
    tap(200, 146);
    tap(60, 8);
    tap(30, 60);
    for (let i = 0; i < FINEST; i++) tap(175, 165);
    expect(levelOf(disk.cooking, 'knife')).toBe(FINEST);
    tap(100, 8);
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
    for (const { id } of STYLES) {
      const { game, tap, wait, pen } = open(kept => { kept.look.style = id; kept.earned = 500; kept.bought = EXTRAS.map(e => `extra-${e.id}`); });
      wait(0.5);
      game.draw(pen);
      tap(120, 146);
      tap(60, 90);
      wait(5);
      game.draw(pen);
      for (let i = 0; i < 2; i++) game.key!('Backspace');
      for (const x of SHELVES.map(s => s.x + 9)) {
        tap(200, 146);
        tap(x, 8);
        game.draw(pen);
        tap(25, 165);
      }
    }
  });
  it('sells recipes in the shop as well, and an extra to put on the counter', () => {
    const { disk, game, tap } = open(kept => { kept.earned = 400; });
    tap(200, 146);
    // The cheapest is marked to begin with
    tap(175, 165);
    expect(disk.cooking.bought).toEqual(['dish-fries']);
    expect(canCook(disk.cooking, 'fries')).toBe(true);
    // And then it leads to its page, to be cooked
    tap(175, 165);
    tap(175, 165);
    expect(game.now()).toMatchObject({ scene: 'cook', dish: 'fries' });
    for (let i = 0; i < 3; i++) game.key!('Backspace');
    tap(200, 146);
    tap(185, 8);
    tap(120, 60);
    tap(175, 165);
    expect(disk.cooking.bought).toEqual(['dish-fries', 'extra-radio']);
    // Once is enough
    tap(175, 165);
    expect(moneyOf(disk.cooking)).toBe(400 - WARES.filter(w => disk.cooking.bought.includes(w.id)).reduce((sum, w) => sum + w.price, 0));
    game.key!('Backspace');
    expect(game.now().scene).toBe('title');
  });
  it('scrolls a long list by a finger, the wheel or its bar, without opening what is under it', () => {
    const { game, tap } = open(), cook = () => {
      game.key!('Enter');
      const { scene, dish } = game.now();
      return scene === 'cook' && dish;
    };
    const drag = (x: number, from: number, to: number) => {
      game.pointer!('down', x, from, false);
      for (let i = 1; i <= 6; i++) game.pointer!('move', x, from + ((to - from) * i) / 6, false);
      game.pointer!('up', x, to, false);
    };
    const pizza = CELLS.find(c => c.id === 'dish-pizza')!, where = CONTENTS.y + pizza.y + 12;
    // Nothing to scroll on the title
    expect(game.scroll!(10)).toBe(false);
    for (const scroll of [() => drag(26, 120, 60), () => { expect(game.scroll!(60)).toBe(true); }]) {
      tap(40, 146);
      game.scroll!(-999);
      scroll();
      expect(game.now().scene).toBe('menu');
      tap(26, where - 60);
      expect(cook()).toBe('pizza');
      for (let i = 0; i < 3; i++) game.key!('Backspace');
      expect(game.now().scene).toBe('title');
    }
    // By its bar, to the foot, where the birthday cake is
    tap(40, 146);
    drag(CONTENTS.bar + 1, CONTENTS.y + 4, CONTENTS.y + CONTENTS.h);
    tap(26, CONTENTS.y + CONTENTS.h - 10);
    expect(cook()).toBe(false);
    expect(game.now().scene).toBe('menu');
  });
  it('has room in the shop for all it says', () => {
    const { cooking } = createDisk(), over: string[] = [], pen: Pen = { ...minding(), middle: (t, x, _y, _i, bold) => { if (x > 236 || textWidth(t, bold) > 77) over.push(t); } };
    for (let level = 0; level <= FINEST; level++) {
      SHELVES.forEach((_, tab) => cellsOf({ tab, at: 0, of: 'wall' }).forEach((cell, at) => {
        const { says } = offerOf(cooking, { tab, at, of: 'counter' });
        if (textWidth(says) > 230) over.push(says);
        expect(cell.x + cell.w).toBeLessThanOrEqual(viewOf({ tab, at, of: 'wall' }).bar + 4);
        drawShelf(pen, cooking, { tab, at, of: 'wall' });
      }));
      for (const { id } of TOOLS) cooking.bought.push(`${id}-${level + 1}`);
    }
    expect(over).toEqual([]);
    for (const { name, w } of SHELVES) expect(textWidth(name, true), name).toBeLessThanOrEqual(w - 4);
    expect(SHELVES.at(-1)!.x + SHELVES.at(-1)!.w).toBeLessThan(236 - textWidth('$9999', true));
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
    const asked: string[] = [];
    // A few days of it: one alone is some sixty orders, and says little
    for (const seed of [5, 6, 7, 8, 9]) {
      const shift = newShift(1, 'pie'), random = dice(seed);
      let seen: unknown[] = [];
      while (shift.left > 0) {
        stepShift(shift, cooking, 0.1, random);
        const here = guestsIn(shift);
        for (const g of here) if (!seen.includes(g)) asked.push(g.dish);
        seen = here;
        // Two may still both like it, but it is not what the day is for
        if (here.length === 3) serve(shift, 0, 90);
      }
    }
    expect(asked.filter(id => id === 'pie').length / asked.length).toBeGreaterThan(0.15);
    const guest = { who: 0, dish: 'pie', waits: 40, most: 60, here: 0 } as const, usual = paidFor(guest, 100), today = paidFor(guest, 100, 'pie');
    expect(today).toEqual({ pay: usual.pay * todayPays(), tip: usual.tip });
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
    tapDish(game, 'pancakes');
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
    tapDish(game, 'pancakes');
    // No page before the first
    tap(8, 86);
    expect(cooks()).toBe('pancakes');
    const burger = PAGES.indexOf('burger');
    for (let i = 0; i < burger; i++) tap(232, 86);
    expect(cooks()).toBe('burger');
    for (let i = 0; i < burger; i++) tap(8, 86);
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
    Object.assign(disk.cooking, { earned: 700, bought: ['dish-tacos', 'style-diner', 'paint-pink', 'knife-1', 'knife-2', 'knife-3', 'extra-cat'], trophies: ['pizza'], marks: { pizza: 100, tacos: 71 }, best: [120, 300], look: { style: 'diner', wall: 'pink', counter: 'mist' } });
    const again = unpackDisk(packDisk(disk)).cooking;
    expect(again).toMatchObject({ earned: 700, trophies: ['pizza'], marks: { pizza: 100, tacos: 71 }, best: [120, 300], look: { style: 'diner', wall: 'pink', counter: 'mist' } });
    expect([...again.bought].sort()).toEqual(['dish-tacos', 'extra-cat', 'knife-1', 'knife-2', 'knife-3', 'paint-pink', 'style-diner']);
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
