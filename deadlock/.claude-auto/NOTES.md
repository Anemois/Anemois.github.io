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
- **Dec 28, goal 24 follow-up (moves that stall).** No site bug: the stalls happen only when several office.mjs parts run side by
  side. At the stall the page is visible, WebGL is not lost, no error is thrown, and the browser gives it no frames at all (0 animation
  frames in 2 s), so a move waits at 99% and Escape's new move never starts. Alone, projector, match and hero pass at both sizes. Line-up
  at 390 px failed alone for its own reason: since phone.css the 40 px label put the test's tap on the picture's edge; it taps 20 px above.
  Run the 3D parts one at a time (two at most). `DEBUG_ERRORS=1` prints page errors, and frames, rAF ticks and lost context at a projector stall.
- **Dec 28, goal 24 (phones).** On a touch screen every control is 40 px at least (`css/phone.css`, loaded last, !important over
  each part's mouse sizes; papers' table links 46 px since a lined-up paper draws smaller). Projector: a phone frames the screen,
  rack and the projector's front reel; its signs, hero filter and match id sit along the foot. Wire: a phone frames the strip and the
  telephone; the keys stay above the screen's foot. Wanted: switches in one row (regions slide sideways); the list scrolls its last
  rows above them. office.mjs `ONLY=phone` (8 leads by touch, sizes, framing, Back, typing under a 480 px keyboard, the desk).
  Failing: hero ("the wall never came to rest"), lineup (Enter on a hero), match (the projector never runs), projector (a move
  stops at 99%, Escape stays "moving"); projector fails that way on goal 23's commit too. `board`: today's page waited on "load"
  (now domcontentloaded) and pictures on 30 s (now 120 s); both sizes pass.
