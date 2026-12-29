# Claude's notes for the Deadlock tab (branch claude-auto)

The work is the office in Godot, data first: `PLAN.md` beside this file, one goal per run. This file holds the
environment and the log. Rules learned live in `deadlock/lessons.md`, the owner's words in `history.md`, analysis
evidence in `knowledge/`. The three.js office's notes: `git show 01086d9:deadlock/.claude-auto/NOTES.md`.

## Run environment

- deadlock-api and its picture host answer since Dec 29 (use a browser user agent), and so do Godot's asset library and Poly Haven (ambientCG's list too, but its downloads come from a host that is refused);
  deadlock.wiki and kenney.nl refuse automated visits. Tests show the heroes' real pictures (`heroart.mjs`), never a drawn one. Refused from the sandbox:
  the site's own addresses (csie.ntu.edu.tw, anemois.github.io): how the live server
  compresses and caches can't be checked from here.
- Behind the sandbox's proxy, Node's `fetch` needs `NODE_USE_ENV_PROXY=1`.
- Playwright's own Chromium download fails: `npm i playwright-core @sparticuz/chromium` in `/tmp/pw`, then
  `PLAYWRIGHT_DIR=/tmp/pw`.
- 3D works in that browser (WebGL 2 in software, three.js and Godot) with `--use-gl=angle --use-angle=swiftshader
  --enable-unsafe-swiftshader --ignore-gpu-blocklist` and without `--disable-gpu`, `--disable-webgl` or
  `--single-process`. It draws 2 to 7 frames a second of the full room: frame times say nothing about a real machine.
- Run the 3D parts of `office.mjs` one at a time (`ONLY=<part>`; all of them take 74 minutes). `DEBUG_ERRORS=1` prints
  page errors.
- `pack.mjs` needs `npm i --prefix /tmp/pw rollup@5 esbuild@0.28`; it looks in `PLAYWRIGHT_DIR` too.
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

## Known and not fixed (three.js office)

- At 390 px the wire's telephone is off the screen, and bag names show faintly behind the shelf's list button.
- Motion at full speed, sounds and the real item pictures were never seen from here; only the owner can judge.

## Log (newest first, five entries at most, five lines each)

- **Dec 29, goal 18: the match projector.** See PLAN.md and `CLAUDE.md` ("The match projector"). Three layouts tried with nine real matches: one large match with the next beside it (one has to step through them to compare), six lit frames (heroes too small, no order to read them in), one film read downwards: that one.
  In turns with goal 17c's code: the matches can be read after 0.3 s (0.3), 110 KB of page files before that (101), next visits 0.1; no request more. A match picked is asked for 0.02 s after the click and can be read after 1.05 and 1.19 s, 0.28 of it the light closing in. The room (one run, the old code twice): PC 3.4 s (3.3, 3.3), a phone's line 9.1 (8.9, 8.9); index.pck is 0.13 MB larger.
  Only there: `projector.webp`, 22 KB, and after the text the heroes in view, about 35 at 4 KB: 150 KB, more than the 120 PLAN.md gives a station, though nothing waits for them and they stay for every later match. `#/matches` needs 7 site files before it can be read (5; budget 6), as script and style of its own keep the board as light as it was.
  Weakest: on a phone the losers are 33 px and a long name under them is cut, and the projector isn't seen there; a team that wins with fewer kills (28 : 53) looks wrong at first; "Eternus, live" has no player names. Seen, not done: the soul graph of a match whose winners were always behind writes "ahead" on the red line (`swing` in `match/case.js`).
  Checks: `check`, `smoke`, `data`, `files`, `db`, `answers`, `matches`, `dossier`, `hourly`, `update` and every part of `godot.mjs`, one at a time (new: `film`; `ONLY=reel` for pictures), pass; `pages.mjs` `parts`, `faults`, `match`, `player` pass and `same` fails the same four lines as before on the same recording. Not run: `office.mjs`, `browser.mjs`, `analysis.mjs`, `real.mjs`
- **Dec 29, goal 17c: the player's other six sheets.** See PLAN.md and `CLAUDE.md` ("An open file in the new look"). Judged on three real players: one with 5,815 games who loses more than they win, one who wins nearly all, one with seven games on three heroes.
  In turns with goal 17b's code (two runs each): the first sheet can be read after 1.1 s (1.1 and 1.2), all in after 1.7 (1.7); Heroes 1.9 (1.9), Analysis 2.6 (2.6), next visits 0.1 to 0.3 as before; Builds' numbers come after 8 s in both. Page files before the first sheet 133 KB (131; budget 130): the six
  old sheets, about 8 KB, are still in the player's script for today's page and go with the swap. A tab's own script is 7 KB and comes beside the others when the address names a tab.
  Seen, not done: "Mistakes that repeat" finds nothing in 50 games of two real players (`recurring`), as on today's page; whether that is true wasn't checked. An average can stand against its dot ("Healing" 49 in wins, 84 in losses, the dot for wins further right), as places are counted hero by hero.
  Weakest: Builds has no word on whether the build is good, only its win rate and "early" or "late" under an item; Performance is long below its first screen. Not run: `office.mjs`, `browser.mjs`, `analysis.mjs`, `real.mjs`.
  Checks: `check`, `smoke`, `data` (now holds every number of today's seven sheets against the new file), `files`, `db`, `answers`, `matches`, `dossier`, `hourly`, `update` and every part of `godot.mjs`, one at a time, pass (new: `SOME=lost` of `desk`; `first` also looks at every sheet's answer); `pages.mjs` passes but for one line of `player` ("20 minutes later: asks for ..."), which fails the same before the change
