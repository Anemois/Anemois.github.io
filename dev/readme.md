# dev

Tools for working on the site. Nothing here is loaded by the site itself.
Everything runs with plain `node` (18 or newer); the browser checks also
need Playwright (`npm i -D playwright`, then
`npx playwright install chromium`).


## Whole site

| command | what it does |
| --- | --- |
| `node dev/check.mjs [folder]` | every script parses, every relative import exists (a few seconds) |
| `node dev/serve.mjs` | the site on http://localhost:8765/?dev and the game server on ws://localhost:8787/ws |
| `node dev/saves.mjs` | saves of AneFK, AneTD and AneCrawler: codes and stored saves round trip, stay short, refuse edits (a second) |
| `node dev/site/smoke.mjs` | the homepage loader in a browser, including a game that fails to load |


## Games

| command | what it does |
| --- | --- |
| `node dev/anecrawler/smoke.mjs [floors bosses rules weapons net]` | AneCrawler without a browser: every floor, boss and weapon, game rules, host + guest over a laggy fake network |
| `node dev/anecrawler/browser.mjs` | AneCrawler in a headless browser: solo run, sound, settings, the map, co-op join; pictures in `/tmp/anecrawler-shots` |
| `node dev/anetower/smoke.mjs [climbs hand motion]` | AneTower's rules, pictures and bot climbs (`climbs`: only the balance table; `hand`: a browser check) |
| `node --test games/anetower/tests/*.mjs` | AneTower's focused tests |
| `node dev/anefk/smoke.mjs` | AneFK: upgrades, prestige, saves and pacing |
| `node dev/anez/smoke.mjs [rooms graph combat loot progress legacy keepers wire fuzz]` | AneZ without a browser |
| `node dev/brainstorm/godot.mjs export` | re-export 午後激盪 into `games/brainstorm` (needs Godot 4.7.2 and its web export templates) |
| `node dev/brainstorm/godot.mjs server` | 午後激盪's server on ws://localhost:24242, used by the game when the site is on localhost |

`dev/anecrawler/kit.mjs` and `dev/anecrawler/browser.mjs` also export
helpers for writing a new check (see `games/anecrawler/CLAUDE.md`). When a
bug gets fixed, add a check for it to `smoke.mjs` so it stays fixed.

Opening the site with `?dev` in the address puts the running AneCrawler at
`window.anecrawler` for the browser console.


## Deadlock

