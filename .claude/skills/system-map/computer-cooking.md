---
name: computer-cooking
description: "Cooking Alex, Computer's cooking game: its dishes and steps, marks and trophies, Dinner Rush, money and the shop (recipes, tools, kitchens, paint, extras), adding a dish or a step, and changing prices or how hard it is."
---

# Cooking Alex

Computer's sixteenth game (Alex, 2026-12-31): thirty-one of Alex's favourite
meals, each made by hand in a few steps, and a restaurant that pays for the rest.
How games fit the small desktop is in [`computer-desktop.md`](computer-desktop.md).

## 1. How it plays

- **Cook**: any dish that is theirs, as often as they like, with nothing to hurry
  for but the step itself. Every step gets up to three stars, and says Oops, OK, Good, Great! or Perfect! (`SAYS`). Great! and Perfect! are both three
  stars, but a step is perfect only when every part of it was (`wholeOf`). Every step perfect is 100%: a rainbow "PERFECT!", a trophy on that dish for good, and $20 the first time.
- **The cookbook** is where a dish is picked: two pages each, with its picture, stars, trophy and who
  likes it best (♥) on the left, and what there is to do and a fun fact on the right. Tabs turn to a
  chapter, one for each meal (Breakfast, Lunch, Dinner, Dessert), and a swipe, the arrows on the pages' outer edges or the arrow keys to the next page. It opens at the first tab, All,
  the contents: every dish at once, by the meal, each with its stars or trophy beside it, or what it costs to learn. It scrolls. A tap there turns to its page, and Back there from it.
- **Dinner Rush**: 3 minutes, or 7 as a long shift. Up to three customers wait at the
  counter, each with a dish they want and less and less patience. Steps are shorter than in Cook.
  Better and sooner pays more, perfect doubles the tip, and a dish somebody likes most (♥)
  tips half as much again. Whoever is being cooked for never leaves, and a dish begun
  before closing time still counts.
- **The dish of the day** pays double in Dinner Rush (the price, not the tip; four times in the space station), and a third of the customers ask
  for it. It is on the title screen's chalkboard (a tap opens its page), and tagged x2 on an order. `dailyOf` in `menu.ts`
  draws it from the date, out of what they can make, never the same two days running, so there is nothing to look after. Serving it once gives the game its star in Games (`daily.ts`).
- **The customers are the other games' characters** (`cast.ts`), and say hello in
  their own voices. Every dish is somebody's favourite; there are more dishes than characters, so some have two.
- **The shop**: recipes (sold in the book too), three upgrades for each of six tools, ten kitchens (some
  outdoors), paint for the walls and the counter, and six extras, which stand between the customers in the
  rush and each make it pay a little more (`WORTH` in `rush.ts`). A better tool gives more room for error (`HELPS`), and looks
  better: dented and stained, then steel, then trimmed with gold, then crystal, with a name of its own (Dragon Pan).
- **The kitchen in use has a perk for the rush** (`perks.ts`): some pay more for a kind of food, marked with a green + on the order, and some are
  about the customers. The shop and the screen before a shift say which. The first flat has none.
- **The wedding cake is the last dish**: never sold, won with the other thirty trophies, and theirs for good once they have made it, however many dishes come after.

## 2. Files, in `desktop/cooking/`

| File | Holds |
|---|---|
| `menu.ts` | The dishes and their steps, all that is sold and for how much, money, stars, percent and trophies |
| `steps.ts` | Thirteen of the seventeen things a hand does (chop, crack, stir, hold, cook, bake, simmer, roll, cover, place, stack, fold, decorate), each a small game that ends with a score from 0 to 1. `HOW` is what it says first |
| `moves.ts`, `moves-art.ts` | The other four, and how they look: `beat` (keep time), `trace` (follow a line), `toss` (catch what comes down) and `crush` (tap it to bits) |
| `pastry.ts` | The lines that are traced (`LINES`), and croissants and pretzels, which are drawn along them, so what was traced is what is baked |
| `hands.ts` | What every step is built from: what it is given, its marks, the word over it, a hold |
| `rush.ts` | Dinner Rush: who comes, how long they wait, what they pay |
| `art.ts`, `food.ts`, `kitchen.ts` | How the steps, the finished dishes, and the kitchens and tools look |
| `book.ts` | The cookbook: `CHAPTERS`, the fun `FACTS`, its pages and its contents |
| `setting.ts` | Where each step is done (`settingOf`): on the counter from above, on the hob, or in front of the wall close up, in their own kitchen and paint. And steam, spitting fat and what flies up (`createBursts`) |
| `shop.ts` | What the shop shows, and what can be done with what is marked |
| `scroll.ts` | A list longer than its page (the contents, the recipes, the kitchens): by a finger, the wheel (`Program.scroll`), its bar, or the keys, which keep the marked one in sight |
| `perks.ts` | What each kitchen does for the rush, and says of itself |
| `extras.ts` | How the extras look, and where they stand in the rush |
| `cooking.ts` | The game: its screens, buttons, keys, and what is drawn |

- **`want()`** on a step is what a perfect cook would do at that moment. The tests
  play every step of every dish by it, and `computer-bots.mjs cooking` plays by it with
  mistakes. A new step needs one, a tool that helps with it (`TOOLS`) and words in `HOW`.
- **A line is marked by the worst half of each part of it** (`trace`): by the average, straight through a zigzag was nearly perfect. And it has to be
  taken hold of at its end first, or a finger sliding over from the last line spoiled the next.
