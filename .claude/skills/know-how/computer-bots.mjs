// Players that make mistakes, at Computer's games, to see
// what a change does to how hard each level is. The same every run. Compare
// one version with another: they say nothing about how hard it feels.
// It loads the games' rules through Vite, with no browser and no dev server.
//
//   node .claude/skills/know-how/computer-bots.mjs [snake] [bricks] [pacman] [invaders] … (all of them if none is named)
//   … bricks:mazes  how long each maze takes someone who never gives up (five minutes or so is the most Alex wants)
//   … chess:4       only that opponent against the next one up
//   … chess:casual  only that person (casual, better or good) against all five
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

const asked = process.argv.slice(2), GAMES = ['snake', 'bricks', 'pacman', 'invaders', 'words', 'frogger', 'skiing', 'golf', 'pong', 'checkers', 'connect', 'chess', 'cooking', 'tunnel', 'chain', 'pool', 'nine', 'cups', 'tricks'];
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const load = name => vite.ssrLoadModule(`/src/components/Apps/Computer/desktop/${name}.ts`);

const dice = n => { let s = n * 7919; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const middle = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const WAYS = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];

/** Goes the shortest way that leaves it room, but one turn in eight is the wrong one */
const snake = async () => {
  const { applesAt, FIELD, isWall, moveSnake, newSnake, paceOf, turnSnake } = await load('snake'), at = (x, y) => y * FIELD.w + x;
  for (let level = 1; level <= 8; level++) {
    const points = [], seconds = [];
    for (let n = 1; n <= 20; n++) {
      const chance = dice(n), game = newSnake(level, chance);
      game.state = 'playing';
      let time = 0;
      for (let i = 0; i < 3000 && game.state === 'playing' && game.level === level; i++) {
        time += paceOf(level, game.eaten);
        const [head] = game.body, body = new Set(game.body.slice(0, -1).map(s => at(s.x, s.y))), free = (x, y) => !isWall(level, { x, y }) && !body.has(at(x, y));
        const look = way => {
          const from = { x: head.x + way.x, y: head.y + way.y }, far = new Map([[at(from.x, from.y), 0]]), queue = [from];
          for (const { x, y } of queue) for (const w of WAYS) {
            const next = { x: x + w.x, y: y + w.y };
            if (!free(next.x, next.y) || far.has(at(next.x, next.y))) continue;
            far.set(at(next.x, next.y), far.get(at(x, y)) + 1);
            queue.push(next);
          }
          return { way, tight: queue.length < game.body.length, far: far.get(at(game.food.x, game.food.y)) ?? 999 };
        };
        const ways = WAYS.filter(w => free(head.x + w.x, head.y + w.y)).map(look).sort((a, b) => a.tight - b.tight || a.far - b.far);
        const pick = chance() < 0.12 && ways[1] && !ways[1].tight ? ways[1] : ways[0];
        if (pick) turnSnake(game, pick.way);
        moveSnake(game, chance);
      }
      if (game.level === level) continue;
      points.push(game.score);
      seconds.push(time);
    }
    console.log(`Snake ${level}: passed ${points.length}/20, ${applesAt(level)} apples for ${Math.min(...points)} to ${Math.max(...points)} points, about ${middle(seconds)?.toFixed(0)} s, `
      + `${(1 / paceOf(level, 0)).toFixed(1)} to ${(1 / paceOf(level, applesAt(level) - 1)).toFixed(1)} squares a second`);
  }
};

/** Sees the ball a tenth of a second late, and aims for a new spot on the bat each time, now and then beside it */
const bricks = async only => {
  const { batWidth, launch, moveBalls, moveBat, newBricks } = await load('bricks');
  if (only === 'mazes') {
    const { isMaze, WALLS } = await load('walls');
    for (const level of WALLS.map((_, i) => i + 1).filter(isMaze)) {
      const took = [];
      for (let n = 1; n <= 24; n++) {
        const chance = dice(n), game = newBricks(level);
        let time = 0, aim = 0;
        for (let i = 0; time < 600 && game.level === level; i++, time += 1 / 60) {
          launch(game);
          // Whichever ball is lowest on its way down, and not quite under it
          const ball = game.balls.reduce((low, b) => (b.vy > 0 && b.y > low.y ? b : low));
          if (i % 40 === 0) aim = (chance() - 0.5) * 30;
          moveBat(game, game.bat + Math.max(-3.8, Math.min(3.8, ball.x + 2 - batWidth(game) / 2 + aim - game.bat)));
          moveBalls(game, 1 / 60, chance);
          if (game.lives < 3) Object.assign(game, { lives: 3, state: 'ready' });
        }
        took.push(time);
      }
      console.log(`Bricks, maze on level ${level}: ${Math.round(middle(took))} seconds, ${Math.round(Math.min(...took))} to ${Math.round(Math.max(...took))}`);
    }
    return;
  }
  for (const [player, slip] of [['a poor player', 0.6], ['a fair one', 0.5], ['a good one', 0.45]]) {
    const reached = [];
    for (let n = 1; n <= 20; n++) {
      const chance = dice(n), game = newBricks(1), seen = [];
      let aim = 0, falling = false;
      for (let time = 0; game.state !== 'over' && game.level < 15 && time < 2700; time += 1 / 60) {
        if (game.state !== 'playing') {
          launch(game);
          seen.length = 0;
        }
        const ball = game.balls.filter(b => b.vy > 0).sort((a, b) => b.y - a.y)[0] ?? game.balls[0], wide = batWidth(game);
        if (ball.vy > 0 && !falling) aim = (chance() + chance() + chance() - 1.5) * slip * wide;
        falling = ball.vy > 0;
        seen.push(ball.x + ball.vx * 0.1);
        const to = (seen.length > 6 ? seen.shift() : seen[0]) + 2.5 - wide / 2 + aim;
        moveBat(game, game.bat + Math.max(-9, Math.min(9, to - game.bat)));
        moveBalls(game, 1 / 60, chance);
      }
      reached.push(game.level);
    }
    console.log(`Bricks, ${player}: from level 1 to level ${middle(reached)}, ${Math.min(...reached)} to ${Math.max(...reached)} (it stops at 15)`);
  }
};

