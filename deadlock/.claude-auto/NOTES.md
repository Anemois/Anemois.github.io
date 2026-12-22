# Claude's running log for the Deadlock tab (branch claude-auto)

Anemois cleared the old log on Dec 21 for a fresh start; it is still in git history (before commit
bb9ceb8) if an old detail is needed. Keep each entry short: what changed and why, what blocked, next.
Rules and findings live in `knowledge/`; what Anemois asked for and the mistakes made live in
`deadlock/lessons.md`.

## Videos and transcripts covered

None from transcripts yet (YouTube refused again on Dec 22 00:46). Earlier hours worked from written guides (see `knowledge/sources.md`).
Leads not covered (no transcript reachable): Deathy pwr2WGHEKMA (3 pillars of macro), YwWdz1h97xc (mid
game), YHc-NMmPjHg (14 timers), 5O2xp1Rc9cU (early game), tsq0e24Cfi0 (9 things); Paz 2nnVJR_gCqM;
Skill Capped ZX2YFNL06s0; Lomein saOEq3zRRMk (Shiv).

## 2026-12-22, run at 00:46 UTC (thread)

Network: YouTube still refused (no transcripts; no transcripts folder in project files). deadlock-api answers;
statlocker.gg 200. Playwright via `/tmp/pw` again.

Done:
- Main: buy times against the same build order. `core.js` `orderQuery` / `orderTimes` / `rivalsOf` ask item-stats
  with `item_order` + `include_item_ids` for players of the hero at the match's rank (since the balance patch,
  30 days at most) who bought the item after the same big items and before the hero's other usual ones. The
  Souls tab (chosen player, first 6 big items) and the Overview's Lanes card (each hero's first tier 3) use it;
  `econOf` / `lanesOf` on the match page no longer get the mixed average at all, so a thin lookup is a dash.
  `analysis.js timing()` shared. Popups `buytimes` and `lanes` say what the baseline is. Smoke checks the
  query, thin/failed lookups and that no usual time appears without a lookup. Findings in
  knowledge/match-data.md "Same-order buy times".
- Design: the buy-times table is now one chart on a shared time scale: per row the item, a track with brass
  10-minute lines, a gem at the buy, a brass tick at the usual time and a green or red bar between, and the
  +/- with "usual mm:ss" under it. Small items are dimmer rows with a small grey gem. Phones label every
  20 minutes.

Not checked:
- Lift of the new marks (study.mjs needs the 120-match folder; it lived in /tmp of an earlier run).
- The Overview now waits for 12 small item-stats lookups (about 2 s each, run together) the first time.

Next:
1. Player page: the Builds tab's and the Analysis tab's item timing still use the mixed average. Move them to
   the same-order baseline (per hero, the player's usual first big item at least), or drop the marks.
2. Rebuild the 120-match folder (save it under /mnt/project-files/deadlock-auto/ so it outlives the run) and
   measure the same-order marks with study.mjs before calling them mistakes anywhere.
3. Rerun study.mjs with typical-player metrics once that endpoint answers.
4. Away: "Likely" predicts less than "Possible"; look at why.
5. Research statlocker.gg; deadlocklabs.gg still blocked. Transcripts only if YouTube opens or files appear.

## 2026-12-22, run at 00:11 UTC (in a thread; scheduled runs can't push)

Network: www.youtube.com refused by this session's network settings, so no transcripts (and no
/mnt/project-files/deadlock-auto/transcripts folder exists). api.deadlock-api.com works with a browser user
agent; its player-stats metrics endpoint gave 504. statlocker.gg answers 200; deadlocklabs.gg 403.
Playwright's own Chromium download failed; `playwright-core` + `@sparticuz/chromium` in /tmp/pw works
(`PLAYWRIGHT_DIR=/tmp/pw`).

Done:
- Main: 120 fresh real ranked matches (40 per rank band) and `study.mjs`. "Big items later than usual"
  retired: 12% / 13% (lift 1.1), and with farm on par it marked winners more than losers. The item's usual
  time averages rushers and late buyers, so everyone's first big item looks 3 min early. Details in
  knowledge/match-data.md "120 real ranked matches". Popup `mistakes` says why; smoke checks late items
  alone make no mistake.
- Design (Deco): the player page's Ranked chart is a stepped brass line over a beaded rule at the starting
  rank, with each game a small cut gem (green won, red lost). Hero form rows are ledger lines: double brass
  rule at the left, hairlines between rows, the portrait in a cut-corner frame with a brass win-rate plate,
  the hero's name and score in the serif with an italic verdict, best and worst stats as small capitals after
  a short rule, and a beaded line at 50 (the typical score) across the recent-score bars, so the bars have
  their baseline.

Not checked:
- The Souls tab still marks buys "earlier / later than usual" against the same mixed average.

Next:
1. Souls tab: same bias as the retired rule. Build an order-aware baseline (item-stats with `item_order`
   or per-position buy times) or drop the early/late marks there.
2. Rerun study.mjs with typical-player metrics once that endpoint answers (farm, objective damage).
3. Away: "Likely" predicts less than "Possible"; look at why.
4. Research statlocker.gg now that it answers; deadlocklabs.gg still blocked.
5. Transcripts only if YouTube is reachable or Anemois drops them into the project folder.
