// Cooking Alex's cookbook (Alex, 2026-12-31): a dish to every two pages, its
// picture and what it has won on the left, what there is to do and something
// true about it on the right. Tabs along the top turn to a chapter, and the
// first is the contents, with every dish at once. Pure but for the pen.
import { textWidth, wrap } from '../font';
import type { Ink, Pen } from '../pen';
import { faded, mark, scaled } from './art';
import { BIG_TROPHY, drawDish, FOOD, TROPHY } from './food';
import { canCook, dishOf, DISHES, GUESTS, LAST, MEALS, moneyOf, starsOf, stillToWin, type DishId, type Kept } from './menu';
import type { Cell, View } from './scroll';
import { todayPays } from './perks';

export const HEART = ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'];
/** Three to a dish: small ones, for a mark */
export const SMALL = ['...x...', '..xxx..', 'xxxxxxx', '.xxxxx.', '.xx.xx.'];

/** By the meal (Alex, 2026-12-31): everybody knows which is which, and any food added has one already */
export const CHAPTERS: readonly { name: string; ink: Ink; behind: Ink; dishes: readonly DishId[] }[] = [
  { name: 'Breakfast', ink: 'sky', behind: 'purple', dishes: MEALS.Breakfast },
  { name: 'Lunch', ink: 'orange', behind: 'sky', dishes: MEALS.Lunch },
  { name: 'Dinner', ink: 'lime', behind: 'teal', dishes: MEALS.Dinner },
  { name: 'Dessert', ink: 'pink', behind: 'lime', dishes: MEALS.Dessert }
];
/** In the order of their pages */
export const PAGES: readonly DishId[] = CHAPTERS.flatMap(c => c.dishes);
export const chapterOf = (id: DishId) => CHAPTERS.findIndex(c => c.dishes.includes(id));

/**
 * Where each really comes from (Alex, 2026-12-31: origin stories, and they
 * have to make sense on their own). All looked up that day; where a story is
 * argued over, or only what somebody says, so does this.
 */
export const FACTS: Record<DishId, string> = {
  pizza: 'It began as cheap street food for working people in Naples, Italy.',
  burger: 'It is named after Hamburg, a city in Germany. There is no ham in it.',
  fries: 'French? Belgium says it made them first, and the two still argue about it.',
  cheese: 'It caught on in America in the 1920s, as sliced bread and melty cheese got cheap.',
  tacos: 'Tacos al pastor are Mexican, but began with Lebanese families and their shawarma.',
  nuggets: 'A New York professor shared a recipe for them in 1963, and never patented it.',
  panini: 'Panini is Italian for more than one. If you have just one, it is a panino!',
  waffles: 'A founder of Nike ruined his family\'s waffle iron in the 1970s, making a shoe sole.',
  omelette: 'Every Easter, a town in France makes a giant one with about 15,000 eggs.',
  burrito: 'A diner in Santa Fe, New Mexico says it was first to put it on a menu, in 1975.',
  croissants: 'They come from Austria\'s kipferl. A Vienna-style bakery made it a hit in Paris.',
  corndogs: 'Two brothers sold them at the State Fair of Texas in 1942. Others say they did it first.',
  pretzels: 'The oldest pretzel bakery in America opened in Pennsylvania in 1861.',
  friedrice: 'It began in China as a way to use up leftovers. Day-old rice still works best.',
  cheesecake: 'The ancient Greeks made it too. The story goes that Olympic athletes ate it.',
  mac: 'Thomas Jefferson\'s enslaved chef, James Hemings, trained in France and helped make it popular here.',
  smores: 'It is short for "some more". Girl Scouts were making them in the 1920s.',
  ribs: 'The word barbecue comes from the Taino people, of the Caribbean.',
  spaghetti: 'This one isn\'t from Italy! Italian families in New York came up with it.',
  musubi: 'It is from Hawaii: a Japanese rice ball, but with American Spam on top.',
  ramen: 'Japan made it famous, but it grew out of noodle soups from China.',
  sushi: 'It began as a way to keep fish from going bad, packed in salt and rice.',
  steak: 'Argentina and Uruguay eat some of the most beef per person in the world.',
  pancakes: 'The ancient Greeks had them for breakfast, with honey.',
  cookies: 'Chocolate chip ones got famous at the Toll House, an inn near Boston, in the 1930s.',
  donuts: 'Dutch settlers likely brought them to New York. They called them oily cakes.',
  cupcakes: 'An American book had a "cup cake" in 1828. The cup was for measuring.',
  sundae: 'Towns in Wisconsin and New York both say they invented it.',
  pie: 'As American as apple pie? England was baking it in the 1300s.',
  birthday: 'Putting candles on the cake goes back to Germany in the 1700s.',
  wedding: 'In ancient Rome, they broke the cake over the bride\'s head for luck.'
};

