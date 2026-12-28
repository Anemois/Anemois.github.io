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

- **Dec 28, goal 20 (an item's record).** A bag picked at the shelf (click, second tap, Enter) is carried to the desk beside the
  folder and lies on its open cover; the record (`#/item/<name>?sort=&dir=`) holds the kind line, what it does, marks, the numbers
  and the 20 heroes who buy it most (sortable; a hero opens their file): `data/items.js` (`itemRecord`), `papers/item.js`, `itemdesk.js`,
  `stations/bag.js`, `css/item.css`; `office.shelf.from(i)`/`.out`. Bags are clear, fill their shelf, and carry their name and picture
  as HTML over them (real data at 1440: 46 of 53 weapon names 10 px or more, the longest about 8 px). Every item link in the office
  opens the record. data.mjs `record:`; office.mjs `ONLY=item` (SNAPSHOT=<a real snapshot.json> for real names, stand-in pictures).
- **Dec 28, goal 19 (evidence shelf).** The evidence tag leads to a steel rack on the right wall (`#/items`, place "shelf"): `stations/shelf.js`
  (3 bays x 4 tier shelves, bags/insides/tags as 3 instanced meshes; the tag reads its cell of one canvas sheet through the instance colour
  (r, g = cell, b = how lit), the store's own lamp), `shelfroom.js` (a link over each bag; mouse/focus/tap points, arrows walk, typed name, filters,
  `?view=list` register; a narrow screen frames one bay), `data/items.js`, `papers/items.js`, `css/shelf.css`. Picking a bag opens today's item
  page until goal 20. data.mjs (SNAPSHOT=) compares every cell of today's table; office.mjs `ONLY=shelf`. Lit store lamp may want softening (goal 25).
- **Dec 28, goal 18 (a match plays on the table).** The match file's Board tab (and every time in the review) leads to the table
  (`#/match/<id>?tab=board&t=&m=&c=&f=`): `match/board.js` (`boardOf` in the file as `F.board`, `boardAt`, `jumpFrom`, `CASES`), `matchtable.js`
  (timeline, counts, case line, "To strategy board" = `officeTable.adopt()`), `css/matchtable.css`. Space plays, arrows step, PageUp/Down jump;
  match ink is kept under `dl-office-match-ink-<id>`. White crowns' initials inked heavier. office.mjs `ONLY=board` (needs STUDY=<folder of
  .json.gz>, default the Dec 22 samples) compares the counts with today's board at 10 moments of two real matches.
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
