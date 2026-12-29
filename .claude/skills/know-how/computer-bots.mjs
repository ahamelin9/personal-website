// Players that make mistakes, at Computer's Snake, Bricks and Pac-Man, to see
// what a change does to how hard each level is. The same every run. Compare
// one version with another: they say nothing about how hard it feels.
// It loads the games' rules through Vite, with no browser and no dev server.
//
//   node .claude/skills/know-how/computer-bots.mjs [snake] [bricks] [pacman]
import { createServer } from 'vite';

const asked = process.argv.slice(2), GAMES = ['snake', 'bricks', 'pacman'];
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
const bricks = async () => {
  const { batWidth, launch, moveBalls, moveBat, newBricks } = await load('bricks');
  for (const [player, slip] of [['a poor player', 0.6], ['a fair one', 0.5], ['a good one', 0.45]]) {
    const reached = [];
    for (let n = 1; n <= 20; n++) {
      const chance = dice(n), game = newBricks(1), seen = [];
      let aim = 0, falling = false;
      for (let time = 0; game.state !== 'over' && game.level < 15 && time < 900; time += 1 / 60) {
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

const play = { snake, bricks, pacman };
for (const name of asked.length ? asked : GAMES) {
  if (play[name]) await play[name]();
  else console.log(`No bot for ${name}: ${GAMES.join(', ')}`);
}
await vite.close();
