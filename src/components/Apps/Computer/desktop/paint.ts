// Paint: a small picture in the computer's sixteen colours.
import { INKS, type Pen } from './pen';
import type { Host, Program } from './program';

export const PAPER = { w: 200, h: 126 };
const SIDE = 26, WIDTH = SIDE + PAPER.w + 3, SWATCH = 13, HEIGHT = PAPER.h + SWATCH + 8;
const WHITE = INKS.indexOf('white');

const TOOLS = ['pencil', 'brush', 'rubber', 'fill'] as const;
type Tool = (typeof TOOLS)[number];
const THICK: Record<Tool, number> = { pencil: 1, brush: 4, rubber: 9, fill: 0 };
const PICTURES: Record<Tool, readonly string[]> = {
  pencil: ['.........kk.', '........kyyk', '.......kyyyk', '......kyyyk.', '.....kyyyk..', '....kyyyk...', '...kyyyk....', '..kyyyk.....', '..kwyk......', '.kwwk.......', '.kkk........', '.k..........'],
  brush: ['.........kk.', '........kbbk', '.......kbbk.', '......kbbk..', '.....kbbk...', '....kkbk....', '...ksskk....', '..krssk.....', '..krrk......', '.krrrk......', '.krrk.......', 'kkkk........'],
  rubber: ['............', '......kkkkk.', '.....kpppkk.', '....kpppkpk.', '...kpppkppk.', '..kpppkppk..', '.kwwwkppk...', '.kwwwkpk....', '.kwwwkk.....', '.kkkkk......', '............', '............'],
  fill: ['.....kk.....', '....k..k....', '....kk.k....', '...kwwkk....', '..kwwwwkk...', '.kwwwwwwkk..', 'kbbbbbbbkbk.', '.kbbbbbkkbbk', '..kbbbk..kbk', '...kbk...kbk', '....k.....k.', '............']
};
const KEY = { k: 'black', y: 'yellow', w: 'white', b: 'blue', s: 'silver', r: 'red', p: 'pink' } as const;

export const blankPaper = () => new Uint8Array(PAPER.w * PAPER.h).fill(WHITE);

const dot = (paper: Uint8Array, x: number, y: number, thick: number, ink: number) => {
  const from = -Math.floor((thick - 1) / 2);
  for (let dy = from; dy < from + thick; dy++) for (let dx = from; dx < from + thick; dx++) {
    // Without its corners a thick dot looks round
    if (thick > 2 && (dy === from || dy === from + thick - 1) && (dx === from || dx === from + thick - 1)) continue;
    const px = x + dx, py = y + dy;
    if (px >= 0 && py >= 0 && px < PAPER.w && py < PAPER.h) paper[py * PAPER.w + px] = ink;
  }
};

/** A line with no gaps, however far apart the mouse was seen */
export const stroke = (paper: Uint8Array, x0: number, y0: number, x1: number, y1: number, thick: number, ink: number) => {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) dot(paper, Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), thick, ink);
};

/** Fills the patch of one colour that a dot is part of. A press is nearly always between dots, and one that isn't on a dot would never be filled, nor stop looking */
export const fill = (paper: Uint8Array, pressX: number, pressY: number, ink: number) => {
  const { w, h } = PAPER, x = Math.floor(pressX), y = Math.floor(pressY);
  if (x < 0 || y < 0 || x >= w || y >= h) return;
  const was = paper[y * w + x];
  if (was === ink) return;
  const todo = [y * w + x];
  paper[todo[0]] = ink;
  while (todo.length) {
    const at = todo.pop()!, column = at % w;
    for (const next of [column > 0 ? at - 1 : -1, column < w - 1 ? at + 1 : -1, at - w, at + w]) {
      if (next < 0 || next >= w * h || paper[next] !== was) continue;
      paper[next] = ink;
      todo.push(next);
    }
  }
};

export const createPaint = ({ disk, play }: Host): Program => {
  const paper = (disk.painting ??= blankPaper());
  let tool: Tool = 'brush', ink = INKS.indexOf('blue');
  let last: { x: number; y: number } | undefined;
  const left = SIDE + 1, top = 2;

  const drawTools = (pen: Pen) => TOOLS.forEach((t, i) => {
    pen.box(3, 3 + i * 22, 20, 20, t === tool ? 'white' : 'mist', t === tool);
    pen.sprite(PICTURES[t], 7, 7 + i * 22, KEY);
  });

  return {
    width: WIDTH,
    height: HEIGHT,
    loud: true,
    fresh: () => {
      paper.fill(WHITE);
      play('sweep');
    },
    pointer: (kind, x, y) => {
      const px = x - left, py = y - top;
      if (kind === 'up') {
        last = undefined;
        return;
      }
      if (kind === 'down') {
        if (x < SIDE) {
          const at = Math.floor((y - 3) / 22);
          if (!TOOLS[at]) return;
          tool = TOOLS[at];
          play('click');
          return;
        }
        if (py >= PAPER.h) {
          const at = Math.floor((x - SIDE - 1) / 12.5);
          if (!INKS[at]) return;
          ink = at;
          play(`ink-${INKS[at]}`);
          return;
        }
        if (tool === 'fill') {
          fill(paper, px, py, ink);
          play('pour');
          return;
        }
        last = { x: px, y: py };
        play(tool === 'rubber' ? 'scrub' : `ink-${INKS[ink]}`);
      }
      if (!last) return;
      stroke(paper, last.x, last.y, px, py, THICK[tool], tool === 'rubber' ? WHITE : ink);
      last = { x: px, y: py };
    },
    draw: pen => {
      pen.rect(0, 0, WIDTH, HEIGHT, 'mist');
      drawTools(pen);
      // The colour in hand
      pen.box(5, 96, 16, 16, 'mist', true);
      pen.rect(6, 97, 14, 14, INKS[ink]);
      pen.box(left - 1, top - 1, PAPER.w + 2, PAPER.h + 2, 'white', true);
      pen.picture(paper, PAPER.w, PAPER.h, left, top);
      INKS.forEach((colour, i) => {
        const x = left + Math.floor(i * 12.5), y = top + PAPER.h + 4;
        pen.frame(x, y, SWATCH - 1, SWATCH - 1, i === ink ? 'black' : 'slate');
        pen.rect(x + 1, y + 1, SWATCH - 3, SWATCH - 3, colour);
        if (i === ink) pen.frame(x + 1, y + 1, SWATCH - 3, SWATCH - 3, 'white');
      });
    }
  };
};