| command | what it does |
| --- | --- |
| `node dev/deadlock/smoke.mjs` | compile twice against a fake API, draw every view |
| `node dev/deadlock/office.mjs` | only the three.js office (`deadlock/office.html`), at 1440 and 390 px; `ONLY=<part>` runs one part, one at a time (`addresses`, `cases`, ...); pictures in `/tmp/office-shots` |
| `node dev/deadlock/data.mjs` | the office's data code (`deadlock/next/data/`) against today's, on the fake API: snapshot pick and age, steady API addresses, lookups, ids, search, the hero line-up and list, one player's file, and failures told apart from "nothing found" |
| `node dev/deadlock/analysis.mjs <folders>` | the office's match analysis (`deadlock/next/match/`) against today's on whole study sets: every field of every finding the same; copy the sets to a local disk first, one process per folder |
| `node dev/deadlock/browser.mjs [pages]` | every view of the old site (`deadlock/old.html`) at 390 to 1440 px: sideways scroll, broken table rows, faint text; pictures in `/tmp/deadlock-shots` |
| `node dev/deadlock/real.mjs [folder]` | the match analysis on the real sample matches (run `git fetch origin deadlock-data` first): field checks, then what it finds; `OLD=1`: the flat site's analysis; exits with 1 on what the data itself lacks |
| `node dev/deadlock/fetch-study.mjs <folder>` | download a folder of fresh real ranked matches for the studies below |
| `node dev/deadlock/study.mjs <folder>` | how often each mistake rule marks winners and losers; a rule that marks both alike says little |
| `node dev/deadlock/order-study.mjs <folder>` | whether buy times against the same build order tell losers from winners |
| `node dev/deadlock/mapbuild.mjs <folders>` | rebuild `deadlock/next/data/mapdata.js`, the map table's map (and the old site's copy), after a map change |
| `node dev/deadlock/hourly.mjs` | the hourly data job's timing: its rules, the script against a fake GitHub, weeks of pretend runs, the workflow file (2 seconds) |
| `node dev/deadlock/files.mjs [snapshot.json]` | the small files of `v2/`: every paper typed from them is the one typed from the snapshot, names kept, old files dropped, a failure never stops the snapshot, the workflow's restore and publish steps; with a real snapshot also each file's size beside the plan's (10 seconds) |
| `node dev/deadlock/answers.mjs [folder]` | what the hourly job asks the API in advance: each answer is what the page's own calls give, nothing known is asked again, a part that fails keeps its last file (10 seconds); `REAL=1` on real answers, recorded once, with the job's calls and seconds and every file's size (5 minutes) |
| `node dev/deadlock/db.mjs` | the small files as the page gets them, without a browser: first and later visits, never files of two indexes, faults (2 seconds) |
| `node dev/deadlock/dossier.mjs` | one player's answers over many visits, without a browser: what each visit asks for, late and missing answers, and that any order of visits ends with the file asked for from scratch (15 seconds) |
| `node dev/deadlock/matches.mjs` | the same for one match: both questions side by side, nothing asked again, names that didn't come, stores that don't work (2 seconds) |
| `node dev/deadlock/record.mjs <folder> [runs]` | run the hourly job on recorded answers until its `v2/` is whole: the folder for the next two |
| `FILES=<folder> node dev/deadlock/pages.mjs` | every screen in a browser says the same from the small files, with parts of them missing, and from snapshot.json; what each asks for; broken IndexedDB, two tabs, a cut line, a player's and a match's first and later visits (`ONLY=same`, 3 minutes; `parts`, `faults`, `player`, `match`, half a minute each); with `BEFORE=<folder> AT="<address> ..."` the same words as an older version of the site |
| `node dev/deadlock/speed.mjs` | how fast the Deadlock page gets its data, screen by screen, cold and warm, with a fresh and an old hourly file; records the real answers once and plays them back (`ONLY=`, `AGES=`, `SLOW=1`, `NOGL=1`, `LIST=1`: see the file) |
| `PACK_DIR=<folder> node dev/deadlock/pack.mjs` | pack the Deadlock page's scripts and styles into `deadlock/pack/` and name them in `deadlock/index.html` and `office.html`, after every change in `deadlock/next/`; the folder holds rollup and esbuild: `npm i --prefix <folder> rollup@5 esbuild@0.28` (2 seconds) |
| `node dev/deadlock/update.mjs` | a stored or open Deadlock page meets the next version of its packed files: opened again once, never two versions, no circle of reloads (40 seconds); `BEFORE=<folder>`: also from an older version of the site |
| `python3 dev/deadlock/room.py check` (or `build`) | the Deadlock office's Godot project: script errors and its own test, then `deadlock/web/index.pck.gz`; gets Godot by itself (10 seconds) |
| `python3 dev/deadlock/room.py light draft` (or `light`) | models that office and paints its light on: Blender as a Python package, gets it by itself (1 minute, or 12) |
| `node dev/deadlock/godot.mjs` | the Deadlock page (`deadlock/index.html`) in a browser: the board as the menu on its still picture and in the room, papers first, the room behind them, words both ways, nothing drawn at rest, the papers without the room; with the seconds to the first picture and the memory (`ONLY=addresses` (every link that ever led here, with the room and without; not in a run of everything), `board`, `leads`, `cabinet`, `lineup`, `film`, `table`, `shelf`, `wanted`, `report`, `notes`, `match`, `touch` (every screen by a finger), `air` (dust, car, sounds), `frames` (pictures a second on a slow phone), `room`, `rest`, `faults`, `line`: up to two minutes each; `found`: from the last letter of a name to its folders) |
| `python3 dev/deadlock/room.py set` | photographs the line-up's wall, lamps and plinth from scanned surfaces and models (2 minutes; gets Blender and the assets by itself) |
| `python3 dev/deadlock/room.py shelf` | photographs the steel shelf and the stone the items stand on, from scanned surfaces (half a minute) |
| `python3 dev/deadlock/room.py projector` | the match projector and its table from scanned models, their light painted on (1 minute) |
| `python3 dev/deadlock/boardart.py` | the small pictures of the board's leads, `deadlock/web/leads.webp`, from the game's own art; with `items` or `heroes` only those, one picture each, with `map` the map table's streets and lanes (seconds; needs pillow, numpy, opencv-python-headless) |
| `ONLY=still node dev/deadlock/godot.mjs` | takes the board's still pictures (`deadlock/web/still-*.webp`) in the room as it is: after every `room.py build`, with `pack.mjs` before and after (half a minute) |
| `dev/deadlock/engine/build.sh <folder>` | build the Deadlock office's own small Godot web engine (20 minutes) |
| `node dev/deadlock/dispatch.mjs` | start the data workflow on GitHub by hand; needs a token (each run starts the next by itself, see `deadlock/hourly.mjs`) |

When Playwright's own browser can't install, put `playwright-core` and
`@sparticuz/chromium` in a folder and name it in `PLAYWRIGHT_DIR`.
