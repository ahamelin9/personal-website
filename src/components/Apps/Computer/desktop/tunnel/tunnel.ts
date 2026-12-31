// Tunnel Hopper: an endless run through one tunnel after another (Alex,
// 2026-12-31). You hop by yourself and only steer, round the floor, up the
// walls and over the ceiling, with the tunnel turning under you. How far you
// get is the score, in feet. track.ts lays the way, play.ts has the rules,
// draw.ts the picture and themes.ts how each tunnel looks.
import { BAR, drawBar, drawWords, how, isHeld, KEYS } from '../arcade';
import { coinsWide, drawCoins } from '../market';
import { isGivenUp, type Host, type Program } from '../program';
import { createView, VIEW } from './draw';
import { feetOf, newTunnel, stepTunnel, themeOf, type Heard } from './play';
import type { SoundName } from '../sounds';

/** Dots a finger goes for one tile round */
const DOTS = 15;
/** Dots from the middle where the mouse begins to turn it, and where it turns it as much as it can */
const MOUSE = { still: 14, full: 90 };
/** Seconds after the end before a press begins another: the finger is still steering */
const PAUSE = 0.9;
const SOUNDS: Partial<Record<Heard, SoundName>> = { hop: 'bounce', spring: 'boing', crack: 'snap', coin: 'coin', foe: 'alarm', aim: 'elsewhere', fire: 'zap', hit: 'miss' };

const feet = (n: number) => `${n.toLocaleString('en-US')} ft`;

export const createTunnel = ({ disk, held, play, finger }: Host): Program => {
  const kept = disk.tunnel, view = createView();
  let game = newTunnel(), toBeat = kept.far, from: number | undefined, mouse: number | undefined;
  const fresh = () => {
    game = newTunnel();
    toBeat = kept.far;
    from = mouse = undefined;
  };
  const go = () => {
    if (game.state === 'playing' || (game.lost && game.lost.time < PAUSE)) return;
    if (game.state === 'over') fresh();
    game.state = 'playing';
    play(themeOf(game).tune);
  };
  const isBest = () => toBeat > 0 && feetOf(game) > toBeat;
  return {
    width: VIEW.w,
    height: VIEW.h + BAR,
    fresh,
    loud: true,
    steers: true,
    follows: () => !finger && game.state === 'playing',
    playing: () => game.state === 'playing',
    pad: { ways: ['Left', 'Right'], acts: [{ label: 'Go', key: ' ' }] },
    key: key => {
      if (isHeld(new Set([key.length === 1 ? key.toLowerCase() : key]), [...KEYS.left, ...KEYS.right])) mouse = undefined;
      if (key === ' ' || key === 'Enter' || key.startsWith('Arrow')) go();
    },
    // A finger pulls whoever hops along with it, wherever it is on the screen (Alex: "scroll left or right at any point"). A mouse turns more the further it is from the middle
    pointer: (kind, x, y) => {
      if (isGivenUp(x, y)) {
        from = mouse = undefined;
        return;
      }
      if (kind === 'down' && game.state !== 'playing') go();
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
        const sound = what === 'theme' ? themeOf(game).tune : what === 'lost' ? (isBest() ? 'best' : 'over') : SOUNDS[what];
        if (sound) play(sound);
      }
      return 'changed';
    },
    draw: pen => {
      drawBar(pen, VIEW.w, { score: feet(feetOf(game)), said: '', unit: 'Best', level: kept.far });
      pen.within(0, BAR, VIEW.w, VIEW.h, pen => {
        view(pen, game);
        const { state, note, lost } = game, middle = VIEW.w / 2;
        if (state !== 'waiting') {
          const wide = coinsWide(kept.earned) + 6;
          pen.rect(VIEW.w - wide, 0, wide, 11, 'black');
          drawCoins(pen, kept.earned, VIEW.w - wide + 3, 2, 'white');
        }
        if (note && !lost) drawWords(pen, middle, 14, note.text);
        if (state === 'waiting') drawWords(pen, middle, 40, 'Tunnel Hopper', finger ? 'Slide a finger to go round' : 'Go round with the arrow keys or mouse', 'You hop by yourself: land on tiles!', how(finger, false));
        else if (lost && lost.time > PAUSE) drawWords(pen, middle, 56, isBest() ? 'New best!' : 'Game over', feet(feetOf(game)), `Coins: ${game.coins}`, how(finger, true));
      });
    }
  };
};
