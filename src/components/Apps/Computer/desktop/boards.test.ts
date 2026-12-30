import { describe, expect, it } from 'vitest';
import { replay, takenBy } from './board';
import { createCheckers, createChess, createConnect } from './boardgames';
import { CASTS, PARTY, RUNGS } from './cast';
import { CHECKERS, CHECKERS_SKILLS, type Checkers } from './checkers';
import { CHESS, CHESS_SKILLS, inCheck, KING, QUEEN, type Chess } from './chess';
import { CONNECT, CONNECT_SKILLS, fourIn } from './connect';
import { textWidth } from './font';
import type { Pen } from './pen';
import { createDisk, type Disk, type Host, type Program } from './program';
import { BEST, think, type Rules, type Skill } from './think';

const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
/** A position as chess players write it down */
const fen = (text: string): Chess => {
  const [rows, side, castle, passed] = text.split(' '), board = new Int8Array(64);
  let i = 0;
  for (const c of rows.replaceAll('/', '')) {
    if (/\d/.test(c)) i += Number(c);
    else board[i++] = ('pnbrqk'.indexOf(c.toLowerCase()) + 1) * (c === c.toLowerCase() ? -1 : 1);
  }
  return { board, turn: side === 'w' ? 0 : 1, castle: [...'KQkq'].reduce((n, c, bit) => n + (castle.includes(c) ? 1 << bit : 0), 0), passed: passed === '-' ? -1 : (8 - Number(passed[1])) * 8 + 'abcdefgh'.indexOf(passed[0]), quiet: 0 };
};
const at = (name: string) => (8 - Number(name[1])) * 8 + 'abcdefgh'.indexOf(name[0]);
/** Every way the next so many turns could go. A run of takes is one turn */
const count = <S, M>(rules: Rules<S, M>, s: S, deep: number): number => rules.moves(s).reduce((n, move) => {
  const next = rules.play(s, move);
  return n + (rules.turn(next) === rules.turn(s) ? count(rules, next, deep) : deep === 1 ? 1 : count(rules, next, deep - 1));
}, 0);
const answer = <S, M>(rules: Rules<S, M>, s: S, skill: Skill, chance = seeded(5)) => {
  const thinking = think(rules, s, skill, chance);
  let step = thinking.next();
  while (!step.done) step = thinking.next();
  return step.value;
};
const why = <S, M>(rules: Rules<S, M>, s: S) => rules.ended(s, rules.moves(s));

