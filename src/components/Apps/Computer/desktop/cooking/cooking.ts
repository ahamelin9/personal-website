// Cooking Alex (Alex, 2026-12-31): thirty-one dishes, each made by hand in a few
// steps and marked out of a hundred. Cook is for practice and for trophies;
// Dinner Rush, against the clock, is for the money that buys recipes, better
// tools and a nicer kitchen. menu.ts has what there is and what it costs,
// steps.ts what a hand does, rush.ts the customers, shop.ts the shop, and
// art.ts, food.ts and kitchen.ts how it all looks. Pure but for the pen.
import { textWidth } from '../font';
import type { Ink, Pen } from '../pen';
import { isGivenUp, type Host, type Program } from '../program';
import type { VOICES } from '../voices';
import { dayOf } from '../words/rules';
import * as art from './art';
import { ARROWS, CELLS, chapterOf, CHAPTERS, CONTENTS, drawArrows, drawBook, drawContents, drawTabs, HEART, PAGES, SMALL, TABS as CHAPTER_TABS } from './book';
import { drawExtras } from './extras';
import { drawDish, FOOD, TROPHY } from './food';
import { AREA, type Step, type Want } from './hands';
import { drawCook, drawCounter, drawWall, WALL } from './kitchen';
import { buy, canAfford, canCook, dailyOf, dishOf, DISHES, FINEST, gradeOf, GUESTS, keepDish, LAST, levelOf, moneyOf, paintOf, percentOf, PERFECT, SAYS, starsFor, styleOf, toolFor, TROPHY_PAYS, type DishId } from './menu';
import { isFavored, perkOf, todayPays } from './perks';
import { FRESH, guestsIn, isClosed, newShift, serve, SHIFTS, stepShift, type Paid, type Shift } from './rush';
import { createScroll, type View } from './scroll';
import { drawSetting, moved, settingOf, steam, twinkle } from './setting';
import { cellsOf, drawKitchen, drawShelf, firstOf, offerOf, TABS, viewOf, type Shelf } from './shop';
import { HOW, STEPS, type Treat } from './steps';

const W = 240, BAR = 14, H = BAR + AREA.h;
type Scene = 'title' | 'menu' | 'shifts' | 'shop' | 'cook' | 'made' | 'counter' | 'closed';
interface Button { id: string; x: number; y: number; w: number; h: number; label?: string; face?: Ink; /** It can't be done now, but says why */ off?: boolean; /** Drawn by its scene */ own?: boolean }
interface Cooking { dish: DishId; at: number; step: Step; scores: number[]; phase: 'ready' | 'go' | 'judged'; time: number; treats?: readonly Treat[]; /** In Dinner Rush, for whom */ seat?: number }
/** On their way out, and why */
interface Leaving { who: number; seat: number; age: number; paid?: Paid; percent?: number; /** It was what they like most */ loved?: boolean }

const READY = { slow: 1.1, quick: 0.6 }, JUDGED = { slow: 0.9, quick: 0.5 }, COUNTED = 1, LEAVES = 1.7;
const SEAT = (i: number) => ({ x: 2 + i * 79, middle: 41 + i * 79 });
const clockOf = (seconds: number) => `${Math.floor(Math.ceil(Math.max(0, seconds)) / 60)}:${String(Math.ceil(Math.max(0, seconds)) % 60).padStart(2, '0')}`;
const voiceOf = (who: number) => GUESTS[who].is.name.toLowerCase() as keyof typeof VOICES;
/** How long a page of the book takes to go over */
const TURNS = 0.32;
/** The chalkboard with the dish of the day, which hangs from the awning */
const BOARD = { x: 172, y: 33, w: 62, h: 44 };
/** Nobody wants these hot */
const COLD: readonly DishId[] = ['sundae', 'donuts', 'cupcakes', 'sushi', 'musubi', 'birthday', 'wedding'];

