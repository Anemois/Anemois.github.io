# Claude's notes for the Deadlock tab (branch claude-auto)

Read the big picture first, then pick the work. Rules learned live in
`deadlock/lessons.md`; the owner's words and past mistakes in `history.md`;
analysis evidence in `knowledge/`. The full run-by-run log up to Dec 22
23:30 Taipei is in git history (`git show 7b12779:deadlock/.claude-auto/NOTES.md`).

## Big picture

**What the tab is for.** A Deadlock stats site with its own noir look that
helps a player get better: everything deadlocklabs.gg offers, cleaner, plus a
match review that finds the turning point and each player's costliest macro
mistakes, with a concrete better option and a confidence. Premium and
correct: every claim follows from the data.

**Current major update (Anemois, Dec 22 17:55 Taipei).** Their words: "change
the websites style and color scheme and feel entirely new as the next major
update, kinda like Noir theme, cool detectivey feel. Also i want a strategy
board tab, where you can move charactes around a map, also incorperate into
match data's so there will be a timeline when clicked will show each players
position and map state, and you can also do the strategy board things there
on the spot. Also i dont want AI summeries of the build, rather i want you to
grab the build id and builds from pro or eternus players that have high win
rate."

| part | state |
| --- | --- |
| Real builds | Done: hero, player and Pro pages show in-game build ids from Eternus and pros with more wins than losses, authors and rank, skill order. Checked live on Infernus and Renon. |
| Noir theme | Done on every page (rules at the end of `deadlock.css`). A few Art Deco pieces remain (below). |
| Strategy board | Done: `#/board` and the match Board tab with timeline, dead and fallen state, ink kept per match. Smooth map ground (`ground.js`). Checked on a real match at 390 px. |

**How the owner wants each run to work (Dec 22 23:31 Taipei).** "have a
bigger picture scope on the project, dont just keep running on the nitty
gritty details, make big picture edits and small fixes after." So: spend most
of the hour on the top open item of the roadmap, then small fixes.

## Roadmap (largest value first; re-rank when something lands)

