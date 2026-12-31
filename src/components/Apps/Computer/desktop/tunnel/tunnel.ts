// Tunnel Hopper: an endless run through one tunnel after another (Alex,
// 2026-12-31). You hop by yourself and only steer, round the floor, up the
// walls and over the ceiling, with the tunnel turning under you. How far you
// get is the score, in feet. Endless is another way each time, and Daily the
// same one all day, with a best of its own. track.ts lays the way, play.ts has the rules,
// draw.ts the picture, themes.ts how each tunnel looks, people.ts who hops
// and in what, and shop.ts where the coins go.
import { BAR, drawBar, drawWords, how, isHeld, KEYS } from '../arcade';
import { textWidth } from '../font';
import type { Note } from '../notes';
import { drawStar } from '../daily';
import { coinsWide, drawCoins } from '../market';
import type { Pen } from '../pen';
import { isGivenUp, type Host, type Program } from '../program';
import { AIRS, HOME } from './airs';
import { createBand } from './band';
import { createView, VIEW } from './draw';
import { canAfford, coinsOf, drawPortrait, figureOf, isTheirs, PEOPLE, personOf } from './people';
import { DAY, feetOf, introduce, newTunnel, stepTunnel, themeOf, tunnelOf, type Heard } from './play';
import { createShop } from './shop';
import type { SoundName } from '../sounds';
import { dayOf } from '../words/rules';

/** Dots a finger goes for one tile round */
const DOTS = 15;
/** Dots from the middle where the mouse begins to turn it, and where it turns it as much as it can */
const MOUSE = { still: 14, full: 90 };
/** Seconds after the end before a press begins another: the finger is still steering */
const PAUSE = 0.9;
const SOUNDS: Partial<Record<Heard, SoundName>> = { spring: 'boing', crack: 'snap', aim: 'elsewhere', hit: 'miss', again: 'launch', near: 'near', awake: 'awake', gone: 'relief' };
/** Seconds between two coins that still go on up the same chord */
const IN_A_ROW = 1.2;
/** Seconds after the end before there is music again: what is said about it comes first */
const SILENT = 1.8;
/** Feet before the best where the music begins to rise to it, if it is far enough to be worth it */
const CLOSING = { from: 600, worth: 1200 };

/** The first screen: its plate, who hops between two arrows, and the shop's button, which is there after a game too */
const W = VIEW.w, PLATE = { x: 20, y: 5, w: W - 40, h: 121 }, WHO = { y: 34, h: 42, before: 30, after: W - 58, w: 28 }, SHOP = { x: PLATE.x, y: 131, w: PLATE.w, h: 18 };
const TABS = { y: PLATE.y + 3, h: 14, w: (PLATE.w - 8) / 2, x: [PLATE.x + 3, PLATE.x + 5 + (PLATE.w - 8) / 2] }, HALF = (SHOP.w - 4) / 2;
/** The button for the music, at the end of the shop's on the first screen */
const TUNES = { w: 22 }, NOTE = ['...xxxxx', '...x...x', '...x...x', '...x...x', '.xxx.xxx', 'xxxxxxxx', '.xx..xx.'];
const BEFORE = ['...x', '..xx', '.xxx', 'xxxx', '.xxx', '..xx', '...x'], AFTER = BEFORE.map(row => [...row].reverse().join(''));

const feet = (n: number) => `${n.toLocaleString('en-US')} ft`;

