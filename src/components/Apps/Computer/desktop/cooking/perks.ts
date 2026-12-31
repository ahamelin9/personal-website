// What each of Cooking Alex's kitchens does for Dinner Rush, while it is the one
// in use (Alex, 2026-12-31): so that which to cook in is a choice, and not only a
// look. Some are for a kind of food, some for the customers. Pure.
import { MEALS, styleOf, type DishId, type Kept, type StyleId } from './menu';

/** Today's dish pays this many times over */
const TODAY = 2;
export interface Perk {
  /** In the shop, and before a shift */
  says: string;
  /** Pays this many times over for these */
  dishes?: readonly DishId[];
  pays?: number;
  /** They wait so much longer */
  waits?: number;
  /** On top of the tip, for whoever is served while their bar is still green (FRESH in rush.ts). Not customers who come
   * faster, which was tried: the counter only fills up, and it earned less than no perk at all */
  quick?: number;
  /** On top of every tip */
  tip?: number;
  today?: number;
}
export const PERKS: Record<StyleId, Perk> = {
  flat: { says: 'It has a tap. It drips.' },
  cottage: { says: 'Cozy: breakfast dishes earn 50% more', dishes: MEALS.Breakfast, pays: 1.5 },
  diner: { says: 'Open late: lunch dishes earn 50% more', dishes: MEALS.Lunch, pays: 1.5 },
  truck: { says: 'On the go: $3 more while the bar is green', quick: 3 },
  seaside: { says: 'Sea air: everyone waits much longer', waits: 1.5 },
  camp: { says: 'S\'mores, ribs, burgers and steak earn double', dishes: ['smores', 'ribs', 'burger', 'steak'], pays: 2 },
  rooftop: { says: 'City lights: dinner dishes earn 50% more', dishes: MEALS.Dinner, pays: 1.5 },
  mountain: { says: 'Worth the climb: every tip is $4 bigger', tip: 4 },
  palace: { says: 'A royal treat: desserts earn double', dishes: MEALS.Dessert, pays: 2 },
  space: { says: 'Out of this world: today\'s dish pays x4', today: 4 }
};
export const perkOf = (kept: Kept) => PERKS[styleOf(kept)];
export const todayPays = (kept?: Kept) => (kept && perkOf(kept).today) ?? TODAY;
/** Is this one that the kitchen pays more for? */
export const isFavored = (kept: Kept, id: DishId) => !!perkOf(kept).dishes?.includes(id);