- **A new dish** is a row in `DISHES`, a picture in `food.ts`, a place in its meal (`MEALS`), a fact in `FACTS` (looked up,
  and worded as a claim if it is only that; a test keeps it on the paper), and somebody
  who likes it in `LIKES` (a test counts them). Its steps are the ones above with a new `of`, which
  `art.ts` has to know how to draw: look with `computer-cooking-steps.mjs`, as food the colour of the board or the tray is lost on it.
  If its meal gets another row in the contents, everything after it moves down, and `computer-check.mjs` taps the pizza there.
- **Never change an `id` or raise a price**: money is all that was ever earned less what
  was bought, as Frogger's coins, so that two tabs can be put together. (Prices went up once, on 2026-12-31, before Alex, the only player, had bought anything.)
- **A new kitchen** is a row in `STYLES`, a perk in `perks.ts`, a drawing in `kitchen.ts` and the grain of its counter in `setting.ts`. It is also seen close up, behind every step, so look at both.
  A guide drawn over it needs an edge: the walls come in every color, and a white line was lost on the white one.

## 3. How hard it is, and what things cost

`node .claude/skills/know-how/computer-bots.mjs cooking`, `cooking:new` and
`cooking:practised` for every dish, and `cooking:spend` for how long it takes to buy everything, `cooking:kitchens` for what the perks are worth. On 2026-12-31:

| | Perfect | A short shift | A long one |
|---|---|---|---|
| A new cook, nothing bought | 6 in 100 | $159 | $365 |
| A new cook, everything bought | 30 in 100 | $514 | $1,132 |
| A practised cook, nothing bought | 25 in 100 | $168 | $414 |
| A practised cook, everything bought | 65 in 100 | $658 | $1,314 |

- They know what to do and only do it a little wrong, so somebody's
  first evening is harder than this. Everything in the shop is about $15,100, and $6,250 of that is kitchens.
- Spending as they go, a cook owns all of it after 33 to 38 short shifts, and every recipe after 12 to 13 if those come first, or 19 to 21 if
  the cheapest thing does. It was 14 to 18: Alex took $152 on a first shift and felt it would go quickly. If it does again, add more to buy, never a higher price.
- The third upgrade costs far more than the second ($450, $180) and is a bigger step up than either of the others, so that it is worth saving for.
- **What a dish pays goes with how long it takes** (`cooking:new` says both). Pancakes, the burger and grilled cheese take longest for their
  price, so they went up a dollar or more on 2026-12-31. What a dish `pays` can change at any time; what it costs can't.
- Until then the bots waited for another go whenever they were late, which made anything that moves look slow and easy. Now they press late, as
  people do, and earn on a first shift about what Alex did.
- **A dearer kitchen has a better perk** (`cooking:kitchens`): from about 5% more a shift for the cottage to 20% or more for the space station.
  Customers who come faster were tried for the food truck, and it earned less than no perk at all: the counter only fills up.
- The dish of the day adds about a quarter to a shift with nothing bought, and under a tenth with everything. It pays double
  because at 1.5 it added nothing in the end: a cheap dish took the place of a dear one.
- At first a new cook was perfect 83 times in 100, and it was nothing special. Then it went by a step's average, which hid a "Great!" or two.
  **Every dish has to be possible to do perfectly**, as the last one takes all the other trophies: look at `cooking:practised`, dish by dish, after any
  change here. The burger is the hardest (4 in 20 with everything), and was 1 in 20 until each layer got more room.
  Room for error in `steps.ts` and `moves.ts`, and `FULL` in `menu.ts` are what to change.

## 4. Decisions

All Alex's, 2026-12-31.

1. **Food Alex likes**: panini, Spam musubi, cookies, steak and nuggets went in, dumplings came out,
   and the meatballs go with the spaghetti.
2. **Trophies and money are different things**: Cook is for getting good and for trophies, the rush
   for money, so that neither is only a way to the other.
3. **What is bought shows**: better tools look cleaner and nicer, and the kitchen can be changed and painted.
4. **Decorating a cake can't be done wrong.** As many as they like go on, and it is shown as they made it.
5. **Every step is in a real kitchen, and things move** (it was a plain colour, and Alex asked for Cooking
   Mama and Dave the Diver): a tray goes into the oven in mitts and comes out steaming, food drops into the pan and spits,
   eggs fall, flour flies, and the cook hops for three stars. None of it is waited for
   but the oven, whose clock starts when the door is shut. Behind something done close up, the wall is
   bigger and has no black in it, so what is in front, edged in black, stands out.
   Food the colour of the first counter, brown, goes on a board.
6. **The menu is a book, and the grid its contents** (Alex, thinking of the gun shop's catalogue in Red Dead
   Redemption 2). It opens at the grid: once Alex had played it, seeing all the food first was better. The arrows were
   by the button at first, where nobody looked. Its chapters are the meals: "Quick" and "Dinner" looked alike to Alex, and a
   new food always has a meal, so there is never another tab to add.
7. **A tap only marks a thing in the shop**; buying is a press of its own, as in Frogger's Market.
8. **Recipes are in the shop as well as the book**: nobody would guess that they are bought in the book. No curry, and no treehouse kitchen.
9. **Three stars is not the same as perfect**: as in Cooking Mama, three are for doing very well, and perfect is for every bit of it.
10. **Kitchens do something, and not only look nice**: they are the dearest things there are, so which to cook in should be a choice.
11. **A new food brings a new thing to do** (croissants, cheesecake, corn dogs, pretzels and fried rice came with `beat`, `trace`, `toss` and `crush`), and
    then older dishes get it where it is what a cook would do: pizza dough is tossed, donuts kneaded, avocado mashed, syrup and fudge drizzled.
    A trophy won before a dish changed is kept.

**An idea not built**: a step to remember. A customer says an order once, and it is put together without looking. For Dinner Rush, if more variety is wanted.