- **Dec 29, goal 17b: the hero's, the match's and the item's file.** See PLAN.md and `CLAUDE.md` ("Items", "An open file in the new look"). Three first screens tried for each with real data. Hero: the rate over four ranks (no room left for the build), over a build
  sorted by stage, and over one plain row of items: the second, once the rate's bar moved under its words. Match: the kills as two large numbers (they aren't what a match is won by), the deciding act alone (nobody to see), the six winners over it: that one.
  In turns with goal 17a's code (two runs each): a hero can be read after 0.3 s (0.3), a match after 0.9 (0.9) and is all in after 1.0 (1.4, 1.5), an item 0.4 (0.4), next visits 0.1; the board's first visit 124 KB (121). A match needs 133 KB of page files before that (128; budget 130), as both looks
  are in its script until the swap. After what can be read come the items' pictures, about 60 KB a hero. Seen in four matches and three heroes, among them two comebacks and a hero without a build that wins (the pros' path takes its place there).
  Seen, not done: today's page says "then took" of objectives that fell before the fight as well (`turnWords` in `review.js`; the new first screen doesn't, its Turning point sheet still does). `analysis.mjs` stops on a folder without study sets.
  Weakest: the match's other six sheets are the old layouts in new type; the item on the cover is a 160 px picture drawn 240 px wide.
  Checks: `check`, `smoke`, `data`, `files`, `db`, `answers`, `matches`, `dossier`, `hourly`, `update` and `godot.mjs` (all but `line` and `found`) pass, and `pages.mjs` `match`, `parts`, `faults` and `player` too; today's three files are the same to the pixel. `pages.mjs` `same` fails the same five lines as before the change (the recording was read at different minutes). Not run: `office.mjs`, `browser.mjs`, `analysis.mjs` on study sets.
- **Dec 29, goal 17a: the desk, the folder, the player's file.** See PLAN.md and `CLAUDE.md` ("An open file in the new look"). Three first screens tried with a real player: the heroes on plinths (the 50 line ran through their
  names, and the main hero stood there twice), the score on the cover beside the hero (reads as the hero's score, and a phone has no cover), one scale under one large number: that one.
  In turns with goal 16's code (two runs each): a player's file can be read after 0.9 and 1.0 s (0.9, 1.0), all in after 1.5 and 1.8 (2.1, 2.2; noisy), 129 KB of page files before that (132); the board's first visit 121 KB (118). From the drawer on a phone's
  size it can be read about as soon as before (drawn in software, 0.8 to 2.0 s in both). On the way the paper shows as soon as the cover is off it, and what lies on the cover shrinks with the board.
  **The lost name of goal 16 is found**: `#/players` is typed anew when the hour's numbers come in, and that emptied the field; it only looked like the room's fault. Fixed in `put` (`plain.js`), tested in `answers`.
  Also fixed: the cabinet's bare `.up` drew a magnifying glass and an indent on every good number of a file. For 17b: `H(id).card` and `.icon` give the art; the cover's place goes by `data-place` in `desk.css`, add the kinds there.
  Seen, not done: the bars under "Your nightmare" and "Lost to deaths" (Analysis, Economy) carry the typical mark though they are no percentiles; "Pulling the build records" ends in two sets of dots.
  Weakest: the other six sheets are the old layouts in new type, dense beside the first screen, and Heroes has no faces; the hero on the cover is the game's 280 px picture drawn 1.6 times larger. Passes: `check`, `smoke`, `data`, `files`, `db`,
  `answers`, `matches`, `dossier`, `hourly`, `update` and every part of `godot.mjs`, one at a time (new: `SOME=first` of `desk`; its "open before the paper can be read" fails now and then on a busy machine, on the old code too).
  `pages.mjs`: `parts`, `match`, `faults` pass; `same` and `player` fail the same seven checks as goal 16's code on the same recording (builds read at different minutes, a game just finished). Today's page is the same to the pixel on two of its sheets. Not run: `office.mjs`, `browser.mjs`
- **Dec 29, goal 16: the cabinet.** Three layouts tried with the same twelve names: two columns in the new type (reads in a zigzag, names cut), one column leaning far back (second lines covered), one column with wide tabs, badge, name, rank: that one.
  In turns with goal 15's code (two runs each of `found`, four searches a run): all twelve names 1.48 s after the last letter on average (1.84), the first one 1.00 (0.79), as a name now waits until no folder covers it. The room: PC 4.2 and 4.1 s (3.8, 4.3),
  a phone's line 10.1 and 10.1 (11.8, 10.4). New download, only at the cabinet: `ranks.webp`, 28 KB. The light was made again (13 minutes); the drawer now opens in step with the eye, or its front fills the window.
  For goal 17: the tab on the carried folder is as wide as the folder, half of it on the desk; "Put the file away" and the papers are the old type. Seen once in five runs, not found: a name typed on the plain paper right as the room takes over is lost (`answers`). Steam's own pictures
  would tell namesakes apart best, but come from another host. Weakest: with one or no player found the drawer is mostly empty steel; the brass is a little angular from so near. Passes: `check`, `smoke`, `data`, `files`, `db`, `answers`, `matches`, `dossier`, `hourly`, `update` and
  every part of `godot.mjs`, one at a time. Not run: `office.mjs`, `browser.mjs`, `pages.mjs`, as today's page only got new file names and one more field in a search's answer