/** Goes for the nearest dot no ghost can reach first, ten times a second. It never hunts a scared ghost */
const pacman = async () => {
  const { isOpen, mazeOf, newPacMan, SIZE, stepPacMan, turnPac } = await load('pacman'), wrap = x => (x + SIZE.w) % SIZE.w, at = (x, y) => y * SIZE.w + x;
  for (let level = 1; level <= 8; level++) {
    const maze = mazeOf(level), points = [];
    let passed = 0, lost = 0;
    for (let n = 1; n <= 12; n++) {
      const chance = dice(n), game = newPacMan(level);
      let think = 0;
      turnPac(game, WAYS[1]);
      for (let time = 0; game.level === level && game.state !== 'over' && time < 300; time += 1 / 60) {
        if (game.state === 'playing' && (think -= 1 / 60) <= 0) {
          think = 0.1;
          const ghosts = new Map(), queue = game.ghosts.filter(g => g.mood === 'out' && !g.scared).map(({ x, y }) => ({ x, y }));
          for (const g of queue) ghosts.set(at(g.x, g.y), 0);
          for (const { x, y } of queue) for (const w of WAYS) {
            const next = { x: wrap(x + w.x), y: y + w.y };
            if (!isOpen(maze, next.x, next.y) || ghosts.has(at(next.x, next.y))) continue;
            ghosts.set(at(next.x, next.y), ghosts.get(at(x, y)) + 1);
            queue.push(next);
          }
          const danger = (x, y) => ghosts.get(at(x, y)) ?? 99, { pac } = game, over = pac.gone > 0.5;
          const here = { x: over ? wrap(pac.x + pac.way.x) : pac.x, y: over ? pac.y + pac.way.y : pac.y };
          let best = -Infinity, go = game.want;
          for (const way of WAYS) {
            const x = wrap(here.x + way.x), y = here.y + way.y;
            if (!isOpen(maze, x, y)) continue;
            const been = new Set([at(here.x, here.y), at(x, y)]), todo = [{ x, y, n: 1 }];
            let far = 60;
            for (const spot of todo) {
              if (game.dots[at(spot.x, spot.y)]) {
                far = spot.n;
                break;
              }
              for (const w of WAYS) {
                const a = wrap(spot.x + w.x), b = spot.y + w.y;
                if (!isOpen(maze, a, b) || been.has(at(a, b)) || danger(a, b) <= spot.n + 1) continue;
                been.add(at(a, b));
                todo.push({ x: a, y: b, n: spot.n + 1 });
              }
            }
            const worth = -far - Math.max(0, 5 - danger(x, y)) * 40 + chance() * 0.5;
            if (worth > best) [best, go] = [worth, way];
          }
          turnPac(game, go);
        }
        const { lives } = game;
        stepPacMan(game, 1 / 60, chance);
        if (game.lives < lives) lost++;
      }
      if (game.level > level) passed++;
      points.push(game.score);
    }
    console.log(`Pac-Man ${level}: passed ${passed}/12, ${(lost / 12).toFixed(1)} lives lost, about ${middle(points)} points`);
  }
};

const TICK = 1 / 60;
/** Plays each level a few times and says how many were passed and what was lost on the way */
const levels = async (name, last, games, one) => {
  for (let level = 1; level <= last; level++) {
    let passed = 0, lost = 0;
    const points = [], seconds = [];
    for (let n = 1; n <= games; n++) {
      const end = one(level, dice(n * 31 + level));
      if (end.passed) {
        passed++;
        seconds.push(end.time);
      }
      lost += end.lost;
      points.push(end.score);
    }
    console.log(`${name} ${level}: passed ${passed}/${games}, ${(lost / games).toFixed(1)} lives lost, about ${middle(points)} points${seconds.length ? ` and ${middle(seconds).toFixed(0)} s` : ''}`);
  }
};
/** Runs a game until its level is passed or it is over. A life given back at the end isn't counted */
const run = (game, level, step, score = g => g.score) => {
  let time = 0, lost = 0;
  while (game.level === level && game.state !== 'over' && time < 400) {
    const { lives } = game;
    step(time);
    time += TICK;
    if (game.lives < lives) lost++;
  }
  return { passed: game.level > level, lost, time, score: score(game) };
};

