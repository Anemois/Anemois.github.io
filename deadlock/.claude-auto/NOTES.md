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
- `python3 dev/deadlock/boardart.py` makes the board's small pictures (seconds; `pip install pillow numpy opencv-python-headless`).
- `room.py set` makes the line-up's wall (2 minutes alone). `room.py light` puts Blender (`pip install bpy`, 5.3.1, seconds) in `/tmp/office3d/blender`; it uses all cores, so measure nothing meanwhile. Stopping it leaves `bake.py` running: stop that too.
- Study sets live under `/mnt/project-files/deadlock-auto/study-*`.

## Known and not fixed (three.js office)

- At 390 px the wire's telephone is off the screen, and bag names show faintly behind the shelf's list button.
- Motion at full speed, sounds and the real item pictures were never seen from here; only the owner can judge.

## Log (newest first, five entries at most, five lines each)

- **Dec 29, goal 16: the cabinet.** Three layouts tried with the same twelve names: two columns in the new type (reads in a zigzag, names cut), one column leaning far back (second lines covered), one column with wide tabs, badge, name, rank: that one.
  In turns with goal 15's code (two runs each of `found`, four searches a run): all twelve names 1.48 s after the last letter on average (1.84), the first one 1.00 (0.79), as a name now waits until no folder covers it. The room: PC 4.2 and 4.1 s (3.8, 4.3),
  a phone's line 10.1 and 10.1 (11.8, 10.4). New download, only at the cabinet: `ranks.webp`, 28 KB. The light was made again (13 minutes); the drawer now opens in step with the eye, or its front fills the window.
  For goal 17: the tab on the carried folder is as wide as the folder, half of it on the desk; "Put the file away" and the papers are the old type. Seen once in five runs, not found: a name typed on the plain paper right as the room takes over is lost (`answers`). Steam's own pictures
  would tell namesakes apart best, but come from another host. Weakest: with one or no player found the drawer is mostly empty steel; the brass is a little angular from so near. Passes: `check`, `smoke`, `data`, `files`, `db`, `answers`, `matches`, `dossier`, `hourly`, `update` and
  every part of `godot.mjs`, one at a time. Not run: `office.mjs`, `browser.mjs`, `pages.mjs`, as today's page only got new file names and one more field in a search's answer
- **Dec 29, goal 15: the board.** The leads are the page's own now, real art in colour on the room's empty linen board; see PLAN.md and `CLAUDE.md`. Three layouts tried with the real art: the search on the left, tall and light, won
  over the search in the middle (it cuts the rest in two) and over a band on top (no room for the heroes). In turns with goal 14's code: the board can be used after 0.1 s on both and has 119 KB (117) before that, a phone's line 0.4 s (0.5).
  The room (two runs each): PC 3.5 and 3.4 s (3.8, 3.5), a phone's line 10.1 and 8.9 (9.4, 10.0; budget 6).
  After what can be read come 30 KB of small pictures, and from the game's host three heroes (about 140 KB, the first the line-up shows too) and twelve faces (30 KB). The room is 0.18 MB lighter, 18 draw calls a picture. The light was made again (13 minutes).
  For goals 16 to 23: what the page lays on the room has to be told on `frame_pre_draw`, else it is one picture behind; `css/godot.css` holds look and board for all. For goal 18: the board's match is the newest of `reels`. Weakest: some of the game's pictures end in a straight edge
  (Baba, Seven); on a phone the twelve faces are 17 px. Until the job has run once from this code the board's lines come from `snapshot.json`, without the ladder's first and the patch. Passes: `check`, `smoke`, `data`, `files`, `db`, `answers`, `matches`, `dossier`, `hourly`,
  `update` and every part of `godot.mjs`, one at a time. Not run: `office.mjs`, `browser.mjs`, `pages.mjs`, as today's page only got new file names and lost the board's unused styles
