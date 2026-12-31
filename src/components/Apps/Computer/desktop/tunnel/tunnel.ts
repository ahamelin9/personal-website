// Tunnel Hopper: an endless run through one tunnel after another (Alex,
// 2026-12-31). You hop by yourself and only steer, round the floor, up the
// walls and over the ceiling, with the tunnel turning under you. How far you
// get is the score, in feet. track.ts lays the way, play.ts has the rules,
// draw.ts the picture, themes.ts how each tunnel looks, people.ts who hops
// and in what, and shop.ts where the coins go.
import { BAR, drawBar, drawWords, how, isHeld, KEYS } from '../arcade';
import { textWidth } from '../font';
import { coinsWide, drawCoins } from '../market';
import type { Pen } from '../pen';
import { isGivenUp, type Host, type Program } from '../program';
import { createView, VIEW } from './draw';
import { canAfford, coinsOf, drawPortrait, figureOf, isTheirs, PEOPLE, personOf } from './people';
import { feetOf, introduce, newTunnel, stepTunnel, themeOf, type Heard } from './play';
import { createShop } from './shop';
import type { SoundName } from '../sounds';

/** Dots a finger goes for one tile round */
const DOTS = 15;
/** Dots from the middle where the mouse begins to turn it, and where it turns it as much as it can */
const MOUSE = { still: 14, full: 90 };
/** Seconds after the end before a press begins another: the finger is still steering */
const PAUSE = 0.9;
const SOUNDS: Partial<Record<Heard, SoundName>> = { hop: 'bounce', spring: 'boing', crack: 'snap', coin: 'coin', foe: 'alarm', aim: 'elsewhere', hit: 'miss', again: 'launch' };

/** The first screen: its plate, who hops between two arrows, and the shop's button, which is there after a game too */
const W = VIEW.w, PLATE = { x: 20, y: 5, w: W - 40, h: 121 }, WHO = { y: 34, h: 42, before: 30, after: W - 58, w: 28 }, SHOP = { x: PLATE.x, y: 131, w: PLATE.w, h: 18 };
const BEFORE = ['...x', '..xx', '.xxx', 'xxxx', '.xxx', '..xx', '...x'], AFTER = BEFORE.map(row => [...row].reverse().join(''));

const feet = (n: number) => `${n.toLocaleString('en-US')} ft`;