/** Under a column that is coming, a fifth of a second behind; steps out of the way of a bomb it notices */
const invaders = async () => {
  const { moveShip, newInvaders, SPACE, shoot, stepInvaders } = await load('invaders');
  await levels('Invaders', 8, 12, (level, chance) => {
    const game = newInvaders(level, chance);
    let think = 0, to = game.ship;
    game.state = 'playing';
    return run(game, level, () => {
      if ((think -= TICK) <= 0) {
        think = 0.2;
        const danger = game.bombs.filter(b => b.y > 85 && Math.abs(b.x - game.ship - 6.5) < 13 && chance() < 0.75).sort((a, b) => b.y - a.y)[0];
        const low = [...game.bugs].sort((a, b) => b.row - a.row || Math.abs(game.x + a.column * 18 - game.ship) - Math.abs(game.x + b.column * 18 - game.ship))[0];
        to = danger ? game.ship + (danger.x > game.ship + 6.5 ? -22 : 22) : low ? game.x + low.column * 18 + 3 + game.way * 5 + (chance() - 0.5) * 10 : SPACE.w / 2;
      }
      moveShip(game, game.ship + Math.max(-2.6, Math.min(2.6, to - game.ship)));
      shoot(game);
      stepInvaders(game, TICK, chance);
    });
  });
};
/** Guesses any word that fits what it has been told: from Word Processor's own words of that theme, and from every word in the dictionary. A person is between the two */
const words = async () => {
  const { ANSWERS } = await load('words/answers'), { LENGTHS } = await load('words/library'), { markGuess, TRIES } = await load('words/rules');
  const all = 'abcdefghijklmnopqrstuvwxyz'.split('').flatMap(l => Object.keys(JSON.parse(readFileSync(new URL(`../../../public/dictionary/${l}.json`, import.meta.url), 'utf8'))));
  for (const n of LENGTHS) for (const [who, from] of [['its own words', a => ANSWERS.filter(o => o.theme === a.theme && o.word.length === n).map(o => o.word)], ['any word', a => [...new Set([...all.filter(w => w.length === n), a.word])]]]) {
    let won = 0, took = 0;
    const list = ANSWERS.filter(a => a.word.length === n), chance = dice(n);
    for (const a of list) {
      let left = from(a);
      for (let i = 1; i <= TRIES; i++) {
        const guess = left[Math.floor(chance() * left.length)], marks = markGuess(a.word, guess).join();
        if (guess === a.word) { won++; took += i; break; }
        left = left.filter(w => markGuess(w, guess).join() === marks);
      }
    }
    console.log(`Words, ${n} letters, from ${who}: got ${Math.round((won / list.length) * 100)}%, in ${(took / won).toFixed(1)}`);
  }
};
/** Looks some hops ahead before each: a careful player four or five times a second, and a hurried one no further than the next hop or two, with more slips. The greedy one is careful too, but goes out of the way for a coin in sight: it says what a crossing pays, for the Market's prices. `frogger:careful`, `frogger:hurried`, `frogger:greedy` or `frogger:endless` is only that one */
const frogger = async only => {
  const { hop, newEndless, newFrogger, stepFrogger } = await load('frogger'), { EACH, LEVELS, WORLDS } = await load('crossings');
  const copy = g => ({ ...g, more: undefined, creatures: g.creatures.filter(c => c.awake || Math.abs(c.n - g.n) < 6).map(c => ({ ...c })) });
  /** One game from there until `ends`, which is told of it after every moment */
  const plays = (game, chance, ahead, slips, ends, most, greed = 0) => {
    const after = (from, way) => {
      const g = copy(from), { lives } = g;
      if (way && hop(g, way) === 'bump') return undefined;
      for (let t = 0; t < 0.24 && g.lives === lives && g.state === 'playing'; t += 0.03) stepFrogger(g, 0.03);
      return g.lives < lives ? undefined : g;
    };
    const look = (g, deep) => {
      if (g.state === 'home') return 500 + deep;
      // To the middle; or to the nearest way through, before a wall with gates
      const next = g.rows[g.n + 1], far = next?.kind === 'gate' ? Math.min(...[...next.squares].flatMap((s, x) => (s === '.' ? [Math.abs(x - g.x)] : []))) * 3 : Math.abs(g.x - 8);
      const best = g.n * 10 - far * 0.3 + g.got * greed - (greed ? Math.min(3, ...g.coins.filter(c => !c.rides && c.n === g.n).map(c => Math.abs(c.x - g.x) / 3)) * 4 : 0);
      return deep ? Math.max(best, ...['up', undefined, 'left', 'right'].map(way => after(g, way)).filter(Boolean).map(next => look(next, deep - 1))) : best;
    };
    let wait = 0.3, time = 0;
    if (game.state === 'waiting') game.state = 'playing';
    for (; time < most && !ends(game); time += TICK) {
      if (game.state === 'playing' && !game.lost && (wait -= TICK) <= 0) {
        wait = 0.2 + chance() * 0.06;
        const ways = ['up', undefined, 'left', 'right', 'down'].map(way => {
          const g = after(game, way);
          return { way, worth: g ? look(g, ahead) + chance() * 0.1 : -999 };
        }).sort((x, y) => y.worth - x.worth), { way } = chance() < slips ? ways[1] : ways[0];
        if (way) hop(game, way);
      }
      stepFrogger(game, TICK);
    }
    return time;
  };
  for (const [who, ahead, slips, greed] of [['careful', 2, 0.03], ['hurried', 0, 0.07], ['greedy', 2, 0.03, 40]]) {
    if (only && only !== who) continue;
    for (let world = 0; world < WORLDS.length; world++) {
      const said = [];
      for (let level = world * EACH + 1; level <= Math.min(LEVELS, (world + 1) * EACH); level++) {
        let passed = 0, lost = 0, coins = 0;
        const took = [];
        for (let n = 1; n <= 10; n++) {
          const game = newFrogger(level), time = plays(game, dice(n + level * 31), ahead, slips, g => g.state === 'home' || g.state === 'over', 120, greed);
          coins += game.got;
          lost += 3 - game.lives;
          if (game.state !== 'home') continue;
          passed++;
          took.push(time);
        }
        said.push(`${passed}/10 in ${took.length ? middle(took).toFixed(0) : '-'} s, ${(lost / 10).toFixed(1)} lost, ${(coins / 10).toFixed(0)} coins`);
      }
      console.log(`Frogger, ${who}, ${WORLDS[world].name}: ${said.join(' | ')}`);
    }
  }
  if (only && only !== 'endless') return;
  for (const [who, ahead, slips] of [['careful', 2, 0.03], ['hurried', 0, 0.07]]) {
    const far = Array.from({ length: 16 }, (_, n) => {
      const game = newEndless(dice(n + 1));
      plays(game, dice(n + 50), ahead, slips, g => g.state === 'over', 300);
      return game.score;
    });
    console.log(`Frogger, ${who}, endless: ${middle(far)} rows, from ${Math.min(...far)} to ${Math.max(...far)}`);
  }
};
/** Looks a second ahead for the clearest way down, late, and leans too far or too little */
const skiing = async () => {
  const { newSkiing, scoreOf, SLOPE, stepSkiing } = await load('skiing');
  await levels('Skiing', 8, 12, (level, chance) => {
    const game = newSkiing(level, chance);
    let think = 0, to = SLOPE.w / 2;
    game.state = 'playing';
    return run(game, level, () => {
      if ((think -= TICK) <= 0) {
        think = 0.18;
        const ahead = game.things.filter(t => t.y > game.y - 2 && t.y < game.y + 95 && t.kind !== 'jump'), gate = ahead.find(t => t.kind === 'gate');
        let best = -Infinity;
        for (let x = 8; x < SLOPE.w - 6; x += 6) {
          const clear = Math.min(60, ...ahead.filter(t => t.kind !== 'gate').map(t => {
            // Where it would be by then, on its way across
            const at = game.x + Math.sign(x - game.x) * Math.min(Math.abs(x - game.x), t.y - game.y);
            return Math.abs(t.x - at) + (t.y - game.y) * 0.25;
          }));
          const worth = Math.min(clear, 24) * 3 - Math.abs(x - game.x) * 0.25 - (gate ? Math.abs(gate.x - x) * 0.4 : 0);
          if (worth > best) [best, to] = [worth, x + (chance() - 0.5) * 12];
        }
      }
      const off = to - game.x;
      stepSkiing(game, TICK, Math.abs(off) < 2 ? 0 : Math.max(-1, Math.min(1, off / 22)), chance);
    }, scoreOf);
  });
};
/** `tunnel:bunny` hops as the bunny, `tunnel:each` tells the themes apart. Three people in the tunnel: how long each takes to see, how far off they aim, and how often they look at the coins and not the holes */
const tunnel = async only => {
  const { feetOf, halfOf, landingOf, newTunnel, speedOf, stepTunnel, themeOf, tileAt } = await load('tunnel/play'), { across } = await load('tunnel/themes'), { personOf } = await load('tunnel/people'), { gift } = personOf(only), HOP = 0.62;
  for (const [who, sees, off, dreams] of [['first time', 0.42, 0.95, 0.12], ['fair', 0.3, 0.6, 0.05], ['good', 0.2, 0.35, 0.02]]) {
    const far = [], coins = [], ends = {}, seconds = [], themes = {};
    for (let n = 1; n <= 60; n++) {
      const chance = dice(n * 31), game = newTunnel(chance, undefined, gift);
      let think = 0, to = game.u;
      game.state = 'playing';
      while (game.state === 'playing' && game.time < 900) {
        if ((think -= TICK) <= 0) {
          think = sees * (0.7 + chance() * 0.6);
          const theme = themeOf(game), at = landingOf(game), n = Math.floor(at), foe = game.foe;
          // The nearest tile there that holds, not in the lane it aims down, nor behind a post
          const costs = [];
          for (let by = -6; by <= 6; by++) {
            const u = Math.floor(game.u + by) + 0.5, on = tileAt(game.track, at, u);
            const hot = foe?.shots.some(s => Math.abs(across(theme, s.lane, u)) < halfOf(theme.foe) + 0.4);
            const post = [0, 1, 2, 3].some(d => game.track.rowAt(Math.floor(game.at) + 1 + d).posts.some(p => Math.abs(across(theme, p + 0.5, u)) < 0.8));
            const coin = game.track.tunnelAt(n).theme === theme && game.track.rowAt(n).coins.some(c => Math.abs(across(theme, c + 0.5, u)) < 0.8);
            // And how far it is from there to somewhere to land after that
            let then = 9;
            for (let d = 0; d < 9; d++) if ([d, -d].some(d => tileAt(game.track, at + HOP * speedOf(game), u + d))) { then = d; break; }
            costs.push({ u, cost: Math.abs(by) + then * 1.5 + (on && Math.abs(across(theme, on.u + 0.5, u)) < 0.1 ? 0 : on ? 1 : 30) + (hot ? 12 : 0) + (post ? 10 : 0) - (coin ? 2.5 : 0) });
          }
          costs.sort((a, b) => a.cost - b.cost);
          to = (chance() < dreams ? costs[Math.floor(chance() * 5)] : costs[0]).u + (chance() - 0.5) * 2 * off * 0.6;
        }
        const by = across(themeOf(game), game.u, to);
        (themes[themeOf(game).name] ??= { time: 0, lost: 0 }).time += TICK;
        stepTunnel(game, TICK, Math.abs(by) < 0.12 ? 0 : Math.max(-1, Math.min(1, by * 1.6)));
      }
      far.push(feetOf(game));
      coins.push(game.coins);
      seconds.push(game.time);
      if (game.lost) themes[themeOf(game).name].lost++;
      ends[game.lost?.how ?? 'never'] = (ends[game.lost?.how ?? 'never'] ?? 0) + 1;
    }
    console.log(`Tunnel Hopper, ${who}: ${middle(far)} feet in ${middle(seconds).toFixed(0)} s and ${middle(coins)} coins, from ${Math.min(...far)} to ${Math.max(...far)}; ${Object.entries(ends).map(([how, n]) => `${how} ${n}`).join(', ')}`);
    if (only === 'each') console.log(Object.entries(themes).map(([name, { time, lost }]) => `  ${name}: lost every ${(time / Math.max(1, lost)).toFixed(0)} s`).join('\n'));
  }
};
/** Tries a few hundred shots in its head and takes the one that ends nearest, on foot, but its hand isn't as good as its eye */
/** One world, the ninth of each, or them all: `golf:3`, `golf:last`. Four at once, a world or two each, take a minute */
const golf = async only => {
  const { hit, inside, newGolf, stepGolf } = await load('golf'), { holeOf, HOLES, NINE, sizeOf, worldAt, WORLDS } = await load('courses');
  const CELL = 4, cell = ([x, y]) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
  for (let level = 1; level <= HOLES.length; level++) {
    if (only === 'last' ? level % NINE : only && worldAt(level) !== only - 1) continue;
    if (level % NINE === 1) console.log(WORLDS[worldAt(level)].name);
    const hole = holeOf(level), W = sizeOf(hole).w / CELL, H = sizeOf(hole).h / CELL, wet = (x, y) => hole.water?.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h) || hole.planets?.some(p => Math.hypot(x - p.x, y - p.y) < p.r + 2);
    const free = (i, j) => { const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL; return i >= 0 && j >= 0 && i < W && j < H && inside(hole.edge, x, y) && !hole.blocks?.some(b => inside(b, x, y)) && !wet(x, y); };
    const doors = (hole.portals ?? []).flatMap(([a, b]) => [[cell(a), cell(b)], [cell(b), cell(a)]]);
    const far = new Map([[cell(hole.cup), 0]]), queue = [cell(hole.cup)];
    for (const key of queue) {
      const [i, j] = key.split(',').map(Number);
      for (const next of [...[[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]].filter(([a, b]) => free(a, b)).map(String), ...doors.filter(d => d[0] === key).map(d => d[1])]) {
        if (far.has(next)) continue;
        far.set(next, far.get(key) + 1);
        queue.push(next);
      }
    }
    let longest = 0, out = 0;
    const roll = (game, dx, dy) => {
      hit(game, dx, dy);
      let t = 0;
      for (; t < 15 && game.state === 'rolling'; t += TICK) stepGolf(game, TICK);
      longest = Math.max(longest, t);
      if (!inside(hole.edge, game.ball.x, game.ball.y)) out++;
      return game.state === 'in' ? -10 : far.get(cell([game.ball.x, game.ball.y])) ?? 99;
    };
    const line = [['a good hand', 0.035], ['a poor one', 0.1]].map(([who, slip]) => {
      const took = [];
      for (let n = 1; n <= 7; n++) {
        const chance = dice(n * 17 + level), game = newGolf(level);
        while (game.state !== 'in' && game.strokes < 15) {
          let best = Infinity, shot = [0, 0];
          for (let k = 0; k < 90 && best >= 0; k++) {
            const way = chance() * Math.PI * 2, back = 8 + chance() * 57;
            const end = roll({ ...game, ball: { ...game.ball }, from: { ...game.from } }, Math.cos(way) * back, Math.sin(way) * back);
            if (end < best) [best, shot] = [end, [way, back]];
          }
          const way = shot[0] + (chance() - 0.5) * 2 * slip, back = shot[1] * (1 + (chance() - 0.5) * 3 * slip);
          // Nobody lets go at the very moment they meant to
          for (let wait = chance() * 0.4; wait > 0; wait -= TICK) stepGolf(game, TICK);
          if (game.state === 'still') roll(game, Math.cos(way) * back, Math.sin(way) * back);
        }
        took.push(game.state === 'in' ? game.strokes : 99);
      }
      return `${who} ${middle(took)} (${Math.min(...took)} to ${Math.max(...took)})`;
    });
    console.log(`Golf ${level} ${hole.name}, par ${hole.par}: ${line.join(', ')}; at most ${longest.toFixed(1)} s${out ? `, OUT ${out} times` : ''}${far.has(cell(hole.tee)) ? '' : ', NO WAY THROUGH'}`);
  }
};
/** Follows the ball a sixth of a second late, and meets it a little off */
const pong = async () => {
  const { moveBat, newPong, RIVALS, stepPong } = await load('pong');
  for (const [who, slip] of [['a poor player', 13], ['a fair one', 10], ['a good one', 7]]) {
    const line = RIVALS.map((_, i) => {
      let won = 0, seconds = 0;
      for (let n = 1; n <= 20; n++) {
        const chance = dice(n * 13), game = newPong(false, i + 1, chance), seen = [];
        let off = 0;
        for (let time = 0; !game.over && time < 600; time += TICK) {
          seen.push({ y: game.ball.y, coming: game.ball.vx < 0 });
          const { y, coming } = seen.length > 10 ? seen.shift() : seen[0];
          if (chance() < 0.03) off = (chance() + chance() - 1) * 2 * slip;
          const to = coming ? y + off : 80;
          moveBat(game, 0, game.bats[0] + Math.max(-3.5, Math.min(3.5, to - game.bats[0])));
          stepPong(game, TICK, chance);
          seconds += TICK;
        }
        if (game.score[0] > game.score[1]) won++;
      }
      return `${won}/20 in ${(seconds / 20).toFixed(0)} s`;
    });
    console.log(`Pong, ${who} against each of the five: ${line.join(', ')}`);
  }
};

