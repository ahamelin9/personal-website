// Cooking Alex's menu: every dish and the steps it takes, what each pays in
// Dinner Rush and costs to learn, and all there is to buy with the money:
// better tools, kitchens and paint (Alex, 2026-12-31). Pure.
import { scramble } from '../words/rules';
import { CASTS, type Character } from '../cast';
import type { Ink } from '../pen';
import type { Disk } from '../program';

export type Kept = Disk['cooking'];

/** What a hand does (steps.ts) */
export type Does = 'chop' | 'crack' | 'stir' | 'hold' | 'cook' | 'bake' | 'simmer' | 'roll' | 'cover' | 'place' | 'stack' | 'fold' | 'decorate';
/** `of`: what it is done to, which is how it looks (art.ts); `n`: how many */
export interface Task { does: Does; of: string; says: string; n?: number }

export const TOOLS = [
  { id: 'knife', name: 'Knife', helps: ['chop'], says: 'Easier to cut on the line' },
  { id: 'pan', name: 'Pan', helps: ['cook', 'hold'], says: 'Stays golden for longer' },
  { id: 'pot', name: 'Pot', helps: ['simmer'], says: 'Easier to keep just right' },
  { id: 'oven', name: 'Oven', helps: ['bake'], says: 'More time to take it out' },
  { id: 'bowl', name: 'Bowl', helps: ['stir', 'crack', 'roll'], says: 'Mixes in fewer turns' },
  { id: 'spatula', name: 'Spatula', helps: ['cover', 'place', 'stack', 'fold', 'decorate'], says: 'A bigger, steadier hand' }
] as const satisfies readonly { id: string; name: string; helps: readonly Does[]; says: string }[];
export type ToolId = (typeof TOOLS)[number]['id'];
export const toolFor = (does: Does) => TOOLS.find(t => (t.helps as readonly Does[]).includes(does))!.id;