describe('Chess', () => {
  it.each([
    ['the start', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -', 3, 8902],
    ['castling and pins', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -', 2, 2039],
    ['taking in passing', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -', 4, 43238],
    ['pawns about to turn', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -', 3, 9467]
  ])('allows as many moves as everyone else counts: %s', (_, text, deep, many) => {
    expect(count(CHESS, fen(text), deep)).toBe(many);
  });
  it('knows how a game ends', () => {
    expect(why(CHESS, fen('R5k1/5ppp/8/8/8/8/8/6K1 b - -'))).toEqual({ lost: true, why: 'Checkmate' });
    expect(why(CHESS, fen('7k/5Q2/6K1/8/8/8/8/8 b - -'))).toMatchObject({ lost: false });
    expect(why(CHESS, fen('7k/8/6K1/8/8/8/8/5B2 b - -'))).toEqual({ lost: false, why: 'Too few pieces to win' });
    expect(why(CHESS, { ...fen('7k/8/6K1/8/8/8/8/R7 w - -'), quiet: 100 })).toMatchObject({ lost: false });
    expect(why(CHESS, CHESS.start())).toBeUndefined();
  });
  it('castles with both pieces, and turns a pawn into what is asked for', () => {
    const castled = CHESS.play(fen('4k3/8/8/8/8/8/8/R3K2R w KQ -'), { from: at('e1'), to: at('c1') });
    expect([castled.board[at('c1')], castled.board[at('d1')], castled.board[at('a1')], castled.castle]).toEqual([KING, 4, 0, 0]);
    expect(CHESS.moves(fen('8/P6k/8/8/8/8/8/K7 w - -')).filter(m => m.from === at('a7')).map(m => m.into).sort()).toEqual([2, 3, 4, 5]);
    expect(CHESS.play(fen('8/P6k/8/8/8/8/8/K7 w - -'), { from: at('a7'), to: at('a8'), into: QUEEN }).board[at('a8')]).toBe(QUEEN);
  });
  it('finds a mate in one at any level that notices it, and a mate in two for a hint', () => {
    for (const skill of CHESS_SKILLS) {
      const s = CHESS.play(fen('6k1/5ppp/8/8/8/8/8/R5K1 w - -'), answer(CHESS, fen('6k1/5ppp/8/8/8/8/8/R5K1 w - -'), { ...skill, wild: 0, miss: 0 }));
      expect(why(CHESS, s)).toMatchObject({ lost: true });
    }
    let s = fen('7k/8/8/8/8/8/R7/1R4K1 w - -');
    for (let n = 0; n < 3; n++) s = CHESS.play(s, answer(CHESS, s, BEST));
    expect(why(CHESS, s)).toMatchObject({ lost: true });
    expect(inCheck(s)).toBe(true);
  });
});

describe('Checkers', () => {
  const lay = (pieces: Record<number, number>, turn: 0 | 1 = 0): Checkers => {
    const board = new Int8Array(64);
    for (const [i, piece] of Object.entries(pieces)) board[Number(i)] = piece;
    return { board, turn, quiet: 0 };
  };
  it('allows as many moves as everyone else counts', () => {
    expect([1, 2, 3, 4, 5, 6].map(deep => count(CHECKERS, CHECKERS.start(), deep))).toEqual([7, 49, 302, 1469, 7361, 36768]);
  });
  it('has to take, and goes on taking with the same piece', () => {
    const s = lay({ 53: 1, 44: -1, 28: -1, 1: -1, 62: 1 });
    expect(CHECKERS.moves(s)).toEqual([{ from: 53, to: 35, over: 44 }]);
    const next = CHECKERS.play(s, CHECKERS.moves(s)[0]);
    expect(next).toMatchObject({ turn: 0, hopping: 35 });
    expect(CHECKERS.moves(next)).toEqual([{ from: 35, to: 21, over: 28 }]);
    const last = CHECKERS.play(next, CHECKERS.moves(next)[0]);
    expect([last.turn, last.hopping]).toEqual([1, undefined]);
  });
  it('crowns a man at the far side, which ends its turn, and only a king goes back', () => {
    const s = CHECKERS.play(lay({ 17: 1, 10: -1, 12: -1 }), { from: 17, to: 3, over: 10 });
    expect(s.board[3]).toBe(2);
    expect(s.turn).toBe(1);
    expect(CHECKERS.moves(lay({ 28: 1 })).map(m => m.to)).toEqual([19, 21]);
    expect(CHECKERS.moves(lay({ 28: 2 }))).toHaveLength(4);
  });
  it('is lost with nothing left to move', () => {
    expect(why(CHECKERS, lay({ 28: 1 }, 1))).toEqual({ lost: true, why: 'Every piece taken' });
    expect(why(CHECKERS, lay({ 40: 1, 33: -1, 26: -1 }))).toEqual({ lost: true, why: 'No move left' });
  });
});

describe('Connect 4', () => {
  const drop = (columns: string) => [...columns].reduce((s, c) => CONNECT.play(s, CONNECT.moves(s).find(m => m % 7 === Number(c))!), CONNECT.start());
  it('stacks up, and is won by four in any direction', () => {
    expect(drop('33').board[31]).toBe(-1);
    for (const columns of ['0011223', '0101010', '01122323363', '65544343303']) {
      const s = drop(columns);
      expect(why(CONNECT, s), columns).toEqual({ lost: true, why: 'Four in a row' });
      expect(fourIn(s)).toHaveLength(4);
    }
    expect(why(CONNECT, drop('001122'))).toBeUndefined();
    expect(CONNECT.moves(drop('000000')).map(m => m % 7)).not.toContain(0);
  });
  it('takes a win, and from the third opponent on sees one coming', () => {
    expect(answer(CONNECT, drop('001122'), { ...CONNECT_SKILLS[0], wild: 0, miss: 0 }) % 7).toBe(3);
    for (const skill of CONNECT_SKILLS.slice(2)) expect(answer(CONNECT, drop('60616'), { ...skill, wild: 0, miss: 0 }) % 7).toBe(6);
  });
});

describe('the five opponents', () => {
  it('are five in each game, all different, and drawn to size in inks that are named', () => {
    const all = Object.values(CASTS);
    for (const cast of all) expect(cast).toHaveLength(RUNGS);
    expect(new Set(all.flat().map(who => who.name)).size).toBe(all.length * RUNGS);
    for (const { name, rows, key } of [...all.flat(), ...PARTY]) {
      expect(rows, name).toHaveLength(14);
      for (const row of rows) {
        expect(row, name).toHaveLength(16);
        for (const dot of row) if (dot !== '.') expect(key[dot], `${name} ${dot}`).toBeDefined();
      }
      // Under the picture beside the board, and in "Next: the …"
      expect(textWidth(name, true), name).toBeLessThanOrEqual(58);
      expect(textWidth(`Next: the ${name}`), name).toBeLessThanOrEqual(100);
    }
  });
  it('leave a queen standing now and then at level 1, as a beginner does, and never for a hint', () => {
    const s = fen('4k3/8/8/3q4/4P3/8/8/4K3 w - -'), takes = (skill: Skill, times: number) => Array.from({ length: times }, (_, i) => {
      const { from, to } = answer(CHESS, s, skill, seeded(i + 1));
      return from === 36 && to === 27;
    }).filter(Boolean).length;
    expect(takes(CHESS_SKILLS[0], 60)).toBeGreaterThan(10);
    expect(takes(CHESS_SKILLS[0], 60)).toBeLessThan(45);
    // Nothing in it is left to chance
    expect(takes(BEST, 1)).toBe(1);
  });
  it.each([['Checkers', CHECKERS_SKILLS], ['Chess', CHESS_SKILLS], ['Connect 4', CONNECT_SKILLS]] as const)('get better one by one at %s', (_, skills) => {
    expect(skills).toHaveLength(5);
    skills.slice(1).forEach((skill, i) => {
      expect(skill.deep).toBeGreaterThanOrEqual(skills[i].deep);
      expect(skill.slip).toBeLessThan(skills[i].slip);
      expect(skill.wild).toBeLessThanOrEqual(skills[i].wild);
      expect(skill.miss).toBeLessThan(skills[i].miss!);
    });
  });
});

describe('a game on a board', () => {
  it('counts what each side has taken, in passing too, and not a pawn that became a queen', () => {
    const at = (name: string) => name.charCodeAt(0) - 97 + (8 - Number(name[1])) * 8;
    const first = CHESS.start().board, after = (...moves: string[]) => moves.reduce((s, m) => CHESS.play(s, CHESS.moves(s).find(({ from, to }) => from === at(m.slice(0, 2)) && to === at(m.slice(2)))!), CHESS.start()).board;
    expect(takenBy(first, first)).toEqual([0, 0]);
    expect(takenBy(first, after('e2e4', 'd7d5', 'e4d5', 'd8d5'))).toEqual([1, 1]);
    expect(takenBy(first, after('e2e4', 'a7a6', 'e4e5', 'd7d5', 'e5d6'))).toEqual([1, 0]);
    expect(takenBy([-1, 1], [0, 5])).toEqual([1, 0]);
  });
  const reader = (program: Program) => {
    const said: string[] = [], nothing = () => {};
    const pen: Pen = { rect: nothing, frame: nothing, box: nothing, sprite: nothing, picture: nothing, text: t => { said.push(t); }, middle: t => { said.push(t); }, button: t => { said.push(t); }, within: (_x, _y, _w, _h, draw) => draw(pen) };
    program.draw(pen);
    return said;
  };
  const make = (create: (host: Host) => Program, disk: Disk = createDisk(), finger = false) => {
    const heard: string[] = [], program = create({ disk, held: new Set(), play: name => heard.push(name), finger, pick: () => {} });
    const click = (x: number, y: number) => {
      program.pointer!('down', x, y, false);
      program.pointer!('up', x, y, false);
    };
    const wait = (seconds: number) => { for (let t = 0; t < seconds; t += 0.05) program.step!(0.05); };
    /** On a board of squares 24 dots wide */
    const square = (name: string, turned = false) => {
      const i = turned ? 63 - at(name) : at(name);
      return [2 + (i % 8) * 24 + 12, 2 + (i >> 3) * 24 + 12] as const;
    };
    return { program, disk, heard, click, wait, square, said: () => reader(program) };
  };

  it('asks who is playing, and answers the player\'s move', () => {
    const { program, disk, click, wait, square, said } = make(createChess);
    expect(said()).toEqual(expect.arrayContaining(['Play the computer', '2 players', 'Level 1', 'Jester']));
    program.key!('Enter');
    // They say hello, with a hop
    expect(program.step!(0.5)).toBe('changed');
    expect(program.step!(0.05)).toBe('rest');
    click(...square('e2'));
    click(...square('e4'));
    expect(disk.boards.chess).toMatchObject({ two: false, level: 1 });
    expect(said()).toContain('Thinking');
    wait(3);
    expect(disk.boards.chess!.moves).toHaveLength(2);
    expect(said()).toEqual(expect.arrayContaining(['Taken', 'You', 'Them']));
    // Undo takes back both
    program.key!('u');
    expect(disk.boards.chess).toBeUndefined();
  });
  it('sounds of a disc as it lands, harder the further it fell, and only then of a win', () => {
    const { program, heard, click } = make(createConnect);
    program.key!('2');
    const drop = (column: number) => {
      heard.length = 0;
      click(2 + column * 28 + 14, 60);
      const before = heard.length;
      let falls = 0;
      while (!heard.length && falls < 1) {
        program.step!(0.01);
        falls += 0.01;
      }
      return { before, falls, lands: heard[0] };
    };
    const first = drop(0), second = drop(0);
    expect([first.before, first.lands, second.lands]).toEqual([0, 'disc-6', 'disc-5']);
    expect(first.falls).toBeGreaterThan(second.falls);
    for (const column of [1, 1, 2, 2]) drop(column);
    expect(drop(3).lands).toBe('disc-6');
    expect(heard).toEqual(['disc-6']);
    for (let i = 0; i < 30; i++) program.step!(0.01);
    expect(heard).toEqual(['disc-6', 'four']);
  });
  it('taps as a piece is put down, by hand or not, and knocks for one that is taken', () => {
    const { program, heard, click, wait, square } = make(createChess), { program: other, ...draughts } = make(createCheckers);
    program.key!('2');
    const move = (from: string, to: string, turned: boolean) => {
      heard.length = 0;
      click(...square(from, turned));
      click(...square(to, turned));
      const early = heard.length;
      wait(2);
      return [early, ...heard];
    };
    expect(move('e2', 'e4', false)).toEqual([1, 'lift', 'set']);
    expect(move('d7', 'd5', true)).toEqual([1, 'lift', 'set']);
    expect(move('e4', 'd5', false)).toEqual([1, 'lift', 'take']);
    heard.length = 0;
    program.pointer!('down', ...square('d8', true), false);
    program.pointer!('move', ...square('d5', true), false);
    program.pointer!('up', ...square('d5', true), false);
    program.step!(0.01);
    expect(heard).toEqual(['lift', 'take']);
    other.key!('2');
    draughts.click(...draughts.square('c3'));
    draughts.click(...draughts.square('d4'));
    draughts.wait(0.5);
    expect(draughts.heard.at(-1)).toBe('set');
  });
  it('moves a piece by dragging it, and puts it back if it can\'t go there', () => {
    const { program, disk, square } = make(createChess);
    program.key!('2');
    const drag = (from: string, to: string) => {
      program.pointer!('down', ...square(from), false);
      program.pointer!('move', ...square(to), false);
      program.pointer!('up', ...square(to), false);
    };
    drag('e2', 'e5');
    expect(disk.boards.chess).toBeUndefined();
    drag('e2', 'e4');
    expect(disk.boards.chess?.moves).toEqual([at('e2') * 64 + at('e4')]);
  });
  it('turns the board round for the second player, unless told not to', () => {
    const { program, disk, click, wait, square, said } = make(createChess);
    program.key!('2');
    click(...square('e2'));
    click(...square('e4'));
    wait(2);
    click(...square('e7', true));
    click(...square('e5', true));
    expect(disk.boards.chess?.moves).toHaveLength(2);
    wait(2);
    expect(said()).toContain('Turning');
    click(...square('g1'));
    click(...square('f3'));
    program.pointer!('down', 220, 196 - 63 + 5, false);
    program.pointer!('up', 220, 196 - 63 + 5, false);
    wait(2);
    expect(said()).toContain('Still');
    click(...square('b8'));
    click(...square('c6'));
    expect(disk.boards.chess?.moves).toHaveLength(4);
  });
  it('is there to go on with next time, but not one with a move that couldn\'t be', () => {
    const first = make(createCheckers);
    first.program.key!('2');
    first.click(...first.square('c3'));
    first.click(...first.square('d4'));
    const again = make(createCheckers, first.disk);
    expect(again.said()).toContain('Go on with your game');
    again.program.key!('Enter');
    expect(again.said()).toContain('White');
    const disk = createDisk();
    disk.boards.checkers = { two: false, level: 1, moves: [1, 2, 3] };
    const bad = make(createCheckers, disk);
    bad.program.key!('Enter');
    expect(bad.said()).not.toContain('Go on with your game');
    expect(disk.boards.checkers).toBeUndefined();
    expect(replay({ rules: CONNECT, code: m => m }, [38, 31])?.made).toEqual([38, 31]);
  });
  it('lets the next opponent in once one is beaten, and counts it once', () => {
    // Three in a row already, and the player to drop the fourth
    const disk = createDisk();
    disk.boards.connect = { two: false, level: 1, moves: [35, 28, 36, 29, 37, 30] };
    const { program, click, wait, said } = make(createConnect, disk);
    program.key!('Enter');
    click(2 + 3 * 27 + 13, 60);
    wait(1);
    expect(said()).toEqual(expect.arrayContaining(['You won!', 'Next: the Crab']));
    program.key!('u');
    expect(disk.levels.connect).toEqual({ reached: 2 });
    expect(disk.bests.connect).toEqual([1]);
    expect(disk.boards.connect).toBeUndefined();
    program.key!('Enter');
    expect(said()).toContain('Crab');
    expect(program.levels!.at()).toBe(2);
  });
  it('suggests a good move, only against the computer', () => {
    // Mate in one: the queen takes on f7
    const code = (from: string, to: string) => at(from) * 64 + at(to), disk = createDisk();
    disk.boards.chess = { two: false, level: 1, moves: [code('e2', 'e4'), code('e7', 'e5'), code('f1', 'c4'), code('b8', 'c6'), code('d1', 'h5'), code('g8', 'f6')] };
    const { program, said } = make(createChess, disk), rings = () => {
      const list: string[] = [], nothing = () => {};
      const pen: Pen = { rect: nothing, frame: (x, y, w, _h, ink) => { if (ink === 'orange' && w === 24) list.push('abcdefgh'[(x - 2) / 24] + (8 - (y - 2) / 24)); }, box: nothing, sprite: nothing, picture: nothing, text: nothing, middle: nothing, button: nothing, within: (_x, _y, _w, _h, draw) => draw(pen) };
      program.draw(pen);
      return list;
    };
    program.key!('Enter');
    expect(said()).toContain('Hint');
    expect(rings()).toEqual([]);
    program.key!('h');
    for (let i = 0; i < 2000 && !rings().length; i++) program.step!(0.02);
    expect(rings()).toEqual(['h5', 'f7']);
    // Nothing more to work out
    expect(program.step!(0.02)).toBe('rest');
    const two = make(createChess);
    two.program.key!('2');
    expect(two.said()).not.toContain('Hint');
  });
  it('keeps count of the games two players have won, and takes one back with Undo', () => {
    const { program, click, wait, said } = make(createConnect);
    program.key!('2');
    const game = () => {
      for (const column of [0, 1, 0, 1, 0, 1, 0]) {
        click(2 + column * 27 + 13, 60);
        wait(0.4);
      }
    };
    game();
    expect(said()).toEqual(expect.arrayContaining(['Red wins!', 'Red 1, Yellow 0', '1 to 0']));
    program.key!('u');
    expect(said()).not.toContain('1 to 0');
    click(2 + 13, 60);
    wait(0.4);
    program.key!('Enter');
    game();
    expect(said()).toContain('2 to 0');
  });
  it('takes a finger just beside a square to mean it, and a mouse exactly', () => {
    for (const finger of [true, false]) {
      const { program, disk, click, square } = make(createChess, createDisk(), finger);
      program.key!('2');
      const [x, y] = square('e2'), [tx, ty] = square('e4');
      click(x, y);
      // Four dots above the top of e4, on e5, which it can't go to
      click(tx, ty - 16);
      expect(disk.boards.chess?.moves).toEqual(finger ? [at('e2') * 64 + at('e4')] : undefined);
    }
  });
  it('says why a stalemate is no win, and gives the one who was winning their move back', () => {
    // The shortest there is
    const moves = 'e2e3 a7a5 d1h5 a8a6 h5a5 h7h5 h2h4 a6h6 a5c7 f7f6 c7d7 e8f7 d7b7 d8d3 b7b8 d3h7 b8c8 f7g6'.split(' ').map(m => at(m.slice(0, 2)) * 64 + at(m.slice(2)));
    for (const [two, stuck] of [[false, 'Their king is stuck,'], [true, 'Black\'s king is stuck,']] as const) {
      const disk = createDisk();
      disk.boards.chess = { two, level: 1, moves: [...moves] };
      const { program, click, wait, square, said } = make(createChess, disk);
      program.key!('Enter');
      wait(1);
      click(...square('c8', false));
      click(...square('e6', false));
      wait(1);
      expect(said()).toEqual(expect.arrayContaining(['Stalemate: a tie!', stuck, 'but not in check', 'Take it back', 'Play again', 'See the board']));
      // The first of the three buttons
      click(98, 98 + 53 - 2 - 60 + 9);
      expect(said()).not.toContain('Take it back');
      expect(disk.boards.chess!.moves).toHaveLength(18);
    }
  });
  it('sends all five across after a tie, once, which counts for neither', () => {
    // Every disc but the last, with no four in a row
    const filled = (chance: () => number): number[] => {
      for (;;) {
        const made: number[] = [];
        let s = CONNECT.start();
        while (made.length < 42) {
          const moves = CONNECT.moves(s);
          if (CONNECT.ended(s, moves)) break;
          made.push(moves[Math.floor(chance() * moves.length)]);
          s = CONNECT.play(s, made[made.length - 1]);
        }
        if (made.length === 42 && !fourIn(s)?.length) return made;
      }
    };
    const moves = filled(seeded(3)), disk = createDisk();
    disk.boards.connect = { two: true, level: 1, moves: moves.slice(0, 41) };
    const { program, click, said } = make(createConnect, disk);
    program.key!('Enter');
    click(2 + (moves[41] % 7) * 27 + 13, 60);
    for (let i = 0; i < 20; i++) program.step!(0.05);
    expect(said()).toContain('It\'s a tie!');
    expect(said()).not.toContain('Games won');
    let seconds = 0;
    while (program.step!(0.05) === 'changed') seconds += 0.05;
    expect(seconds).toBeGreaterThan(4);
    expect(seconds).toBeLessThan(8);
  });
  it('asks what a pawn becomes', () => {
    const disk = createDisk(), code = (from: string, to: string) => at(from) * 64 + at(to);
    disk.boards.chess = { two: true, level: 1, moves: [code('a2', 'a4'), code('b7', 'b5'), code('a4', 'b5'), code('a7', 'a6'), code('b5', 'a6'), code('c8', 'b7'), code('a6', 'b7'), code('h7', 'h6')] };
    const { program, click, square, said } = make(createChess, disk);
    program.key!('Enter');
    click(...square('b7'));
    click(...square('a8'));
    expect(said()).toContain('Make it a');
    expect(disk.boards.chess.moves).toHaveLength(8);
    // The second of the four: a knight
    click(98 - 4 * 14 + 28 + 13, 98);
    expect(disk.boards.chess.moves.at(-1)).toBe(2 * 4096 + code('b7', 'a8'));
  });
});