0. **The case wall: the whole tab as one 2D detective board** (Anemois, Dec 23
   00:37 Taipei: "make the main screen like a jooted down detective board with
   lines leading and pinned the different tabs, so the whole thing is you moving
   around in a 2d space to see info"). First version done Dec 22 16:50 UTC: the
   home (`#/`) is `casewall.js`, every tab a pinned sheet with live evidence,
   string, pan, zoom, pinch, keyboard; a column under 760 px. Leaving through
   a sheet dives into it, and coming back lands on the view it was left at
   (sessionStorage). Dec 22 17:46 UTC: (a) done, every other page hangs
   on the same board as one big sheet (`pageSheet`, wrapped in `route`),
   grows out of the sheet it was opened through and pulls back into it on
   the way back; (b) done in part, the desktop side menu is the wall's
   index (a tack per tab on one red string, the open tab a red pin, "Case
   wall" in place of "Home"). Dec 22 18:47 UTC: (c) and (d) done. The
   Leaderboard note fills in live with the top five of the visitor's region
   (from their time zone, `homeRegion`, through `late()`); "Open cases"
   lists the last matches and players opened in this browser (localStorage,
   `noteCase` reads each page's `data-case`); "The line-up" is every hero as
   a mugshot in win-rate order across the bottom (wall now 1760 x 1680);
   pencilled scraps on the strings say what joins two sheets, slid along the
   string to open board by `placeLabels` (hidden where there is none).
   Dec 22 19:47 UTC: the line-up opens a hero's file in place: a mugshot
   pins a 360 px sheet above it with string down to the mug (win rate vs
   50%, picks vs the median hero, bans, week trend, busiest pros, two hard
   and two easy matchups and the best partner, all vs expected), zooms to
   at least 0.85 to read it, focus moves in; ×, Escape or the same mug take
   it down; phones still go to the hero page. Dec 22 21:46 UTC: the same
   for pros: a name on the Pro meta sheet pins that pro's file beside the
   sheet (`proFile`; week's win rate vs the busiest pros, games vs the
   median of the 60 busiest, heroes played most, last pro match seen), and
   the opening view keeps the top sheets whole. Dec 23 00:46 UTC: (e) in
   its light form: on desktop every page's side column (hero, pro, player)
   is a column of notes pinned beside the sheet, a tack each, one red string
   behind, a slight tilt, hanging past the sheet's edge from 1300 px.
   Dec 23 01:46 UTC: (f) done. On desktop the match and player tab rows are
   a file folder's tabs (closed ones tucked behind, the open one joined to
   the folder holding its cards; `folder()` in ui.js, CSS after the side
   notes). Dec 23 02:47 UTC: the hero page's rank tabs are a folder too,
   holding the strip and both columns. The case wall's main pieces are all
   in; next ideas only if they read better on a real look.
1. **Make the match review the headline.** Most mistake rules were retired as
   "just measures the losing team" (lessons.md). What's left is thin. Build
   the next generation from position data: rotations and objective presence
   from paths (`tracksOf`), judged with `study.mjs` on held-out sets. Next
   step done Dec 22 15:58 UTC: lane and unspent narrowed to what held on all
   three sets. Dec 22 19:47 UTC: objective presence checked and dropped:
   standing away from a falling own objective is more common among winners
   (knowledge/match-data.md). Dec 22 20:46 UTC: the trade rule built in
   analysis.js (`fallsOf`, study only) and judged on all three sets: every
   "took nothing back" signal is just being behind, so nothing ships (last
   section of match-data.md). Dec 23 00:46 UTC: late to a fight the own team
   opened (`lateOf`, study only) marks winners more on all three sets (odds
   0.58 to 0.62; winners open more fights); dropped. Dec 23 02:47 UTC: the
   same as a rate per chance (late or absent in a share of the team's opened
   fights) still marks winners as much or more on all three sets; dropped.
   Four presence rules have failed: stop trying them. Item timings were
   already judged (Dec 22, match-data.md "Same-order buy times"): a slow
   first big item is only a weak sign, kept as a display. Re-think before
   the next try: the next rule needs a new kind of evidence (what the hero
   did instead and whether it paid off), or the review leans on what it
   already says well (turning point, fights, the board). Dec 23 03:46 UTC:
   took the second road. A Fights tab lists every fight of two or more
   deaths in order, by stretch of the game: who won it and by how much, the
   heroes each side had there, whose half it was on, who fell, what the
   winners took off the back of it and what the losers took meanwhile; each
   time, and each fight dot on the souls graph, opens the board with the
   fight's heroes marked (case "fights"). Descriptive, so no study needed.
   Next on this road: a fight's row could say what turned it (first death,
   who came late) only if a rule for that passes the test.
2. **Join the review to the board.** Done (Dec 23 00:46 UTC: a fight lost
   short marks the short side's heroes that were there, `f.who`). Earlier (Dec 22 15:50 UTC): every
   time in "What decided it" and in the mistakes' facts links to the Board tab
   a few seconds before it (`?t=&c=&m=`), with a case line naming the finding
   and linking back, and the heroes it is about circled in stamp red
   (`CASES` in matches.js). Dec 22 19:07 UTC: each death on the death map and
   the focused player's death times open the board 8 s before, the dead hero
   and the killer marked (case "died"). "What
   killed them" links too: each hero's top killer opens the board at the
   first kill that hero finished (case "killer", Dec 22 19:47 UTC; 88% of
   rows link on the Dec 22 samples, real.mjs prints the share).
3. **Pro knowledge.** No transcripts yet: YouTube is refused from the run
   sandbox. Ask the owner to drop transcripts into
   `/mnt/project-files/deadlock-auto/transcripts/`; until then, written guides
   (`knowledge/sources.md`). Leads waiting: Deathy pwr2WGHEKMA, YwWdz1h97xc,
   YHc-NMmPjHg, 5O2xp1Rc9cU, tsq0e24Cfi0; Paz 2nnVJR_gCqM; Skill Capped
   ZX2YFNL06s0; Lomein saOEq3zRRMk.
4. **Whole-site pass.** Mostly done (Dec 22 22:47 and 23:46 UTC runs).
   390 px: scoreboard as player cards, name columns pinned; the home column
   on phones 4,200 to 3,360 px (line-up best and worst four with an "All N
   heroes" button, meta tiles one line each). 1440: the hero page's items
   table shows 12 rows with a button. First load: snapshot fetched early from
   index.html, modules preloaded, numbers to 5 decimals, e6 / DLNS build paths
   dropped (real snapshot 265 to 175 KB gzipped; slow 3G 3.2 to 2.5 s). The
   hero page's columns now end near each other (skill order moved beside the
   builds, Dec 23; its grid shrinks to fit instead of scrolling). The
   snapshot's `general` part was checked Dec 23: every field is read by a
   page, and packing counters as arrays saves only 3 KB gzipped, so it is
   not worth a change. Look at a real
   phone home once the new snapshot is live (fake data has 30 long names).
5. **Noir leftovers: done** (Dec 22 17:05 UTC check). The `rotate(45deg)`
   left in `deadlock.css` are data markers (mistake gauge, timeline and build
   gems, builds gauge), kept on purpose; the Deco heading and turning-point
   diamonds are already turned off in the noir block.

Small open items: rebuild `mapdata.js` after a map patch; rerun `study.mjs`
with typical-player metrics when that endpoint stops giving 504; Away
"Likely" predicted less than "Possible" (unexplained).

## Run environment

- deadlock-api answers (use a browser user agent). Its picture host is
  refused from the sandbox, so live pages there show initials, not pictures.
- statlocker.gg answers; deadlocklabs.gg gives 403; YouTube is refused.
- Playwright's own Chromium download fails: install `playwright-core` and
  `@sparticuz/chromium` in `/tmp/pw` and set `PLAYWRIGHT_DIR=/tmp/pw`.
- `real.mjs` needs a folder until deadlock-data exists locally (e.g. a study
  set), and exits 1 on known data warnings (paths not timed from 0:00,
  lethal damage without group names); look for errors instead.
- Study sets live under `/mnt/project-files/deadlock-auto/study-*`; keep new
  ones there so they outlive the run.

## Log (newest first, one entry per run, five entries at most)

Each entry: what the big piece was, what small fixes, what blocked, next.
Move anything worth keeping to lessons.md or knowledge/ and drop the oldest.

- **Dec 23 03:46 UTC.** Big piece: roadmap 1 re-thought as "lean on what
  the review says well". New Fights tab (`fightsCard` in matchreport.js,
  `?tab=fights`, HELP "fights"): every fight in order under stretch lines,
  result, heroes there, whose half, the fallen as faces per team, what was
  taken after or meanwhile; a long list opens on fights someone won with a
  button for the close ones (real sets: median 17 to 18 fights a match,
  about a third close). Checked on all 360 study matches (no NaN, a killer
  with no player no longer prints "undefined"). Small: the souls graph's
  fight dots are links to the board; opened for a player (?p=), the tab
  counts the fights they were in against their teammates' median and marks
  those rows and their own face in stamp red. smoke and browser.mjs check
  each. Next: roadmap 3 if transcripts arrive; else a real look at a live match's
  Fights tab, then the case wall ideas that read better on a real look.

- **Dec 23 02:47 UTC.** Big piece: roadmap 1's rate per chance (`lateOf`
  counts chances, P.lateRate, four share rules in study.mjs), judged on all
  three sets: winners are late or absent as often or more, dropped
  (match-data.md, last section; lessons.md). Then roadmap 0: the hero page's
  rank tabs are a file folder holding the strip and both columns. Small:
  `.ptabs` rows wrapped at 560 px (hero, and the player page's tabs before
  this run); below 861 px they now scroll sideways and start at the open tab
  (`showOpenTabs`). smoke checks each. Next: roadmap 1 needs a re-think, not
  another presence rule; or roadmap 3 if transcripts arrive.

