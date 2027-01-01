// Cooking Alex's menu: every dish and the steps it takes, what each pays in
// Dinner Rush and costs to learn, and all there is to buy with the money:
// better tools, kitchens and paint (Alex, 2026-12-31). Pure.
import { scramble } from '../words/rules';
import { CASTS, type Character } from '../cast';
import type { Ink } from '../pen';
import type { Disk } from '../program';

export type Kept = Disk['cooking'];

/** What a hand does (steps.ts) */
export type Does = 'chop' | 'crack' | 'stir' | 'hold' | 'cook' | 'bake' | 'simmer' | 'roll' | 'cover' | 'place' | 'stack' | 'fold' | 'decorate' | 'beat' | 'trace' | 'toss' | 'crush';
/** `of`: what it is done to, which is how it looks (art.ts); `n`: how many */
export interface Task { does: Does; of: string; says: string; n?: number }

export const TOOLS = [
  { id: 'knife', name: 'Knife', helps: ['chop'], says: 'Easier to cut on the line', best: 'Crystal Knife', boasts: 'It all but cuts by itself' },
  { id: 'pan', name: 'Pan', helps: ['cook', 'hold', 'toss'], says: 'Golden longer, easier to catch in', best: 'Dragon Pan', boasts: 'A real dragon keeps it hot' },
  { id: 'pot', name: 'Pot', helps: ['simmer'], says: 'Easier to keep just right', best: 'Cauldron', boasts: 'There is a little magic in it' },
  { id: 'oven', name: 'Oven', helps: ['bake'], says: 'More time to take it out', best: 'Rocket Oven', boasts: 'Baked at the speed of light' },
  { id: 'bowl', name: 'Bowl', helps: ['stir', 'crack', 'roll', 'beat', 'crush'], says: 'Mixes and kneads with less work', best: 'Moon Bowl', boasts: 'Everything in it is lighter' },
  { id: 'spatula', name: 'Spatula', helps: ['cover', 'place', 'stack', 'fold', 'trace', 'decorate'], says: 'A bigger, steadier hand', best: 'Magic Wand', boasts: 'Point, and there it goes' }
] as const satisfies readonly { id: string; name: string; helps: readonly Does[]; says: string; /** What the finest is called, and says */ best: string; boasts: string }[];
export type ToolId = (typeof TOOLS)[number]['id'];
export const toolFor = (does: Does) => TOOLS.find(t => (t.helps as readonly Does[]).includes(does))!.id;