- **Dec 29, goal 14: the room in real surfaces.** Scanned walls, floor, steel, wood, leather and linen (`scans.py`) and nine scanned models in place of the drawn and boxed
  ones; whatever couldn't be made to look real is gone. Eight drafts, then the light (13 minutes). In turns with goal 13b's code on this slower machine, the line-up opened directly: PC 3.9 and 3.8 s (13b: 3.9 and 4.1),
  a phone's line 9.6 and 9.6 (10.3 and 9.9), the next visit about the same (2.2 and 5.9; 2.1 and 5.8). Pictures and index.pck 1.34 MB as before; the board's first visit 118 KB (129), as its stills got lighter. For goal 15:
  the board's linen, frame and three lamps stand; only the leads and their labels are the old look. For goal 16: `cardboard_box_01` on the cabinet is blurred on a phone, where the camera is nearest. For goal 17:
  the folder's cover is plain now, with room for the hero's art. For goals 18, 22, 23: bare walls in lamplight wait there, tuned with drafts only. Passes: `check`, `smoke`, `data`, `update` and every part of `godot.mjs`,
  one at a time. Not run: `office.mjs`, `browser.mjs`, `pages.mjs`, as today's page shares nothing that changed
- **Dec 29, goal 13b: the new look, on the line-up.** The heroes' own pictures in colour, each on a stone plinth as high as they win, before a scanned wall under
  scanned lamps; the figures in coats are gone. Tried first: pale and dark wall, wood and stone, pictures in grey and in colour. Grey lost: heads sink into the wall.
  On a PC's line the room after 2.6 s (goal 13: 2.7), the line-up opened directly 2.8 (2.9), its first hero 2.8 (3.2); a phone's line 6.4 and 6.9 (6.4, 6.8; budget 6). The board's first
  visit 129 KB. Another rank asks for nothing and walks 0.6 s (at 390 px it stands after 0.7 s, at 1440 px 1.8, drawn in software); whoever walks into view has their picture asked for at the click.
  For goal 14: `still.scn` has no line-up any more and the light was made again (15 minutes beside other work); `Air` brightens what a shader gives by 1.7. For all: load
  a station's own picture on the way there, as `fetchWall` in `bridge.js` does. Weakest: some pictures are cut off at the side by whoever made them (Seven, Rat King), and
  between two plinths of different height one sees it; on a phone two heroes are whole at a time. Every part of `godot.mjs`
  passes, one at a time, but `line` (measured by hand instead). Not run: `office.mjs`, `browser.mjs`, `pages.mjs`, as today's page only got new file names.
- **Dec 29, goal 13: the line-up.** Heroes stand best first, each as high against the lines as they win; ranks, a name field, wheel, pull and keys move the line, and the picked one steps forward with the file that lands on the desk.
  Another rank asks for no data and walks 0.6 s; on screen it stands 0.9 s after the click at 390 px and 2.0 at 1440 (drawn in software), with 3 to 5 more pictures, only of who is in view. A picked hero's file: readable after 2.0 s. The board's first visit is 130 KB of 130: the next styles or scripts must not come with it.
  Room, goal 12's code and this one in turns: PC about 2.9 s both (2.6 to 3.2, noisy), a phone's line about 0.3 s later (8.7 to 9.4 against 8.2 to 9.1), about half of it the 0.15 MB more in index.pck; the figures are made on the first visit. For goal 19. The light was made again (12 minutes); the cartons moved to the front wall.
  For goals 14 and 17: in our engine a MultiMesh whose places or count change after its first picture is garbled; keep the count and pass places as a uniform array (`lineup.gd`). New in `godot.mjs`: `lineup` (`SOME=`), `wall`. Every part passes, run one at a time. `pages.mjs` failed once on "20 minutes later" as in goal 12 (the player had just finished a game) and passes since.
  Not run: the 3D parts of `office.mjs` (today's page only got new file names). Never seen: the heroes' real pictures (their host is refused here), only drawn stand-ins.