/** People, more or less: the casual one breaks even with a level 1 that Alex found too hard at Chess (2026-12-29) */
const PEOPLE = {
  chess: { casual: { deep: 1, slip: 90, wild: 0.03, miss: 0.4 }, better: { deep: 1, slip: 60, wild: 0.02, miss: 0.2 }, good: { deep: 2, slip: 50, wild: 0.01, miss: 0.08 } },
  checkers: { casual: { deep: 1, slip: 60, wild: 0.1, miss: 0.45 }, better: { deep: 2, slip: 50, wild: 0.03, miss: 0.25 }, good: { deep: 3, slip: 25, wild: 0.01, miss: 0.08 } },
  connect: { casual: { deep: 2, slip: 35, wild: 0.05, miss: 0.35 }, better: { deep: 2, slip: 25, wild: 0.03, miss: 0.2 }, good: { deep: 4, slip: 12, wild: 0.01, miss: 0.06 } }
};
/** Each opponent against the next one up, taking turns to begin: the higher should win most, and never all by a mile. Then three people against all five, going first as they do */
const board = (name, games) => async only => {
  const [{ think }, module] = await Promise.all([load('think'), load(name)]), rules = module[name.toUpperCase()], skills = module[`${name.toUpperCase()}_SKILLS`];
  const play = (one, two, chance) => {
    let s = rules.start(), slowest = 0;
    const seen = new Map();
    for (let n = 0; n < 160; n++) {
      const moves = rules.moves(s), end = rules.ended(s, moves), ahead = rules.worth(s) * (rules.turn(s) ? -1 : 1);
      if (end) return { won: end.lost ? 1 - rules.turn(s) : undefined, slowest };
      // A queen and a rook ahead is won, whoever has them
      if (name === 'chess' && Math.abs(ahead) > 1400) return { won: ahead > 0 ? 0 : 1, slowest };
      const thinking = think(rules, s, rules.turn(s) ? two : one, chance, p => (rules.same && seen.get(rules.same(p))) || 0), began = performance.now();
      let step = thinking.next();
      while (!step.done) step = thinking.next();
      slowest = Math.max(slowest, performance.now() - began);
      s = rules.play(s, step.value);
      if (!rules.same) continue;
      const same = rules.same(s);
      seen.set(same, (seen.get(same) ?? 0) + 1);
      if (seen.get(same) > 2) break;
    }
    return { won: undefined, slowest };
  };
  if (!PEOPLE[name][only]) for (let level = only ?? 1; level < (only ? only + 1 : skills.length); level++) {
    let won = 0, lost = 0, slow = 0;
    for (let n = 1; n <= games; n++) {
      const higher = n % 2, end = play(...(higher ? [skills[level - 1], skills[level]] : [skills[level], skills[level - 1]]), dice(n));
      if (end.won === higher) won++;
      else if (end.won !== undefined) lost++;
      slow = Math.max(slow, end.slowest);
    }
    console.log(`${name}: ${level + 1} beat ${level} in ${won} of ${games}, and lost ${lost}; the longest thought took ${slow.toFixed(0)} ms`);
  }
  for (const [who, person] of Object.entries(PEOPLE[name])) {
    if (only && only !== who) continue;
    const line = skills.map(skill => Array.from({ length: games }, (_, n) => play(person, skill, dice(n + 1))).filter(end => end.won === 0).length);
    console.log(`${name}: a ${who} player beat the five in ${line.join(', ')} of ${games}`);
  }
};

