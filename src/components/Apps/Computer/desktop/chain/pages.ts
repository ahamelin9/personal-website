// The two pages of Chain Reaction that open over its table: how to play, and
// the decks and chips, with those still to be won in grey. Pure but for the pen.
import { CASTS } from '../cast';
import { greyed, LOCK } from '../levels';
import type { Pen } from '../pen';
import type { Disk, PointerKind } from '../program';
import type { SoundName } from '../sounds';
import { CARD, cardDots, CHIPS, chipOf, DECKS, deckOf, DOTS, drawChip, broughtOf, isWon, KNACKS, SURPRISES } from './looks';
import { POWERS, SPECIALS, WILD } from './rules';

const inside = (b: { x: number; y: number; w: number; h: number }, x: number, y: number) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;

/** A button at the foot, true as it lets go on it */
const createDone = (label: string, box: { x: number; y: number; w: number; h: number }) => {
  let down = false;
  return {
    draw: (pen: Pen) => pen.button(label, box.x, box.y, box.w, box.h, down),
    pointer: (kind: PointerKind, x: number, y: number) => {
      const on = inside(box, x, y), was = down;
      if (kind === 'down') down = on;
      if (kind !== 'up') return false;
      down = false;
      return was && on;
    }
  };
};

export const createRules = (w: number, h: number) => {
  const done = createDone('Got it', { x: w / 2 - 40, y: h - 22, w: 80, h: 18 });
  return {
    pointer: done.pointer,
    draw: (pen: Pen) => {
      pen.rect(0, 0, w, h, 'mist');
      pen.middle('How to play', w / 2, 6, 'black', true);
      // Five linked, a corner among them
      for (let i = 0; i < 5; i++) {
        const x = 16 + i * 16;
        if (i) drawChip(pen, CHIPS[0], x, 29, 1, true);
        else {
          pen.rect(x - 8, 22, 15, 15, 'black');
          pen.sprite(['...y...', '...y...', 'yyyyyyy', '.yyyyy.', '..yyy..', '.yy.yy.', '.y...y.'], x - 4, 26, DOTS);
        }
      }
      pen.rect(20, 29, 60, 1, 'yellow');
      pen.text('Get five in a row, any way,', 98, 20, 'black', true);
      pen.text('two times. Corners are free.', 98, 32, 'black');
      pen.text('Tap a card in your hand, then tap one of its two', 9, 46, 'black');
      pen.text('spots on the board. Your chip goes there.', 9, 57, 'black');
      pen.picture(cardDots(DECKS[0], WILD), CARD.w, CARD.h, 9, 69, true);
      pen.text('A jack that goes on', 38, 75, 'black');
      pen.text('any free spot', 38, 86, 'black');
      pen.picture(cardDots(DECKS[0], 10), CARD.w, CARD.h, 134, 69, true);
      pen.text('A jack that takes', 163, 75, 'black');
      pen.text('one chip off', 163, 86, 'black');
      pen.text('Ten spots hide a surprise. Which ones?', 9, 107, 'black', true);
      POWERS.forEach((power, i) => {
        const { name, says, rows } = SURPRISES[power], y = 119 + i * 12;
        pen.sprite(rows, 9, y, DOTS);
        pen.text(name, 23, y + 1, 'black');
        pen.text(says, 88, y + 1, 'slate');
      });
      done.draw(pen);
    }
  };
};

