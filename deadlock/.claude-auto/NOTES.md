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

- **Dec 30, goal 24c: Builds without the wait.** See PLAN.md and `CLAUDE.md` ("The Builds sheet"). In turns with goal 24a's code on the same recording: useful after 0.9 s on a PC (16.9) and 2.0 on a phone's line (17.9), all in after 2.0 and 2.8, the next visit 0.1 (0.1) with no request; four more real players 0.7 to 1.0 and 1.9 to 2.0. After a press 9 s for a hero.
  The recording was wrong too, by 0.3 s an answer: Node opened a new connection through the sandbox's proxy for each question of the first wave (0.6 s against 0.33 over open ones, six real players each). `tape.mjs` opens the line first now and `speed.mjs` adds one browser's connection to the API (0.1 s, 0.45 on a phone's line), so times from before goal 24c read 0.2 to 0.3 s too long for
  players and matches. The page opens that line in its head for those two addresses (`preconnect`).
  Same numbers: old code against new on a real player's recording (three ranges, 31 times of the same build, all equal); `data.mjs` holds the sheet against today's site and the early sheet against the whole one. Found and put right on the way: with the older games on their way while more than 200 new ones came, a gap stayed in the history (`dossier.mjs`);
  without the room a sheet typed anew closed what was unfolded, lost the keyboard and jumped to the top on a press.
  The same pattern elsewhere: none left. Heroes and Analysis can be read only once the detailed games and one more answer are in, 2.2 s on this recording (the games took 1.9 s that day, usually 0.4 to 1.2): their numbers come from those very games. Weakest: whether an item came early no longer shows by itself, and the answer to the press takes 9 s.
  Checks: `check`, `smoke`, `data` (new: the early sheet, what waits for a press), `dossier` (new: the sheet's own question), `files`, `db`, `answers`, `matches`, `hourly`, `analysis`, `update`, every part of `godot.mjs`, one at a time (new in `desk`: `SOME=buys`), `office.mjs` `file` and `addresses` (plain page) pass. In `desk`, "the folder is open before
  the paper can be read" comes and goes, on goal 24a's code too (1 of 6 runs). `pages.mjs`: `parts`, `player`, `match` pass; `faults` fails the same four lines as goal 24a's code; `same` two lines whose "5 h ago" turned to 6 in between. Not run: the other parts of `office.mjs`, `browser.mjs`, `real.mjs`
- **Dec 30, goal 24a: loading.** See PLAN.md and `CLAUDE.md` ("How the room starts", "The packed files"). Room ready at the line-up on a PC 1.7 to 1.9 s the first time (3.8) and 1.1 to 1.2 after that (2.0), on a phone's line 5.8 to 6.4 (9.3) and 2.9 to 3.4 (5.6); at the board 1.5, 0.9 and 5.5. Papers in turns with goal 17d's code (same recording): the same or 0.1 s sooner on a PC, 0.1 to 0.4 sooner on a phone's line; page files 80 to 126 KB in 3 to 6 (104 to 158 in 5 to 11).
  Where the time went (PC, first visit, 3.8 s): 0.35 s a test for WebGL before the first paper, 1.2 s download, 0.8 s engine start, 0.9 s two first pictures, one of a place nobody asked for. Now: the test comes after the paper, the engine is 11.8 MB (21.7; 2.8 zipped, 5.1), the first picture is the right one
  with 8 shader programs (54), and the last 0.1 to 0.2 s is this machine linking them in software. What is left on the phone's line is 2.9 s of download, 1.6 s of engine start with the processor slowed 4 times, 0.7 s of first picture.
  The checks that came and went: `rest` in `godot.mjs` took a promise for a yes and looked before the room was at rest; "is asked for late" counted the time in which pictures are drawn in software; "End" looked before the last row was in view. One was a real fault: closing a file lost the keyboard's place when the room said
  "it lies still" a picture before "the walk is over" (`afterWalk` in `lay.js`; report, notes, shelf, projector, wall). `leads` had failed since goal 23, as it didn't know the report and the notes.
  Weakest: a browser keeps compiled code only from a plain .wasm answer, and ours is a .gz it unpacks itself. A server that sent the .wasm compressed would start a repeat visit 0.3 s sooner (measured here; the live server can't be asked from here). The small hero pictures are AVIF now; a browser or a server that can't do them falls back to the game's own (54 KB each). The engine's `build.sh` was run in pieces, never from nothing.
  Checks: `check`, `smoke`, `data`, `files`, `db`, `answers`, `matches`, `dossier`, `hourly`, `update`, `room.py check` (new: the folder keeps its leather), every part of `godot.mjs`, one at a time (new: no WebGL, WebGL never before the first paper; `ONLY=where`), `office.mjs` `addresses` (plain page) and `typewriter` pass. 35 addresses at 1440 and 390 px look as before without the room, 13 with it.
  `pages.mjs`: `parts` and `player` pass, `faults` fails 3 lines, `match` 1 and `same` 16 (names changed between two recordings), the same on goal 17d's code. Not run: the other parts of `office.mjs`, `browser.mjs`, `analysis.mjs`, `real.mjs`
- **Dec 30, goal 17d: the match's six other sheets.** See PLAN.md and `CLAUDE.md` ("A match's sheets"). Judged on three real matches at 1440 and 390 px, everyone and one player picked. Every number of today's sheets is on the new ones (5,785 compared in `data.mjs`), but for a chart's own scale, heads counted per team, and the fights' totals while one player is picked.
  "Then took" was wrong in 19 of 30 real matches on today's sheet (the first screen had it right): fixed where it is worded, for both looks. "Mistakes that repeat" was wrong too: the lobby rows never say what fell, so the commonest mistake, dead as an objective fell, could never be found. Asked for now (22 KB more for 50 games): against whole matches it finds 259 of 260, and four of four real players have one that repeats.
  In turns with goal 23's code (same recording): a match can be read after 0.8 s (0.8) and is whole after 0.9 (0.9), Souls 0.7 and 0.9 (0.7, 0.9), next visits 0.1 to 0.2; on a phone's line 1.6 and 1.9 (1.6, 1.9). Page files before a match can be read 126 KB in 7 (137 in 7; budget 130 in 6), its Souls opened directly 139 in 9; Analysis 148 in 8 (143).
  Weakest: Turning point's four rows over one clock take a second look on a phone, where marks at the end lie over each other. Seen, not done: "Unspent souls" is marked a little more often from lobby rows than from whole matches (4.0% of games against 2.7%), as how many stood in a fight isn't known there.
  Checks: `check`, `smoke`, `data` (new: old sheets against new), `dossier` (new: what fell), `analysis` (new: the repeat against whole matches), `files`, `db`, `answers`, `matches`, `hourly`, `update`, `godot.mjs` `desk`, `match`, `faults` pass. `pages.mjs`: `parts` passes; `match` fails one line (a cut name) and `faults` three, on goal 23's code too; `player` failed one line beside another part and passed twice alone. Not run: `pages.mjs` `same`, the other parts of `godot.mjs`, `office.mjs`, `browser.mjs`, `real.mjs`
- **Dec 30, goal 23: the pros' report and the patch notes.** See PLAN.md and `CLAUDE.md` ("The pros' report"). Three layouts tried for each with the real data. The report: heroes on a field of picks against wins (the faces cover each other where it matters), the table with faces (a table), stones in order of picks: that one. The notes: a wall of
  heroes with one picked (hides the rest), the post as it is written (nobody finds their hero), one sheet sorted by hero and item with the list beside it: that one. Found on the way: `/v1/patches` ends every post after about 500 letters, so the notes were never whole; `/v2/patches` has the 10 newest whole, and the hourly job keeps them from now on. No free scan of a typewriter was found.
  In turns with goal 22's code (two runs each): both can be read after 0.3 s (0.3), next visits 0.1; on a phone's line 1.1 to 1.3 and 0.9 to 1.1 (1.0, 0.9). Another group 0.17 s, a hero's builds 0.29, a long patch 0.16; on a phone's line 0.52 to 0.56; one request each, none for another time or a short patch. Page files before that 125 KB in 8 and 122 in 7 (103 in 5; budget 130 in 6). index.pck as large as before.
  Weakest: pros play 43 heroes and nine are in view, so one below them takes a pull or the table; "100%, won 7 of 7" looks better than it is; patches before September are only their first lines, with a link to the rest. Seen, not done: the hero's file still finds patch lines by the old rule (`heroChanges`), not by `sortPatch`.
  Checks: `check`, `smoke`, `data` (new: whom a line is about, long and cut patches), `files`, `db`, `answers` (new: the feed that forgets), `matches`, `dossier`, `hourly`, `update`, `room.py check`, every part of `godot.mjs`, one at a time (new: `report`, `notes`; `ONLY=dispatch|typing` for pictures), `pages.mjs` `parts`, `faults`, `match`, `player` and `office.mjs` `typewriter`, `addresses` pass; `pages.mjs` `same` fails three lines on Haze's builds, as before. Not run: the other parts of `office.mjs`, `browser.mjs`, `analysis.mjs`, `real.mjs`
- **Dec 30, goal 22: the wanted wall.** See PLAN.md and `CLAUDE.md` ("The wanted wall"). Three layouts tried with the real ladders of Europe and Asia: three rows with large figures (as plain as a table), the three across the window with the list in columns under them (a list read in zigzag), stones of falling height with the list beside them: that one.
  In turns with goal 21's code, where it was the old list (two runs each): the names can be read after 0.3 to 0.5 s (0.3 to 0.6), next visits 0.2 (0.2); on a phone's line 1.2 and 0.5 (1.2, 0.6). Page files before that 130 to 142 KB in 9 or 10 (111 in 6; budget 130 in 6): script and style of its own and the first pictures; no request more.
  Another region: one request, Europe 14.3 KB zipped, North America 13.4, Asia 9.3, and 0.17 to 0.2 s of work on a processor slowed 4 times (0.73 with a thousand rows written at once). Pictures at first: three large heroes, 36 KB, and those in view, about 15 at 4 KB. The room: index.pck 2 KB larger.
  Who is behind a name: 45 of Europe's first 100 have a name of their own, 14 more are the only pro among those who have it; the others lead to the search, with how many there are. Heroes the ladder doesn't name (45 of Asia's first 100) are filled in for the first 30 by one more question a region an hour (2 to 14 accounts, about 0.7 MB for all five).
  Weakest: below the first 30 many rows have no hero, and "19 by this name" needs a second look. Europe's file has 0.7 KB left before 15: longer names could take it over.
  Checks: `check`, `smoke`, `data` (new: whose name it is, who a typed name finds), `files`, `db`, `answers` (new: heroes for a ladder that names none), `matches`, `dossier`, `hourly`, `update`, `room.py check` (`_on_wall`, for the shelf and this one) and every part of `godot.mjs`, one at a time (new: `wanted`; `ONLY=posters` for pictures), pass, but for "is asked for late" in `lineup`, as before;
  `shelf` failed once with "isn't found at its price" and two lines after it while other tests ran beside it, and passed whole alone. `pages.mjs`: `parts`, `faults`, `match`, `player` pass (one line of `player` failed once beside `match`), `same` fails two lines on Haze's builds, on goal 21's code too. Not run: `office.mjs`, `browser.mjs`, `analysis.mjs`, `real.mjs`