/** Knows what to do (each step's `want`), but is a little late or early, and never quite on the spot. How hard each dish is to do perfectly, and what a shift pays, with nothing bought and with everything: for the shop's prices. `cooking:new` or `cooking:practised` is only that one, dish by dish, `cooking:spend` is how many short shifts it takes to buy it all, and `cooking:kitchens` what each kitchen's perk is worth */
const COOKS = { new: { late: 0.075, off: 7, slip: 0.05, thinks: 0.45, speed: 230 }, practised: { late: 0.045, off: 4, slip: 0.015, thinks: 0.3, speed: 330 } };
const cooking = async only => {
  const { createCooking } = await load('cooking/cooking'), { createDisk } = await load('program'), { buy, canCook, DISHES, FINEST, has, nextOf, TOOLS, WARES } = await load('cooking/menu'), { CELLS, CONTENTS } = await load('cooking/book'), BAR = 14;
  /** `day`: for the dish of the day */
  const open = (change, chance, day = 0) => {
    const disk = createDisk();
    change(disk.cooking);
    return { disk, game: createCooking({ disk, held: new Set(), play: () => {}, finger: true }, chance, () => new Date(2027, 0, 1 + day)) };
  };
  const tap = (game, x, y) => { game.pointer('down', x, y, false); game.pointer('up', x, y, false); };
  const SWIPE = { Left: [-30, 0], Right: [30, 0], Up: [0, -30], Down: [0, 30] };
  /** One dish, from its first step to its marks. Says how many seconds it took */
  const cook = (game, who, chance) => {
    const bell = () => Math.sqrt(-2 * Math.log(chance() + 1e-9)) * Math.cos(chance() * Math.PI * 2);
    const pointer = (kind, x, y) => game.pointer(kind, x, y + BAR, false);
    let time = 0, due, down = false, at = { x: 120, y: 95 }, angle = 0, phase, last;
    for (; game.now().scene === 'cook' && time < 200; time += TICK) {
      game.step(TICK);
      let { want } = game.now();
      const { phase: now } = game.now();
      if (now !== phase) {
        phase = now;
        due = last = undefined;
        if (down) pointer('up', at.x, at.y);
        down = false;
      }
      // Once it is decided, it is pressed, if a little late: the moment for it may be over in a blink
      if (!want && due !== undefined && last?.press) want = last;
      last = want;
      if (!want) { due = undefined; continue; }
      const [kind] = Object.keys(want), next = kind !== 'hold' || want.hold !== down;
      if (kind === 'drag') {
        // Along a line, a hand is never quite on it
        const [x, y] = want.way ? [want.drag[0] + Math.sin(time * 3.1) * who.off, want.drag[1] + Math.cos(time * 2.3) * who.off] : want.drag, far = Math.hypot(x - at.x, y - at.y), go = Math.min(1, (who.speed * TICK) / (far || 1));
        // Round a bowl, or over whatever is left to cover
        if (Math.abs(Math.hypot(x - 120, y - 95) - 30) < 0.01) {
          angle += (TICK * who.speed) / 24;
          at = { x: 120 + Math.cos(angle) * 30, y: 95 + Math.sin(angle) * 30 };
        } else at = { x: at.x + (x - at.x) * go + bell(), y: at.y + (y - at.y) * go + bell() };
        pointer(down ? 'move' : 'down', at.x, at.y);
        down = true;
        continue;
      }
      if (!next) continue;
      // What moves can be got ready for; what is new has to be seen first
      due ??= time + (kind === 'swipe' ? who.thinks + Math.abs(bell()) * 0.1 : Math.max(0, 0.03 + bell() * who.late));
      if (time < due) continue;
      due = undefined;
      if (kind === 'press') {
        pointer('down', want.press[0] + bell() * who.off, want.press[1] + bell() * who.off);
        pointer('up', ...want.press);
      } else if (kind === 'hold') {
        pointer(want.hold ? 'down' : 'up', 120, 95);
        down = want.hold;
      } else {
        const [x, y] = SWIPE[want.swipe], turn = chance() < who.slip ? -1 : 1;
        pointer('down', 120, 95);
        for (const does of ['move', 'up']) pointer(does, 120 + x * turn, 95 + y * turn);
      }
    }
    return time;
  };
  /** Whoever has waited longest first, to the end of the shift */
  const work = (game, who, chance) => {
    while (game.now().scene !== 'closed') {
      const { scene, shift } = game.now(), [first] = shift.seats.map((g, i) => ({ g, i })).filter(({ g }) => g && g.here > 0.5).sort((a, b) => a.g.waits - b.g.waits);
      if (scene === 'counter' && first) {
        tap(game, 41 + first.i * 79, 60);
        cook(game, who, chance);
      } else game.step(TICK);
    }
  };
  if (only === 'kitchens') {
    // With a few recipes and the first tools, and then with all there is
    const { PERKS } = await load('cooking/perks'), some = ['fries', 'tacos', 'cookies', 'waffles', 'spaghetti', 'omelette', 'smores', 'cupcakes', 'ribs'].map(id => `dish-${id}`).concat(TOOLS.map(t => `${t.id}-1`)), many = 40;
    for (const [what, bought] of [['some of it', some], ['everything', WARES.map(w => w.id)]]) {
      const takings = Object.keys(PERKS).map(style => {
        const all = Array.from({ length: many }, (_, n) => {
          const chance = dice(n * 17 + 3), { game, disk } = open(kept => Object.assign(kept, { earned: 99999, bought: [...new Set([...bought, `style-${style}`])], look: { ...kept.look, style } }), chance, n);
          tap(game, 120, 146);
          tap(game, 60, 90);
          work(game, COOKS[n % 2 ? 'new' : 'practised'], chance);
          return disk.cooking.best[0];
        });
        return { style, takes: all.reduce((a, b) => a + b, 0) / many };
      });
      console.log(`Cooking, a short shift with ${what}: ${takings.map(({ style, takes }) => `${style} $${takes.toFixed(0)} (${Math.round((takes / takings[0].takes - 1) * 100)}%)`).join(', ')}`);
    }
    return;
  }
  if (only === 'spend') {
    // One shift after another, spending as it comes, on the cheapest there is or on what earns more first
    const price = (a, b) => a.price - b.price, kind = w => (w.id.startsWith('dish') ? 0 : /^(style|paint)/.test(w.id) ? 2 : 1), PLANS = { 'the cheapest first': price, 'recipes, then tools, then looks': (a, b) => kind(a) - kind(b) || price(a, b) };
    for (const [name, who] of Object.entries(COOKS)) for (const [plan, order] of Object.entries(PLANS)) {
      const chance = dice(7), disk = createDisk(), kept = disk.cooking, takes = [], after = {}, left = () => WARES.filter(w => !has(kept, w.id)).sort(order);
      while (left().length && takes.length < 80) {
        kept.best = [0, 0];
        const game = createCooking({ disk, held: new Set(), play: () => {}, finger: true }, chance, () => new Date(2027, 0, 1 + takes.length));
        tap(game, 120, 146);
        tap(game, 60, 90);
        work(game, who, chance);
        takes.push(kept.best[0]);
        while (left().length && buy(kept, left().find(w => !TOOLS.some(({ id }) => w.id.startsWith(`${id}-`)) || TOOLS.some(({ id }) => nextOf(kept, id)?.id === w.id)).id));
        if (DISHES.every(d => !d.price || canCook(kept, d.id))) after.recipes ??= takes.length;
        if (TOOLS.every(({ id }) => has(kept, `${id}-${FINEST}`))) after.tools ??= takes.length;
      }
      console.log(`Cooking, a ${name} cook, ${plan}: every recipe after ${after.recipes} short shifts, the finest tools after ${after.tools}, everything after ${takes.length}. $${takes[0]} at first, and $${takes.at(-1)} by the end`);
    }
    return;
  }
  const kitchens = [['nothing bought', []], ['half of it', WARES.filter(w => w.price <= 180 && !/^(style|paint)/.test(w.id)).map(w => w.id)], ['everything', WARES.map(w => w.id)]];
  for (const [name, who] of Object.entries(COOKS).filter(([name]) => !only || name === only)) for (const [what, bought] of kitchens) {
    const all = [];
    DISHES.forEach((dish, i) => {
      const marks = [], seconds = [];
      // Every dish, as they are not all as hard, but not as often
      for (let n = 1; n <= (only ? 20 : 5); n++) {
        const chance = dice(n * 31 + i), { game } = open(kept => Object.assign(kept, { earned: 9999, bought: [...new Set([...bought, `dish-${dish.id}`])], trophies: DISHES.map(d => d.id) }), chance);
        tap(game, 40, 146);
        // Through the contents of the book, to its page
        const cell = CELLS.find(c => c.id === `dish-${dish.id}`), down = Math.min(cell.y, CONTENTS.all - CONTENTS.h);
        game.scroll(-999);
        game.scroll(down);
        tap(game, cell.x + 20, CONTENTS.y + cell.y - down + 12);
        tap(game, 143, 166);
        seconds.push(cook(game, who, chance));
        marks.push(game.now().percent);
      }
      all.push(...marks);
      if (only) console.log(`  ${dish.name}, ${what}: ${middle(marks)}% (${Math.min(...marks)} to ${Math.max(...marks)}), perfect ${marks.filter(m => m === 100).length}/20, ${middle(seconds).toFixed(0)} s`);
    });
    const takings = [0, 1].map(is => middle(Array.from({ length: 9 }, (_, n) => {
      const chance = dice(n * 17 + 3), { game, disk } = open(kept => Object.assign(kept, { earned: 9999, bought }), chance, n);
      tap(game, 120, 146);
      tap(game, 60 + is * 104, 90);
      work(game, who, chance);
      return disk.cooking.best[is];
    })));
    console.log(`Cooking, a ${name} cook, ${what}: ${(all.reduce((a, b) => a + b, 0) / all.length).toFixed(0)}% on average, perfect ${Math.round((all.filter(m => m === 100).length / all.length) * 100)} in 100, $${takings[0]} for a short shift and $${takings[1]} for a long one`);
  }
};

