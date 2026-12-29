# Claude's notes for the Deadlock tab (branch claude-auto)

The work is the office in Godot, data first: `PLAN.md` beside this file, one goal per run. This file holds the
environment and the log. Rules learned live in `deadlock/lessons.md`, the owner's words in `history.md`, analysis
evidence in `knowledge/`. The three.js office's notes: `git show 01086d9:deadlock/.claude-auto/NOTES.md`.

## Run environment

- deadlock-api answers (use a browser user agent). Its picture host is refused from the sandbox, so live pages show
  initials, not pictures. So are the site's own addresses (csie.ntu.edu.tw, anemois.github.io): how the live server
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
- `room.py light` puts Blender (`pip install bpy`, 5.3.1, seconds) in `/tmp/office3d/blender`; it uses all cores, so measure nothing meanwhile.
- Study sets live under `/mnt/project-files/deadlock-auto/study-*`.

## Known and not fixed (three.js office)

- At 390 px the wire's telephone is off the screen, and bag names show faintly behind the shelf's list button.
- Motion at full speed, sounds and the real hero and item pictures were never seen from here; only the owner can judge.

## Log (newest first, five entries at most, five lines each)

- **Dec 29, goal 12: the folder on the desk.** The folder picked is taken out of the drawer with its name on the tab, opened on the way and laid on the blotter; Back puts it into its place. Drawn in software
  a file can be read 0.7 to 1.0 s after the click in small windows, its folder lies open after 1.4 to 2.0 (at 1440 px both after 1.8 to 2.8, as it draws only a few pictures a second there); the walk itself is 1.2 s, the text there about halfway. Data times as before (player 0.6 s, hero 0.3, match 0.6, item 0.4), 6 page files,
  the board's first visit 129 KB of 130; room 3.0 s and a phone's line 8.8, the same as goal 11 on this machine (3.0, 8.7). The light was made again (11 minutes): hat, telephone, newspaper and ashtray moved off the folder's place. New: `ONLY=desk` (`SOME=`) and `carry`
  in `godot.mjs`, whose server now has the fake API's players and matches. For goals 13, 14, 17: `open` in `desk.gd` takes a start (`from`), else it is the arm. For goal 19: the first folder of a visit loses about 0.15 s while its shader is compiled. Fails before and after, by its data:
  `pages.mjs` "20 minutes later" (the recorded player had a newer game) and one build's win rate. Not run: the 3D parts of `office.mjs`, as today's page only got new file names.
- **Dec 29, goal 11: the cabinet.** The name is typed on the drawer's card, the drawer slides out, a folder a player with name and rank on its tab; board to player's file and
  back by keyboard alone. From the last letter to twelve readable names 1.5 to 2.1 s (answers of 0.1 to 0.4 s; drawn in software, about half of it the drawer's and
  camera's 0.8 s; the real search took 0.35 and 0.62 s from here). Room after 2.9 s (goal 10: 2.7), a phone's line 8.3 (8.1); the board's first visit 128 KB (127, budget 130: the next styles have to go into a file of their own).
  The light was made again (13 minutes); the home view differs from goal 10's by grain only (1.1 of 255 on average, its brightness the same). New: `ONLY=cabinet` (`SOME=`), `search`, `found` in `godot.mjs`.
  For goal 12: `_files` in `cabinet.gd` are single nodes to lift out, `pick` in `cabinet.js` knows which. Weakest: on a phone the names are small (13 to 15 px, long ones about 10). Not run: the 3D parts of
  `office.mjs`, as today's page only got new file names and unused styles; its plain addresses pass. Seen: `godot.mjs` parts run side by side can fail on "at rest"; alone they pass.
- **Dec 29, goal 10: the board as the menu.** Links in the page over a still picture the room took of itself; the room fades in over it. Usable after 0.1 s
  (0.5 on a phone's line), 5 files, 127 KB, 2 requests; the room after 2.7 s (goal 9 on the same machine 2.3), again 1.2 (1.1), a phone's line 8.1 and 4.0 s (8.0, 4.0;
  budget 6). 18 things more in the scene, half of them drawn; the light 13 minutes.
  Both boards are lit in one picture (`bake.py`: the wide one with the room, then the tall one alone). New in `godot.mjs`: `board` (seven window sizes, still
  against room), `leads` (eight leads by mouse, finger, keyboard, with and without the room), `still`, `visitor`. For goal 11: the camera's walk is
  seen for 0.4 s before the paper is laid over it (`data-walk` in `css/board.css`); replace that where the object itself brings the paper. For goal 12:
  the open cases need their rack, and `#/desk` alone still shows a plain list of links. Not run:
  the 3D parts of `office.mjs` but `room` (addresses pass on the plain page), as today's page only got new file names and 3 KB of unused styles.
- **Dec 29, goal 9: the room.** Its light is worked out once in Blender (`dev/deadlock/office3d/`, 12 minutes) and painted on, so nothing asks
  a lamp while the page runs. First picture after 1.9 s, again 1.0 (goal 8 on the same machine 1.8 and 0.8); a phone's line 7.3 and 3.0 s (6.5 and
  2.5, budget 6); memory about 280 MB more than the papers alone (goal 8: 165), drawn in software. A phone needs the last goals' help: a smaller
  light picture there, and the start by a tap. For goal 10: the board hangs where the three.js one did (2.7 x 1.6 m, middle at 1.78), 36% of the
  home view's width, and a phone still sees it lying, not standing. For goal 11: take the top drawer out of `cabinet` in `things.py`. For goal 12: `desk`
  shows more of the desk than the three.js view (`hold`). Not run: `office.mjs`, as today's page only got new file names.
- **Dec 29, goal 8: the small engine and an empty room.** `godot.html` (linked from nowhere): the plain page's papers, a grey box in a dark
  room behind them. Same recording: papers as fast as on `index.html` (board, line-up, hero, player, match); the engine is fetched after the first paper and started once
  the file is all in. Room after 1.7 to 2.3 s (50 Mbit/s), again 0.8; a phone's line 6.5 and 2.4 s; engine 5.16 MB gzipped, about 160 MB of
  memory more. At rest no draw and no loop. New: `room.py` (check, build), `godot.mjs`; `check.mjs` knows an old `.pck`. For goal 9:
  `room/camera.gd` walks to any Marker3D under `Places`; an address without one is the board. Goal 7's eleven 3D parts pass (wanted
  on the second try: one Escape at 390 px, probably pressed too early), and addresses on the plain page; not run: addresses in the room, match, item, hero, desk, drawer, leads, walks, air. Fixed: `pages.mjs` took a match
  without a costly mistake for one whose mistakes never came.
