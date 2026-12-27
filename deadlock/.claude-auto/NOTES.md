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

- **Dec 28, goal 17 (a table with pieces).** The corner of a map leads to the table in the near left corner (`#/board`, place "table"):
  `stations/table.js` (table, hanging lamp high over the far half so the camera stays under it, the map as a canvas texture, lathe pawns
  white/black with initials on the crown and a soft shadow under each), `maptable.js` (tools, drag on `.mt-surface`, a button per piece for
  Tab and the arrow keys), `data/plan.js` (today's `dl-board-v1` form, read and written the same). Goal 18: `officeTable.lend({pieces:
  [{team, hero, x, y, dead}], fallen: ["team:id"]})` lays a match's pieces (dead ones lie down, fallen structures crossed red), `lend(null)` restores the plan. office.mjs `ONLY=table`.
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