/** Chain Reaction: each opponent against the next one up, then three people against all five, going first as they do. Luck has a say, so nobody wins them all */
const chain = async () => {
  const [{ deal, dice, ended, isCorner, movesOf, play, signOf, SPECIALS, THROUGH }, { choose, special, WITS }] = await Promise.all(['chain/rules', 'chain/brain'].map(load)), games = 250;
  // A person doesn't see every line there is, so `choose`, who does, was far too good at being one
  const person = (table, { own, stop, wild }, chance) => {
    const now = special(table, 0.35, chance);
    if (now) return now;
    const moves = movesOf(table).filter(m => m.is !== 'special'), sign = signOf(table.turn);
    let best = moves[Math.floor(chance() * moves.length)], most = 0;
    for (const move of moves) {
      if (move.is === 'swap') return move;
      if (move.at === undefined) continue;
      let worth = chance() * wild;
      for (const line of THROUGH[move.at]) {
        const others = line.filter(i => i !== move.at), count = side => (others.some(i => table.chips[i] === -side) ? 0 : others.filter(i => isCorner(i) || table.chips[i] === side).length);
        const mine = count(sign), theirs = count(-sign);
        if (move.is !== 'take' && chance() < own) worth = Math.max(worth, mine * mine * 4);
        if (move.is !== 'flip' && theirs > 2 && chance() < stop) worth = Math.max(worth, theirs * theirs * 3.5);
      }
      if (worth > most) [best, most] = [move, worth];
    }
    return best;
  };
  // What each can do once: the one at level `n` has theirs, and a person who got there brings the one from before
  const match = (one, two, brings = []) => {
    let won = 0, turns = 0, tied = 0;
    for (let n = 1; n <= games; n++) {
      const chance = dice(n * 7919), first = one.begins ? 0 : n % 2, wits = first ? [two, one] : [one, two];
      let table = deal(n, first ? [brings[1], brings[0]] : [brings[0], brings[1]]), made = 0;
      for (; !ended(table) && made < 900; made++) ({ table } = play(table, wits[table.turn].own ? person(table, wits[table.turn], chance) : choose(table, wits[table.turn], chance)));
      const { winner } = ended(table) ?? {};
      if (winner === undefined) tied++;
      else if (winner === first) won++;
      turns += made / 2;
    }
    return `${Math.round((won / games) * 100)}%${tied ? ` (${tied} tied)` : ''} in ${Math.round(turns / games)} turns`;
  };
  console.log(`Chain Reaction, each against the one before: ${WITS.slice(1).map((wits, i) => `${i + 2} beats ${i + 1} ${match(wits, WITS[i], [SPECIALS[i + 1], SPECIALS[i]])}`).join(', ')}`);
  // `own`: how often they see what a spot does for one of their lines. `stop`: the same for one of the other's, from three in it
  const people = { newcomer: { own: 0.45, stop: 0.25, wild: 12 }, learning: { own: 0.65, stop: 0.5, wild: 8 }, good: { own: 0.9, stop: 0.85, wild: 4 } };
  for (const [name, who] of Object.entries(people)) console.log(`Chain Reaction, a ${name} player wins against each of the five: ${WITS.map((wits, i) => match({ ...who, begins: true }, wits, [SPECIALS[i - 1], SPECIALS[i]])).join(', ')}`);
  // With each of them brought along, and with nothing, against the one in the middle who has nothing
  console.log(`Chain Reaction, a newcomer against the third, bringing ${[undefined, ...SPECIALS].map(one => `${one ?? 'nothing'}: ${match({ ...people.newcomer, begins: true }, WITS[2], [one])}`).join(', ')}`);
};

