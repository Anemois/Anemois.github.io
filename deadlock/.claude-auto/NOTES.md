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

- **Dec 28, goal 13 (the match file opens).** Picking a reel (click, second tap, Enter) threads it: the can flies to the
  projector's front reel (`reelroom.js` `thread`), the reels turn and the beam brightens (`projector.userData.run`, 1.1 s),
  the screen flares, then `#/match/<id>?feed=&hero=&match=` carries the file from the projector to the desk (`matchdesk.js`,
  `data/matchfile.js`, `papers/match/file.js`, `css/match.css`). Escape/Back returns to the same shelf and reel. Analysis is
  one link to today's page (goals 14 to 18). Projector relit, tripod legs now meet under a column; the screen's middle shows kills.
  data.mjs checks every head and scoreboard value of today's page; office.mjs `ONLY=match`. Scoreboard is one card per player.
- **Dec 28, goal 12 (reels of recent matches).** The crime-scene photo leads to the left wall (`#/matches`, place "projector"):
  `stations/projector.js` (screen, rack with two shelves, two-reel projector, beam, a bounce light), `reelroom.js` joins it to
  `data/reels.js` (feeds, filter, `callUp` by id) and `papers/matches/screen.js`. Pros' reels on the top shelf, Eternus below;
  `?feed=top&hero=<slug>&match=<id>`. Picking a reel opens today's match page (goal 13 threads it). A touch points with the first
  tap, runs with the second. data.mjs checks every value of today's rows on the screen; office.mjs `ONLY=projector`.
  The vendored three.js has no `Float32BufferAttribute` or `AdditiveBlending` export: use `BufferAttribute` and the number 2.
- **Dec 27, goal 11 (a hero's file: who and what against).** The file has three tabs now: How to play it, Matchups & items
  (`?tab=against`: before-the-match brief, hard/easy/partners, the 30 items) and Rank & time (`?tab=time`: by rank, by length,
  4 weeks, patch lines, pros). Data in `data/heroagainst.js` (rewritten from heroes.js; borrows `itemTags` from caveats.js and
  `patchLines` from patches.js: goal 27 moves them), papers in `papers/hero/against.js`, css `against.css`. A hero met opens
  their file on the desk. data.mjs checks every number of today's seven cards on the two sheets; no old tab opens today's page.
- **Dec 27, goal 10 (a hero's file: how to play it).** The hero picked at the wall steps forward under the lamp and holds up their
  file (`linemotion.js` `pick`, `handing`), it is carried to the desk; Escape hands it back and the line stands where it stood.
  `#/hero/<name>?rank=`: `casedesk.js` is now the desk for any file, with one kind per file (`playerdesk.js`, `herodesk.js`);
  papers in `papers/hero/`, data in `data/herofile.js` and `data/builds.js` (also used by the player's Builds sheet).
  Goal 11: add its sheet to `papers/hero/file.js`, whose second tab opens today's page. Seen with real numbers from the API, never
  with real pictures. A frame takes ~0.8 s here: office.mjs's hero part finishes the moves it has already watched.
  Once in four runs its 1440 px check "two Escapes lead back to the board" failed on a busy CPU; it now prints where it stood.
- **Dec 27, goal 9 (heroes stand in line).** The mugshots lead to the right wall (`#/heroes`, camera place "lineup"):
  `stations/lineup.js` (wall, lamp, clipboard) and `suspects.js` (black figures); `heroline.js` and `herolist.js` join them to
  `data/heroline.js` and `papers/heroes/`.
  Height = win rate on the painted lines; the line is a real HTML scroller and the figures follow it. Order is tier, then win
  rate, as today's Tiers view (tiers lean on games played, so strict win-rate order would mix them at Ascendant and Eternus).
  Pictures are HTML `<img>` with a CSS grey filter, so they need no CORS; never seen with real ones: check how they sit on the
  coats. `?view=table` or any `sort` opens the list. room.js split into shell.js and lights.js. office.mjs runs by part
  (`ONLY=lineup|file|desk|drawer|leads|walks|room`): two at a time at most here, a frame takes ~0.8 s of software drawing.