const DECK = { x: 6, y: 29, w: 39, h: 36, gap: 41 }, CHIP = { x: 6, w: 33, h: 22, gap: 35, rows: [79, 115] }, KNACK = { x: 6, y: 152, w: 20, h: 20, gap: 23 };
export const createLooks = (disk: Disk, w: number, h: number) => {
  const done = createDone('Done', { x: 6, y: h - 24, w: 62, h: 18 }), kept = disk.chain;
  /** Said at the foot of something that isn't theirs yet */
  let locked: number | undefined;
  const deckBox = (i: number) => ({ x: DECK.x + i * DECK.gap, y: DECK.y, w: DECK.w, h: DECK.h });
  const chipBox = (row: number, i: number) => ({ x: CHIP.x + i * CHIP.gap, y: CHIP.rows[row], w: CHIP.w, h: CHIP.h });
  const knackBox = (i: number) => ({ x: KNACK.x + i * KNACK.gap, y: KNACK.y, w: KNACK.w, h: KNACK.h });
  const cases = [...SPECIALS.map((id, i) => ({ box: knackBox(i), is: { from: i + 1 }, use: () => { kept.knack = id; } })), ...DECKS.map((deck, i) => ({ box: deckBox(i), is: deck, use: () => { kept.deck = deck.id; } })),
    ...[0, 1].flatMap(row => CHIPS.map((chip, i) => ({ box: chipBox(row, i), is: chip, use: () => {
      // One the other player has changes hands
      if (kept.chips[1 - row] === chip.id) kept.chips.reverse();
      else kept.chips[row] = chip.id;
    } })))];
  return {
    /** True to close it */
    key: (key: string) => {
      if (/^(Enter| |Backspace|Escape)$/.test(key)) return true;
      const way = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0, own = DECKS.filter(d => isWon(disk, d));
      if (way) kept.deck = own[(own.findIndex(d => d.id === kept.deck) + way + own.length) % own.length].id;
      return false;
    },
    pointer: (kind: PointerKind, x: number, y: number, play: (sound: SoundName) => void) => {
      if (done.pointer(kind, x, y)) return true;
      const on = kind === 'down' && cases.find(c => inside(c.box, x, y));
      if (!on) return false;
      locked = isWon(disk, on.is) ? undefined : on.is.from;
      if (locked) play('nope');
      else {
        on.use();
        play('suits' in on.is ? 'card' : 'set');
      }
      return false;
    },
    draw: (pen: Pen) => {
      const tile = (box: ReturnType<typeof deckBox>, own: boolean, marked: boolean, draw: (pen: Pen) => void) => {
        pen.box(box.x, box.y, box.w, box.h, own ? 'white' : 'mist', !own);
        draw(own ? pen : greyed(pen));
        if (!own) {
          pen.rect(box.x + box.w - 11, box.y + box.h - 11, 9, 9, 'mist');
          pen.sprite(LOCK, box.x + box.w - 10, box.y + box.h - 10, { x: 'slate' });
        }
        if (!marked) return;
        pen.frame(box.x, box.y, box.w, box.h, 'purple');
        pen.frame(box.x + 1, box.y + 1, box.w - 2, box.h - 2, 'purple');
      };
      pen.rect(0, 0, w, h, 'mist');
      pen.middle('Cards, chips and moves', w / 2, 5, 'black', true);
      pen.text(`Cards: ${deckOf(kept.deck).name}`, 7, 18, 'black');
      DECKS.forEach((deck, i) => {
        const box = deckBox(i);
        tile(box, isWon(disk, deck), kept.deck === deck.id, pen => {
          pen.rect(box.x + 3, box.y + 3, box.w - 6, box.h - 6, deck.felt);
          deck.suits.forEach(({ rows }, n) => {
            const x = box.x + 6 + (n % 2) * 14, y = box.y + 5 + (n >> 1) * 13;
            pen.rect(x, y, 13, 12, deck.paper);
            pen.sprite(rows, x + 3, y + 3, DOTS);
          });
        });
      });
      ['Your chip', 'Player 2\'s chip'].forEach((said, row) => {
        pen.text(`${said}: ${chipOf(kept.chips[row]).name}`, 7, CHIP.rows[row] - 11, 'black');
        CHIPS.forEach((chip, i) => {
          const box = chipBox(row, i);
          tile(box, isWon(disk, chip), kept.chips[row] === chip.id, pen => drawChip(pen, chip, box.x + 16, box.y + 11));
        });
      });
      const knack = broughtOf(disk);
      pen.text(knack ? `Move: ${KNACKS[knack].name}. ${KNACKS[knack].says}` : 'Move: beat somebody, and theirs is yours', 7, KNACK.y - 11, 'black');
      SPECIALS.forEach((id, i) => {
        const box = knackBox(i);
        tile(box, isWon(disk, { from: i + 1 }), knack === id, pen => pen.sprite(KNACKS[id].rows, box.x + 5, box.y + 5, DOTS));
      });
      // A few of them as they look in the hand
      [14, 32, 50, WILD].forEach((card, i) => pen.picture(cardDots(deckOf(kept.deck), card), CARD.w, CARD.h, w - 114 + i * 28, h - 36, true));
      if (locked) pen.text(`Beat the ${CASTS.chain[locked - 1].name}`, 74, h - 19, 'red');
      done.draw(pen);
    }
  };
};