/** Three people against all five at Pool, or at its other game, `nine`: how often they win, how many shots it takes, and how long the balls are rolling. One of them by name is quicker (`pool:better`), and GAMES=80 surer */
const pool = async (only, nine = false) => {
  const [{ newGame, settle, giftOf }, { finish, roll }, { think, WITS }] = await Promise.all(['pool/rules', 'pool/table', 'pool/brain'].map(load)), games = Number(process.env.GAMES ?? 24);
  const people = { casual: { off: 2.6, hard: 0.15, tries: 2, after: 0, slips: 0.2, uses: 0.8 }, better: { off: 1.7, hard: 0.12, tries: 3, after: 0.2, slips: 0.1, uses: 1 }, good: { off: 1, hard: 0.1, tries: 5, after: 0.5, slips: 0.05, uses: 1 } };
  for (const [name, who] of Object.entries(people)) if (!only || only === name) console.log(`${nine ? 'Nine-ball' : 'Pool'}, a ${name} player wins against each of the five: ${WITS.map((wits, at) => {
    let won = 0, shots = 0, time = 0;
    for (let n = 1; n <= games; n++) {
      const chance = dice(n * 7919 + at);
      let game = newGame(chance, n % 2, nine);
      for (let i = 0; !game.over && i < 200; i++, shots++) {
        const plan = think(game, game.turn ? wits : who, chance);
        if (plan.from) Object.assign(game.balls[0], plan.from);
        const rolled = finish(roll(game.balls, plan, giftOf(plan.power)));
        time += rolled.time;
        ({ game } = settle(game, rolled, chance, plan.power));
      }
      if (game.over?.winner === 0) won++;
    }
    return `${Math.round((won / games) * 100)}% (${Math.round(shots / games)} shots, ${Math.round(time / games)} s)`;
  }).join(', ')}`);
};

