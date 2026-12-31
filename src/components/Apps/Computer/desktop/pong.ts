// Pong: against the computer, or somebody beside you. With two at one phone
// each has a finger on their own half of the screen (input.ts keeps two
// fingers from being a pinch meanwhile).
import { BAR, drawWords, isHeld, KEYS } from './arcade';
import { RUNGS } from './cast';
import { createLevels } from './levels';
import { createOpening, createTalker, drawNext, opponentAt, opponentLevels, type Choice } from './opponents';
import type { Host, Pad, Program } from './program';

export const TABLE = { w: 236, h: 160 };
const BAT = { w: 5, h: 30, in: 9 }, BALL = 5, KEY_PACE = 170;
/** Points to win */
export const TO_WIN = 5;
/** Seconds to look before each serve */
const SERVE = 0.9;
/** The five opponents: how fast the bat goes, how far out it can aim, and how fast the ball begins */
export const RIVALS = [{ pace: 46, off: 15, ball: 118 }, { pace: 62, off: 13, ball: 130 }, { pace: 84, off: 11, ball: 142 }, { pace: 100, off: 10, ball: 152 }, { pace: 104, off: 13, ball: 158 }] as const;
const FRIEND = 138;

export interface PongGame {
  two: boolean;
  level: number;
  /** The middles of the two bats, left first */
  bats: [number, number];
  ball: { x: number; y: number; vx: number; vy: number };
  score: [number, number];
  /** Seconds until the ball goes */
  wait: number;
  /** Where the computer has decided to meet it, off the middle of its bat */
  aim: number;
  over: boolean;
}
type Chance = () => number;
const serve = (game: PongGame, to: 0 | 1, chance: Chance) => {
  const fast = game.two ? FRIEND : RIVALS[game.level - 1].ball, way = (chance() - 0.5) * 1.1;
  game.ball = { x: TABLE.w / 2, y: 30 + chance() * (TABLE.h - 60), vx: Math.cos(way) * fast * (to ? 1 : -1), vy: Math.sin(way) * fast };
  game.wait = SERVE;
  game.aim = (chance() * 2 - 1) * (game.two ? 0 : RIVALS[game.level - 1].off);
};
export const newPong = (two: boolean, level: number, chance: Chance = Math.random): PongGame => {
  const game: PongGame = { two, level: Math.min(level, RIVALS.length), bats: [TABLE.h / 2, TABLE.h / 2], ball: { x: 0, y: 0, vx: 0, vy: 0 }, score: [0, 0], wait: 0, aim: 0, over: false };
  serve(game, chance() < 0.5 ? 0 : 1, chance);
  return game;
};
export const moveBat = (game: PongGame, side: 0 | 1, y: number) => { game.bats[side] = Math.min(TABLE.h - BAT.h / 2, Math.max(BAT.h / 2, y)); };

/** Says what happened, for the sounds */
export const stepPong = (game: PongGame, dt: number, chance: Chance = Math.random): 'bat' | 'wall' | 'point' | undefined => {
  if (game.over) return undefined;
  const { ball } = game;
  let met: 'bat' | 'wall' | undefined;
  if (!game.two) {
    const { pace } = RIVALS[game.level - 1], coming = ball.vx > 0 && game.wait <= 0;
    // It drifts back to the middle, slowly, while the ball goes the other way
    const to = coming ? ball.y + game.aim : TABLE.h / 2, off = to - game.bats[1];
    moveBat(game, 1, game.bats[1] + Math.sign(off) * Math.min(Math.abs(off), pace * (coming ? 1 : 0.5) * dt));
  }
  if (game.wait > 0) {
    game.wait -= dt;
    return undefined;
  }
  for (let left = dt; left > 1e-9; left -= 0.005) {
    const h = Math.min(0.005, left);
    ball.x += ball.vx * h;
    ball.y += ball.vy * h;
    if ((ball.y < BALL / 2 && ball.vy < 0) || (ball.y > TABLE.h - BALL / 2 && ball.vy > 0)) {
      ball.vy = -ball.vy;
      met = 'wall';
    }
    const side = ball.vx < 0 ? 0 : 1, face = side ? TABLE.w - BAT.in - BAT.w : BAT.in + BAT.w, gone = side ? ball.x + BALL / 2 - face : face - ball.x + BALL / 2;
    if (gone > 0 && gone < BAT.w + 3 && Math.abs(ball.y - game.bats[side]) < (BAT.h + BALL) / 2) {
      // Straight from the middle of the bat, slanting towards its ends, and a little quicker each time
      const off = (ball.y - game.bats[side]) / ((BAT.h + BALL) / 2), fast = Math.min(310, Math.hypot(ball.vx, ball.vy) * 1.045);
      ball.vx = Math.cos(off * 0.95) * fast * (side ? -1 : 1);
      ball.vy = Math.sin(off * 0.95) * fast;
      ball.x = side ? face - BALL / 2 : face + BALL / 2;
      if (!game.two) game.aim = (chance() * 2 - 1) * RIVALS[game.level - 1].off;
      met = 'bat';
    }
    if (ball.x > -8 && ball.x < TABLE.w + 8) continue;
    const winner = ball.x < 0 ? 1 : 0;
    if (++game.score[winner] >= TO_WIN) game.over = true;
    // To the one who won the point, so a beginner has a moment
    else serve(game, winner, chance);
    return 'point';
  }
  return met;
};

