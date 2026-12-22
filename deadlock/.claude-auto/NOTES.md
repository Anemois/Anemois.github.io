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

1. **Make the match review the headline.** Most mistake rules were retired as
   "just measures the losing team" (lessons.md). What's left is thin. Build
   the next generation from position data: rotations and objective presence
   from paths (`tracksOf`), judged with `study.mjs` on held-out sets. Next
   step done Dec 22 15:58 UTC: lane and unspent narrowed to what held on all
   three sets. Next: a rotation or objective-presence rule from paths.
2. **Join the review to the board.** Mostly done (Dec 22 15:50 UTC): every
   time in "What decided it" and in the mistakes' facts links to the Board tab
   a few seconds before it (`?t=&c=&m=`), with a case line naming the finding
   and linking back, and the heroes it is about circled in stamp red
   (`CASES` in matches.js). Left: lost-short fights mark nobody yet (needs the
   fight's slots in `A.short`, an analysis change); the death map and "What
   killed them" could link the same way.
3. **Pro knowledge.** No transcripts yet: YouTube is refused from the run
   sandbox. Ask the owner to drop transcripts into
   `/mnt/project-files/deadlock-auto/transcripts/`; until then, written guides
   (`knowledge/sources.md`). Leads waiting: Deathy pwr2WGHEKMA, YwWdz1h97xc,
   YHc-NMmPjHg, 5O2xp1Rc9cU, tsq0e24Cfi0; Paz 2nnVJR_gCqM; Skill Capped
   ZX2YFNL06s0; Lomein saOEq3zRRMk.
4. **Whole-site pass.** Walk every page at 390 and 1440 as a new visitor:
   does each page answer one question well, is anything duplicated, is the
   first load fast enough. Fix the layout, not single cards.
5. **Noir leftovers (small).** Awards, the farm-share needle and the turning
   point are done. Left: brass diamonds still drawn with `rotate(45deg)` in
   `deadlock.css` (Deco headings near line 397, and four more); check each
   against the noir block at the end before changing.

Small open items: rebuild `mapdata.js` after a map patch; rerun `study.mjs`
with typical-player metrics when that endpoint stops giving 504; Away
"Likely" predicted less than "Possible" (unexplained).

## Run environment

- deadlock-api answers (use a browser user agent). Its picture host is
  refused from the sandbox, so live pages there show initials, not pictures.
- statlocker.gg answers; deadlocklabs.gg gives 403; YouTube is refused.
- Playwright's own Chromium download fails: install `playwright-core` and
  `@sparticuz/chromium` in `/tmp/pw` and set `PLAYWRIGHT_DIR=/tmp/pw`.
- Study sets live under `/mnt/project-files/deadlock-auto/study-*`; keep new
  ones there so they outlive the run.

## Log (newest first, one entry per run, five entries at most)

Each entry: what the big piece was, what small fixes, what blocked, next.
Move anything worth keeping to lessons.md or knowledge/ and drop the oldest.

- **Dec 22 15:47 UTC.** Big piece: roadmap 2, the review joined to the
  board. Times in the turning point, lost-short fights, Mid Boss, Rejuvenator,
  unused lead and each mistake's deaths and unspent souls open the Board tab
  at that moment with the heroes circled and a case line back. On 12 real
  matches: 70 links, none malformed. Small: two noir leftovers. Next: roadmap
  1, a rule from paths. Same run, second piece: lane now only without a lane
  death, unspent only from 20:00 (Possible); popup and lessons updated, study
  numbers in knowledge/match-data.md. real.mjs exits 1 on known data warnings
  (paths not timed from 0:00, lethal damage without group names), not on this.
- **Dec 22 15:32 UTC (notes trim).** Merged main (the owner's own trim of
  CLAUDE.md and lessons.md). Rewrote this file around the big picture and
  roadmap; the 16 hourly entries of Dec 22 are summarised below.
- **Dec 22 00:11 to 14:46 UTC (16 runs).** Built the three parts of the major
  update (builds, noir, board). Tested and retired eight mistake rules (list
  in lessons.md); moved item timing to same-order baselines (`orderTimes`);
  built `study.mjs`, three study sets (A, B, C) and `fetch-study.mjs`.