export interface Dish { id: string; name: string; short?: string; price: number; pays: number; tasks: readonly Task[] }
export const DISHES = [
  { id: 'pizza', name: 'Pizza', price: 0, pays: 9, tasks: [
    { does: 'roll', of: 'dough', says: 'Roll the dough' }, { does: 'cover', of: 'pizza', says: 'Spread the sauce' },
    { does: 'place', of: 'pizza', says: 'Add the toppings', n: 7 }, { does: 'bake', of: 'pizza', says: 'Bake it' }] },
  { id: 'pancakes', name: 'Pancakes', price: 0, pays: 8, tasks: [
    { does: 'stir', of: 'batter', says: 'Stir the batter' }, { does: 'hold', of: 'batter', says: 'Pour three circles', n: 3 },
    { does: 'cook', of: 'pancake', says: 'Flip when golden', n: 3 }, { does: 'stack', of: 'pancakes', says: 'Stack them up' }] },
  { id: 'burger', name: 'Burger', price: 0, pays: 8, tasks: [
    { does: 'chop', of: 'tomato', says: 'Slice the tomato' }, { does: 'cook', of: 'patty', says: 'Grill the patties', n: 2 },
    { does: 'stack', of: 'burger', says: 'Build the burger' }] },
  { id: 'fries', name: 'Fries', price: 30, pays: 9, tasks: [
    { does: 'cover', of: 'potato', says: 'Peel the potato' }, { does: 'chop', of: 'potato', says: 'Slice it', n: 6 },
    { does: 'hold', of: 'fries', says: 'Fry till golden', n: 2 }, { does: 'cover', of: 'salt', says: 'Shake on the salt' }] },
  { id: 'cheese', name: 'Grilled Cheese', short: 'Cheese', price: 30, pays: 9, tasks: [
    { does: 'cover', of: 'butter', says: 'Butter the bread' }, { does: 'stack', of: 'cheese', says: 'Layer it up' },
    { does: 'cook', of: 'sandwich', says: 'Flip when golden', n: 1 }, { does: 'chop', of: 'sandwich', says: 'Cut it', n: 2 }] },
  { id: 'tacos', name: 'Tacos', price: 45, pays: 10, tasks: [
    { does: 'chop', of: 'onion', says: 'Chop the onion' }, { does: 'stir', of: 'mince', says: 'Fry the beef' },
    { does: 'place', of: 'tacos', says: 'Fill the shells', n: 6 }] },
  { id: 'cookies', name: 'Cookies', price: 45, pays: 10, tasks: [
    { does: 'stir', of: 'dough', says: 'Mix the dough' }, { does: 'place', of: 'cookies', says: 'Spoon out the cookies', n: 6 },
    { does: 'cover', of: 'chips', says: 'Sprinkle chocolate chips' }, { does: 'bake', of: 'cookies', says: 'Bake them' }] },
  { id: 'nuggets', name: 'Chicken Nuggets', short: 'Nuggets', price: 45, pays: 10, tasks: [
    { does: 'chop', of: 'chicken', says: 'Cut up the chicken' }, { does: 'cover', of: 'crumbs', says: 'Coat with crumbs' },
    { does: 'hold', of: 'nuggets', says: 'Fry till golden', n: 2 }] },
  { id: 'spaghetti', name: 'Spaghetti & Meatballs', short: 'Spaghetti', price: 60, pays: 12, tasks: [
    { does: 'stir', of: 'meatball', says: 'Roll the meatballs', n: 3 }, { does: 'simmer', of: 'pasta', says: 'Boil the pasta' },
    { does: 'stir', of: 'sauce', says: 'Stir the sauce' }, { does: 'fold', of: 'twirl', says: 'Twirl it on the plate' }] },
  { id: 'panini', name: 'Panini', price: 80, pays: 13, tasks: [
    { does: 'chop', of: 'tomato', says: 'Slice the tomato' }, { does: 'stack', of: 'panini', says: 'Fill the bread' },
    { does: 'hold', of: 'panini', says: 'Press till golden', n: 2 }] },
  { id: 'donuts', name: 'Donuts', price: 90, pays: 14, tasks: [
    { does: 'roll', of: 'dough', says: 'Roll the dough' }, { does: 'place', of: 'donuts', says: 'Cut out the rings', n: 5 },
    { does: 'cook', of: 'donut', says: 'Flip when golden', n: 3 }, { does: 'cover', of: 'glaze', says: 'Glaze it' }] },
  { id: 'cupcakes', name: 'Cupcakes', price: 100, pays: 15, tasks: [
    { does: 'crack', of: 'egg', says: 'Crack the eggs' }, { does: 'stir', of: 'batter', says: 'Mix it' },
    { does: 'bake', of: 'cupcakes', says: 'Bake them' }, { does: 'cover', of: 'frosting', says: 'Frost the top' }] },
  { id: 'musubi', name: 'Spam Musubi', short: 'Musubi', price: 100, pays: 15, tasks: [
    { does: 'chop', of: 'spam', says: 'Slice the Spam' }, { does: 'cook', of: 'spam', says: 'Fry the slices', n: 3 },
    { does: 'stack', of: 'musubi', says: 'Put it on the rice' }, { does: 'fold', of: 'nori', says: 'Wrap the seaweed', n: 5 }] },
  { id: 'ramen', name: 'Ramen', price: 120, pays: 17, tasks: [
    { does: 'chop', of: 'scallion', says: 'Slice the scallions', n: 6 }, { does: 'simmer', of: 'noodles', says: 'Boil the noodles' },
    { does: 'hold', of: 'broth', says: 'Pour to the line', n: 1 }, { does: 'place', of: 'ramen', says: 'Add the toppings', n: 6 }] },
  { id: 'sushi', name: 'Sushi', price: 130, pays: 18, tasks: [
    { does: 'cover', of: 'rice', says: 'Spread the rice' }, { does: 'place', of: 'sushi', says: 'Lay the filling', n: 5 },
    { does: 'fold', of: 'sushi', says: 'Roll it up', n: 5 }, { does: 'chop', of: 'sushi', says: 'Slice it evenly', n: 6 }] },
  { id: 'sundae', name: 'Ice Cream Sundae', short: 'Sundae', price: 150, pays: 18, tasks: [
    { does: 'stack', of: 'sundae', says: 'Stack the scoops' }, { does: 'cover', of: 'syrup', says: 'Drizzle the syrup' },
    { does: 'place', of: 'sundae', says: 'Add the treats', n: 6 }] },
  { id: 'steak', name: 'Steak', price: 180, pays: 22, tasks: [
    { does: 'cover', of: 'pepper', says: 'Season it' }, { does: 'cook', of: 'steak', says: 'Sear both sides', n: 1 },
    { does: 'stir', of: 'herbs', says: 'Baste it with butter' }, { does: 'chop', of: 'steak', says: 'Slice it' }] },
  { id: 'pie', name: 'Apple Pie', price: 200, pays: 24, tasks: [
    { does: 'cover', of: 'apple', says: 'Peel the apple' }, { does: 'chop', of: 'apple', says: 'Slice it' },
    { does: 'fold', of: 'lattice', says: 'Weave the top', n: 7 }, { does: 'bake', of: 'pie', says: 'Bake it' }] },
  { id: 'birthday', name: 'Birthday Cake', short: 'Birthday', price: 260, pays: 30, tasks: [
    { does: 'crack', of: 'egg', says: 'Crack the eggs' }, { does: 'stir', of: 'batter', says: 'Mix it' }, { does: 'bake', of: 'cake', says: 'Bake it' },
    { does: 'cover', of: 'cake', says: 'Frost it' }, { does: 'decorate', of: 'birthday', says: 'Decorate it your way' }] },
  // The last one (Alex): never sold, but won with every other trophy
  { id: 'wedding', name: 'Wedding Cake', short: 'Wedding', price: 0, pays: 60, tasks: [
    { does: 'stir', of: 'batter', says: 'Mix a lot of batter' }, { does: 'bake', of: 'cake', says: 'Bake it' }, { does: 'stack', of: 'wedding', says: 'Stack the tiers' },
    { does: 'cover', of: 'tiers', says: 'Frost every tier' }, { does: 'decorate', of: 'wedding', says: 'Make it beautiful' }] }
] as const satisfies readonly Dish[];
export type DishId = (typeof DISHES)[number]['id'];
export const LAST: DishId = 'wedding';
export const dishOf = (id: DishId): Dish & { id: DishId } => DISHES.find(d => d.id === id)!;