export const createTunnel = ({ disk, held, play, finger, pick }: Host): Program => {
  const kept = disk.tunnel, view = createView();
  /** Who is shown on the first screen, theirs yet or not */
  let shown = PEOPLE.findIndex(p => p.id === kept.who);
  let game = newTunnel(), toBeat = kept.far, from: number | undefined, mouse: number | undefined;
  const fresh = () => {
    game = newTunnel();
    toBeat = kept.far;
    from = mouse = undefined;
  };
  const go = () => {
    if (game.state === 'playing' || (game.lost && game.lost.time < PAUSE)) return;
    if (game.state === 'over') fresh();
    shown = PEOPLE.findIndex(p => p.id === kept.who);
    Object.assign(game, { state: 'playing', gift: personOf(kept.who).gift });
    introduce(game);
    play(themeOf(game).tune);
  };
  const turnTo = (by: number) => {
    shown = (shown + by + PEOPLE.length) % PEOPLE.length;
    const theirs = isTheirs(kept, PEOPLE[shown]);
    if (theirs) kept.who = PEOPLE[shown].id;
    play(theirs ? 'click' : 'nope');
  };
  /** The end of a game has been seen, so what is on its screen can be pressed */
  const over = () => !!game.lost && game.lost.time >= PAUSE;
  /** A press for something on the first screen, or the last */
  const pressed = (x: number, y: number) => {
    const dy = y - BAR;
    if ((game.state === 'waiting' || over()) && dy >= SHOP.y - 3 && dy < SHOP.y + SHOP.h + 4 && x >= SHOP.x - 2 && x < SHOP.x + SHOP.w + 2) pick();
    else if (game.state === 'waiting' && dy >= WHO.y - 5 && dy < WHO.y + WHO.h + 4 && x >= PLATE.x && x < PLATE.x + PLATE.w && Math.abs(x - W / 2) > 30) turnTo(Math.sign(x - W / 2));
    else return false;
    return true;
  };
  const drawShop = (pen: Pen) => {
    // Yellow when there is something in it to buy
    const mine = coinsOf(kept), left = Math.floor(W / 2 - (textWidth('Shop', true) + 8 + coinsWide(mine)) / 2);
    pen.box(SHOP.x, SHOP.y, SHOP.w, SHOP.h, canAfford(kept) ? 'yellow' : 'mist');
    pen.text('Shop', left, SHOP.y + 5, 'black', true);
    drawCoins(pen, mine, left + textWidth('Shop', true) + 8, SHOP.y + 5);
  };
  const drawFirst = (pen: Pen) => {
    const person = PEOPLE[shown], theirs = isTheirs(kept, person);
    pen.box(PLATE.x, PLATE.y, PLATE.w, PLATE.h, 'mist');
    pen.middle('Tunnel Hopper', W / 2, PLATE.y + 6, 'black', true);
    pen.middle(kept.far ? `Furthest ${feet(kept.far)}` : 'How far can you get?', W / 2, PLATE.y + 17, 'purple');
    for (const [x, art] of [[WHO.before, BEFORE], [WHO.after, AFTER]] as const) {
      pen.box(x, WHO.y, WHO.w, WHO.h, 'mist');
      pen.sprite(art, x + 12, WHO.y + 17, { x: 'black' });
    }
    pen.box(W / 2 - 24, WHO.y, 48, WHO.h, theirs ? 'sky' : 'silver', true);
    drawPortrait(pen, figureOf(person.id, kept.wears, 'up'), { x: W / 2 - 24, y: WHO.y, w: 48, h: WHO.h }, 0, !theirs);
    pen.middle(theirs ? person.name : `${person.name}: ${person.price} coins`, W / 2, WHO.y + WHO.h + 4, theirs ? 'black' : 'slate', true);
    pen.middle(person.says, W / 2, WHO.y + WHO.h + 15, 'slate');
    pen.middle(finger ? 'You hop by yourself: slide to go round' : 'You hop by yourself: arrows or mouse', W / 2, WHO.y + WHO.h + 28, 'black');
    // Whoever isn't theirs yet doesn't come along
    pen.middle(theirs ? how(finger, false) : `${finger ? 'Tap' : 'Space or click'} to go as the ${personOf(kept.who).name}`, W / 2, WHO.y + WHO.h + 39, 'black');
    drawShop(pen);
  };
  const isBest = () => toBeat > 0 && feetOf(game) > toBeat;
  return {
    width: VIEW.w,
    height: VIEW.h + BAR,
    fresh,
    loud: true,
    steers: true,
    follows: () => !finger && game.state === 'playing',
    shop: () => {
      // It is opened from the end of a game too, which is done with then
      if (game.state === 'over') fresh();
      const seen = () => { shown = PEOPLE.findIndex(p => p.id === kept.who); };
      return createShop({ wide: W, high: VIEW.h + BAR, kept, bought: () => { seen(); play('buy'); }, worn: seen, off: go });
    },
    playing: () => game.state === 'playing',
    pad: { ways: ['Left', 'Right'], acts: [{ label: 'Go', key: ' ' }] },
    key: key => {
      const plain = key.toLowerCase();
      if (plain === 'b' && (game.state === 'waiting' || over())) {
        pick();
        return;
      }
      if (plain === 'c' && game.state === 'waiting') {
        turnTo(1);
        return;
      }
      if (isHeld(new Set([key.length === 1 ? key.toLowerCase() : key]), [...KEYS.left, ...KEYS.right])) mouse = undefined;
      if (key === ' ' || key === 'Enter' || key.startsWith('Arrow')) go();
    },
    // A finger pulls whoever hops along with it, wherever it is on the screen (Alex: "scroll left or right at any point"). A mouse turns more the further it is from the middle
    pointer: (kind, x, y) => {
      if (isGivenUp(x, y)) {
        from = mouse = undefined;
        return;
      }
      if (kind === 'down' && game.state !== 'playing') {
        if (pressed(x, y)) return;
        go();
      }
      if (!finger) {
        mouse = game.state === 'playing' ? x - VIEW.w / 2 : undefined;
        return;
      }
      if (kind === 'down') from = x;
      else if (from !== undefined && game.state === 'playing') {
        game.drag += (x - from) / DOTS;
        from = x;
      }
      if (kind === 'up') from = undefined;
    },
    step: dt => {
      if (game.state === 'waiting' || (game.lost && game.lost.time > 1.3)) return 'rest';
      const way = Number(isHeld(held, KEYS.right)) - Number(isHeld(held, KEYS.left)), off = mouse ?? 0;
      const heard = stepTunnel(game, dt, way || Math.sign(off) * Math.min(1, Math.max(0, (Math.abs(off) - MOUSE.still) / (MOUSE.full - MOUSE.still))));
      const coins = heard.filter(h => h === 'coin').length;
      kept.earned += coins;
      kept.far = Math.max(kept.far, feetOf(game));
      for (const what of new Set(heard)) {
        const sound = what === 'theme' ? themeOf(game).tune : what === 'lost' ? (isBest() ? 'best' : 'over') : what === 'fire' || what === 'throw' ? themeOf(game).foe.sound : SOUNDS[what];
        if (sound) play(sound);
      }
      return 'changed';
    },
    draw: pen => {
      drawBar(pen, VIEW.w, { score: feet(feetOf(game)), said: '', unit: 'Best', level: kept.far });
      pen.within(0, BAR, VIEW.w, VIEW.h, pen => {
        view(pen, game, pose => figureOf(kept.who, kept.wears, pose));
        const { state, note, lost } = game, middle = VIEW.w / 2, mine = coinsOf(kept);
        if (state !== 'waiting') {
          const wide = coinsWide(mine) + 6;
          pen.rect(VIEW.w - wide, 0, wide, 11, 'black');
          drawCoins(pen, mine, VIEW.w - wide + 3, 2, 'white');
        }
        if (note && !lost) drawWords(pen, middle, 14, note.text, ...(note.says ? [note.says] : []));
        if (state === 'waiting') drawFirst(pen);
        else if (lost && over()) {
          drawWords(pen, middle, 56, isBest() ? 'New best!' : 'Game over', feet(feetOf(game)), `Coins: ${game.coins}`, how(finger, true));
          drawShop(pen);
        }
      });
    }
  };
};
