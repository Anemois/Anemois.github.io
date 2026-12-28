# Claude's notes for the Deadlock tab (branch claude-auto)

The work is the rewrite as a 3D detective's office. `PLAN.md` beside this file
is the plan, with one goal per run. This file holds the environment and the
log. Rules learned live in `deadlock/lessons.md`, the owner's words in
`history.md`, analysis evidence in `knowledge/`.

The notes and roadmap of the flat noir site (up to Dec 23) are in git:
`git show a70520f:deadlock/.claude-auto/NOTES.md`.

## Run environment

- deadlock-api answers (use a browser user agent). Its picture host is
  refused from the sandbox, so live pages there show initials, not pictures.
- statlocker.gg answers; deadlocklabs.gg gives 403; YouTube is refused.
- Playwright's own Chromium download fails: install `playwright-core` and
  `@sparticuz/chromium` in `/tmp/pw` and set `PLAYWRIGHT_DIR=/tmp/pw`.
- 3D works in that browser (checked Dec 27, WebGL 2 in software) when it starts
  with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader
  --ignore-gpu-blocklist` and without `--disable-gpu` or `--disable-webgl`.
- three.js 0.188 ships no minified file: bundle only the classes used with
  esbuild into one file (141 KB gzipped for a typical set).
- `real.mjs` needs a folder until deadlock-data exists locally (e.g. a study
  set), and exits 1 on known data warnings (paths not timed from 0:00,
  lethal damage without group names); look for errors instead.
- Study sets live under `/mnt/project-files/deadlock-auto/study-*`; keep new
  ones there so they outlive the run.

## Log (newest first, one entry per run, five entries at most)

Each entry, at most five lines: the goal, what a visitor can do now, what is
missing or blocked, what the next run must know.

- **Dec 28, goal 24 (phones).** On a touch screen every control is 40 px at least (`css/phone.css`, loaded last, !important over
  each part's mouse sizes; papers' table links 46 px since a lined-up paper draws smaller). Projector: a phone frames the screen,
  rack and the projector's front reel; its signs, hero filter and match id sit along the foot. Wire: a phone frames the strip and the
  telephone; the keys stay above the screen's foot. Wanted: switches in one row (regions slide sideways); the list scrolls its last
  rows above them. office.mjs `ONLY=phone` (8 leads by touch, sizes, framing, Back, typing under a 480 px keyboard, the desk).
  Failing: hero ("the wall never came to rest"), lineup (Enter on a hero), match (the projector never runs), projector (a move
  stops at 99%, Escape stays "moving"); projector fails that way on goal 23's commit too. `board`: today's page waited on "load"
  (now domcontentloaded) and pictures on 30 s (now 120 s); 1440 passes, 390 not re-run after the second fix.
- **Dec 28, goal 23 (typewriter).** The typed memo leads to a typing stand against the front wall (new: the room's front wall, planes
  facing in) (`#/patches?p=`, place "typewriter"): `stations/typewriter.js` (open type bars, a carriage that slams back and steps left
  while a bar strikes, a sheet rolled in, a copy holder with the slips, a gooseneck lamp), `typeroom.js` (sheet and slips lined up; typing
  skipped by a click or a key; a phone opens the slips from "Older patches"), `data/patches.js` (patchLines moved here; heroagainst uses
  it), `papers/patches.js`, `css/typewriter.css`. data.mjs `typewriter:` (15 patches vs today's page); office.mjs `ONLY=typewriter`.
  Passed this run: typewriter, shelf, item, desk, file, drawer, walks, leads, room. `ONLY=board` times out loading today's page (old site).
- **Dec 28, goal 22 (wanted).** The wanted poster leads to the back wall left of the board (`#/leaderboard?region=&hero=&page=`, place "wanted"):
  `stations/wanted.js` (9 posters as one instanced mesh that flap on their pins when the ladder changes, the list sheet, red pins, a picture lamp),
  `wantedroom.js` (HTML over every paper; a poster or a name takes the folder down from that paper to the desk), `data/wanted.js`, `papers/wanted.js`,
  `css/wanted.css`. A tall screen frames the first poster over the list; the switches sit at the foot of the screen. The leads test now clicks the memo
  for today's page. data.mjs `wanted:` (7 ladders, every row vs today's page); office.mjs `ONLY=wanted`. Real hero pictures on the posters unseen (sandbox).
- **Dec 28, goal 21 (the wire).** The newspaper clipping leads to a side table on the left wall between the window and the projector
  (`#/pro?c=&range=&sort=&dir=&hero=`, place "wire"): `stations/wire.js` (table, teleprinter, desk phone, sconce, the paper strip up to a clip),
  `wireroom.js` (the strip lined up from the slot to just under the screen's top, re-fed on arrival and per group/range/hero; keys over the machine),
  `data/pro.js`, `papers/pro.js`, `css/wire.css`; `proWinningBuilds` in `data/builds.js` (shares `readBuilds` with the hero's builds). data.mjs
  `wire:` (12 reports vs today's page, build ids, order); office.mjs `ONLY=wire`. Shelf: switches drawn over the bag names (z-index), goal 20's fix.
- **Dec 28, goal 20 (an item's record).** A bag picked at the shelf (click, second tap, Enter) is carried to the desk beside the
  folder and lies on its open cover; the record (`#/item/<name>?sort=&dir=`) holds the kind line, what it does, marks, the numbers
  and the 20 heroes who buy it most (sortable; a hero opens their file): `data/items.js` (`itemRecord`), `papers/item.js`, `itemdesk.js`,
  `stations/bag.js`, `css/item.css`; `office.shelf.from(i)`/`.out`. Bags are clear, fill their shelf, and carry their name and picture
  as HTML over them (real data at 1440: 46 of 53 weapon names 10 px or more, the longest about 8 px). Every item link in the office
  opens the record. data.mjs `record:`; office.mjs `ONLY=item` (SNAPSHOT=<a real snapshot.json> for real names, stand-in pictures).