/** Who there is to cook for, from the other games (cast.ts), and the dish each likes best: one each */
const LIKES: Record<string, DishId> = {
  Snail: 'spaghetti', Duck: 'cheese', Cat: 'sushi', Owl: 'cookies', Robot: 'donuts',
  Jester: 'birthday', Knight: 'steak', Queen: 'cupcakes', Wizard: 'ramen', Dragon: 'burger',
  Starfish: 'tacos', Crab: 'musubi', Pufferfish: 'panini', Shark: 'nuggets', Octopus: 'pancakes',
  Turtle: 'pizza', Penguin: 'sundae', Frog: 'wedding', Rabbit: 'pie', Cheetah: 'fries'
};
export const GUESTS: readonly { is: Character; likes: DishId }[] = Object.values(CASTS).flat().map(is => ({ is, likes: LIKES[is.name] }));

export const STYLES = [
  { id: 'flat', name: 'First Flat', price: 0, says: 'It has a tap. It drips.' },
  { id: 'cottage', name: 'Cottage', price: 100, says: 'Beams, and flowers in the window' },
  { id: 'diner', name: 'Diner', price: 150, says: 'Open late' },
  { id: 'seaside', name: 'Seaside', price: 200, says: 'You can hear the waves' },
  { id: 'rooftop', name: 'Rooftop', price: 250, says: 'The whole city, lit up' },
  { id: 'palace', name: 'Palace', price: 300, says: 'Dinner is served' }
] as const;
export type StyleId = (typeof STYLES)[number]['id'];
/** For the walls and the counter; the first two are there already */
export const PAINTS = ['mist', 'brown', 'white', 'sky', 'teal', 'blue', 'purple', 'pink', 'red', 'orange', 'yellow', 'lime', 'green', 'slate'] as const satisfies readonly Ink[];
export type Paint = (typeof PAINTS)[number];
export const PAINT_PRICE = 20;
const UPGRADES = [60, 160];
/** How good a tool can be: 0 as it was found, up to this */
export const FINEST = UPGRADES.length;

/** Everything that is sold. Never change an `id` or raise a price: what was spent is worked out from these */
export const WARES: readonly { id: string; price: number }[] = [
  ...DISHES.filter(d => d.price).map(({ id, price }) => ({ id: `dish-${id}`, price })),
  ...TOOLS.flatMap(({ id }) => UPGRADES.map((price, i) => ({ id: `${id}-${i + 1}`, price }))),
  ...STYLES.filter(s => s.price).map(({ id, price }) => ({ id: `style-${id}`, price })),
  ...PAINTS.slice(2).map(ink => ({ id: `paint-${ink}`, price: PAINT_PRICE }))
];
const priceOf = (id: string) => WARES.find(w => w.id === id)?.price ?? 0;
export const has = (kept: Kept, id: string) => kept.bought.includes(id);
/** As Frogger's coins: all that was ever earned, less what was bought, so that two tabs can be put together (save.ts) */
export const moneyOf = (kept: Kept) => Math.max(0, kept.earned - kept.bought.reduce((sum, id) => sum + priceOf(id), 0));
export const buy = (kept: Kept, id: string) => {
  if (has(kept, id) || !priceOf(id) || priceOf(id) > moneyOf(kept)) return false;
  kept.bought = [...kept.bought, id];
  return true;
};