/** Big figures, three by five */
const FIGURES = ['xxxx.xx.xx.xxxx', '.x.xx..x..x.xxx', 'xxx..xxxxx..xxx', 'xxx..x.xx..xxxx', 'x.xx.xxxx..x..x', 'xxxx..xxx..xxxx', 'xxxx..xxxx.xxxx', 'xxx..x..x..x..x', 'xxxx.xxxxx.xxxx', 'xxxx.xxxx..xxxx'];
const ONE: Pad = { ways: ['Up', 'Down'], acts: [{ label: 'Go', key: ' ' }] };
/** The other player's are on the other side */
const TWO: Pad = { ways: ['Up', 'Down'], acts: [{ label: 'Player 2 up', key: 'w', way: 'Up' }, { label: 'Player 2 down', key: 's', way: 'Down' }] };

export const createPong = ({ disk, held, play, finger, pick }: Host): Program => {
  const levels = createLevels(disk, 'pong', TABLE.w / 2, 113, pick), opening = createOpening('Pong', levels, TABLE.w / 2, 46, () => false);
  const talker = createTalker('pong', play);
  /** Games won by each since 2 players was chosen */
  let won: [number, number] = [0, 0];
  let game: PongGame | undefined, counted = false, wait = 0;
  /** The half of the table each finger landed on */
  const grips = new Map<boolean, 0 | 1>();
  const begin = (two: boolean) => {
    game = newPong(two, levels.begin());
    counted = false;
    grips.clear();
    if (two) play('versus');
    else talker.say(game.level);
  };
  const choose = (choice: Choice | undefined) => {
    won = [0, 0];
    if (choice) begin(choice === 'two');
  };
  const again = () => {
    // A press still meant for the ball starts nothing
    if (wait > 0) return;
    if (!game?.two && game!.score[0] > game!.score[1]) levels.startAt(Math.min(RUNGS, game!.level + 1));
    begin(game!.two);
  };
  return {
    width: TABLE.w,
    height: TABLE.h + BAR,
    fresh: () => {
      game = undefined;
      levels.begin();
    },
    levels: {
      ...levels,
      ...opponentLevels('pong'),
      start: level => {
        levels.startAt(level);
        begin(false);
      }
    },
    loud: true,
    follows: () => !!game && !game.over,
    steers: true,
    playing: () => !!game && !game.over,
    shared: () => !!game?.two && !game.over,
    get pad() { return game?.two ? TWO : ONE; },
    key: key => {
      if (!game) choose(opening.key(key));
      else if (game.over && (key === ' ' || key === 'Enter')) again();
    },
    pointer: (kind, x, y, second) => {
      if (!game) {
        if (kind === 'down' && x > TABLE.w - 50 && y > BAR + 66 && y < BAR + 114) talker.say(levels.at());
        choose(opening.pointer(kind, x, y));
        return;
      }
      if (game.over) {
        if (kind === 'down') again();
        return;
      }
      if (kind === 'up') grips.delete(second);
      if (kind === 'down') grips.set(second, game.two && x > TABLE.w / 2 ? 1 : 0);
      // A mouse needs no press: alone it is the left bat's, and with two it moves the one it is beside
      const side = grips.get(second) ?? (finger ? undefined : game.two && x > TABLE.w / 2 ? 1 : 0);
      if (side !== undefined && kind !== 'up') moveBat(game, side, y - BAR);
    },
    step: dt => {
      const hops = talker.step(dt);
      if (!game || (game.over && wait <= 0)) return hops ? 'changed' : 'rest';
      if (game.over) {
        wait -= dt;
        return 'busy';
      }
      // On a phone the arrows are the left player's buttons; on a keyboard W and S are on the left
      const arrows = Number(held.has(KEYS.down[0])) - Number(held.has(KEYS.up[0])), letters = Number(held.has(KEYS.down[1])) - Number(held.has(KEYS.up[1]));
      const ways = game.two ? (finger ? [arrows, letters] : [letters, arrows]) : [Number(isHeld(held, KEYS.down)) - Number(isHeld(held, KEYS.up)), 0];
      ways.forEach((way, side) => { if (way) moveBat(game!, side as 0 | 1, game!.bats[side] + way * KEY_PACE * dt); });
      const { score } = game, before = score[0], met = stepPong(game, dt);
      if (met === 'bat') play('bat');
      else if (met === 'wall') play('turn');
      else if (met === 'point') {
        if (game.over) {
          wait = 0.7;
          won[score[0] > score[1] ? 0 : 1]++;
        }
        play(game.over ? (game.two || score[0] > score[1] ? 'four' : 'over') : game.two || score[0] > before ? 'row' : 'miss');
      }
      if (game.over && !counted && !game.two && score[0] > score[1]) {
        counted = true;
        levels.won();
        levels.reach(Math.min(RUNGS, game.level + 1));
      }
      return 'changed';
    },
    draw: pen => {
      const { w, h } = TABLE;
      pen.rect(0, 0, w, BAR, 'mist');
      const names = game?.two ? ['Player 1', 'Player 2'] : ['You', opponentAt('pong', game?.level ?? levels.at()).name];
      pen.middle(names[0], w / 4, 4, 'black');
      pen.middle(names[1], (w * 3) / 4, 4, 'black');
      if (game) pen.middle(`First to ${TO_WIN}`, w / 2, 4, 'slate');
      pen.within(0, BAR, w, h, pen => {
        pen.rect(0, 0, w, h, 'black');
        for (let y = 4; y < h; y += 12) pen.rect(w / 2 - 1, y, 2, 6, 'slate');
        const { bats, ball, score, over } = game ?? { bats: [h / 2, h / 2], ball: { x: w / 2, y: h / 2 }, score: [0, 0], over: false };
        score.forEach((n, side) => [...FIGURES[n]].forEach((dot, i) => { if (dot === 'x') pen.rect(w / 2 + (side ? 18 : -30) + (i % 3) * 4, 8 + Math.floor(i / 3) * 4, 4, 4, 'slate'); }));
        bats.forEach((y, side) => pen.rect(side ? w - BAT.in - BAT.w : BAT.in, Math.round(y - BAT.h / 2), BAT.w, BAT.h, side ? 'orange' : 'sky'));
        if (!over) pen.rect(Math.round(ball.x - BALL / 2), Math.round(ball.y - BALL / 2), BALL, BALL, 'white');
        if (!game || !over) return;
        const first = score[0] > score[1], next = !game.two && first && game.level < RUNGS;
        drawWords(pen, w / 2, 58, game.two ? `Player ${first ? 1 : 2} wins!` : first ? 'You won!' : `The ${names[1]} won`, next ? `Next: the ${opponentAt('pong', game.level + 1).name}` : game.two ? `Games won: ${won[0]} to ${won[1]}` : `${score[0]} to ${score[1]}`, `${finger ? 'Tap' : 'Click'} to ${next ? 'go on' : 'play again'}`);
      });
      if (game) return;
      opening.draw(pen);
      // Beside it, on the side they play on, in place of the bat. No plate: raised, it looked like a button
      pen.rect(w - 50, 66, 50, 60, 'black');
      drawNext(pen, 'pong', levels.at(), w - 26, 71, 'white', 'silver', talker.up());
    }
  };
};
