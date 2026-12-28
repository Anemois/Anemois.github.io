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
- `python3 dev/godot/kit.py setup` gets Godot in seconds. The small web engine, ready built, is in
  `/mnt/project-files/deadlock-auto/engine/` (`index.js`, `index.wasm.gz`); its recipe is `dev/deadlock/engine/`.
- `speed.mjs` keeps its recorded answers in `/tmp/deadlock-speed` (`TAPE=`), a new recording per sandbox: compare two
  versions on the same recording. Playwright's `route` switches the HTTP cache off, so the script doesn't use it.
- A folder of real small files for `FILES=`: `git archive origin/deadlock-data | tar -x -C <folder>`, then
  `node dev/deadlock/record.mjs <folder>` (half a minute, records about 200 answers once).
- `real.mjs` needs a folder until deadlock-data exists locally, and exits 1 on known data warnings (paths not timed
  from 0:00, lethal damage without group names); look for errors instead.
- Study sets live under `/mnt/project-files/deadlock-auto/study-*`.

## Known and not fixed (three.js office)

- At 390 px the wire's telephone is off the screen, and bag names show faintly behind the shelf's list button.
- Motion at full speed, sounds and the real hero and item pictures were never seen from here; only the owner can judge.

## Log (newest first, five entries at most, five lines each)

- **Dec 29, goal 6: a match in one wave.** `data/matches.js` asks for the match and, beside it, for its players' names by the match's id
  (GraphQL); it keeps the last 60, cut to what is read (500 KB, was 1.1 MB). Same recording, first visit: 5 requests, 205 KB, readable
  after 0.7 s, all in after 1.1 s (6, 267 KB, 3.0 s); on a phone's line 1.6 and 2.1 s; again nothing but the index. The first drawing of a long
  sheet holds this sandbox up to 0.9 s more: `NOGL=1` measures without. Every part of `office.mjs` passes but leads, walks, drawer and air,
  not run. Seen: `pages.mjs` has two numbers of #/hero/haze and infernus differ between small file and API, before this goal too.
- **Dec 29, goal 5: a player in two waves.** `data/dossier.js` asks (`playerask.js`) and keeps the last 30 players; `papers/file/`
  shows what is in. Same recording, first visit: 51 KB, readable after 0.9 s, all in after 2.1 s (776 KB, 12.8 s); the last answer is
  in at 1.2 s, the rest is the first painting, slow here without a graphics card. Again 0.2 s, newest games by 0.8 s. Analysis 9 questions
  (50), then none. New test: `dossier.mjs` (random visits). Not run: room, lineup, hero, wire, wanted, typewriter, table, shelf, item, phone.
  Idea: buy times per hero in the job's files would spare the item timing its 35 slow lookups. Fixed: the projector's note blinked away.
- **Dec 29, goal 4: the page reads the small files.** `next/first.js` asks for them before the other scripts are in,
  `data/db.js` keeps them (IndexedDB), `casefile.js` gives each screen its view (`see`, `load`). Same recording, first visit:
  hero 3 requests, 10 KB, all in after 0.3 s (12, 673 KB, 2.6 s); on a phone's line 1.3 s (5.6 s). Ladder 20 KB (408), the others 6 to 15 (166 to
  184). New tests: `db.mjs`, `pages.mjs` (63 pages say the same without, with and with half a `v2/`); `office.mjs` now runs
  on small files (`SMALL=0` without). On a phone's line the 133 script and style files are what is left: goal 7. Fixed on the way: a match
  opened by its address didn't know item prices, so its lanes had no first big items. Seen: two builds with the same record swap
  places from call to call. For goals 5 and 6: `caseFile.load(NEEDS.heroes(ids))`; `typical/<rank>` has no reader yet.
- **Dec 29, goal 3: the job answers in advance.** `deadlock/answers.js` asks, `v2.js` packs, `dev/deadlock/answers.mjs` holds
  every answer against the page's own calls (fake API, or `REAL=1` on a recording). The API was slow that evening: the old
  job took 95 s there, now 57 (first run) and 52 (usual; 40 calls, were 24), as calls go four at a time. The answers get 25 s in
  all; the rest waits an hour. Zipped KB: hero 4.2 at most, pros 6.7, ladder 14.0, typical 5.6, patches 3.9. For goal 4: what
  `unpack` gives is listed at its head; `undefined` means "not asked yet", so ask live. A hero's own ladder stays live.
- **Dec 29, goal 2: one small file per screen.** `next/data/v2.js` packs and unpacks, `files.js` writes `v2/`,
  `dev/deadlock/files.mjs` types every paper from both. Zipped KB: index 0.7, boot 4.7, line-up 4.2, hero 2.5, shelf 2.9,
  a shelf's records 10, pros 5.1, reels 5.9. Goal 4 finds what still has to change in the page at the head of `unpack`.
  Seen: most numbers change every run (7 moving days); only boot and unplayed heroes keep their names for long. Goal 3
  could put the big items' `times` in `typical/<rank>`: a match reads them for 12 heroes, now in 12 files. GitHub's
  snapshot has a wiki picture for none of the 156 items, so the wiki seems to refuse GitHub's machines.
  Goal 1's 14 open `office.mjs` parts pass on b0aede0; match and wire only alone (they stalled beside other tests).