export const createTunnel = ({ disk, held, play, tones, finger, pick }: Host, now: () => Date = () => new Date()): Program => {
  const kept = disk.tunnel, view = createView();
  /** Who is shown on the first screen, theirs yet or not */
  let shown = PEOPLE.findIndex(p => p.id === kept.who);
  const today = () => dayOf(now());
  /** Whose tunnel it is, or none in Endless */
  let day: number | undefined;
  /** Today's is done, and it hasn't been said yet: whatever is said now comes first */
  let done = false;
  const best = () => (day === undefined ? kept.far : disk.daily.tunnel?.day === day ? disk.daily.tunnel.best ?? 0 : 0);
  let game = newTunnel(), toBeat = kept.far, from: number | undefined, mouse: number | undefined;
  /** Past the best, said or about to be */
  let past: 'now' | 'said' | undefined, coinsRunning = 0, coinAt = -Infinity;
  const band = createBand(() => {
    if (game.state !== 'playing') return { air: HOME };
    const theme = themeOf(game), { foe } = game;
    return { air: AIRS[theme.id], at: game.at, quick: theme.twist?.quick, dazed: game.dazed > 0, closing: past || toBeat < CLOSING.worth ? 0 : Math.max(0, 1 - (toBeat - feetOf(game)) / CLOSING.from), foe: !foe || foe.does === 'goes' ? undefined : foe.does === 'comes' ? 0 : 1 + foe.taken / theme.foe.shots.length };
  });
  /** In tune with the music, where there is anything to play such a thing on */
  const sing = (notes: Note[], or: SoundName) => { if (tones) tones(notes); else play(or); };
  /** A new tunnel: its own tune says so, or a jingle if there is to be no music */
  const enter = () => play(disk.tuneless ? themeOf(game).tune : 'rush');
  const fresh = () => {
    // It may be tomorrow by now
    if (day !== undefined) day = today();
    game = day === undefined ? newTunnel() : tunnelOf(day);
    toBeat = best();
    done = false;
    past = undefined;
    coinAt = -Infinity;
    from = mouse = undefined;
  };
  const go = () => {
    if (game.state === 'playing' || (game.lost && game.lost.time < PAUSE)) return;
    if (game.state === 'over' || (day !== undefined && day !== today())) fresh();
    shown = PEOPLE.findIndex(p => p.id === kept.who);
    Object.assign(game, { state: 'playing', gift: personOf(kept.who).gift });
    introduce(game);
    band.begin();
    enter();
  };
  const change = (daily: boolean) => {
    if (daily === (day !== undefined) && game.state === 'waiting') return;
    day = daily ? today() : undefined;
    fresh();
    band.stir();
    play('click');
  };
  const changeTunes = () => {
    disk.tuneless = !disk.tuneless;
    band.begin();
    play('click');
  };
  const turnTo = (by: number) => {
    shown = (shown + by + PEOPLE.length) % PEOPLE.length;
    const theirs = isTheirs(kept, PEOPLE[shown]);
    if (theirs) kept.who = PEOPLE[shown].id;
    band.stir();
    play(theirs ? 'click' : 'nope');
  };
  /** The end of a game has been seen, so what is on its screen can be pressed */
  const over = () => !!game.lost && game.lost.time >= PAUSE;
  /** A press for something on the first screen, or the last */
  const pressed = (x: number, y: number) => {
    const dy = y - BAR, onRow = dy >= SHOP.y - 3 && dy < SHOP.y + SHOP.h + 4;
    if (game.state === 'waiting' && dy >= 0 && dy < TABS.y + TABS.h + 3 && x >= PLATE.x && x < PLATE.x + PLATE.w) change(x >= W / 2);
    else if (over() && onRow && x >= SHOP.x - 2 && x < SHOP.x + HALF + 2) change(day === undefined);
    else if (game.state === 'waiting' && onRow && x >= SHOP.x + SHOP.w - TUNES.w - 1 && x < SHOP.x + SHOP.w + 3) changeTunes();
    else if ((game.state === 'waiting' || over()) && onRow && x >= SHOP.x - 2 && x < SHOP.x + SHOP.w + 2) pick();
    else if (game.state === 'waiting' && dy >= WHO.y - 5 && dy < WHO.y + WHO.h + 4 && x >= PLATE.x && x < PLATE.x + PLATE.w && Math.abs(x - W / 2) > 30) turnTo(Math.sign(x - W / 2));
    else return false;
    return true;
  };
  /** `x`: from there to the end of the row */
  const drawShop = (pen: Pen, x: number = SHOP.x, end = SHOP.x + SHOP.w) => {
    // Yellow when there is something in it to buy
    const mine = coinsOf(kept), wide = end - x, left = Math.floor(x + wide / 2 - (textWidth('Shop', true) + 8 + coinsWide(mine)) / 2);
    pen.box(x, SHOP.y, wide, SHOP.h, canAfford(kept) ? 'yellow' : 'mist');
    pen.text('Shop', left, SHOP.y + 5, 'black', true);
    drawCoins(pen, mine, left + textWidth('Shop', true) + 8, SHOP.y + 5);
  };
  const drawFirst = (pen: Pen) => {
    const person = PEOPLE[shown], theirs = isTheirs(kept, person);
    pen.box(PLATE.x, PLATE.y, PLATE.w, PLATE.h, 'mist');
    ['Endless', 'Daily'].forEach((name, i) => {
      const on = (day !== undefined) === (i === 1);
      pen.box(TABS.x[i], TABS.y, TABS.w, TABS.h, on ? 'purple' : 'silver', on);
      pen.middle(name, TABS.x[i] + TABS.w / 2, TABS.y + 4, on ? 'white' : 'black', on);
      if (i && isDone()) drawStar(pen, TABS.x[i] + TABS.w - 14, TABS.y + 1);
    });
    pen.middle(day === undefined ? (kept.far ? `Furthest ${feet(kept.far)}` : 'How far can you get?') : best() >= DAY.far ? `Done! Today's best ${feet(best())}` : `Reach ${feet(DAY.far)} for ${DAY.coins} coins`, W / 2, PLATE.y + 19, 'purple');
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
    drawShop(pen, SHOP.x, SHOP.x + SHOP.w - TUNES.w - 3);
    const at = SHOP.x + SHOP.w - TUNES.w, off = disk.muted || disk.tuneless;
    pen.box(at, SHOP.y, TUNES.w, SHOP.h, off ? 'silver' : 'mist');
    pen.sprite(NOTE, at + 7, SHOP.y + 5, { x: off ? 'slate' : 'purple' });
    // Struck out while there is none
    if (off) for (let i = 0; i < 11; i++) pen.rect(at + 6 + i, SHOP.y + 14 - i, 2, 1, 'red');
  };
  const isDone = () => disk.daily.tunnel?.day === today() && (disk.daily.tunnel.best ?? 0) >= DAY.far;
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
      band.stir();
      const seen = () => { shown = PEOPLE.findIndex(p => p.id === kept.who); };
      return createShop({ wide: W, high: VIEW.h + BAR, kept, bought: () => { seen(); play('buy'); }, worn: seen, off: go });
    },
    playing: () => game.state === 'playing',
    music: () => (game.lost && game.lost.time < SILENT ? undefined : band),
    pad: { ways: ['Left', 'Right'], acts: [{ label: 'Go', key: ' ' }] },
    key: key => {
      const plain = key.toLowerCase();
      if (plain === 'b' && (game.state === 'waiting' || over())) {
        pick();
        return;
      }
      if (plain === 't' && (game.state === 'waiting' || over())) {
        change(day === undefined);
        return;
      }
      if (plain === 'n' && game.state === 'waiting') {
        changeTunes();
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
      if (game.state === 'waiting' || (game.lost && game.lost.time > SILENT + 0.1)) return 'rest';
      const way = Number(isHeld(held, KEYS.right)) - Number(isHeld(held, KEYS.left)), off = mouse ?? 0;
      const heard = stepTunnel(game, dt, way || Math.sign(off) * Math.min(1, Math.max(0, (Math.abs(off) - MOUSE.still) / (MOUSE.full - MOUSE.still))));
      const coins = heard.filter(h => h === 'coin').length;
      kept.earned += coins;
      const far = feetOf(game);
      if (day === undefined) kept.far = Math.max(kept.far, far);
      else if (far > best()) {
        // Its star, and coins that are only given once: whoever is past it already has them
        if (best() < DAY.far && far >= DAY.far) {
          done = true;
          kept.earned += DAY.coins;
          play('best');
        }
        disk.daily.tunnel = { day, best: far };
      }
      if (!past && toBeat > 0 && far > toBeat) {
        past = 'now';
        // The music does it itself, in its own key, unless somebody is shooting
        if (disk.tuneless || game.foe) play('further');
        else band.cheer();
      }
      if (past === 'now' && !game.note && !game.lost) {
        past = 'said';
        game.note = { text: day === undefined ? 'New best!' : 'Best today!', left: 1.4 };
      }
      if (done && !game.note && !game.lost) {
        done = false;
        game.note = { text: 'Daily done!', says: `${DAY.coins} coins for you`, left: 2 };
      }
      for (const what of new Set(heard)) {
        const { foe } = themeOf(game), sound = what === 'lost' ? (isBest() ? 'tunnel-best' : 'tunnel-over') : what === 'foe' ? foe.comes : what === 'fire' || what === 'throw' ? foe.sound : SOUNDS[what];
        if (what === 'theme') enter();
        else if (what === 'hop') sing(band.hop(), 'bounce');
        else if (what === 'coin') {
          coinsRunning = game.time - coinAt < IN_A_ROW ? coinsRunning + 1 : 0;
          coinAt = game.time;
          sing(band.coin(coinsRunning), 'coin');
        }
        if (what === 'lost') {
          play(game.lost?.how === 'fell' ? 'tumble' : 'wham');
          band.begin();
        }
        if (sound) play(sound);
      }
      return 'changed';
    },
    draw: pen => {
      drawBar(pen, VIEW.w, { score: feet(feetOf(game)), said: '', unit: day === undefined ? 'Best' : 'Today', level: best() });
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
          drawWords(pen, middle, 56, isBest() ? (day === undefined ? 'New best!' : 'Best today!') : 'Game over', feet(feetOf(game)), `Coins: ${game.coins}`, how(finger, true));
          pen.button(day === undefined ? 'Daily' : 'Endless', SHOP.x, SHOP.y, HALF, SHOP.h);
          drawShop(pen, SHOP.x + HALF + 4);
        }
      });
    }
  };
};
