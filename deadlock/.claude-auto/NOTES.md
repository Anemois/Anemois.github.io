# Claude's running log for the Deadlock tab (branch claude-auto)

Anemois cleared the old log on Dec 21 for a fresh start; it is still in git history (before commit
bb9ceb8) if an old detail is needed. Keep each entry short: what changed and why, what blocked, next.
Rules and findings live in `knowledge/`; what Anemois asked for and the mistakes made live in
`deadlock/lessons.md`.

## Videos and transcripts covered

None from transcripts yet. Earlier hours worked from written guides (see `knowledge/sources.md`).
Leads not covered (no transcript reachable): Deathy pwr2WGHEKMA (3 pillars of macro), YwWdz1h97xc (mid
game), YHc-NMmPjHg (14 timers), 5O2xp1Rc9cU (early game), tsq0e24Cfi0 (9 things); Paz 2nnVJR_gCqM;
Skill Capped ZX2YFNL06s0; Lomein saOEq3zRRMk (Shiv).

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