/** And at Cups, with how often each throw goes in when all ten are there */
const cups = async () => {
  const [{ newGame, settle, targets }, { finish, fly }, { think: thinks, WITS }, { thrown, helped, asideFor }] = await Promise.all(['cups/rules', 'cups/flight', 'cups/brain', 'cups/hand'].map(load)), games = 400;
  // A person flicks: `quick`, how far from as quick as they meant, as a part of it, and `way`, how many degrees to the side
  const people = { casual: { quick: 0.28, way: 8, bounces: 0.05 }, better: { quick: 0.2, way: 6, bounces: 0.1 }, good: { quick: 0.14, way: 4, bounces: 0.2 } };
  const gauss = chance => (chance() + chance() + chance() - 1.5) * 2;
  const speedFor = hard => { let low = 50, high = 9000; while (high - low > 0.5) { const mid = (low + high) / 2; if (thrown({ speed: mid, slope: 0 }, 900).hard < hard) low = mid; else high = mid; } return low; };
  const think = (game, who, chance) => {
    if (who.off !== undefined) return thinks(game, who, chance);
    const meant = thinks(game, { off: 0, bounces: who.bounces }, chance), slope = meant.aside / (asideFor(1, meant.hard) || 1);
    const flick = { speed: speedFor(meant.hard) * Math.exp(gauss(chance) * who.quick), slope: Math.tan(Math.atan(slope) + gauss(chance) * who.way * Math.PI / 180) };
    return helped(thrown(flick, 900), targets(game), 0.25);
  };
  const into = (wits, bounces) => {
    const chance = dice(7919), game = newGame();
    let went = 0;
    for (let i = 0; i < 1000; i++) if (finish(fly(think(game, { ...wits, bounces }, chance)), targets(game)).into !== undefined) went++;
    return Math.round(went / 10);
  };
  console.log(`Cups, the five: ${WITS.map((w, i) => `${i + 1} gets ${into(w, 0)}% in, and ${into(w, 1)}% off the table`).join(', ')}`);
  for (const [name, who] of Object.entries(people)) console.log(`Cups, a ${name} player (${into(who, 0)}%) wins against each of the five: ${WITS.map((wits, at) => {
    let won = 0, thrown = 0;
    for (let n = 1; n <= games; n++) {
      const chance = dice(n * 7919 + at);
      let game = newGame(n % 2);
      for (; game.winner === undefined; thrown++) ({ game } = settle(game, finish(fly(think(game, game.turn ? wits : who, chance)), targets(game))));
      if (!game.winner) won++;
    }
    return `${Math.round((won / games) * 100)}% (${Math.round(thrown / games)} throws)`;
  }).join(', ')}`);
};

// Trick Shots: one that flicks as the people of Cups do, and allows for the wind and for whoever carries the cup, more or less
const tricks = async () => {
  const [{ aimed, fly, GUST, HAND, move, needs, timeTo, worldOf }, { cupOn, isCarried, keep, missed, onwards, sank, setOut, STOPS, stopOf }, { see }] = await Promise.all(['cups/tricks/toss', 'cups/tricks/tour', 'cups/tricks/view'].map(load)), tours = 300;
  const people = { casual: { quick: 0.28, way: 8, lead: 0.5 }, better: { quick: 0.2, way: 6, lead: 0.3 }, good: { quick: 0.14, way: 4, lead: 0.15 } }, gauss = chance => (chance() + chance() + chance() - 1.5) * 2;
  const shoot = (tour, who, clock, chance) => {
    const stop = stopOf(tour), world = worldOf(stop, tour.wind), cup = cupOn(tour, clock), later = cupOn(tour, clock + timeTo(cup, world)), lead = (later.x - cup.x - tour.wind * GUST) * (1 + gauss(chance) * who.lead);
    const mouth = see({ x: cup.x + lead, h: cup.h + 16, z: cup.z }), slope = Math.tan(Math.atan((mouth.x - HAND.x) / (HAND.y - mouth.y)) + gauss(chance) * who.way * Math.PI / 180);
    const ball = fly(aimed({ speed: needs(cup) * Math.exp(gauss(chance) * who.quick), slope }, 1, cup, later, 0.25, world), world);
    for (let t = clock; ball.is === 'up'; t += 1 / 60) move(ball, cupOn(tour, t), world, 1 / 60);
    return ball.is === 'in';
  };
  for (const [name, who] of Object.entries(people)) {
    const each = STOPS.map((stop, at) => { const chance = dice(at + 1); let went = [0, 0]; for (let n = 0; n < 600; n++) { const tour = { ...setOut(at, false, chance), hole: n % 2 ? 3 : n % 3 }; if (shoot(tour, who, n * 1.37, chance)) went[n % 2]++; } return went.map(n => Math.round(n / 3)); });
    console.log(`Trick Shots, a ${name} player gets in, standing and carried: ${each.map(([a, b], i) => `${STOPS[i].name} ${a}/${b}%`).join(', ')}`);
    for (const from of [0, 6]) {
      const all = Array.from({ length: tours }, (_, n) => { const chance = dice(n * 31 + 5), kept = { best: 0, been: 12, stamps: Array(12).fill(2) }; let tour = setOut(from, false, chance), throws = 0; while (tour.balls && throws < 2000) { throws++; if (shoot(tour, who, throws * 2.3 + n, chance)) { const was = tour; ({ tour } = sank(was, kept, chance)); if (isCarried(was)) tour = onwards(tour, chance); keep(kept, tour); } else tour = missed(tour); } return { sunk: tour.sunk, throws, earned: tour.earned, places: tour.at - from }; });
      const mid = key => all.map(t => t[key]).sort((a, b) => a - b)[tours >> 1];
      console.log(`  a tour from ${STOPS[from].name}: ${mid('sunk')} cups, ${mid('places')} places, ${mid('throws')} throws, $${mid('earned')}; the best of ten ${all.map(t => t.sunk).sort((a, b) => b - a)[tours / 10]} cups`);
    }
  }
};

const play = { snake, bricks, pacman, invaders, words, frogger, skiing, golf, pong, checkers: board('checkers', 40), connect: board('connect', 40), chess: board('chess', 20), cooking, tunnel, chain, pool, nine: only => pool(only, true), cups, tricks };
for (const name of asked.length ? asked : GAMES) {
  const [game, level] = name.split(':');
  if (play[game]) await play[game](level && (Number(level) || level));
  else console.log(`No bot for ${name}: ${GAMES.join(', ')}`);
}
await vite.close();