const TOP = 16, LEFT = { x: 4, w: 115 }, RIGHT = { x: 121, w: 115 }, TALL = 135, SPINE = 120;
/** Tabs for the contents and each chapter */
export const TABS = [{ name: 'All', x: 2, w: 21 }, { name: 'Breakfast', x: 24, w: 56 }, { name: 'Lunch', x: 81, w: 36 }, { name: 'Dinner', x: 118, w: 39 }, { name: 'Dessert', x: 158, w: 46 }];
export const drawTabs = (pen: Pen, on: number) => TABS.forEach(({ name, x, w }, i) => {
  const up = i === on, ink: Ink = i ? CHAPTERS[i - 1].ink : 'white';
  pen.rect(x, up ? 1 : 3, w, up ? 16 : 13, 'black');
  pen.rect(x + 1, up ? 2 : 4, w - 2, up ? 15 : 12, ink);
  pen.middle(name, x + w / 2, up ? 5 : 6, 'black', up);
});

const paper = (pen: Pen, x: number, w: number) => pen.rect(x, TOP + 2, w, TALL, 'white');
const drawCover = (pen: Pen) => {
  pen.rect(1, TOP, 238, TALL + 4, 'black');
  pen.rect(2, TOP + 1, 236, TALL + 2, 'brown');
  paper(pen, LEFT.x, LEFT.w);
  paper(pen, RIGHT.x, RIGHT.w);
};
/** The pages under these, and the fold down the middle */
const drawFold = (pen: Pen) => {
  for (const x of [LEFT.x, LEFT.x + 2, RIGHT.x + RIGHT.w - 1, RIGHT.x + RIGHT.w - 3]) pen.rect(x, TOP + 2, 1, TALL, 'silver');
  pen.rect(SPINE - 1, TOP + 2, 2, TALL, 'slate');
  pen.rect(SPINE - 4, TOP + 2, 3, TALL, 'mist');
  pen.rect(SPINE + 1, TOP + 2, 3, TALL, 'mist');
};
/** In bold, broken between words */
const heading = (name: string, width: number): string[] => name.split(' ').reduce<string[]>((lines, word) => {
  const last = lines.at(-1), longer = last === undefined ? word : `${last} ${word}`;
  return last !== undefined && textWidth(longer, true) <= width ? [...lines.slice(0, -1), longer] : [...lines, word];
}, []);
/** `short`: what stands in the way of it, just now */
const drawLeft = (pen: Pen, kept: Kept, id: DishId, daily: DishId, short?: string) => {
  const dish = dishOf(id), can = canCook(kept, id), most = kept.marks[id], won = kept.trophies.includes(id), middle = 60;
  const title = heading(dish.name, 104), y = TOP + 6 + title.length * 11;
  title.forEach((line, i) => pen.middle(line, middle, TOP + 6 + i * 11, 'black', true));
  // A photo, taped in
  pen.rect(middle - 44, y, 88, 69, 'black');
  pen.rect(middle - 43, y + 1, 86, 67, can ? CHAPTERS[chapterOf(id)].behind : 'mist');
  pen.within(middle - 43, y + 1, 86, 67, inside => drawDish(scaled(can ? inside : faded(inside), 1, 1, 3), id));
  for (const s of [-1, 1]) pen.rect(middle + s * 40 - 6, y - 2, 12, 5, 'yellow');
  if (id === daily) {
    pen.rect(middle - 51, y + 56, 56, 13, 'black');
    pen.rect(middle - 50, y + 57, 54, 11, 'purple');
    pen.middle(`Today x${todayPays(kept)}`, middle - 23, y + 59, 'white', true);
  }
  // Who likes it best
  const fan = GUESTS.find(g => g.likes.includes(id));
  if (fan) {
    pen.rect(middle + 26, y + 51, 26, 20, 'black');
    pen.rect(middle + 27, y + 52, 24, 18, 'white');
    pen.sprite(fan.is.rows, middle + 28, y + 54, fan.is.key);
    pen.sprite(HEART, middle + 44, y + 48, { x: 'red' });
  }
  const stars = starsOf(most), row = middle - (won ? 41 : 31), down = TOP + (title.length > 1 ? 101 : 98);
  for (let i = 0; i < 3; i++) mark(pen, row + i * 21, down, i < stars, 2);
  if (won) scaled(pen, row + 66, down, 1).sprite(BIG_TROPHY, 0, 0, TROPHY.key);
  const left = stillToWin(kept);
  pen.middle(short ?? (can ? (most === undefined ? 'Not made yet' : `Best ${most}%`) : id === LAST ? `${left} trophies to go` : `Earns $${dish.pays} a plate`), middle, TOP + 124, short ? 'red' : 'slate', !!short);
};
const drawRight = (pen: Pen, id: DishId) => {
  const { tasks } = dishOf(id), x = 126, wide = 99, { ink } = CHAPTERS[chapterOf(id)];
  let y = TOP + 6;
  pen.text('What you\'ll do', x, y, 'black', true);
  y += 12;
  tasks.forEach(({ says }, i) => {
    pen.rect(x, y - 1, 9, 9, ink);
    pen.text(String(i + 1), x + (i ? 3 : 4), y, 'black');
    for (const { text } of wrap(says, wide - 13)) {
      pen.text(text.trimEnd(), x + 13, y, 'black');
      y += 10;
    }
    y += 1;
  });
  const lines = wrap(FACTS[id], wide);
  // From the foot of the page up
  let from = Math.max(y + 5, TOP + TALL - 14 - lines.length * 10);
  pen.rect(x, from - 4, wide, 1, 'silver');
  pen.text('Did you know?', x, from, 'purple', true);
  for (const { text } of lines) pen.text(text.trimEnd(), x, from += 10, 'slate');
};
/** The right page, as far as its arrow: a test keeps every dish's words inside it */
export const PAPER = { x: RIGHT.x, right: 226, foot: TOP + 2 + TALL };
/** `daily`: the dish of the day. `from`: the dish it is turned from, and how far over the page is, from 0 to 1 */
export const drawBook = (pen: Pen, kept: Kept, id: DishId, daily: DishId, short?: string, turn?: { from: DishId; part: number }) => {
  drawCover(pen);
  if (!turn || turn.part >= 1) {
    drawLeft(pen, kept, id, daily, short);
    drawRight(pen, id);
    drawFold(pen);
    return;
  }
  const { from, part } = turn, on = PAGES.indexOf(id) > PAGES.indexOf(from), far = Math.round(Math.abs(1 - part * 2) * LEFT.w);
  drawLeft(pen, kept, on ? from : id, daily);
  drawRight(pen, on ? id : from);
  drawFold(pen);
  // The page itself, going over
  const right = on === part < 0.5, x = right ? SPINE : SPINE - far;
  pen.rect(x, TOP, far, TALL + 4, 'black');
  pen.rect(x, TOP + 1, far, TALL + 2, 'white');
  if (far > 5) pen.rect(right ? x + far - 4 : x + 1, TOP + 1, 3, TALL + 2, 'mist');
};

