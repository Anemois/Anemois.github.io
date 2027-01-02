# Claude's notes for the Deadlock tab (branch claude-auto)

The environment and the log. What is planned: `PLAN.md`. Rules learned: `deadlock/lessons.md`. Analysis evidence: `knowledge/`. The
owner's requests word for word, every past mistake and the older log: `git show 6b9b292:deadlock/.claude-auto/history.md` (or `NOTES.md`).

## Run environment

- deadlock-api and its picture host answer since Dec 29 (use a browser user agent), and so do Godot's asset library and Poly Haven (ambientCG's list too, but its downloads come from a host that is refused);
  deadlock.wiki and kenney.nl refuse automated visits. Tests show the heroes' real pictures (`heroart.mjs`), never a drawn one. Refused from the sandbox:
  the site's own addresses (csie.ntu.edu.tw, anemois.github.io): how the live server
  compresses and caches can't be checked from here.
- Behind the sandbox's proxy, Node's `fetch` needs `NODE_USE_ENV_PROXY=1`.
- `pip install zopfli` makes the engine and the room 3 to 4% smaller (`build.sh`, `room.py`). Playwright's own Chromium download fails: `npm i playwright-core @sparticuz/chromium` in `/tmp/pw`, then
  `PLAYWRIGHT_DIR=/tmp/pw`.
- 3D works in that browser (WebGL 2 in software) with `--use-gl=angle --use-angle=swiftshader
  --enable-unsafe-swiftshader --ignore-gpu-blocklist` and without `--disable-gpu`, `--disable-webgl` or
  `--single-process`. It draws 2 to 7 frames a second of the full room: frame times say nothing about a real machine.
- Run the parts of `godot.mjs` one at a time (`ONLY=<part>`), never side by side.
- `pack.mjs` needs rollup 5 and esbuild 0.28 in a folder (`PACK_DIR=/tmp/pw`). A run may have to ask the owner before it installs anything,
  and some runs may not install or start a browser at all: then say which browser parts are still to run.
- `pages.mjs` waits half a second for the browser's store, so on a crowded machine a stored file may be asked for again: two at a time at most.
- `python3 dev/deadlock/room.py check` gets Godot in seconds. The small web engine is in `deadlock/engine/`; its recipe is
  `dev/deadlock/engine/`.
- `speed.mjs` keeps its recorded answers in `/tmp/deadlock-speed` (`TAPE=`), a new recording per sandbox: compare two
  versions on the same recording. Playwright's `route` switches the HTTP cache off, so the script doesn't use it.
- A folder of real small files for `FILES=`: `git archive origin/deadlock-data | tar -x -C <folder>`, then
  `node dev/deadlock/record.mjs <folder>` (half a minute, records about 200 answers once).
- `real.mjs` needs a folder until deadlock-data exists locally, and exits 1 on known data warnings (paths not timed
  from 0:00, lethal damage without group names); look for errors instead.
- `python3 dev/deadlock/boardart.py` makes the board's small pictures (seconds; `pip install pillow numpy opencv-python-headless`), and with `items` every item's.
- `room.py set` makes the line-up's wall (2 minutes alone). `room.py light` puts Blender (`pip install bpy`, 5.3.1, seconds) in `/tmp/office3d/blender`; it uses all cores, so measure nothing meanwhile. Stopping it leaves `bake.py` running: stop that too.
- Study sets live under `/mnt/project-files/deadlock-auto/study-*`.
- Comments in Godot's shaders are not only words: "//ubo:2" tells the engine's build where a table goes. Without them the room is black and nothing fails.
- A browser keeps compiled code only from a plain .wasm answer, and ours is a .gz that the page unpacks: a repeat visit pays 0.3 s for it.

## Log (newest first, five entries at most, five lines each)

- **Jan 2, goal 27: the code review.** On six real matches and one real player, in Node: a match's file is read in 80 ms instead of 120, both readings together (`match/paths.js`: another timing is tried only where it could win, and kept with the
  path); a player's first sheet is typed in 11 ms instead of 30 to 60, each later one in 3 instead of 9 (`papers/file/parts.js`, `scores.js`: dates, numbers and percentiles looked the same things up anew each time). 78 real matches gave the same analysis.
  The older look of the files is gone (22 files and a sixth of `next/`); `data.mjs` and `files.mjs` hold the page's own sheets and what they are typed from against the recording, as many numbers as before. `all.css` lost 140 rules that reached visitors and matched nothing.
  Good as it is: the data job (17 s, 53 questions, 3.6 s of computing), a screen's small files (under 2 ms to read), the other pages' papers (under 8 ms).
  No browser: no check of `godot.mjs`, `update.mjs`, `pages.mjs` or `speed.mjs` has run since goal 25: run them first.
- **Jan 2, goal 28: look A built.** All heroes on five stone steps; every open file is paper on both pages of the folder: the left one says who and the answer, the right one is the sheet.
  Packed: the player's script 53 to 27 KB, the hero's 19 to 10, the item's 8 to 4, the start 126 to 118; the page's own file 108 to 99 KB. The room is the same build.
  Checks: `check`, `smoke`, `data`, `files` pass, and all 224 openings of the old addresses and the pages were walked without a browser (jsdom with a stand-in for the room: tabs, filters, Back, keyboard, 1440 and 390 px) and drawn by WeasyPrint.
  The tools for that are in `/mnt/project-files/deadlock-auto/tools/`. Not run, as this run had no browser: `godot.mjs` (its `lineup`, `wall` and `desk` were changed), `update.mjs`, `pages.mjs`, `speed.mjs`.
- **Jan 2, goal 26: the old versions deleted.** The three.js office, the flat site and `history.md` are gone: 3,150 KB and 88 files less in `deadlock/`, `dev/deadlock/` and `lib/`. The page's packed scripts are the same, byte for byte, but for
  the start (1.5 KB less: the switches to the old office) and one word in the match's; its style lost one rule for a class nobody writes. So it looks and measures as before, which was not photographed.
  What the old pages said is in `dev/deadlock/was/` (123 KB): on the fake API at a fixed moment (`data.mjs`, 4 s instead of 40), and the flat site's analysis of 360 real matches as hashes (`analysis.mjs`).
  The hand-made matches of `smoke.mjs` and the study tools run on the page's own analysis now (`code.mjs`); `study.mjs` and `mapbuild.mjs` gave the same output before and after.
  Checks: `check`, `smoke`, `data`, `files`, `db`, `answers`, `matches`, `dossier`, `hourly`, `analysis` pass. Not run, as this run had no browser: `godot.mjs` (its `addresses` was changed), `update.mjs`, `pages.mjs` (both changed), `speed.mjs`.
