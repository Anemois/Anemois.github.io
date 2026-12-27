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

- **Dec 28, goal 16 (souls, lanes and deaths).** The match file has all seven sheets: Souls (souls over the game, a minute, the picked
  player's buy times, lanes at 9:00), Time (`?tu=late`) and Deaths (what killed them, the death map, `?dm=lane|mid|late`), in
  `papers/match/economy.js` and `css/economy.css`. After the Scoreboard the result is one line, so the souls lead on What decided it
  is in view at 1440x900. Buy times ask the same-order lookup (`buyTimes` in matchfile.js) and type the sheet again when it answers.
  Deaths and first kills open today's board like the review's times (goal 18). data.mjs gives today's page and the sheet the same fake answers.
- **Dec 28, goal 15 (the review).** The match file turns from the Scoreboard to What decided it, Mistakes and Fights
  (`?tab=decided|mistakes|fights&p=<account>`; click, tap, arrow keys). `papers/match/review.js` (ported from matchreport.js and
  matches.js soulsGraph/objectivesCard, same words), `css/review.css`; `matchFile` now carries `A` (analyseMatch), `graph`, `objs`.
  The left page holds the verdict line and the players (desktop); the phone picks by the Player select. A sheet without data
  is left out. Board times still open today's board (goal 18); souls, lanes, time, deaths link to today's page (goal 16).
- **Dec 28, goal 14 (match analysis rewritten).** Nothing visible changes. `next/match/analyse.js` (`analyseMatch(mi, {itemCost, dists,
  brawl})`, today's answer) joins one file per question; `study.js` holds the retired rules' cases for study.mjs (goal 27 points it there).
  `dev/deadlock/analysis.mjs <study folders>` compares everything with today's: 30 s for 360 matches from local disk.
  Odd but kept: usual buy times no longer change any finding, so `analyseMatch` doesn't take them; a teammate who died in the same
  second still counts as the living ally nearby. office.mjs `projector` and `hero` time out on a busy CPU: run them alone (both then pass).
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