/** On the outer edges, half way down, where a page is taken hold of (Alex, 2026-12-31). They can be pressed well inside it too */
export const ARROWS = [{ id: 'before', x: 0, y: 52, w: 24, h: 68 }, { id: 'after', x: 216, y: 52, w: 24, h: 68 }] as const;
const CHEVRON = ['x....', 'xx...', '.xx..', '..xx.', '...xx', '..xx.', '.xx..', 'xx...', 'x....'];
export const drawArrows = (pen: Pen, shown: readonly { id: string }[], down?: string) => ARROWS.forEach(({ id, y, h }, i) => {
  if (!shown.some(b => b.id === id)) return;
  const x = i ? 227 : 1, middle = y + h / 2, on = id === down;
  pen.box(x, middle - 14, 12, 28, on ? 'silver' : 'yellow', on);
  pen.sprite(i ? CHEVRON : CHEVRON.map(row => [...row].reverse().join('')), x + (i ? 4 : 3), middle - 5, { x: 'black' });
});

/** One dish in a list of them, with what it has won, or what it costs to learn */
export const DISH_CELL = { w: 46, h: 34 };
export const drawDishCell = (pen: Pen, kept: Kept, id: DishId, x: number, y: number, marked: boolean) => {
  const { w } = DISH_CELL, h = DISH_CELL.h - 1, dish = dishOf(id), can = canCook(kept, id), middle = x + w / 2, money = moneyOf(kept);
  pen.box(x, y, w, h, can ? 'white' : 'mist', marked);
  pen.within(can ? x + 1 : x + Math.floor((w - FOOD.w) / 2), y + 2, FOOD.w, FOOD.h, inside => drawDish(can ? inside : faded(inside), id));
  if (can) {
    // A place beside it for what it has won
    const won = kept.trophies.includes(id), stars = starsOf(kept.marks[id]);
    pen.rect(x + 29, y + 1, 16, 22, won ? 'purple' : 'mist');
    if (won) pen.sprite(BIG_TROPHY, x + 30, y + 3, TROPHY.key);
    else for (let s = 0; s < 3; s++) pen.sprite(SMALL, x + 33, y + 16 - s * 7, { x: s < stars ? 'orange' : 'silver' });
    pen.middle(dish.short ?? dish.name, middle, y + 24, 'black');
  } else if (id === LAST) {
    pen.sprite(TROPHY.rows, x + 6, y + 21, TROPHY.key);
    pen.text(`${DISHES.length - 1 - stillToWin(kept)}/${DISHES.length - 1}`, x + 19, y + 24, 'black');
  } else pen.middle(`$${dish.price}`, middle, y + 24, dish.price > money ? 'slate' : 'green', dish.price <= money);
  if (marked) for (const d of [0, 1]) pen.frame(x + d, y + d, w - d * 2, h - d * 2, 'purple');
};