- **Dec 23 01:46 UTC.** Big piece: roadmap 0 (f). The match and player
  pages' tab rows are file-folder tabs on desktop, the open one joined to a
  folder holding its cards (tabs move only by transform, so browser.mjs's
  one-row check still holds). Small: roadmap 4's `general` measured (not
  worth packing); the player page's seven tabs overflowed at 870 px (older
  bug, they wrapped before), smaller type from 861 to 1000 px;
  browser.mjs takes `WIDTHS=`. smoke checks each. Next: roadmap 1 with a
  different kind of evidence (item timings against the hero's pros,
  `orderTimes`), since the case wall's main pieces are in.

- **Dec 23 00:46 UTC.** Big piece: roadmap 0 (e). Every page's side column
  on desktop hangs as pinned notes beside the sheet (CSS only, in the
  `.cw-page .dl-cols > aside` block); the hero page's skill order moved to
  the top of that column and its grid shrinks to fit (it used to scroll on
  phones too). Small: roadmap 2 closed, a fight lost short marks its heroes
  on the board; roadmap 1's "late to a fight the team opened" built and
  judged on three sets, winners do it more, dropped (match-data.md). smoke
  checks each. Next: roadmap 0 (f) on the match page, or roadmap 4's
  snapshot `general`.

- **Dec 22 23:46 UTC.** Big piece: roadmap 4's second half. Phone home
  column (line-up best and worst four plus a button, meta tiles as lines),
  hero page items table to 12 rows with a shared `button[data-more]` /
  `.clip12`, and the first load measured on a throttled line (temporary
  script, not kept): the snapshot now starts from an inline fetch in
  index.html, every module is modulepreloaded, both sources fetch in
  parallel (the live site's ./data/ 404 cost a round trip), compile writes
  5 decimals and only the pro cohort keeps build paths. smoke and
  browser.mjs check each. Next: roadmap 0 (e), or a real-data look at the
  phone home; roadmap 1 only with a moment the player chose.
