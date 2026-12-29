// Whether a board of Mines can be won by working it out, with no guess on the
// way (Alex, 2026-12-29). It plays the board as a careful person would, from the
// first square opened. Pure.

/** More ways to try than this, and a board counts as unfair: it would be too hard anyway, and slow to check on a phone */
const TRIES = 20000;

/** `around`: the squares touching each one */
export const isFair = (mines: boolean[], first: number, around: (at: number) => number[]) => {
  const near = mines.map((_, i) => around(i)), number = near.map(list => list.filter(i => mines[i]).length);
  const open = new Set<number>(), found = new Set<number>(), total = mines.filter(Boolean).length;
  const show = (at: number) => {
    for (const todo = [at]; todo.length;) {
      const i = todo.pop()!;
      if (open.has(i)) continue;
      open.add(i);
      if (!number[i]) todo.push(...near[i]);
    }
  };
  show(first);
  while (open.size < mines.length - total) {
    /** What each number still says about the shut squares beside it */
    const clues = [...open].map(i => ({
      shut: near[i].filter(j => !open.has(j) && !found.has(j)),
      left: number[i] - near[i].filter(j => found.has(j)).length
    })).filter(c => c.shut.length);
    const edge = [...new Set(clues.flatMap(c => c.shut))], beyond = mines.map((_, i) => i).filter(i => !open.has(i) && !found.has(i) && !edge.includes(i));
    const cluesOf = edge.map(i => clues.filter(c => c.shut.includes(i))), left = total - found.size;
    const need = new Map(clues.map(c => [c, { mines: c.left, squares: c.shut.length }]));
    /** Every way the mines could lie along the edge: what each square was in any of them */
    const canBe = edge.map(() => ({ mine: false, safe: false })), way: boolean[] = [];
    let beyondHasMine = false, tries = 0;
    const tryFrom = (n: number, used: number) => {
      if (++tries > TRIES || used > left) return;
      if (n === edge.length) {
        if (left - used > beyond.length) return;
        way.forEach((mine, i) => { canBe[i][mine ? 'mine' : 'safe'] = true; });
        if (left > used) beyondHasMine = true;
        return;
      }
      for (const mine of [false, true]) {
        let fits = true;
        for (const clue of cluesOf[n]) {
          const n = need.get(clue)!;
          n.squares--;
          if (mine) n.mines--;
          if (n.mines < 0 || n.mines > n.squares) fits = false;
        }
        way[n] = mine;
        if (fits) tryFrom(n + 1, used + Number(mine));
        for (const clue of cluesOf[n]) {
          const n = need.get(clue)!;
          n.squares++;
          if (mine) n.mines++;
        }
      }
    };
    tryFrom(0, 0);
    if (tries > TRIES) return false;
    const safe = edge.filter((_, i) => !canBe[i].mine), sure = edge.filter((_, i) => !canBe[i].safe);
    if (!beyondHasMine) safe.push(...beyond);
    if (!safe.length && !sure.length) return false;
    sure.forEach(i => found.add(i));
    safe.forEach(show);
  }
  return true;
};