export interface Dish { id: string; name: string; short?: string; price: number; pays: number; tasks: readonly Task[] }
export const DISHES = [
  { id: 'pizza', name: 'Pizza', price: 0, pays: 13, tasks: [
    { does: 'roll', of: 'dough', says: 'Roll the dough' }, { does: 'toss', of: 'dough', says: 'Toss it in the air', n: 3 }, { does: 'cover', of: 'pizza', says: 'Spread the sauce' },
    { does: 'place', of: 'pizza', says: 'Add the toppings', n: 7 }, { does: 'bake', of: 'pizza', says: 'Bake it' }] },
  { id: 'pancakes', name: 'Pancakes', price: 0, pays: 11, tasks: [
    { does: 'stir', of: 'batter', says: 'Stir the batter' }, { does: 'hold', of: 'batter', says: 'Pour three circles', n: 3 },
    { does: 'cook', of: 'pancake', says: 'Flip when golden', n: 3 }, { does: 'stack', of: 'pancakes', says: 'Stack them up' }] },
  { id: 'burger', name: 'Burger', price: 0, pays: 9, tasks: [
    { does: 'chop', of: 'tomato', says: 'Slice the tomato' }, { does: 'cook', of: 'patty', says: 'Grill the patties', n: 2 },
    { does: 'stack', of: 'burger', says: 'Build the burger' }] },
  { id: 'fries', name: 'Fries', price: 30, pays: 9, tasks: [
    { does: 'cover', of: 'potato', says: 'Peel the potato' }, { does: 'chop', of: 'potato', says: 'Slice it', n: 6 },
    { does: 'hold', of: 'fries', says: 'Fry till golden', n: 2 }, { does: 'cover', of: 'salt', says: 'Shake on the salt' }] },
  { id: 'cheese', name: 'Grilled Cheese', short: 'Cheese', price: 30, pays: 10, tasks: [
    { does: 'cover', of: 'butter', says: 'Butter the bread' }, { does: 'stack', of: 'cheese', says: 'Layer it up' },
    { does: 'cook', of: 'sandwich', says: 'Flip when golden', n: 1 }, { does: 'chop', of: 'sandwich', says: 'Cut it', n: 2 }] },
  { id: 'tacos', name: 'Tacos', price: 45, pays: 11, tasks: [
    { does: 'chop', of: 'onion', says: 'Chop the onion' }, { does: 'stir', of: 'mince', says: 'Fry the beef' }, { does: 'crush', of: 'avocado', says: 'Mash the avocado' },
    { does: 'place', of: 'tacos', says: 'Fill the shells', n: 6 }] },
  { id: 'cookies', name: 'Cookies', price: 45, pays: 10, tasks: [
    { does: 'stir', of: 'dough', says: 'Mix the dough' }, { does: 'place', of: 'cookies', says: 'Spoon out the cookies', n: 6 },
    { does: 'cover', of: 'chips', says: 'Sprinkle chocolate chips' }, { does: 'bake', of: 'cookies', says: 'Bake them' }] },
  { id: 'nuggets', name: 'Chicken Nuggets', short: 'Nuggets', price: 45, pays: 11, tasks: [
    { does: 'chop', of: 'chicken', says: 'Cut up the chicken' }, { does: 'crush', of: 'crackers', says: 'Crush the crackers' }, { does: 'cover', of: 'crumbs', says: 'Coat with crumbs' },
    { does: 'hold', of: 'nuggets', says: 'Fry till golden', n: 2 }] },
  { id: 'waffles', name: 'Waffles', price: 50, pays: 12, tasks: [
    { does: 'stir', of: 'batter', says: 'Mix the batter' }, { does: 'hold', of: 'waffle', says: 'Press till golden', n: 2 },
    { does: 'trace', of: 'syrup', says: 'Drizzle berry syrup' }, { does: 'place', of: 'waffles', says: 'Add the berries', n: 5 }] },
  { id: 'spaghetti', name: 'Spaghetti & Meatballs', short: 'Spaghetti', price: 60, pays: 12, tasks: [
    { does: 'stir', of: 'meatball', says: 'Roll the meatballs', n: 3 }, { does: 'simmer', of: 'pasta', says: 'Boil the pasta' },
    { does: 'stir', of: 'sauce', says: 'Stir the sauce' }, { does: 'fold', of: 'twirl', says: 'Twirl it on the plate' }] },
  { id: 'corndogs', name: 'Corn Dogs', price: 60, pays: 12, tasks: [
    { does: 'stir', of: 'cornmeal', says: 'Mix the batter' }, { does: 'hold', of: 'corndogs', says: 'Fry till golden', n: 2 },
    { does: 'trace', of: 'mustard', says: 'Zigzag the mustard', n: 2 }] },
  { id: 'omelette', name: 'Omelette', price: 70, pays: 12, tasks: [
    { does: 'crack', of: 'egg', says: 'Crack the eggs' }, { does: 'stir', of: 'eggs', says: 'Swirl them in the pan' },
    { does: 'place', of: 'omelette', says: 'Add the fillings', n: 5 }, { does: 'fold', of: 'omelette', says: 'Fold it over', n: 4 }] },
  { id: 'panini', name: 'Panini', price: 80, pays: 13, tasks: [
    { does: 'chop', of: 'tomato', says: 'Slice the tomato' }, { does: 'stack', of: 'panini', says: 'Fill the bread' },
    { does: 'hold', of: 'panini', says: 'Press till golden', n: 2 }] },
  { id: 'donuts', name: 'Donuts', price: 90, pays: 14, tasks: [
    { does: 'beat', of: 'dough', says: 'Knead the dough', n: 8 }, { does: 'place', of: 'donuts', says: 'Cut out the rings', n: 5 },
    { does: 'cook', of: 'donut', says: 'Flip when golden', n: 3 }, { does: 'cover', of: 'glaze', says: 'Glaze it' }] },
  { id: 'burrito', name: 'Breakfast Burrito', short: 'Burrito', price: 90, pays: 14, tasks: [
    { does: 'cook', of: 'bacon', says: 'Fry the bacon', n: 3 }, { does: 'stir', of: 'eggs', says: 'Scramble the eggs' },
    { does: 'place', of: 'burrito', says: 'Fill the tortilla', n: 5 }, { does: 'fold', of: 'burrito', says: 'Wrap it up', n: 5 }] },
  { id: 'cupcakes', name: 'Cupcakes', price: 100, pays: 15, tasks: [
    { does: 'crack', of: 'egg', says: 'Crack the eggs' }, { does: 'stir', of: 'batter', says: 'Mix it' },
    { does: 'bake', of: 'cupcakes', says: 'Bake them' }, { does: 'cover', of: 'frosting', says: 'Frost the top' }] },
  { id: 'musubi', name: 'Spam Musubi', short: 'Musubi', price: 100, pays: 15, tasks: [
    { does: 'chop', of: 'spam', says: 'Slice the Spam' }, { does: 'cook', of: 'spam', says: 'Fry the slices', n: 3 },
    { does: 'stack', of: 'musubi', says: 'Put it on the rice' }, { does: 'fold', of: 'nori', says: 'Wrap the seaweed', n: 5 }] },
  { id: 'pretzels', name: 'Soft Pretzels', short: 'Pretzels', price: 100, pays: 18, tasks: [
    { does: 'beat', of: 'dough', says: 'Knead the dough', n: 8 }, { does: 'trace', of: 'pretzel', says: 'Twist it' },
    { does: 'simmer', of: 'pretzels', says: 'Boil them a moment' }, { does: 'cover', of: 'coarse', says: 'Shake on the salt' },
    { does: 'bake', of: 'pretzels', says: 'Bake them' }] },
  { id: 'friedrice', name: 'Fried Rice', short: 'Rice', price: 110, pays: 16, tasks: [
    { does: 'chop', of: 'carrot', says: 'Slice the carrot', n: 6 }, { does: 'stir', of: 'eggs', says: 'Scramble the eggs' },
    { does: 'toss', of: 'rice', says: 'Toss it in the wok', n: 9 }] },
  { id: 'mac', name: 'Mac & Cheese', short: 'Mac', price: 110, pays: 16, tasks: [
    { does: 'simmer', of: 'macaroni', says: 'Boil the macaroni' }, { does: 'stir', of: 'melt', says: 'Melt the cheese' },
    { does: 'cover', of: 'cheddar', says: 'Sprinkle on more' }, { does: 'bake', of: 'mac', says: 'Bake it' }] },
  { id: 'smores', name: 'S\'mores', price: 120, pays: 16, tasks: [
    { does: 'chop', of: 'chocolate', says: 'Break up the chocolate', n: 4 }, { does: 'hold', of: 'marshmallow', says: 'Toast marshmallows', n: 2 },
    { does: 'stack', of: 'smores', says: 'Squish it together' }] },
  { id: 'ramen', name: 'Ramen', price: 120, pays: 17, tasks: [
    { does: 'chop', of: 'scallion', says: 'Slice the scallions', n: 6 }, { does: 'simmer', of: 'noodles', says: 'Boil the noodles' },
    { does: 'hold', of: 'broth', says: 'Pour to the line', n: 1 }, { does: 'place', of: 'ramen', says: 'Add the toppings', n: 6 }] },
  { id: 'sushi', name: 'Sushi', price: 130, pays: 18, tasks: [
    { does: 'cover', of: 'rice', says: 'Spread the rice' }, { does: 'place', of: 'sushi', says: 'Lay the filling', n: 5 },
    { does: 'fold', of: 'sushi', says: 'Roll it up', n: 5 }, { does: 'chop', of: 'sushi', says: 'Slice it evenly', n: 6 }] },
  { id: 'croissants', name: 'Croissants', price: 140, pays: 20, tasks: [
    { does: 'beat', of: 'butter', says: 'Beat the butter flat', n: 8 }, { does: 'fold', of: 'butter', says: 'Fold it in the dough', n: 5 },
    { does: 'trace', of: 'crescent', says: 'Roll up crescents', n: 3 }, { does: 'cover', of: 'wash', says: 'Brush on some egg' },
    { does: 'bake', of: 'croissants', says: 'Bake them' }] },
  { id: 'sundae', name: 'Ice Cream Sundae', short: 'Sundae', price: 150, pays: 18, tasks: [
    { does: 'stack', of: 'sundae', says: 'Stack the scoops' }, { does: 'trace', of: 'fudge', says: 'Drizzle the fudge' },
    { does: 'place', of: 'sundae', says: 'Add the treats', n: 6 }] },
  { id: 'cheesecake', name: 'Cheesecake', price: 160, pays: 20, tasks: [
    { does: 'crush', of: 'crackers', says: 'Crush the crackers' }, { does: 'stir', of: 'cheese', says: 'Stir the cream cheese' },
    { does: 'trace', of: 'swirl', says: 'Swirl in the berries' }, { does: 'bake', of: 'cheesecake', says: 'Bake it' }] },
  { id: 'ribs', name: 'BBQ Ribs', short: 'Ribs', price: 170, pays: 21, tasks: [
    { does: 'cover', of: 'rub', says: 'Rub on the spices' }, { does: 'bake', of: 'ribs', says: 'Smoke them slowly' },
    { does: 'cover', of: 'bbq', says: 'Brush on the sauce' }, { does: 'chop', of: 'ribs', says: 'Cut between bones', n: 5 }] },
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

/** The cookbook's chapters (book.ts), which some kitchens pay more for (perks.ts) */
export const MEALS = {
  Breakfast: ['pancakes', 'waffles', 'omelette', 'donuts', 'burrito', 'croissants'],
  Lunch: ['burger', 'fries', 'cheese', 'tacos', 'nuggets', 'panini', 'musubi', 'corndogs', 'pretzels'],
  Dinner: ['pizza', 'spaghetti', 'mac', 'friedrice', 'ramen', 'sushi', 'ribs', 'steak'],
  Dessert: ['cookies', 'cupcakes', 'smores', 'sundae', 'cheesecake', 'pie', 'birthday', 'wedding']
} as const satisfies Record<string, readonly DishId[]>;

/** Who there is to cook for, from the other games (cast.ts), and what each likes best: every dish is somebody's */
const LIKES: Record<string, DishId | [DishId, DishId]> = {
  Snail: ['spaghetti', 'croissants'], Duck: ['cheese', 'mac'], Cat: 'sushi', Owl: 'cookies', Robot: ['donuts', 'pretzels'],
  Jester: ['birthday', 'cheesecake'], Knight: 'steak', Queen: ['cupcakes', 'omelette'], Wizard: 'ramen', Dragon: ['burger', 'smores'],
  Starfish: 'tacos', Crab: 'musubi', Pufferfish: 'panini', Shark: ['nuggets', 'corndogs'], Octopus: ['pancakes', 'friedrice'],
  Turtle: 'pizza', Penguin: ['sundae', 'waffles'], Frog: 'wedding', Rabbit: ['pie', 'burrito'], Cheetah: ['fries', 'ribs'],
  Hamster: ['cookies', 'mac'], Parrot: 'tacos', Raccoon: ['pizza', 'donuts'], Vampire: ['spaghetti', 'steak'], Genie: ['cupcakes', 'sundae'],
  Mole: ['pie', 'cookies'], Bulldog: ['burger', 'ribs'], Pirate: 'musubi', Moose: ['pancakes', 'smores'], Lion: ['steak', 'cheesecake'],
  Gnome: 'pretzels', Pelican: ['sushi', 'tacos'], Bear: ['donuts', 'waffles'], Seal: ['corndogs', 'sundae'], Ninja: ['ramen', 'friedrice']
};
export const GUESTS: readonly { is: Character; likes: readonly DishId[] }[] = Object.values(CASTS).flat().map(is => ({ is, likes: [LIKES[is.name]].flat() }));

/** What each does for the rush is in perks.ts */
export const STYLES = [
  { id: 'flat', name: 'First Flat', price: 0 },
  { id: 'cottage', name: 'Cottage', price: 200 },
  { id: 'diner', name: 'Diner', price: 300 },
  { id: 'truck', name: 'Food Truck', price: 400 },
  { id: 'seaside', name: 'Seaside', price: 500 },
  { id: 'camp', name: 'Campsite', price: 600 },
  { id: 'rooftop', name: 'Rooftop', price: 750 },
  { id: 'mountain', name: 'Mountain Top', price: 900 },
  { id: 'palace', name: 'Palace', price: 1100 },
  { id: 'space', name: 'Space Station', price: 1500 }
] as const;
export type StyleId = (typeof STYLES)[number]['id'];
/** For the walls and the counter; the first two are there already */
export const PAINTS = ['mist', 'brown', 'white', 'sky', 'teal', 'blue', 'purple', 'pink', 'red', 'orange', 'yellow', 'lime', 'green', 'slate'] as const satisfies readonly Ink[];
export type Paint = (typeof PAINTS)[number];
export const PAINT_PRICE = 20;
const UPGRADES = [60, 180, 450];
/** How much each really helps a hand: the last is worth waiting for (Alex, 2026-12-31) */
export const HELPS = [0, 0.8, 1.5, 2.7] as const;
/** How good a tool can be: 0 as it was found, up to this */
export const FINEST = UPGRADES.length;

/** For the rush, and seen in it (extras.ts) */
export const EXTRAS = [
  { id: 'jar', name: 'Tip Jar', price: 300, says: 'Every tip is 50% bigger' },
  { id: 'radio', name: 'Radio', price: 200, says: 'Customers wait a while longer' },
  { id: 'cat', name: 'Shop Cat', price: 250, says: 'A perfect dish earns $3 more' },
  { id: 'board', name: 'Big Board', price: 250, says: 'More of them order today\'s dish' },
  { id: 'photos', name: 'Photo Wall', price: 200, says: 'Bigger tips for a favorite dish' },
  { id: 'clock', name: 'Wall Clock', price: 350, says: 'Stay open 30 seconds longer' }
] as const;
export type ExtraId = (typeof EXTRAS)[number]['id'];

/** Everything that is sold. Never change an `id` or raise a price: what was spent is worked out from these.
 * (They went up on 2026-12-31, before Alex, the only player, had bought anything) */
export const WARES: readonly { id: string; price: number }[] = [
  ...DISHES.filter(d => d.price).map(({ id, price }) => ({ id: `dish-${id}`, price })),
  ...TOOLS.flatMap(({ id }) => UPGRADES.map((price, i) => ({ id: `${id}-${i + 1}`, price }))),
  ...STYLES.filter(s => s.price).map(({ id, price }) => ({ id: `style-${id}`, price })),
  ...PAINTS.slice(2).map(ink => ({ id: `paint-${ink}`, price: PAINT_PRICE })),
  ...EXTRAS.map(({ id, price }) => ({ id: `extra-${id}`, price }))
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

export const hasExtra = (kept: Kept, id: ExtraId) => has(kept, `extra-${id}`);
export const levelOf = (kept: Kept, tool: ToolId) => {
  let level = 0;
  while (level < FINEST && has(kept, `${tool}-${level + 1}`)) level++;
  return level;
};
/** The next one up of a tool, if there is any */
export const nextOf = (kept: Kept, tool: ToolId) => WARES.find(w => w.id === `${tool}-${levelOf(kept, tool) + 1}`);
export const hasStyle = (kept: Kept, id: StyleId) => id === 'flat' || has(kept, `style-${id}`);
export const hasPaint = (kept: Kept, ink: Paint) => PAINTS.indexOf(ink) < 2 || has(kept, `paint-${ink}`);
/** What the kitchen is to look like, whatever was read back */
export const styleOf = ({ look }: Kept): StyleId => STYLES.find(s => s.id === look.style)?.id ?? 'flat';
export const paintOf = ({ look }: Kept, of: 'wall' | 'counter'): Paint => PAINTS.find(ink => ink === look[of]) ?? PAINTS[of === 'wall' ? 0 : 1];
/** The trophies still to win before the last dish */
export const stillToWin = (kept: Kept) => DISHES.filter(d => d.id !== LAST && !kept.trophies.includes(d.id)).length;
/** The last is theirs for good once it was made, however many more dishes there are to win by then */
export const canCook = (kept: Kept, id: DishId) => (id === LAST ? !stillToWin(kept) || kept.marks[LAST] !== undefined : !dishOf(id).price || has(kept, `dish-${id}`));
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
  // Not an upgrade before the one under it
  && TOOLS.every(({ id }) => !w.id.startsWith(`${id}-`) || nextOf(kept, id)?.id === w.id));

// ---- Marks
/** Perfect: this much right, or better */
const FULL = 0.9;
/** What to call it, in `SAYS`. Perfect is a step above three stars, and not the same thing (Alex, 2026-12-31) */
export const gradeOf = (score: number) => (score >= FULL ? 4 : score >= 0.75 ? 3 : score >= 0.5 ? 2 : score >= 0.25 ? 1 : 0);
export const starsFor = (score: number) => Math.min(3, gradeOf(score));
/** For a step done in parts: how they went on the whole, but only perfect when every one of them was (Alex, 2026-12-31). It went
 * by the average, and a "Great!" or two were lost in it */
export const wholeOf = (parts: readonly number[]) => {
  const mean = parts.reduce((a, b) => a + b, 0) / (parts.length || 1);
  return parts.every(p => p >= FULL) ? mean : Math.min(mean, FULL - 0.01);
};
export const SAYS = ['Oops', 'OK', 'Good', 'Great!', 'Perfect!'] as const;
export const PERFECT = 4;
/** For a whole dish. The trophy is what only a perfect one gets */
export const starsOf = (percent = 0) => (percent >= 85 ? 3 : percent >= 60 ? 2 : percent >= 30 ? 1 : 0);
/** Out of a hundred, which takes every step being perfect */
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
