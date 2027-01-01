# Alex Hamelin's personal website

The site is <https://alex-hamelin.com>. It looks like a late-90s Mac desktop: a
menu bar, windows you can drag, resize, minimize and maximize, and a dock of
small apps. System Preferences can turn it into a 2006 Wii instead, with every
app a channel.

| App | What it does |
|---|---|
| Finder | About me, projects and skills |
| Safari | Web search (Brave Search, through a Cloudflare Worker) |
| Nasa News | NASA's Astronomy Picture of the Day |
| Pokemon | A Pokédex with evolution chains and a type chart (PokeAPI) |
| Field Guide | What lives near a place, and where a species lives (iNaturalist, Wikipedia) |
| Planes | Live aircraft on a map, what's overhead, and a log of the kinds you've spotted (adsb.lol) |
| Music | Spotify playlists: 30-second previews, or full songs with Spotify Premium |
| Camera | Webcam snapshots you can download |
| System Preferences | The theme, wallpaper, text size, light or dark, how big apps open, the Dock and the clock |
| Computer | A late-90s all-in-one in 3D, in a room full of plants, with a small desktop you can use: a notepad, a paint app, a dictionary and twenty games: Snake, Bricks, Pac-Man, Tetris, Space Invaders, Word Processor (guess the word), Frogger, Skiing, Mini Golf, Pong, Checkers, Chess, Connect 4, Solitaire, Mines, Cooking Alex, where you make thirty-one dishes by hand and run a restaurant, Tunnel Hopper, an endless run round the inside of one tunnel after another, with a shop for the coins and a tunnel of the day, Chain Reaction, a card and chip game where gold spots hide surprises, and Pool and Cups, played for made-up dollars in ten places, with a shop to spend them in. There is a piano to play, with sheet music that follows along and a song search, and outside it is whatever season it is (three.js) |
| Calculator, Terminal | Toys |

Built with React 19, TypeScript and Vite. Hosted on Cloudflare Pages, with
Pages Functions (`functions/api/`) for the Spotify login and Planes' live data.

## Running it

It needs the Node version in `.nvmrc`, or newer.

```bash
npm install
npm run dev
```

The site is at http://127.0.0.1:5173 (Spotify won't redirect to `localhost`).

Music's Spotify login runs on a small FastAPI backend locally. It has its
own Python environment in `backend/.venv`, so set that up once:

```bash
npm run backend:setup
npm run dev:all
```

## Settings

Copy `backend/.env.example` to `backend/.env` for the Spotify keys. Variable
names only; values never go in the repo.

| Variable | Where | Secret? |
|---|---|---|
| `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` | `backend/.env` and the Pages Functions env | Yes |

## Checks

```bash
npm test
npm run lint
npm run build
```

`npm run build` type-checks first, so a type error stops the deploy.

## Deploying

Pushing to `main` deploys to the Cloudflare Pages project `old-macos`, which
serves `dist/` and the `functions/` folder.

## Working on it with Claude

`CLAUDE.md` is the starting point: how to run and check things, and a table
of contents for the skills in `.claude/skills/` (how the site fits together,
the Field Guide, solved problems, and the end-of-session wrap-up).