const HEAD = 12, ACROSS = 5;
/** Where each chapter begins in the contents, under its name */
const HEADS = CHAPTERS.map((_, i) => CHAPTERS.slice(0, i).reduce((sum, c) => sum + HEAD + Math.ceil(c.dishes.length / ACROSS) * DISH_CELL.h, 0));
export const CELLS: readonly Cell[] = CHAPTERS.flatMap(({ dishes }, c) => dishes.map((id, i) => ({ id: `dish-${id}`, x: 3 + (i % ACROSS) * DISH_CELL.w, y: HEADS[c] + HEAD + Math.floor(i / ACROSS) * DISH_CELL.h, ...DISH_CELL })));
export const CONTENTS: View = { y: TOP + 2, h: TALL, bar: 234, all: CELLS.at(-1)!.y + DISH_CELL.h };
/** The contents: every dish at once, by the meal, scrolled so far `down` */
export const drawContents = (pen: Pen, kept: Kept, marked: DishId, down: number) => {
  pen.rect(1, TOP, 238, TALL + 4, 'black');
  pen.rect(2, TOP + 1, 236, TALL + 2, 'white');
  pen.within(0, CONTENTS.y, 234, CONTENTS.h, inside => {
    CHAPTERS.forEach(({ name, ink }, i) => {
      inside.rect(3, HEADS[i] - down, 230, HEAD - 1, ink);
      inside.text(name, 7, HEADS[i] - down + 2, 'black', true);
    });
    for (const { id, x, y } of CELLS) if (y - down < CONTENTS.h && y - down > -DISH_CELL.h) drawDishCell(inside, kept, id.slice(5) as DishId, x, y - down, id === `dish-${marked}`);
  });
};