export const levelOf = (kept: Kept, tool: ToolId) => (has(kept, `${tool}-2`) ? 2 : has(kept, `${tool}-1`) ? 1 : 0);
/** The next one up of a tool, if there is any */
export const nextOf = (kept: Kept, tool: ToolId) => WARES.find(w => w.id === `${tool}-${levelOf(kept, tool) + 1}`);
export const hasStyle = (kept: Kept, id: StyleId) => id === 'flat' || has(kept, `style-${id}`);
export const hasPaint = (kept: Kept, ink: Paint) => PAINTS.indexOf(ink) < 2 || has(kept, `paint-${ink}`);
/** What the kitchen is to look like, whatever was read back */
export const styleOf = ({ look }: Kept): StyleId => STYLES.find(s => s.id === look.style)?.id ?? 'flat';
export const paintOf = ({ look }: Kept, of: 'wall' | 'counter'): Paint => PAINTS.find(ink => ink === look[of]) ?? PAINTS[of === 'wall' ? 0 : 1];
/** The trophies still to win before the last dish */
export const stillToWin = (kept: Kept) => DISHES.filter(d => d.id !== LAST && !kept.trophies.includes(d.id)).length;
export const canCook = (kept: Kept, id: DishId) => (id === LAST ? !stillToWin(kept) : !dishOf(id).price || has(kept, `dish-${id}`));
/**
 * The dish of the day, which pays more in Dinner Rush: one they can make, and
 * not the same two days running. Each day is a draw of its own, begun far
 * enough back that every day agrees on the one before; learning a dish mostly
 * leaves today's alone.
 */
export const dailyOf = (kept: Kept, day: number): DishId => {
  const can = DISHES.map(d => d.id).filter(id => canCook(kept, id));
  let is: DishId | undefined;
  for (let d = day - 40; d <= day; d++) is = can.filter(id => id !== is).reduce((best, id) => (scramble(`${id} ${d}`) > scramble(`${best} ${d}`) ? id : best));
  return is!;
};
/** Something to buy that there is money for */
export const canAfford = (kept: Kept, of = '') => WARES.some(w => w.id.startsWith(of) && !has(kept, w.id) && w.price <= moneyOf(kept)
  // Not a second upgrade before the first
  && (!w.id.endsWith('-2') || has(kept, w.id.replace('-2', '-1'))));

// ---- Marks
/** Full marks for a step: this much right, or better */
const FULL = 0.9;
export const starsFor = (score: number) => (score >= FULL ? 3 : score >= 0.65 ? 2 : score >= 0.35 ? 1 : 0);
/** For so many stars. A dish is perfect when every step was, so it is one word all the way (Alex, 2026-12-31) */
export const SAYS = ['Oops', 'OK', 'Great!', 'Perfect!'] as const;
/** For a whole dish: all three only when it is perfect, so what is left to win shows */
export const starsOf = (percent = 0) => (percent >= 100 ? 3 : percent >= 75 ? 2 : percent >= 40 ? 1 : 0);
/** Out of a hundred, which takes three stars for every step */
export const percentOf = (scores: readonly number[]) => (scores.length ? Math.floor((scores.reduce((sum, s) => sum + Math.min(1, Math.max(0, s) / FULL), 0) / scores.length) * 100 + 1e-6) : 0);
/** For each dish's first trophy */
export const TROPHY_PAYS = 20;
/** Writes down how a dish went. Says whether its trophy is new */
export const keepDish = (kept: Kept, id: DishId, percent: number) => {
  kept.marks[id] = Math.max(kept.marks[id] ?? 0, percent);
  if (percent < 100 || kept.trophies.includes(id)) return false;
  kept.trophies = [...kept.trophies, id];
  kept.earned += TROPHY_PAYS;
  return true;
};
