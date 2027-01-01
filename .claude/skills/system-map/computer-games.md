---
name: computer-games
description: "Computer's games (Snake, Bricks, Pac-Man, Tetris, Space Invaders, Word Processor, Frogger, Skiing, Mini Golf, Pong, Checkers, Chess, Connect 4, Solitaire, Mines, Cooking Alex, Tunnel Hopper, Chain Reaction, Pool, Cups): rules, levels, opponents, two players, scores, saved games, and changing how hard one is."
---

# Computer's games

The rules, levels, points and saved games of the games on Computer's small
desktop, and why each is as it is. The desktop itself, and adding a program to
it, are in [`computer-desktop.md`](computer-desktop.md).

## Contents

1. [What a player sees](#1-what-a-player-sees): the desktop, levels, opponents, two players
2. [Each game](#2-each-game)
3. [How levels work in the code](#3-how-levels-work-in-the-code)
4. [Changing how hard a game is](#4-changing-how-hard-a-game-is)
5. [Decisions](#5-decisions)

## 1. What a player sees

- **The desktop** has the games down the right: **Games ▸** (the rocket), then
  the three last played, the latest first (`disk.recent`). Note Pad and Paint
  are in a column of their own beside them; an open window can cover those, and
  the apple menu has them too. Games shows all of them
  at once over everything else, like a Mac's Launchpad, in the order of `GAMES`
  in `program.ts`. The game under it waits. **Back** is the only way out: with
  scrolling, a press beside them is too often a slip (Alex, 2026-12-31). It scrolls
  by itself, with a bar, from the sixteenth game on.
- **A game can have the whole screen**, by the button in its title (or a pinch or the
  wheel while nothing is being played). It never starts that way (Alex, 2026-12-31); the choice is kept.
- The **level select** is a grid with a small picture of each level. Those not
  reached yet are in grey with a padlock, and don't start. It opens from the
  four-tile button in the game's title or the toolbar, the Level button on the
  first screen, L, or the game's menu. It pauses the game under it, and Back
  returns to that.
- It says what ends the level marked ("To pass level 2: eat 10 apples"), and
  each game counts that down as it is played ("7 apples to go"). The best score
  is in that place when nothing is being played; Tetris has room for both.
- Under each level is the most points earned on that level, with a tick once it
  is passed, and the best whole game is at the foot. It was the best game *begun*
  there until 2026-12-30, so everything showed under level 1 (Alex). A game says
  its score as it passes a level: `reach(level, score)`.
- **Each level is worth a fifth more than the one before** (`worth` in
  `levels.ts`; Alex, 2026-12-31, as later ones are harder), said at the top of the level
  select (`pays`): Bricks, Snake, Space Invaders, Skiing, Pac-Man, and Frogger by the
  crossing within its world. Not by the whole level, or one good late level would
  swamp all before it. Left alone: Tetris's lines and Pac-Man's fruit, which go by the whole
  level already, golf, which goes by par, and Frogger's endless, whose score is rows.
- **A game opens at level 1**, however far anyone has got. One picked in the
  level select is where it starts, after a game over too, until its window is
  closed. The score starts at 0.
- **Against the computer** (Checkers, Chess, Connect 4, Pong, Chain Reaction, Pool, Cups) a level is an
  character, each better than the last. Every game has five of its own
  (`cast.ts`; each needs something to do in `antics.ts` too, for the loading
  screen, and a test says so): the Snail to the Robot at Checkers, a royal court at Chess, sea
  creatures at Connect 4, slow to fast animals at Pong, and a card table of them at Chain Reaction.
  Beating one lets the next in, and the level select counts the times beaten.
- **A tie** counts for neither, and all five of the game's characters hop across the screen to a march,
  once (`drawParade`): Alex wanted something hidden there. Pong can't tie.
  A stalemate says why it isn't a win, and offers **Take it back** to whoever was
  well ahead (`canTakeBack`), as does the same position three times: Alex had
  fifteen pieces and a mate in one, and thought it had to be a win.
- **Two players** share one screen. On a board, the player to move is at the
  bottom: it turns round after each move, or stays Still if the two sit facing
  the same way. At Pong each finger moves its own bat; there are also the
  same up and down arrows each, a pair on either side (Alex: arrows for one and
  words for the other looked odd), and on a keyboard W and S beside the arrows.
  At **Mini Golf** each plays a hole to its end, then the other does, going
  first by turns, as the second has seen the way; nine strokes is the most, and a
  card adds them up (`match`). The fewest wins. All five count the games each has
  won, from choosing 2 players until New or closing it: kept for longer, it would
  need a way to reset for the next pair.

## 2. Each game

After the last arrangement the levels go round again.

- **Bricks**: a wall from `WALLS` (`walls.ts`), drawn in letters; # is
  silver and takes two hits. From level 4 every other one is a **maze** of small
  bricks among steel (=), which never breaks: get the ball in through a gap and it
  clears them from the inside (Alex, off TikTok, 2026-12-31). Bricks marked *
  let out another ball, each brick makes a ball quicker (`WILD`), and the steel
  goes for the last five (`FEW`): without those three a maze took a pretend
  player up to eleven minutes. It flashes and says so first, as Alex took it for a
  fault. A ball there is only about as quick as on level 3, as the way in is hard
  enough (Alex): two to four minutes, and five or six is the most Alex wants. Time a new one
  with `computer-bots.mjs bricks:mazes`; a test looks for a way in to every brick. If a
  way in is still too hard to hit, widen it before slowing the ball more. A brick may drop a prize: W a wider bat, B another
  ball, S slower balls (`LUCK`, `LASTS`). Clearing a wall gives a life back, up
  to three.
- **Pac-Man**: a maze from `HALVES`, its colour and its fruit. A swipe up to `LATE` past
  a corner still takes it: he crosses a square in a seventh of a second, so Alex's
  thumb was often too late, which felt like a slow or wrong swipe. The mazes share the
  rows round the ghosts' house. The tests refuse a dead end, an open square of
  four, or a dot out of reach. One more life comes at 5,000 points (`EXTRA`).
- **Snake**: walls from `WALLS`, and a short snake again at each level. Eight
  apples, and two more each level up to twenty (`applesAt`). The row it starts
  along stays clear; the tests refuse dead ends. On level 1 an apple is worth ten points
  for going straight there, down to one for a long way round (`pointsFor`),
  counted in squares round the walls, so neither the pace nor a wall costs
  points. `paceOf` stops at twelve squares a second.
- **Tetris**: the pieces' colours and the speed. A game picked at level 3 or
  later begins with messy rows, two and then one more a level, up to five, a
  quarter of the well. Going up in a game adds none. Ten rows end a level: the
  game stops to say so and counts 3, 2, 1, a second each. Space drops a piece on
  a keyboard; there is no button for it.
- **Space Invaders**: a wave from `WAVES`, drawn in letters; # is armoured and
  takes two hits. Holding shoots. They speed up as they thin out, and a wave
  cleared gives a life back. Landing ends the game.
- **Word Processor** (Alex, 2026-12-30, in place of Asteroids): guess the word in
  six; not called Wordle, which is a trade mark, and with marks of its own (blue and
  square, orange and round) that don't need the colours told apart. **Today's word** comes from
  the date alone (`wordOfDay`, `words/rules.ts`), so there is no server and nothing to keep up: it goes
  through a shuffled list, two years to a round; October's are spooky, December's for Christmas. It is
  a surprise: what it is about and its length are not said (`MYSTERY`, `words/themes.ts`), and a gold star says it is done (Alex).
  **Free Play**, by theme and length, gives none twice until all have been had, nor the
  day's within a month. Every word ends with what it means, got or not. The words are ours, in `words/<theme>.ts`,
  `word|meaning|fact`: only facts that are sure. **To add some, put them under a line
  with the date** (`answers.ts`), or every day's word moves; a test says so.
  `computer-bots.mjs words` says how hard each length is.
- **Dictionary** isn't a game, so it is an icon under Paint (Alex). It opens on all 59,000 words, a
  letter at a time by its strip of A to Z (Alex: "so we can see everything"); **My words** has those
  played, and Play goes to the game (whose own My words comes back to them, by `turnTo`). They are WordNet's, in `public/dictionary/`, a file a
  letter, so it needs no outside service. `scripts/dictionary.mjs` makes them and leaves out slurs,
  swearing and anything about sex, whoever it is about (Alex: family friendly).
- **Frogger**: nine worlds of five crossings, three of them only for coins, each taller than the window, so the view goes up along
  with you (Alex, 2026-12-30). A plan in `crossings.ts` is a letter a row, and the rows are laid by a seed, the
  same every time. Each world brings one thing: a goose, ice that slides you one further, trains with a
  warning, currents, stars that fade, platforms that drift both ways; and in those from the Market, gates that
  drop, fairy rings that carry you ahead, and lasers. Each of the last three gives a warning first.
  - **Any dry square of the far side is home.** There were five small homes; Alex reached the grass
    beside one and lost, which felt wrong.
  - A **creature** lives on some of the grass (Alex: "come at you to attack"). It wakes when you are on
    its grass, hops after you, always more slowly than you can, and never leaves it. After a loss you start from the last
    grass with nobody living on it.
  - Finishing a world wins somebody to hop as (`HOPPERS`): another look, hop and cheer, and no other
    difference, so scores stay fair.
  - **Coins** (`coins.ts`; Alex, 2026-12-30) lie off the easy way, some ride on a log, and a gem worth five
    lies where a creature lives: going for one is a risk you choose. They are yours at once, even if you lose, come back
    each game, and never add to the score.
  - **The Market** (`market.ts`) sells three worlds and six characters. What was free stays free: locking
    it would feel like losing it. A first press shows what something is, and Buy is a press of its own.
    The disk keeps all the coins ever found and the `id`s bought, and works out what is left, so two tabs
    can be put together: **never raise a price or change an `id`**, or a player loses coins or what they bought. A crossing holds about ten coins, so half
    of them buys the first character in five crossings and the Castle in fifteen.
  - **Endless** lays rows for ever, harder as it goes, a stretch of one world that is yours and then another. The view creeps on, there is
    one life, and the score is the furthest row.
  - A tap hops on, and a swipe is one hop however long, as in Crossy Road: reading one finger as many
    turns, as Snake does, hopped Alex several squares at once.
  - To add a crossing or a world, change `WORLDS` and `LOOKS`; to sell somebody, add to `HOPPERS` with `sold`. The Market shows three to a row and
    has no room for a fourth row. Mind the ground's colour: the frog is lime (`frogger-crossings.mjs` shows them all). The tests play every crossing, and endless mode
    from three seeds, to prove there is a way over. `computer-bots.mjs frogger:careful` (or `hurried`, `greedy`, `endless`) says how hard,
    and what it pays. A bot that stops at a wall without losing a life is lost, not beaten.
- **Skiing**: `laySlope` picks a way down first, then puts trees and rocks
  beside it, so there is always one (`CLEAR`; tested). Gates in a row are worth
  more. The yeti is slower than going straight down.
- **Bricks, Pong, Space Invaders and Skiing follow a mouse** anywhere on the
  page while they are played (`follows`): Alex kept slipping off the bottom of the window.
- **Mini Golf**: seven worlds of nine holes (`courses.ts`, Alex, 2026-12-30). The
  Park is plain; each other world brings its own thing: a tide, ice, launch pads and lava,
  ghosts, bouncy buttons and windmills, planets and wormholes. Its level select is a list of the worlds
  with a picture of each, one open at a time to show its holes (`worlds.ts`, on the list it shares with Frogger, `worldlist.ts`). Every world
  is open from the start, and its holes one after the other. The world keeps the
  best round, a hole the fewest strokes. After the ninth comes the next world.
  The **ninth is a final** (Alex: like the last boss in Mario): bigger than the window (`BIG`),
  asking for all its world has taught. It isn't zoomed out, as the ball would be too
  small to see: the view shows the cup, goes back to the ball and follows it, with a small map.
  A **ghost** (`haunt`; a crab, a robot or an alien in later worlds) comes for a ball that lies
  still for `PATIENCE` seconds and throws it, at no stroke. Never before the first stroke, so there is time to look.
  To add a hole, run `computer-bots.mjs golf:3` (its world; `golf:last` for the finals): it says what a good and
  a poor hand take, for the par, and whether a ball can get stuck or out. A gap
  narrower than the ball traps it.
  Press anywhere, pull back and let go.
  A thumb slips as it lifts, so the pull is taken from just before (`SLIP`).
  There are no lives: a hole is worth 100 at par, less for each stroke over.
  A gate that slides has to leave the ball room at both ends, or it squeezes it
  through a wall (tested, and `stepGolf` puts back a ball that ever gets out).
- **Pong**: first to five.
- **Checkers**: American rules: taking is compulsory, and only a king goes back.
- **Chess**: all of it, with castling, taking in passing, a choice of piece for a
  pawn, and draws by three times the same, fifty moves or too few pieces.
- **Connect 4**: tap a column, or drag along the top and let go.
- **On a board** you go first. Tap a piece and a dotted square, or drag. A
  finger just beside a square that can be pressed means that one (`meant`).
  **Hint**, against the computer only, rings the best move it can find.
  **Taken** counts what each side has taken: simple on purpose (Alex), not a
  judgement of who is winning. Undo takes back your move and the answer. A game left part way is there next time:
  only its moves are kept, and played again on opening, so one that couldn't
  have been is dropped (`replay`).
- **Mines** has no levels: its best time would mean nothing across sizes.
  **Today** is one board a day, worked out from the date, begun from the green square, and shown first until it is won. Its
  best time is kept apart, as a board can be learned, and a lost one only shows the mine that was hit. **Free play** is the rest.
  `fair.ts` plays each board out before it is used, trying every way the mines
  could lie along the edge. About one in seven would need a guess, and is laid
  again, in a few milliseconds at most.
- **Daily** (Alex, 2026-12-31): Words, Mines, Cooking Alex and Tunnel Hopper wear a ribbon in Games until today's is done, then a star, silver for a
  word that was missed (`daily.ts`). Four or five games at most, or it is a chore. One more fits, if Alex wants it: a Solitaire
  deal that is sure to be winnable, or a hole of the day in Mini Golf. Not those about levels or somebody to beat.
- **Chain Reaction** (Alex, 2027-01-01: the board game with cards and chips, plus surprises), in `chain/`. Every card but the
  jacks is on the 10×10 board twice, the second straight through the middle (`twinOf`). Play a card, chip on its spot; five in a
  row twice wins, sharing one chip at most; corners count for both. Jacks say **Any** or **Off**, as nobody remembers which eye is which.
  A card with both spots covered says Swap, and that is no turn. Six **gold spots** hide a surprise (`POWERS`), and one that would do
  nothing gives another turn instead, so gold is never a let-down.
  - **Beating somebody brings their deck and chip** (`looks.ts`, `from`): worked out from the times beaten, so nothing more is kept. No money in it.
  - **Two players** share a screen, so the hand turns face down after each move until **Show my cards**.
  - **A move is made at once and shown after** (`rules.ts` says what `happened`, `chain.ts` plays it out as `acts`). A kept game is
    its seed and its moves. Nothing that explains a surprise may stay up once it is somebody's turn: it covered the spots.
  - **Luck has a say**, so the climb is gentle: a better player wins about 80, 67, 59, 54 and 45 in 100 against the five
    (`computer-bots.mjs chain`). Having them play games out in their heads made them hardly better and cost a phone half a second a turn.
  - Its name is ours: the board game's is a brand, so it isn't in the code.
- **Cooking Alex** has a file of its own: [`computer-cooking.md`](computer-cooking.md). So has **Tunnel Hopper**, the one with no levels: [`computer-tunnel.md`](computer-tunnel.md).
- **Pool** and **Cups**, with bets, places and a shop, share one: [`computer-pool.md`](computer-pool.md).
- **Solitaire**: drag a card, or tap it and it goes where it best fits. A card
  has to cover a third of a pile's width to land there. Undo goes all the way
  back. With every card open it finishes by itself. A game left part way is
  there next time (without its Undo). New asks first: new cards, the same
  again, or Cancel. A win says how long it took and the fastest so far. The clock
  runs from the first move while the window is in front, stops after a minute
  untouched, and goes on through Same cards, so knowing the cards is no help. It
  isn't shown during the game. A game kept from before the clock is never timed.

## 3. How levels work in the code

A game with levels:

- makes a `createLevels` (`levels.ts`) for its first screen, state `waiting`;
- calls `begin()` as a new game is made, `startAt` when a level is picked,
  `reach` as one begins, and `score` with its points. Only the furthest reached
  is saved;
- hands the desktop its `levels`: how to start one, what ends it (`goal`, a few
  words for a given level), and a small picture of each, 26 by 30 dots at most,
  so ten fit in Tetris's narrow window.

What is read back from the browser is checked first (`save.ts`, `readGame`). A
new kind of best score that is always at least the old one needs no reset:
Snake's went from one point an apple to between one and ten. **Put a new
arrangement last if you can**: bests are kept by level number, so the mazes put among
Bricks' walls (2026-12-31) left old bests beside other walls.

**The opponents** (`opponents.ts`, `think.ts`) are one search for all three
boards, given each one's `Rules` (`checkers.ts`, `chess.ts`, `connect.ts`) and a
`Skill`: how many moves ahead (`deep`), how far off it judges (`slip`), how
often it plays anything at all (`wild`), and the share of moves it overlooks, its
own and yours (`miss`). Hint uses `BEST`, better than any of them. It is a generator that `board.ts` runs
for a few milliseconds a frame, so the picture never waits for it, and it stops
at `MOST` positions. Nothing runs while it is your turn.

## 4. Changing how hard a game is

- **Look at everything that counts by the number you change.** Snake's pace
  went up with each apple, so going from eight apples to twenty put most of
  level 7 at fifteen squares a second. The tests passed, and so did a bot, which
  has no reflexes to outrun (2026-12-29).
- **Measure before and after**, with players that make mistakes:

  ```bash
  node .claude/skills/know-how/computer-bots.mjs           # all of them, a few minutes
  node .claude/skills/know-how/computer-bots.mjs snake     # one of them
  node .claude/skills/know-how/computer-bots.mjs bricks:mazes   # how long each maze takes
  node .claude/skills/know-how/computer-bots.mjs chess:4   # the 4th opponent against the 5th
  node .claude/skills/know-how/computer-bots.mjs chess:casual   # one person against all five
  ```

  Run several at once, one game or person each.
- **Opponents are measured against people, not each other.** Each beat the one
  before nicely, yet Alex, who knows some chess, found its level 1 hard: it
  played at random now and then but never overlooked a free piece, and someone
  who broke even with it lost 59 of 60 to level 2 (2026-12-29). Now the easy ones
  overlook things (`miss`), and the casual person wins about 4 in 5 at level 1,
  2 in 3 or more at level 2 (Alex: "a bit of challenge"), under half at 3, and
  hardly ever at 5.
  Connect 4 begins harder, where its level 3 was: Alex found the first two too
  easy there. Its level 5 should be beatable, only less often than the rest.
- They compare one version with another. They can't say how hard it feels: ask
  Alex, who plays on a phone.
- **See it** with `computer-pictures.mjs`: any game, at any level, after any
  keys, in one picture.
- **A bot that plans well makes a level look easy.** At Frogger one that looks
  some hops ahead loses next to nothing, and one that looks at the next hop alone is
  closer to a player: it gets about 70 rows into endless mode (2026-12-30). At Pong the last opponent loses about 3 matches in 20 to a good player;
  at none in 20 it was no fun to reach.

## 5. Decisions

All Alex's, 2026-12-29 unless it says otherwise, mostly from playing on a
phone, but for how 8 to 10 are done.

1. **Levels that change the arrangement, a choice of where to start, and
   padlocks on those ahead.** Unless one is picked it is level 1: a game used to
   open where it was left, and someone handed the phone would get level 7. The
   choice was ◀ ▶ arrows on the first screen at first; Alex looked for a button
   and a grid, so there is one way to pick, and it can be reached mid-game. A
   level ahead shows its picture in grey: something to play towards.
2. **Say what ends a level, and count it down.** Alex couldn't tell whether
   Snake meant filling the screen.
3. **Tetris stops at a new level**, for a full three seconds: it had gone
   straight on, with nothing to say so. It got its messy rows because its
   levels looked like no more than new colours; seven rows looked too hard, so
   five at most.
4. **No Drop button**: a thumb hit it by accident.
5. **Solitaire** came with the levels: the other games are about being quick,
   and it needs no keys. No clock shows, as it is the one with no hurry.
6. **A score has to be able to differ.** Snake's was one point an apple, so
   everyone who passed a level had the same.
7. **Lives can be won back in Bricks**, and Pac-Man's extra one comes at 5,000,
   not 10,000, which was about level five.
8. **Nine more games, and a rocket for them all.** Fifteen icons would fill the
   screen, and a folder hides them, so the three last played stay in sight. The games
   have the right-hand column to themselves, and the rocket is round with a
   caret after its name: in one column with the apps, as squares, they were hard
   to tell apart. The apple menu has Games instead of a list of fifteen, which was too tall.
9. **Opponents are characters, not Easy and Hard**: someone to beat next, and
   someone new in each game (Alex). The first screen says Play the computer and
   shows only who is up: all five beside it looked like buttons. The first
   makes real mistakes on purpose, so that anyone can win.
10. **A phone doesn't zoom under two fingers at Pong**: the app stops the page's
   zoom everywhere, and `shared` says a second finger is a player, not a pinch.
11. **A paused game counts 3, 2, 1 before it goes on** (Alex, 2026-12-30): it started the moment it was
   tapped. A bat, a ship or a way to go can be steered meanwhile; a turn or a hop waits, and is
   taken if it is still held at the end.
12. **Larger is the game's window filling the small screen**, from a button in its own title (Alex,
   2026-12-31). Moving the view in on the window was tried: it left half icons at the edges. Its button
   isn't on the page's toolbar either. On a phone the toolbar has one that puts the 3D keyboard and mouse away
   (off by default): the view then moves in past the black beside such a game, and Tetris is 1.6 times its first size.
13. **Frogger is good as it is** (Alex, 2026-12-30, after the coins and the Market). Alex will play on and
   say if anything should change, so ask before adding to it.
14. **Nothing goes or changes in a game without saying so first** (Alex, 2026-12-31): the steel of a
   maze went by design, silently, and Alex took it for a fault.

**An idea not built**: a maze in the shape of something, a rocket or a cat, broken from the inside.

**Another**: music for Bricks, a tune that builds as the wall comes down (`computer-desktop.md`, **Music**).
