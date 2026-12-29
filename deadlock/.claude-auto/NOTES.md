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

- **Dec 29, goal 20: a match plays on the map table.** See PLAN.md and `CLAUDE.md` ("A match on the map table"). Three timelines tried with two real matches: lead, objectives and fights as rows under one another (higher, and the rows run into each other on a phone), the fights as the large shape with the
  lead as a red line and a red band behind (red everywhere, so none of it marks the turn), all on one axis with the winner over it: that one. Three crowds: pushed apart as they stand (every face seen, the teams mixed), each team a whole piece towards its base (a long column), 0.8 of one: that one.
  In turns with goal 19's code (two runs each): the match stands on the map 0.5 s after its address is opened (0.6 and 0.7, the old drawing), next visits 0.3 (0.2, 0.4); the match's file and the plan as before.
  A step of ten seconds takes 4.7 ms (9.5 with the old drawing), any second gone to 2 to 3 ms (worst of 600: 20), from the hand to all of it laid out, measured in the page, so without the canvas. Playing at 30 times it draws 60 pictures a second at all four window sizes
  (`requestAnimationFrame` counted over 3 s in the software-drawn browser, the room there but asleep), 0.5 ms of script each; a slip read each piece's size with every picture and cost ten times that. The address of a Board needs 163 KB of page files in 11 before that (135 in 7; budget 130 in 6), as the match's file with both looks comes with it; from the file it is 24 KB more, asked for when one points at the tab.
  Weakest: in a crowd one hero in twenty is drawn a piece or more from where they stand (1.8 at worst, three real matches), and the line to it is partly under the others; on a phone the Mid Boss is only on the timeline. Not there any more: drawing over a match itself. A player whose path can't be timed is "Not seen" all match, though the data has the places of their deaths.
  Checks: `check`, `smoke`, `data` (new: a match in motion, its timeline, its words, a crowd), `files`, `db`, `answers`, `matches`, `dossier`, `hourly`, `update`, all of `pages.mjs` and `godot.mjs` one part at a time (new: `match`; `ONLY=moment` for pictures) pass, but for two checks that fail on goal 19's code in the same way
  here: "End" in `film` and "is asked for late" in `lineup`. `lineup`'s "keeps the room awake" comes and goes: it counts the room's last ten turns, as `rest` takes one very slow picture for rest. Not run: `office.mjs`, `browser.mjs`, `analysis.mjs`
- **Dec 29, goal 19: the map table.** See PLAN.md and `CLAUDE.md` ("The map table"). Three layouts tried with a real plan: tools under the map with a team on either side (they cover the base), teams over and under it (the map loses a third on a wide window,
  but that is the phone's), the map as high as the window with tools left and teams right: that one. Three pieces: a face cut round (hats and heads cut off), a bust on a flat base (teams hardly told apart), a bust rising out of a light round or dark square plate: that one.
  In turns with goal 18's code (two runs each): the map is there after 0.1 s (0.3, a bare drawing), the heroes after 0.3 (0.3), on a phone's line 0.6 and 0.9 (1.0, 1.0); 120 KB of page files in 8 (102 in 5; budget 130 in 6: script, style and map of its own, so the board stays at 126 KB as before). A hero in the hand
  is at most 0.2 px from it in every picture, by mouse and finger, at 0.7 to 1.0 ms of script a move; the three.js piece eased after it (`1 - exp(-22 t)`), about 45 px behind at 1000 px a second (worked out, not measured). index.pck is 1 KB larger.
  Weakest: twelve heroes in one fight cover each other and the lane under them, most of all on a phone (34 px each); names of structures are left out there. A plan can't be sent to someone, as before: showing it means the screen. The match's Board tab in `godot.html` still has the old drawing (goal 20).
  Checks: `check`, `smoke`, `data` (new: a plan there and back), `files`, `db`, `answers`, `matches`, `dossier`, `hourly`, `update`, `room.py check` (new: `_table`) and every part of `godot.mjs`, one at a time (new: `table`; `ONLY=plan` for pictures), pass; `pages.mjs` `parts`, `faults`, `match`, `player` pass and `same` fails the same three lines as before on the same recording. Not run: `office.mjs`, `browser.mjs`, `analysis.mjs`, `real.mjs`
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