export const createCooking = ({ disk, held, play, finger }: Host, random: () => number = Math.random, now = () => new Date()): Program & { /** For the tests and computer-bots.mjs */ now: () => { scene: Scene; want: Want; phase?: string; percent?: number; dish?: DishId; shift?: Shift } } => {
  const kept = disk.cooking;
  let scene: Scene = 'title', time = 0, idle = 0, pressed: string | undefined, over = false, focus: string | undefined;
  // The book, which is opened at its contents: what it is open at, whether that is its contents, and the page it is being turned from
  let marked: DishId = PAGES[0], contents = true, turning: { from: DishId; age: number } | undefined, from: { x: number; y: number } | undefined;
  let cooking: Cooking | undefined, percent = 0, trophy = false, shift: Shift | undefined, leaving: Leaving[] = [], record = false, short = 0;
  const shelf: Shelf = { tab: 0, at: 0, of: 'wall' };
  /** How far down each long list is, and a finger on the one that is showing: where it began, whether it is scrolling, or on the bar */
  const lists = { menu: createScroll(), shop: createScroll() };
  let drag: { y: number; from: number; on: 'list' | 'moving' | 'bar' } | undefined;
  const listed = () => (scene === 'menu' && contents ? { list: lists.menu, view: CONTENTS, cells: CELLS } : scene === 'shop' ? { list: lists.shop, view: viewOf(shelf), cells: cellsOf(shelf) } : undefined);

  const daily = () => dailyOf(kept, dayOf(now()));
  let openedOn = 0;

  const go = (to: Scene) => {
    scene = to;
    time = 0;
    pressed = focus = undefined;
    short = 0;
  };
  /** Into sight, wherever it is in the list */
  const showMarked = () => {
    const it = listed(), cell = it?.cells.find(c => c.id === (scene === 'menu' ? `dish-${marked}` : `cell-${shelf.at}`));
    if (it && cell) it.list.show(it.view, cell);
  };
  const turnTo = (id: DishId | undefined) => {
    if (!id || (id === marked && !contents)) return;
    if (!contents) turning = { from: marked, age: 0 };
    contents = false;
    marked = id;
    short = 0;
    focus = undefined;
    play('page');
  };
  /** 0 is the contents, and then each chapter */
  const chapter = (at: number) => {
    if (at) {
      turnTo(CHAPTERS[at - 1].dishes[0]);
      return;
    }
    if (contents) return;
    contents = true;
    turning = undefined;
    showMarked();
    play('page');
  };
  // ---- Cooking
  const begin = (dish: DishId, at: number): Step => {
    const task = dishOf(dish).tasks[at];
    return STEPS[task.does]({ play, held, level: levelOf(kept, toolFor(task.does)), quick: !!shift, random }, task);
  };
  const cook = (dish: DishId, seat?: number) => {
    cooking = { dish, at: 0, step: begin(dish, 0), scores: [], phase: 'ready', time: 0, seat };
    go('cook');
  };
  const served = () => {
    if (!cooking) return;
    percent = percentOf(cooking.scores);
    trophy = keepDish(kept, cooking.dish, percent);
    if (!shift) {
      go('made');
      return;
    }
    const seat = cooking.seat!, { who, dish } = shift.seats[seat]!, paid = serve(shift, seat, percent, kept);
    kept.earned += (paid?.pay ?? 0) + (paid?.tip ?? 0);
    // For its star in Games
    if (dish === shift.daily) disk.daily.cooking = { day: openedOn };
    leaving.push({ who, seat, age: 0, paid, percent, loved: GUESTS[who].likes.includes(dish) });
    play(percent === 100 ? 'perfect' : 'cash');
    cooking = undefined;
    go('counter');
  };
  const moveOn = () => {
    if (!cooking) return;
    const { dish, step } = cooking;
    if ('made' in step) cooking.treats = (step as Step & { made: readonly Treat[] }).made;
    if (++cooking.at < dishOf(dish).tasks.length) {
      cooking.step = begin(dish, cooking.at);
      cooking.phase = 'ready';
      cooking.time = 0;
    } else served();
  };
  const stepCooking = (dt: number) => {
    const it = cooking!, pace = shift ? 'quick' : 'slow';
    it.time += dt;
    // Longer to read it, the first time
    if (it.phase === 'ready' && it.time > READY[kept.marks[it.dish] === undefined ? 'slow' : pace]) {
      it.phase = 'go';
      it.time = 0;
    } else if (it.phase === 'go') {
      it.step.step(dt);
      if (it.step.done()) {
        const score = it.step.score();
        it.scores.push(score);
        it.phase = 'judged';
        it.time = 0;
        play((['nope', 'soso', 'nice', 'nice', 'row'] as const)[gradeOf(score)]);
      }
    } else if (it.phase === 'judged' && it.time > JUDGED[pace]) moveOn();
  };

  // ---- Dinner Rush
  const open = (is: number) => {
    openedOn = dayOf(now());
    shift = newShift(is, daily(), kept);
    leaving = [];
    cooking = undefined;
    play('goCooking');
    go('counter');
  };
  const close = () => {
    if (!shift) return;
    record = shift.money > kept.best[shift.is];
    kept.best[shift.is] = Math.max(kept.best[shift.is], shift.money);
    play(record ? 'best' : 'over');
    go('closed');
  };
  const stepRush = (dt: number) => {
    const before = shift!.seats.map(g => g?.who);
    for (const told of stepShift(shift!, kept, dt, random, scene === 'cook' ? cooking?.seat : undefined)) {
      if (told === 'came') play(voiceOf(shift!.seats.find((g, i) => g && g.who !== before[i])!.who));
      else play(told === 'left' ? 'huff' : 'bell');
    }
    before.forEach((who, seat) => { if (who !== undefined && !shift!.seats[seat]) leaving.push({ who, seat, age: 0 }); });
    for (const l of leaving) l.age += dt;
    leaving = leaving.filter(l => l.age < LEAVES);
    if (scene === 'counter' && isClosed(shift!) && !leaving.length) close();
  };

  // ---- What can be pressed
  const foot = (label: string, face: Ink = 'yellow', off = false): Button[] => [{ id: 'back', x: 3, y: 156, w: 50, h: 18, label: 'Back' }, { id: 'do', x: 114, y: 156, w: 123, h: 18, label, face, off }];
  /** `whole`: as if nothing had to be scrolled, for the keys to find their way about */
  const cells = (whole: boolean): Button[] => {
    const { list, view, cells: all } = listed()!;
    return all.flatMap(c => {
      const at = whole ? { y: view.y + c.y, h: c.h } : list.seen(view, c);
      return at ? [{ ...c, ...at, own: true }] : [];
    });
  };
  /** What is under a list is under all of it */
  const under = (whole: boolean, view: View, those: Button[]) => (whole ? those.map(b => (!/^(dish|cell)-/.test(b.id) && b.y > view.y + view.h - 4 ? { ...b, y: b.y + Math.max(0, view.all - view.h) } : b)) : those);
  const buttons = (whole = false): Button[] => {
    const money = moneyOf(kept);
    switch (scene) {
      case 'title': return [...[['menu', 'Cook'], ['shifts', 'Dinner Rush'], ['shop', 'Shop']].map(([id, label], i) => ({ id, label, x: 5 + i * 77, y: 136, w: 76, h: 20, face: (['white', 'yellow', 'white'] as const)[i] })), { id: 'daily', ...BOARD, own: true }];
      case 'menu': {
        const { id, price } = dishOf(marked), can = canCook(kept, id), at = PAGES.indexOf(id);
        const tabs = CHAPTER_TABS.map(({ x, w }, i) => ({ id: `chapter-${i}`, x, y: 0, w, h: 16, own: true }));
        if (contents) return under(whole, CONTENTS, [...tabs, ...cells(whole), foot('')[0]]);
        return [...tabs, ...ARROWS.filter(a => (a.id === 'before' ? at > 0 : at < PAGES.length - 1)).map(a => ({ ...a, own: true })),
          ...foot(can ? 'Cook it' : id === LAST ? 'Not yet' : `Learn it for $${price}`, 'yellow', !can && (id === LAST || price > money))];
      }
      case 'shifts': return [...SHIFTS.map((s, i) => ({ id: `shift-${i}`, x: 20 + i * 104, y: 48, w: 96, h: 62, own: true })), { id: 'back', x: 95, y: 139, w: 50, h: 18, label: 'Back' }];
      case 'shop': {
        const offer = offerOf(kept, shelf);
        return under(whole, viewOf(shelf), [...TABS.map(({ name: label, x, w }, i) => ({ id: `tab-${i}`, x, y: 1, w, h: 17, label, own: true })),
          ...cells(whole),
          ...(TABS[shelf.tab].name === 'Paint' ? (['wall', 'counter'] as const).map((of, i) => ({ id: of, x: 140 + i * 48, y: 36, w: 47, h: 18, label: of === 'wall' ? 'Walls' : 'Counter', face: (shelf.of === of ? 'yellow' : 'mist') as Ink })) : []),
          ...foot(offer.id ? `Buy for $${offer.price}` : offer.on || offer.page ? offer.done! : 'Use it', 'yellow', offer.id ? offer.price! > money : offer.on)]);
      }
      case 'cook': return [{ id: 'stop', x: W - 33, y: 1, w: 32, h: 12, label: 'Stop' }];
      case 'made': return time < COUNTED ? [] : [{ id: 'menu', x: 20, y: 156, w: 92, h: 18, label: 'Menu' }, { id: 'again', x: 128, y: 156, w: 92, h: 18, label: 'Again', face: 'yellow' }];
      case 'counter': return [...shift!.seats.flatMap((g, i) => (g ? [{ id: `seat-${i}`, x: SEAT(i).x, y: 22, w: 78, h: 118, own: true }] : [])), { id: 'close', x: 80, y: 158, w: 80, h: 15, label: 'Close early' }];
      case 'closed': return [{ id: 'title', x: 14, y: 150, w: 66, h: 20, label: 'Done' }, { id: 'shop', x: 87, y: 150, w: 66, h: 20, label: 'Shop' }, { id: 'again', x: 160, y: 150, w: 66, h: 20, label: 'Again', face: 'yellow' }];
    }
  };
  /** The one thing to do first, for the Enter key */
  const FIRST: Partial<Record<Scene, string>> = { title: 'menu', menu: 'do', shifts: 'shift-0', shop: 'do', made: 'again', closed: 'again' };
  const back = () => {
    play('tick');
    if (scene === 'cook') stop();
    else if (scene === 'counter') close();
    // From a page to the contents, and from there out
    else if (scene === 'menu' && !contents) chapter(0);
    else go(scene === 'made' ? 'menu' : 'title');
  };
  const stop = () => {
    cooking = undefined;
    go(shift ? 'counter' : 'menu');
  };
  const paid = (id: string) => {
    if (buy(kept, id)) play('buy');
    else {
      play('nope');
      short = 2;
    }
  };
  const openShelf = (tab: number) => {
    shelf.tab = tab;
    shelf.at = firstOf(kept, shelf);
    lists.shop.to(viewOf(shelf), 0);
    showMarked();
  };
  const openPage = (id: DishId) => {
    [marked, contents, turning, shift] = [id, false, undefined, undefined];
    play('page');
    go('menu');
  };
  const act = (id: string) => {
    const [kind, which] = id.split('-');
    if (id === 'back') back();
    else if (id === 'daily') {
      // To its page in the book
      openPage(daily());
    }
    else if (id === 'stop') stop();
    else if (id === 'close') close();
    else if (kind === 'dish') {
      turnTo(which as DishId);
    } else if (kind === 'chapter') chapter(Number(which));
    else if (id === 'before' || id === 'after') turnTo(PAGES[PAGES.indexOf(marked) + (id === 'after' ? 1 : -1)]);
    else if (kind === 'shift') open(Number(which));
    else if (kind === 'seat') {
      const guest = shift?.seats[Number(which)];
      if (guest) {
        play('open');
        cook(guest.dish, Number(which));
      }
    } else if (kind === 'tab') {
      openShelf(Number(which));
      play('tick');
    } else if (kind === 'cell') {
      shelf.at = Number(which);
      play('tick');
    } else if (id === 'wall' || id === 'counter') {
      shelf.of = id;
      play('tick');
    } else if (id === 'do' && scene === 'menu') {
      if (canCook(kept, marked)) {
        play('open');
        cook(marked);
      } else paid(`dish-${marked}`);
    } else if (id === 'do') {
      const offer = offerOf(kept, shelf);
      if (offer.page) openPage(offer.page);
      else if (offer.id) {
        paid(offer.id);
        // What was just bought is wanted at once
        if (!short) offerOf(kept, shelf).use?.();
      } else if (!offer.on) {
        offer.use?.();
        play('spotOn');
      }
    } else if (id === 'again') {
      if (scene === 'closed') open(shift!.is);
      else cook(cooking!.dish);
    } else {
      play('tick');
      if (id !== 'cook') shift = undefined;
      if (id === 'menu' && scene === 'title') [contents, turning] = [true, undefined];
      go(id as Scene);
      // At whatever tab it was left
      if (id === 'shop') openShelf(shelf.tab);
      if (id === 'menu') showMarked();
    }
  };
  const at = (x: number, y: number) => buttons().find(b => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h)?.id;
  /** The next button that way */
  const look = (dx: number, dy: number) => {
    const all = buttons(true), from = all.find(b => b.id === (focus ?? (scene === 'menu' ? `dish-${marked}` : scene === 'shop' ? `cell-${shelf.at}` : FIRST[scene]))) ?? all[0];
    if (!from) return;
    const middle = (b: Button) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 }), here = middle(from);
    const far = (b: Button) => {
      const x = middle(b).x - here.x, y = middle(b).y - here.y, along = x * dx + y * dy, aside = Math.abs(x * dy) + Math.abs(y * dx);
      return along > 4 ? along + aside * 2.5 : Infinity;
    };
    const next = focus === undefined && scene !== 'menu' && scene !== 'shop' ? from : all.filter(b => b !== from).reduce((best, b) => (far(b) < far(best) ? b : best), from);
    focus = next.id;
    // Going over them marks them
    if (focus.startsWith('dish-')) marked = focus.slice(5) as DishId;
    if (focus.startsWith('cell-')) act(focus);
    if (/^(dish|cell)-/.test(focus)) showMarked();
  };

  // ---- Drawing
  const drawMoney = (pen: Pen, x: number, y: number) => pen.text(`$${moneyOf(kept)}`, x - textWidth(`$${moneyOf(kept)}`, true), y, 'green', true);
  const drawButton = (pen: Pen, { id, x, y, w, h, label = '', face, off }: Button) => {
    const down = pressed === id && over;
    pen.box(x, y, w, h, off ? 'silver' : down ? 'silver' : face ?? 'mist', down);
    pen.middle(label, x + w / 2 + (down ? 1 : 0), y + Math.floor((h - 7) / 2) + (down ? 1 : 0), off ? 'slate' : 'black', face === 'yellow');
  };
  const drawFace = (pen: Pen, who: number, x: number, y: number, by: number) => {
    const { is: { rows, key } } = GUESTS[who];
    art.scaled(pen, Math.round(x), Math.round(y), by).sprite(rows, 0, 0, key);
  };
  const drawTitle = (pen: Pen) => {
    pen.within(0, 26, W, 100, wall => drawKitchen(wall, kept, {}, time));
    drawCounter(pen, styleOf(kept), paintOf(kept, 'counter'), 126, 50);
    // An awning, with the name on it
    for (let i = 0; i < 15; i++) {
      pen.rect(i * 16, 0, 16, 22, i % 2 ? 'white' : 'red');
      for (let j = 0; j < 5; j++) pen.rect(i * 16 + j, 22 + j, 16 - j * 2, 1, i % 2 ? 'white' : 'red');
    }
    art.big(pen, 'Cooking Alex', W / 2, 4, 2, 'yellow');
  };
  const drawBoard = (pen: Pen) => {
    const { x, y, w, h } = BOARD, down = pressed === 'daily' && over ? 1 : 0;
    for (const at of [x + 9, x + w - 10]) pen.rect(at, 24, 1, y - 24, 'black');
    pen.rect(x, y + down, w, h, 'black');
    pen.rect(x + 1, y + 1 + down, w - 2, h - 2, 'orange');
    // Green, as seaweed is lost on black
    pen.rect(x + 3, y + 3 + down, w - 6, h - 6, 'green');
    pen.middle('Today', x + w / 2, y + 6 + down, 'white', true);
    pen.within(x + 6, y + 15 + down, FOOD.w, FOOD.h, inside => drawDish(inside, daily()));
    art.big(pen, `x${todayPays(kept)}`, x + 46, y + 20 + down, 2, 'yellow', undefined);
  };
  const drawFoot = (pen: Pen) => {
    pen.box(4, 159, 232, 15, 'white', true);
    pen.text(`$${moneyOf(kept)}`, 9, 163, 'green', true);
    const best = Math.max(...kept.best), begun = best > 0 || kept.trophies.length > 0;
    pen.middle(best ? `Best shift $${best}` : begun ? 'The rush is where the money is' : 'Cook for trophies, rush for money', W / 2 + (begun ? -6 : 8), 163, 'black');
    if (!begun) return;
    pen.sprite(TROPHY.rows, 188, 161, TROPHY.key);
    pen.text(`${kept.trophies.length}/${DISHES.length}`, 203, 163, 'black');
  };
  const drawMenu = (pen: Pen) => {
    pen.rect(0, 0, W, H, 'mist');
    drawTabs(pen, contents ? 0 : chapterOf(marked) + 1);
    drawMoney(pen, W - 4, 5);
    if (contents) {
      drawContents(pen, kept, marked, lists.menu.down());
      lists.menu.draw(pen, CONTENTS, drag?.on === 'bar');
      pen.middle(`${finger ? 'Tap' : 'Click'} one to cook it, or to learn it`, 146, 162, 'slate');
      return;
    }
    const stuck = short > 0 && !canCook(kept, marked) ? (marked === LAST ? 'Win the others first' : `$${dishOf(marked).price - moneyOf(kept)} more to go`) : undefined;
    drawBook(pen, kept, marked, daily(), stuck, turning && { from: turning.from, part: turning.age / TURNS });
    drawArrows(pen, buttons(), over ? pressed : undefined);
  };
  const drawShifts = (pen: Pen) => {
    drawTitle(pen);
    pen.box(10, 30, 220, 130, 'mist');
    pen.middle('How long is the kitchen open?', W / 2, 37, 'black', true);
    const { short: brief, name: today } = dishOf(daily());
    pen.middle(`Today: ${brief ?? today} pays x${todayPays(kept)}`, W / 2, 114, 'purple', true);
    if (styleOf(kept) !== 'flat') pen.middle(perkOf(kept).says, W / 2, 126, 'green');
    for (const { id, x, y, w, h } of buttons()) {
      if (!id.startsWith('shift-')) continue;
      const i = Number(id.slice(6)), { minutes, name } = SHIFTS[i], down = pressed === id && over;
      pen.box(x, y, w, h, down ? 'silver' : i ? 'white' : 'yellow', down);
      art.big(pen, `${minutes} min`, x + w / 2, y + 8, 2, i ? 'purple' : 'red', undefined);
      pen.middle(name, x + w / 2, y + 30, 'black', true);
      pen.middle(kept.best[i] ? `Best $${kept.best[i]}` : 'Not tried yet', x + w / 2, y + 45, kept.best[i] ? 'green' : 'slate');
    }
  };
  const drawShop = (pen: Pen) => {
    pen.rect(0, 0, W, H, 'mist');
    const offer = offerOf(kept, shelf);
    for (const { id, x, y, w, h, label = '' } of buttons()) {
      if (!id.startsWith('tab-')) continue;
      const on = Number(id.slice(4)) === shelf.tab;
      pen.box(x, y + (on ? 0 : 2), w, h - (on ? 0 : 2), on ? 'white' : 'silver');
      pen.middle(label, x + w / 2, y + 5, 'black', on);
    }
    drawMoney(pen, W - 4, 5);
    pen.text(short > 0 && offer.price ? `$${offer.price - moneyOf(kept)} more to go` : offer.says, 5, 22, short > 0 ? 'red' : 'black', short > 0);
    const view = viewOf(shelf);
    pen.within(0, view.y, W, view.h, inside => drawShelf(inside, kept, shelf, lists.shop.down()));
    lists.shop.draw(pen, view, drag?.on === 'bar');
  };
  /** The strip along the top of a dish being made */
  const drawBar = (pen: Pen, says: string) => {
    pen.rect(0, 0, W, BAR, 'mist');
    pen.rect(0, BAR - 1, W, 1, 'slate');
    pen.text(says, 4, 3, 'black', true);
  };
  const drawCooking = (pen: Pen) => {
    const it = cooking!, { tasks } = dishOf(it.dish), task = tasks[Math.min(it.at, tasks.length - 1)], style = styleOf(kept);
    pen.within(0, BAR, W, AREA.h, inside => {
      drawSetting(inside, settingOf(task.does, task.of), { style, wall: paintOf(kept, 'wall'), counter: paintOf(kept, 'counter') }, { time, level: levelOf(kept, toolFor(task.does)), room: task.does !== 'place' });
      // It is slid in along the counter
      const slide = it.phase === 'ready' ? Math.round(Math.max(0, 1 - it.time * 4) ** 2 * W) : 0;
      it.step.draw(slide ? moved(inside, slide, 0) : inside);
      if (levelOf(kept, toolFor(task.does)) === FINEST) twinkle(inside, time);
      // Whoever else is waiting, and how long they will
      shift?.seats.forEach((g, i) => {
        if (!g || i === it.seat) return;
        const x = 6 + (i > it.seat! ? i - 1 : i) * 22;
        drawFace(inside, g.who, x, 3, 1);
        inside.rect(x - 1, 19, 18, 4, 'black');
        inside.rect(x, 20, Math.round((16 * g.waits) / g.most), 2, g.waits / g.most > FRESH ? 'lime' : g.waits / g.most > 0.25 ? 'yellow' : 'red');
      });
      if (it.phase === 'ready') {
        const how = HOW[task.does][finger ? 0 : 1], wide = Math.max(textWidth(task.says, true), textWidth(how)) + 24, up = Math.min(1, it.time * 6);
        drawCook(inside, Math.round(W / 2 - wide / 2) + 8, Math.round(66 - 26 * up));
        inside.box(Math.round(W / 2 - wide / 2), Math.round(66 - (1 - up) * 10), wide, 38, 'white');
        inside.frame(Math.round(W / 2 - wide / 2) - 1, Math.round(66 - (1 - up) * 10) - 1, wide + 2, 40, 'black');
        inside.middle(task.says, W / 2, Math.round(74 - (1 - up) * 10), 'black', true);
        inside.middle(how, W / 2, Math.round(88 - (1 - up) * 10), 'slate');
      } else if (it.phase === 'judged') {
        const grade = gradeOf(it.scores.at(-1) ?? 0), stars = Math.min(3, grade);
        // The cook is as pleased as it went well, and worried if it didn't
        const hop = stars > 1 ? Math.abs(Math.sin(it.time * (stars > 2 ? 14 : 9))) * (stars > 2 ? 9 : 4) : 0;
        drawCook(inside, W / 2 - 10 + (stars ? 0 : Math.round(Math.sin(it.time * 30))), Math.round(36 - hop));
        if (!stars) inside.sprite(['..s..', '.sss.', 'sssss', 'swsss', '.sss.'], W / 2 + 12, 40 + Math.round(it.time * 8), { s: 'sky', w: 'white' });
        if (grade === PERFECT) for (let i = 0; i < 6; i++) if ((i + Math.floor(it.time * 10)) % 3) inside.sprite(['..x..', '..x..', 'xxxxx', '..x..', '..x..'], W / 2 - 2 + Math.round(Math.cos(i * 1.05 + 0.3) * 38), 46 - Math.round(Math.abs(Math.sin(i * 1.05 + 0.3)) * 22), { x: i % 2 ? 'white' : 'yellow' });
        inside.box(W / 2 - 50, 62, 100, 48, 'white');
        inside.frame(W / 2 - 51, 61, 102, 50, 'black');
        if (grade === PERFECT) art.rainbow(inside, SAYS[grade], W / 2, 95, it.time);
        else inside.middle(SAYS[grade], W / 2, 95, 'black', true);
        for (let i = 0; i < 3; i++) if (i >= stars || it.time > i * 0.1) art.mark(inside, W / 2 - 41 + i * 30, 70 - (i < stars ? Math.round(Math.max(0, Math.sin(Math.min(1, (it.time - i * 0.1) * 5) * Math.PI)) * 5) : 0), i < stars, 2);
      }
    });
    drawBar(pen, task.says);
    // The marks so far. A perfect one has a star of its own
    const x = W - 38 - tasks.length * 11;
    tasks.forEach((_, i) => {
      const grade = it.scores[i] === undefined ? undefined : gradeOf(it.scores[i]);
      pen.rect(x + i * 11, 2, 9, 9, i === it.at ? 'purple' : 'slate');
      pen.rect(x + i * 11 + 1, 3, 7, 7, grade === undefined ? 'white' : (['red', 'orange', 'yellow', 'lime', 'purple'] as const)[grade]);
      if (grade === PERFECT) pen.sprite(['..x..', 'xxxxx', '.xxx.', '.x.x.'], x + i * 11 + 2, 4, { x: 'yellow' });
    });
    if (shift) pen.text(clockOf(shift.left), x - 28, 3, shift.left < 20 ? 'red' : 'slate', true);
  };
  const drawPerfect = (pen: Pen, y: number, by: number, x = W / 2) => art.big(pen, 'PERFECT!', x, y, by, i => art.RAINBOW[(i + Math.floor(time * 7)) % art.RAINBOW.length], 'black', i => Math.max(0, Math.sin(time * 6 - i * 0.6)) * 3);
  const drawConfetti = (pen: Pen) => {
    for (let i = 0; i < 34; i++) pen.rect((i * 53 + Math.round(Math.sin(time * 2 + i) * 5) + W) % W, (i * 31 + Math.floor(time * (26 + (i % 5) * 7))) % H, 3, 2, art.RAINBOW[i % 6]);
  };
  const drawMade = (pen: Pen) => {
    const { dish, scores, treats } = cooking!, all = Math.min(1, time / COUNTED), full = percent === 100 && all === 1, last = dish === LAST;
    drawWall(pen, styleOf(kept), paintOf(kept, 'wall'), time);
    drawCounter(pen, styleOf(kept), paintOf(kept, 'counter'), 100, H - 100);
    if (full) drawConfetti(pen);
    // Everybody comes to that one
    if (last && all === 1) GUESTS.forEach(({ is }, i) => {
      const side = i % 2 ? 1 : -1, x = W / 2 + side * (68 + (i >> 1) % 5 * 11) - 8, y = 44 + Math.floor(i / 10) * 20 - Math.abs(Math.sin(time * 5 + i)) * 5;
      pen.sprite(is.rows, Math.round(x), Math.round(y), is.key);
    });
    if (treats) art.finished(pen, last ? 'wedding' : 'birthday', W / 2, 72, treats);
    else {
      art.oval(pen, W / 2, 104, 56, 10, 'slate');
      art.oval(pen, W / 2, 102, 56, 10, 'white');
      drawDish(art.scaled(pen, W / 2 - 42, 38, 3), dish);
      if (!COLD.includes(dish)) steam(pen, W / 2, 58, time, 56, 4, 30);
    }
    if (last && all === 1) for (let i = 0; i < 9; i++) pen.sprite(HEART, (i * 61 + 14) % 230, Math.round(100 - ((time * 22 + i * 37) % 104)), { x: i % 2 ? 'red' : 'pink' });
    pen.box(20, 126, 200, 27, 'white');
    art.big(pen, `${Math.round(percent * all)}%`, 52, 133, 2, percent >= 85 ? 'green' : percent >= 50 ? 'orange' : 'red', undefined);
    scores.forEach((score, i) => {
      const stars = starsFor(score), perfect = gradeOf(score) === PERFECT, x = 84 + i * 27;
      for (let s = 0; s < 3; s++) pen.sprite(SMALL, x + s * 7, 137 - (s === 1 ? 2 : 0), { x: s >= stars || time <= 0.2 + i * 0.15 ? 'silver' : perfect ? art.RAINBOW[(i + s + Math.floor(time * 6)) % art.RAINBOW.length] : 'orange' });
    });
    if (full) {
      drawPerfect(pen, 6, 3);
      // Smaller for the last, as there is a crowd
      const by = last ? 2 : 3, up = trophy ? Math.abs(Math.sin(Math.min(3, time - 1) * Math.PI)) * 10 : 0;
      art.scaled(pen, last ? 205 : 186, Math.round((last ? 88 : 74) - up), by).sprite(TROPHY.rows, 0, 0, TROPHY.key);
      if (trophy) art.word(pen, `+$${TROPHY_PAYS}`, last ? 217 : 202, 113, 'lime');
    } else art.word(pen, dishOf(dish).name, W / 2, 8, 'white');
  };
  const drawCounterScene = (pen: Pen) => {
    const it = shift!, style = styleOf(kept);
    pen.within(0, BAR, W, WALL.h, wall => {
      drawWall(wall, style, paintOf(kept, 'wall'), time);
      drawExtras(wall, kept, time);
    });
    for (const { who, seat, age, paid, percent: got, loved } of leaving) {
      const x = SEAT(seat).middle, happy = !!paid, y = BAR + WALL.h - 28 - (happy ? Math.abs(Math.sin(age * 9)) * 7 : 0) + Math.max(0, age - 1.2) * 70;
      pen.within(0, BAR, W, WALL.h, wall => drawFace(wall, who, x - 16, y - BAR, 2));
      if (!happy) {
        for (const [dx, dy] of [[-16, 0], [10, -4]]) pen.sprite(['r.r', '.r.', 'r.r'], x + dx, Math.round(y) + dy - 6, { r: 'red' });
        continue;
      }
      const up = Math.min(1, age * 2) * 12;
      if (got === 100) art.big(pen, 'PERFECT!', x, 56 - up, 1, i => art.RAINBOW[(i + Math.floor(age * 8)) % 6]);
      else art.word(pen, `${got}%`, x, 56 - up, 'white');
      art.word(pen, `+$${paid!.pay + paid!.tip}`, x, 70 - up, 'lime');
      if (loved) for (let i = 0; i < 3; i++) pen.sprite(HEART, Math.round(x - 22 + i * 18), Math.round(y - 6 - ((age * 26 + i * 9) % 22)), { x: 'red' });
    }
    it.seats.forEach((g, i) => {
      if (!g || leaving.some(l => l.seat === i)) return;
      const { x, middle } = SEAT(i), part = g.waits / g.most, come = Math.min(1, g.here * 3), fav = GUESTS[g.who].likes.includes(g.dish);
      // They get restless
      const shake = part < 0.25 ? Math.round(Math.sin(time * 22)) : 0;
      pen.within(0, BAR, W, WALL.h, wall => drawFace(wall, g.who, middle - 16 + shake, WALL.h - 28 * come, 2));
      if (come < 1) return;
      const down = pressed === `seat-${i}` && over;
      pen.box(x + 15, 24, 48, 42, down ? 'silver' : 'white', down);
      for (let j = 0; j < 5; j++) pen.rect(middle - 5 + j, 65 + j, 10 - j * 2, 1, down ? 'silver' : 'white');
      pen.within(middle - 14, 28, FOOD.w, FOOD.h, inside => drawDish(inside, g.dish));
      if (fav) pen.sprite(HEART, x + 53, 27, { x: 'red' });
      // The kitchen pays more for it (perks.ts)
      if (isFavored(kept, g.dish)) pen.sprite(['..ggg..', '..ggg..', 'ggggggg', 'ggggggg', 'ggggggg', '..ggg..', '..ggg..'], x + 53, fav ? 36 : 27, { g: 'green' });
      if (g.dish === it.daily) {
        pen.rect(x + 8, 19, 17, 13, 'black');
        pen.rect(x + 9, 20, 15, 11, 'purple');
        pen.middle(`x${todayPays(kept)}`, x + 16.5, 22, 'white', true);
      }
      pen.rect(middle - 19, 54, 38, 7, 'black');
      pen.rect(middle - 18, 55, 36, 5, 'white');
      pen.rect(middle - 18, 55, Math.max(1, Math.round(36 * part)), 5, part > FRESH ? 'lime' : part > 0.25 ? 'yellow' : 'red');
    });
    drawCounter(pen, style, paintOf(kept, 'counter'), BAR + WALL.h, H - BAR - WALL.h);
    it.seats.forEach((g, i) => {
      if (!g || leaving.some(l => l.seat === i) || g.here < 0.33) return;
      const { x } = SEAT(i), down = pressed === `seat-${i}` && over;
      pen.box(x + 2, 120, 74, 18, down ? 'silver' : 'yellow', down);
      pen.middle(dishOf(g.dish).short ?? dishOf(g.dish).name, x + 39, 125, 'black', true);
    });
    drawBar(pen, clockOf(it.left));
    if (it.left < 20) pen.text(clockOf(it.left), 4, 3, 'red', true);
    pen.middle(it.left <= 0 ? 'Closing time' : !guestsIn(it).length && !leaving.length ? 'Here they come...' : it.served + it.gone ? `${it.served} served` : `${finger ? 'Tap' : 'Click'} an order to cook it`, W / 2, 3, 'black');
    pen.text(`$${it.money}`, W - 5 - textWidth(`$${it.money}`, true), 3, 'green', true);
  };
  const drawClosed = (pen: Pen) => {
    drawTitle(pen);
    const { served: many, perfect, gone, money, is } = shift!;
    pen.box(24, 30, 192, 114, 'white');
    pen.middle(SHIFTS[is].name, W / 2, 36, 'black', true);
    art.big(pen, `$${Math.round(money * Math.min(1, time / COUNTED))}`, W / 2, 50, 3, 'green', undefined);
    if (record) pen.middle('Your best yet!', W / 2, 78, 'purple', true);
    else pen.middle(`Best $${kept.best[is]}`, W / 2, 78, 'slate');
    [['Served', many], ['Perfect', perfect], ['Left hungry', gone]].forEach(([label, n], i) => {
      pen.text(`${label}`, 66, 94 + i * 12, 'black');
      pen.text(`${n}`, 168, 94 + i * 12, 'black', true);
    });
    pen.middle(canAfford(kept) ? `$${moneyOf(kept)} to spend in the shop` : `$${moneyOf(kept)} saved up`, W / 2, 132, 'slate');
  };

  return {
    width: W, height: H, loud: true,
    now: () => ({ scene, want: scene === 'cook' && cooking?.phase === 'go' ? cooking.step.want() : undefined, phase: cooking?.phase, percent, dish: cooking?.dish, shift }),
    draw: pen => {
      const DRAWS: Record<Scene, (pen: Pen) => void> = { title: drawTitle, menu: drawMenu, shifts: drawShifts, shop: drawShop, cook: drawCooking, made: drawMade, counter: drawCounterScene, closed: drawClosed };
      DRAWS[scene](pen);
      if (scene === 'title') {
        drawBoard(pen);
        drawFoot(pen);
      }
      for (const b of buttons()) {
        if (!b.own) drawButton(pen, b);
        if (focus === b.id) pen.frame(b.x - 1, b.y - 1, b.w + 2, b.h + 2, 'purple');
      }
      // Something in there that could be theirs now
      if (scene === 'title') (['dish-', ''] as const).forEach((of, i) => {
        if (canAfford(kept, of)) {
          pen.rect(72 + i * 154, 131, 9, 11, 'black');
          pen.rect(73 + i * 154, 132, 7, 9, 'lime');
          pen.text('!', 76 + i * 154, 133, 'black');
        }
      });
    },
    pointer: (kind, x, y, second) => {
      if (second) return;
      idle = 0;
      const it = listed();
      if (kind === 'down') drag = it && y >= it.view.y && y < it.view.y + it.view.h && it.view.all > it.view.h ? { y, from: it.list.down(), on: x >= it.view.bar - 1 ? 'bar' : 'list' } : undefined;
      if (drag && it && kind !== 'up') {
        // So far, and it is no longer a tap
        if (drag.on === 'list' && Math.abs(y - drag.y) > 5) drag.on = 'moving';
        if (drag.on === 'bar') it.list.slide(it.view, y);
        if (drag.on === 'moving') {
          it.list.to(it.view, drag.from + drag.y - y);
          pressed = undefined;
        }
        if (drag.on !== 'list') return;
      }
      if (kind === 'up') drag = undefined;
      const id = at(x, y);
      if (kind === 'down') {
        focus = undefined;
        pressed = id;
        over = !!id;
      } else if (kind === 'move') over = id === pressed;
      if (scene === 'cook' && cooking && !(kind === 'down' && pressed)) {
        const { step, phase } = cooking;
        // A press means it was read: it begins at once
        if (phase === 'ready' && kind === 'down') cooking.time = 9;
        if (phase === 'go' && !pressed) step[kind]?.(x, y - BAR);
      }
      if (scene === 'menu' && !contents) {
        // A swipe may well begin on an arrow
        if (kind === 'down') from = pressed && !ARROWS.some(a => a.id === pressed) ? undefined : { x, y };
        else if (from && !isGivenUp(x, y) && Math.abs(x - from.x) > 24 && Math.abs(x - from.x) > Math.abs(y - from.y) * 1.3) {
          turnTo(PAGES[PAGES.indexOf(marked) + (x < from.x ? 1 : -1)]);
          from = pressed = undefined;
        }
      }
      if (kind !== 'up') return;
      from = undefined;
      const was = pressed;
      pressed = undefined;
      if (was && id === was) act(was);
    },
    scroll: by => {
      const it = listed();
      if (it) it.list.to(it.view, it.list.down() + by);
      return !!it;
    },
    key: key => {
      idle = 0;
      if (key === 'Backspace') {
        back();
        return;
      }
      if (scene === 'cook') {
        const it = cooking!;
        if (it.phase === 'go') it.step.key?.(key.length === 1 ? key.toLowerCase() : key);
        else if (it.phase === 'ready' && (key === ' ' || key === 'Enter')) it.time = 9;
        return;
      }
      if (scene === 'counter' && /^[1-3]$/.test(key)) {
        if (shift?.seats[Number(key) - 1]) act(`seat-${Number(key) - 1}`);
        return;
      }
      const way = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1] }[key.length === 1 ? key.toLowerCase() : key];
      // In the book, along for the next page, and down for the next chapter
      if (way && scene === 'menu' && !contents) {
        if (way[0]) turnTo(PAGES[PAGES.indexOf(marked) + way[0]]);
        else chapter((chapterOf(marked) + 1 + way[1] + CHAPTER_TABS.length) % CHAPTER_TABS.length);
      } else if (scene === 'menu' && contents && (key === ' ' || key === 'Enter')) turnTo(marked);
      else if (way) look(way[0], way[1]);
      else if (key === ' ' || key === 'Enter') {
        // On what is marked, it is the button for it
        const id = focus && !/^(dish|cell)-/.test(focus) ? focus : FIRST[scene] ?? buttons().find(b => b.id.startsWith('seat-'))?.id;
        if (id && buttons().some(b => b.id === id)) act(id);
      }
    },
    playing: () => scene === 'counter' || (scene === 'cook' && !(cooking?.phase === 'go' && 'made' in cooking.step && !shift)),
    step: dt => {
      const before = time;
      time += dt;
      idle += dt;
      if (turning) {
        if ((turning.age += dt) >= TURNS) turning = undefined;
        return 'changed';
      }
      if (short > 0 && (short -= dt) <= 0) return 'changed';
      if (shift && (scene === 'cook' || scene === 'counter')) {
        stepRush(dt);
        if (scene === 'counter') return 'changed';
      }
      if (scene === 'cook') {
        stepCooking(dt);
        return 'changed';
      }
      if (scene === 'made') {
        if (before < COUNTED && time >= COUNTED) play(percent === 100 ? 'perfect' : percent >= 85 ? 'level' : 'nice');
        if (time < COUNTED + 0.1 || percent === 100) return 'changed';
        // Still steaming, for a while
        return idle > 30 ? 'rest' : Math.floor(before * 12) === Math.floor(time * 12) ? 'busy' : 'changed';
      }
      if (scene === 'closed') return time < COUNTED + 0.1 ? 'changed' : 'rest';
      // The drip, the stars, the sea: until nobody has done anything for a while
      if (scene === 'title' || scene === 'shifts') return idle > 30 ? 'rest' : Math.floor(before * 10) === Math.floor(time * 10) ? 'busy' : 'changed';
      return short > 0 ? 'busy' : 'rest';
    }
  };
};
