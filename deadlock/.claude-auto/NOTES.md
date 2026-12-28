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
- Run the 3D parts of `office.mjs` one at a time: side by side the headless browser gives a page no frames and
  its moves stall at 99%. `DEBUG_ERRORS=1` prints page errors.
- Study sets live under `/mnt/project-files/deadlock-auto/study-*`; keep new
  ones there so they outlive the run.

## Log (newest first, one entry per run, five entries at most)

Each entry, at most five lines: the goal, what a visitor can do now, what is
missing or blocked, what the next run must know.

- **Dec 28, the last small findings (7 to 13 of goal 26).** A phone narrower than 0.66 of its height gets a standing board, two leads
  to a row with their second line (`SHAPES` in `stations/board.js`; the same lead objects, re-hung on a resize), and a closer rack of cases.
  The blinds are softer where the board hangs (`blindsMask`). The shelf stands 0.3 m further from the line-up, whose end post hid its last
  bags; its names are sized by their measured length (`fitNames` in shelfroom.js), the longest printed at 82% width; with a narrow bag a long
  name goes without its picture. The 404 was `deadlock/data/snapshot.json`: only a page on localhost asks for it now.
  Passed on this code, one at a time: leads, room, phone, cases, drawer, walks, wire, item, shelf, wanted, desk; check, smoke, data. Then air, typewriter,
  projector, board, hero, lineup, match, file, table passed too. addresses found a real fault of this change: the longer rank line ran a
  player search off a phone's edge on the plain page (fixed in drawer.css: the line breaks; addresses, drawer, phone, desk pass on it). cases had failed once at 1440 ("frames
  still drawn ... at rest"): the test's fault. Back at the board the keyboard's folder rises in 4 frames, and at a second or more each here the
  0.7 s wait was too short; untouched, the room draws nothing. It now counts paints (`comesToRest`), 3 of 3 at 1440. `WIDTH=1440 ONLY=cases` for one size.
  Seen, not fixed: the data job runs only on GitHub's own schedule, every 4 to 9 hours, so most visits
  wait for a live pull; the outside timer isn't calling it.
- **Dec 28, open cases.** A rack of case folders on the desk (`office/stations/cases.js`, `next/cases.js`, `data/cases.js`): the matches and
  players opened lately, newest on top, four at 1440 px and three on a phone, each label opening its file from the board; nothing for a new
  visitor. It reads and writes the flat site's own list (`dl-recent-cases`). The drawer's foot says "3 more below" until the last file shows;
  the page's title names what is open (`next/title.js`), on the plain page too. New part `ONLY=cases`; data.mjs now and then fails
  "wire ... lacks [38]" when a minute ticks over between the old page and the new one: run it again. All 21 parts pass on
  this code, one at a time (74 minutes; addresses 14, desk and drawer over 5 each), with check, smoke, data and analysis (120 matches).
  leads failed once on "net::ERR_FAILED" (goal 25 saw it too): the test cuts off the live API itself and counted the patch notes' call as
  an error when it came in time; it no longer does.
- **Dec 28, goal 27a (the office is the tab).** `deadlock/` opens the office; the old site is whole at `deadlock/old.html`, linked from
  nowhere. 41 kinds of old link (`ADDRESSES` in office.mjs) land on the same content at both sizes, in the room and on the plain page (`?nogl`).
  Only the flat site's own forms are rewritten (`next/data/oldlinks.js`): `players?q=`, a name or SteamID64 in `player/`, `?id=`, a trailing slash.
  `next/` imports only `core.js` from outside (data.mjs checks). mapdata.js and ground.js are copied, not moved: mapbuild.mjs writes both, data.mjs compares.
  Passed: check, smoke, data, analysis (120 matches), addresses, leads, file, match, board, room, desk, drawer, phone, shelf. Not run on this
  code: hero, projector, walks, lineup, wire, wanted, typewriter, table, air. The match part stalled once at the projector beside
  another part and passed alone. A late search answer pulled the camera back to the drawer after leaving it: fixed (drawer.js).
  Seen, not fixed: the old wall's "Open cases" sheet (recent matches and players) has no place in the office; the page's title no longer names what is open.
- **Dec 28, goal 26 (cold look).** All eight leads at 1440 and 390 px on real data. Findings, worst first:
  1 wanted, phone: the region row was centred, so wider than its strip it hung past the left edge: Europe (the default) out of
  reach (fixed: starts at the left, the current region kept in view). 2 wire, phone: strip 239 px, table past the right edge with no
  sign it scrolls, at 1440 too (fixed: framed at 305 px, shades at a cut edge). 3 line-up: the sound switch covered the name field
  (1440) and the count (390) (fixed). 4 projector, phone: a team whose heroes have no picture read "W…" (fixed: names keep column 2).
  5 wanted: "N accounts share this name" in stamp red under nearly every name reads as a warning (fixed: grey). Not fixed: 6 drawer
  says 12 files, shows 9, no sign it scrolls; 7 "Lobbies: Emissary 2" doesn't say what it is; 8 the blinds' stripes cross the leads'
  small lines at 1440; 9 phone board fills the middle third (already full width); 10 shelf names unreadable at 1440 until pointed at;
  11 wanted pager takes three rows on a phone; 12 DLNS unexplained; 13 a 404 on every load (address not caught).
  office.mjs: new checks in lineup (head clear of the switch) and projector (no name cut short). Every part passes on this code (b160a8c and the
  test change after it; two at most at once, the failures rerun alone): table's pictures now wait 120 s; hero failed twice beside another
  part, passed alone; phone now wants the wire machine in view, since the wider strip leaves the telephone off a phone screen. leads: no failed load.
- **Dec 28, goal 25 (air).** `office/air.js`: 150 dust motes (lamp cone and street shaft) and 18 smoke puffs off the ashtray's
  cigarette as two instanced meshes (+2 draw calls), a car's light sliding the blinds' shadow every 9 to 21 s, grain and vignette as a
  CSS layer in #office (under every paper). Its frames count in `office.airFrames`, not `frames`; 30 a second at most, board only, 20 s
  after input; under 10 a second it stops (SwiftShader draws 2 to 7, so the tests barely see it; `air.force` for the check).
  `office/sounds.js`: the switch top right, `dl-office-sound` in localStorage, no AudioContext before a press. Sky dimmed, shelf lamp narrower.
  Passed alone: air, shelf, desk, room, walks; check, smoke, data. Failing the same on goal 24's commit (233fda1), so from before:
  wanted at 390 px (Europe tapped after Oceania is "outside of the viewport"), wire at 390 px (the strip 239 px wide, under 280).
  leads: one "Failed to load resource: net::ERR_FAILED" at 1440 px, cause not found. Not run: typewriter, phone, drawer, file, item,
  table, lineup, hero, match, projector, board.
