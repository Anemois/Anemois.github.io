# Claude's running log for the Deadlock tab (branch claude-auto)

Anemois cleared the old log on Dec 21 for a fresh start; it is still in git history (before commit
bb9ceb8) if an old detail is needed. Keep each entry short: what changed and why, what blocked, next.
Rules and findings live in `knowledge/`; what Anemois asked for and the mistakes made live in
`deadlock/lessons.md`.

## TOP PRIORITY: the next major update (Anemois, Dec 22 17:55 Taipei)

Their words: "change the websites style and color scheme and feel entirely new as the next major update, kinda
like Noir theme, cool detectivey feel. Also i want a strategy board tab, where you can move charactes around a
map, also incorperate into match data's so there will be a timeline when clicked will show each players position
and map state, and you can also do the strategy board things there on the spot. Also i dont want AI summeries of
the build, rather i want you to grab the build id and builds from pro or eternus players that have high win rate."

Plan, in order (each run takes the next open part, keeps the site working, and ticks it here):
1. Builds (started Dec 22 09:46 run): DONE first cut. Hero page "Winning builds": in-game build ids from
   `/v1/analytics/hero-build-stats` (Eternus 111-116, 20+ games; pros = `S.pro.players` account_ids, 3+ games;
   last 30 days), only builds with more wins than losses, ranked by the Wilson low end; items from
   `/v1/builds?build_id=&only_latest=true`. Hand-written guide notes (plan, per-item "why", spike notes, "Strong
   and weak") removed from the hero page; `guides.js` stays for BALANCE_PATCH (deleting it needs their yes).
   Still to do: (a) DONE Dec 22 12:46 run: the Pro page lists its group's winning builds over every hero (one hero's
   with `?hero=`), player page Builds tab done 11:46; (b) DONE Dec 22 13:46 run: authors named from Steam
   with their current rank badge (`withAuthors`);
   (c) DONE Dec 22 12:46 run: each build shows its own skill order (`details.ability_order`);
   (d) checked against the real API in Node for Infernus, Wraith and Bebop (/tmp script, not kept): names are
   real players' (some are "1" or "asdf": shown as saved); the game's default category names come as
   "#Citadel_HeroBuilds_EarlyGame" tokens and now read "Early game"; every listed item id is in the assets.
   Not yet seen in a real browser against the live API.
2. Noir theme: DONE first full pass (Dec 22 10:46 run), switched on for every page. Black and smoke greys
   (every warm brown/ivory hex in deadlock.css turned into a cool grey of the same lightness by a script, so
   contrast stayed as it was), silver structure (`--accent` #c9ccd1, tints through `--accent-rgb`), one stamp
   red (`--stamp`) only on the open nav page, the brand's "stats" stamp, the section titles' redaction bar,
   the turning point's stamp and bar. Type: `--serif` an old print serif (Baskerville, else Georgia) for titles,
   `--mono` a typewriter (Courier) for card titles, the kicker lines, the sidebar's update line and the stamps.
   Texture: `.dl-body::before` lamp light cut by blind slats (fixed, behind every panel), `::after` a 5% film
   grain over the page (an inline SVG noise). Cards: hard 6 px shadow, dashed rule under a typed title; the
   paper card is a cool ruled report sheet; the match header's "Victory" is a tilted stamp. The noir rules
   sit together at the end of deadlock.css ("noir: the case-file finish"). Team, slot, tier and up/down
   colours untouched. Still to do: the Deco leftovers drawn as silver now (the souls bar's diamond and the tier
   plaques' double frames DONE Dec 22 14:46 run; the score dial and callout medallions DONE Dec 22 13:46 run): restyle them as
   case-file pieces when touching those cards; full-page screenshots show the fixed grain/blinds only in the first screen
   (a Playwright full-page quirk, not the page).
3. Strategy board: DONE first cut (Dec 22 11:46 run), see the run entry below and lessons.md "Strategy board".
   Original plan, kept for reference: a top-down map (draw it from the match paths' walked ground, as the death map
   does, since there's no licensed map picture; or the wiki map if its licence allows), hero tokens to drag
   (pointer events, touch too), lanes/objectives drawn, arrows and markers, saved in the address or localStorage.
   Then the match page: a timeline scrubber that places every player at their path position at that second
   (`tracksOf`/`pathsOf` already line paths up), with objectives standing/fallen and who's dead, and a button to
   open that moment on the board to draw on.

## Videos and transcripts covered

None from transcripts yet (YouTube refused again on Dec 22 08:46). Earlier hours worked from written guides (see `knowledge/sources.md`).
Leads not covered (no transcript reachable): Deathy pwr2WGHEKMA (3 pillars of macro), YwWdz1h97xc (mid
game), YHc-NMmPjHg (14 timers), 5O2xp1Rc9cU (early game), tsq0e24Cfi0 (9 things); Paz 2nnVJR_gCqM;
Skill Capped ZX2YFNL06s0; Lomein saOEq3zRRMk (Shiv).

## 2026-12-22, run at 14:46 UTC (thread)

Network: YouTube refused again (proxy 403); no transcripts folder. deadlock-api answers; its picture host
(assets-bucket) is refused from here, so live pages show initials and no pictures in this sandbox only.
Playwright via `/tmp/pw` again.

Done:
- Live check, first time against the real API in a real browser: the hero page's winning builds (Infernus:
  build 814722 by "ᵃ", Eternus 6, 55.7% over 70 games, skill order drawn; Renon's 252284 with its category
  names) and a real match's Board tab at 390 px (158479056, slot 8 "No position", scrubber, alive counts) work.
- Main: the strategy board's map no longer looks like a pixel blob. `ground.js` (new) draws walked ground as
  smooth outlines: per shade the cells at that shade or more, a 3x3 blur, marching squares at 0.3 (a lone cell
  at 0.25 drops, a one-cell trail at 0.5 stays), Ramer-Douglas-Peucker at 1.6 units, curves through side
  midpoints. Board ground went from 130 KB of rects to 28 KB of paths. The outer edge has a silver ink line,
  the busiest routes are the palest, so lanes read as corridors; a faint survey grid sits under it (no grid
  labels: SVG text shrinks to ~6 px on a phone). The death map uses the same outlines; checked on the real
  match: every death still sits on ground.
- Design: tier grades are typed stamps (mono letter, one inked frame, the row's grade tilted -4 deg) instead of
  Deco double-framed plaques; the match header's even-split diamond is a needle through the bar.
- smoke: lone cell dropped, one-cell trail kept, board ground four smooth layers with no NaN, death map has no
  square ground.
- Also: the accolade tiers as tally strokes and the farm-share needle with a round pin head. Second commit:
  study.mjs gained lane and unspent sub-cases (findings in knowledge/match-data.md).

Next:
1. Board: lanes are visible as pale corridors now; consider marking the Urn / Rejuvenator spots only if the data
   gives them (it doesn't yet).
2. Deco leftovers: tier3 award diamonds (`.awards li.tier3`), the turning point's Deco marquee comment, the
   farm-share needle's diamond.
3. Done this run (study only, not acted on): lane and unspent split (knowledge/match-data.md, "Lane and unspent,
   split"). Next run: narrow lane to lanes lost with no lane death (pooled 3.11 vs deaths, all three sets 2.5+;
   with lane deaths 1.08) and unspent to deaths from 20:00 (1.70; before 20:00 0.47), then real.mjs, smoke and
   the `mistakes` popup.

## 2026-12-22, run at 13:46 UTC (thread)

Network: YouTube not tried (known block); no transcripts folder. deadlock-api answers. Playwright: the
Chromium download failed, so playwright-core + @sparticuz/chromium in `/tmp/pw` (`PLAYWRIGHT_DIR=/tmp/pw`).

Done:
- Main: builds part 1 (b). Every winning build names its author: pros keep the site's name for them, anyone
  else gets their Steam name (`/v1/players/steam`) and their current rank badge (`/v1/players/rank`, badge 0 =
  none shown), one ask each for the whole list (`withAuthors` in heroes.js). Checked on four real Eternus
  Infernus builds: authors "ᵃ" (Eternus 6), "basil" (no rank), "Renon", "lordnm". The builds' own descriptions
  are left out: the real ones are stream links and in-jokes ("peanut build", "yea"), not build notes.
- Design: the player page's score dial lost its Deco sunburst and stepped double frame: a plain report panel
  with faint ruled lines and a hard shadow, the label typed over a dashed rule, three dashed arcs for a face, and
  the typical player's 50 as a pin instead of a diamond (the "typical" label had touched the label's rule; the
  panel's top padding is now 54 px). Callouts: the round medallion is a tilted evidence photo (pale print border,
  hard shadow, picture a little desaturated), a single left rule, a round pin for the bar's typical mark.
- smoke: author name and rank, pro keeps the site's name. mock-api: `/v1/players/rank`. browser.mjs: `player-dial`.

Next:
1. Deco leftovers: the souls bar's diamonds and the tier plaques' double frames.
2. Board: look at the match board on a real match on a phone again after the ink change.
3. Lane and unspent fail on set C: split them before deciding.
4. A build author's rank is their rank now, not when they wrote it; fine as a credential, say so if asked.

## 2026-12-22, run at 12:46 UTC (thread)

Network: YouTube not retried (known block); no transcripts folder. deadlock-api answers. Playwright via `/tmp/pw`.

Done:
- Main: builds part 1 leftovers (a) and (c). The Pro page has "<group> builds that win": `proBuilds` in heroes.js
  asks hero-build-stats once with the group's account ids (All pros, Eternus 6 or Night Shift, by the cohort tab)
  and no hero, keeps builds with more wins than losses by the Wilson low end (3+ games, the API's default last 30
  days, checked in its OpenAPI), six over all heroes, each led by its hero; with `?hero=` (the hero page's "Pro
  stats" link) four of that hero's, above the heroes table. Two to a row where the column has room.
- Every winning build (hero, player and Pro pages) shows its skill order from `details.ability_order`: currency 2
  is an unlock, currency 1 an upgrade (costs 1, 2, 5 = tiers I to III); refunds and abilities that aren't the
  hero's are left out (`buildSkills`). Checked on real build 814722 (Infernus): 4 unlocks then 12 upgrades, names
  right. Drawn as a strip of ability pictures: dashed frame = unlock, typed tier in the corner = upgrade.
- Fix: caveats.js had two `builds:` popups, so the winning builds' "?" showed the item-times text. The winning
  builds' popup is now `wbuilds`; smoke fails on any popup key written twice.
- Board: ink drawn on a match's Board tab is kept per match (localStorage `dl-board-matches-v1`, newest 20
  matches), so leaving the tab or reloading keeps it.
- smoke: skill order (unlocks, tiers, foreign ability and refund left out), Pro page builds over all heroes and
  with `?hero=`, duplicate popup keys. browser.mjs: `pro-builds`, `hero-builds`.

Next:
1. Builds (b): author names for non-pro authors; the build's description and item annotations are the
   author's own words (not AI), so they could show, kept short.
2. Deco leftovers from part 2 (souls bar diamonds, score dial, tier plaques, callout medallions) as case-file pieces.
3. Board: look at the match board on a real match on a phone again after the ink change.
4. Lane and unspent fail on set C: split them before deciding.

## 2026-12-22, run at 11:46 UTC (thread)

Network: YouTube not tried (known block); no transcripts folder. Playwright via `/tmp/pw` (reinstalled).

Done:
- Main: the strategy board (part 3 of the major update). `#/board` (sidebar "Board") and the match page's Board
  tab, both `board.js`. Map = `mapdata.js`, built by `dev/deadlock/mapbuild.mjs` from the 360 study matches
  (sets A, B, C): walked ground 96x107 cells, spawns, 26 structures placed where heroes hitting them (EnemyNPC
  combat, 2+ within 25 m) stood in the 4 s before each fell (22-95 matches each; lanes come out left / middle /
  right for objective ids 1 / 3 / 4 on both teams, and the two halves mirror each other), Mid Boss at the centre
  from 451 kills. Tools: move, pen, arrow, pin, erase (nearest mark within 2.5% of the width), undo, clear,
  inks silver / red / team colours; free board saved in localStorage `dl-board-v1` with a hero picker per token.
  Match board: scrubber (`?t=`), kill and structure marks under it, play 12x, jump to previous / next kill or
  structure, dead heroes greyed at their death spot with respawn seconds (drawn under the living), fallen
  structures crossed out, kills and alive per team, Mid Boss kills; heroes whose path can't be lined up show
  "No position: X" instead of a guessed spot (seen on real match 158479056, slot 8). "To strategy board"
  carries the moment and its ink to `#/board`. The turning point's stretch on Overview links to the board at
  that moment. Token pictures fall back to initials.
- Checked on a real match in Chromium (390 and 1440) through a throwaway server that answers the API with a
  sample's metadata (/tmp script, not kept); drag, pen, arrow, pin, erase, reload and clear tested by script.
- smoke: board checks (tokens, pickers, structures, tools, Board tab with `?t=`, marks, map data shape, the
  turning point link); browser.mjs: `board` and `match-board` pages; 34 pages x 4 widths pass.
- Second commit: tokens move with the arrow keys when focused (Shift for bigger steps); the player page's
  Builds tab shows "Winning builds on <hero>" (heroes.js topBuilds/buildsCard, real build ids from Eternus and
  pros) under the player's own build for their main or picked hero (builds part 1 leftover (a), player half).

Next:
1. The board: per-match ink kept when leaving the tab (keyboard moves done); ability ranges are not in the
   data, so draw none.
2. Builds part 1 leftovers (player page Builds tab, Pro page, ability order).
3. Deco leftovers from part 2 (souls bar diamonds, score dial, tier plaques, callout medallions) as case-file pieces.
4. Rebuild mapdata.js when Valve changes the map (compare a new study set's structure spots with the old).

## 2026-12-22, run at 10:46 UTC (thread)

Network: YouTube still not reachable from here (not retried beyond the known block); no transcripts folder.
Playwright's own Chromium download fails through the proxy; playwright-core + @sparticuz/chromium in /tmp/pw works.

Done:
- Main: the Noir theme (part 2 of the major update), whole site, switched on: see the plan above. Before and
  after screenshots compared at 390 and 1440 (match, player, home, heroes tiers, hero, items).
- browser.mjs: 32 pages x 4 widths pass; check and smoke pass.

Next:
1. Strategy board (part 3): `#/board` with a map drawn from walked ground (deathMapOf's cells), draggable hero
   tokens, pen and arrows, saved in localStorage; then the match page timeline scrubber.
2. Builds part 1 leftovers (player page Builds tab, Pro page, ability order).
3. The Deco leftovers listed under part 2.

## 2026-12-22, run at 09:46 UTC (thread)

Network: YouTube refused again; no transcripts folder. deadlock-api and statlocker.gg answer, deadlocklabs.gg
403. Playwright via `/tmp/pw` (reinstalled).

Done:
- Main: "Little damage on objectives" split (Next 1) and retired. Sub-cases on sets A / B and a new third set C
  (`/mnt/project-files/deadlock-auto/study-2026-12-22c`, 120 matches, `fetch-study.mjs` takes `--skip` more than
  once). Bottom 10% with souls on par looked strong (4.99 / 3.06 / 1.96), but objective damage is close to the
  result: the winners' team median was the higher in 353 of 360 matches, and the rule marked only winners where
  the team out-pushed the other and only losers where it didn't. Found cases stay in `P.objLow`. study.mjs
  gained objdmg sub-cases and a "+push" column (too pure to use; documented). Set C: lane 0.99 and unspent 0.80
  vs deaths (fail); dead-objective 4.42 and farm 1.54 hold. Popup `mistakes` rewritten for three sets.
- Anemois' new major update logged above (top priority). Started part 1: hero page "Winning builds" (real
  build ids, Eternus and pro, win rate on a 30-70% gauge with the even line); guide notes removed.
- Design: the Deco pass planned for the match feed was dropped, since the Noir theme replaces the look.

Next:
1. The major update, parts 1 to 3 above (Noir theme is the biggest; plan it as one CSS pass).
2. real.mjs on set C reports 316 field problems, the same count before and after this run (exit 1 either way):
   look at what they are.
3. Lane and unspent fail on set C: split them (lane by deaths before 9:00 vs none; unspent by souls held) before
   deciding; lane may move to a fact.

## 2026-12-22, run at 08:46 UTC (thread)

Network: YouTube refused again; no transcripts folder. deadlock-api and statlocker.gg answer, deadlocklabs.gg
403. Playwright via `/tmp/pw` (reinstalled).

Done:
- Main: measured a choice-based rule (Next 1): little farming after 20:00 against teammates, with the time gone
  out of combat. As it would ship (not with the farm mistake): 0.95 / 1.36 vs deaths, 0.79 / 1.38 +fights. Holds
  on one set only: not shipped (knowledge/match-data.md "Late farm time"). A side script had shown 1.49 / 1.73;
  the gap came from its own death handling, so candidates are judged only through analysis.js + study.mjs.
  Kept: `timeUseOf` counts the time alive from 20:00 (`late` on each player's time).
- Design: the Time tab has two stretches as small tabs, From 10:00 and From 20:00, alive (`?tu=late`, only when a
  hero was alive 5+ min after 20:00); the late view drops the dead part, so a long respawn doesn't hide what the
  living time went to. The card's bars are now brass-framed strips of cut segments (like the lethal damage
  bars), the lobby median a brass needle with a diamond cap, the farm share in the serif, portraits cut-corner.
  Popup `timeuse` says what the 20:00 view counts. Smoke checks the late shares and the card; browser check adds
  `match-time-late`.

Next:
1. objdmg is the weakest marked rule left (1.01 / 1.14 +fights): split its sub-cases (behind, Walker vs base
   structures, hero types) through study.mjs.
2. Another choice-based candidate, measured the same way before it ships: a Mid Boss the enemy took while the
   player was alive and farming far away with the team outnumbered there.
3. Lanes card: fraction instead of the average gap, if the Overview can afford the lookups.
4. Research statlocker.gg; transcripts only if YouTube opens or files appear.

## 2026-12-22, run at 07:46 UTC (thread)

Network: YouTube refused again; no transcripts folder. deadlock-api and statlocker.gg answer, deadlocklabs.gg
403. Playwright via `/tmp/pw` (reinstalled).

Done:
- Main: "Away from a fight" retired (Next 1 of the last run). Away needs the team to lose fights, so the death
  count was the wrong control. `study.mjs` gains a "+fights" odds column (deaths x the team's lost fights after
  the lane) and away sub-cases; each away entry carries `defending` and `behind`. Away 0.55 / 0.82 (pooled 0.67);
  not behind and out on the map 0.49 / 0.64 (winners marked more); no sub-case above 1.5 on both sets. Kept in
  `P.awayFrom` for the study; "What decided it" still counts heroes away from fights lost short. Removed from
  matchreport.js; popup `mistakes` says why; smoke checks it is found but never shown. Every marked rule left
  stays above 1 on both sets in all three columns (objdmg barely). Table in knowledge/match-data.md; lessons row.
- Design: the Mistakes tab no longer prints "No costly mistake found" on up to eleven rows. Players with nothing
  to show sit on one line under their team: a "No costly mistake" label with the count over a brass rule, each
  player as a portrait in a cut-corner brass frame with the name under it (the chosen player's frame in gold).
  On phones the label goes above and four portraits fit across. Count kept out of the won team's colour rule.

Next:
1. The Mistakes tab is now mostly dead-objective, farm, lane, unspent, objdmg. Look for a choice-based rule that
   holds on both sets in all three columns (e.g. farming far from the team while the enemy takes the Mid Boss,
   time out of combat while alive after 20:00, Rejuvenator taken and not pushed), measured before it ships.
2. objdmg is the weakest left (1.01 / 1.14 vs fights): look at its sub-cases.
3. Lanes card: fraction instead of the average gap, if the Overview can afford the lookups.
4. Research statlocker.gg; transcripts only if YouTube opens or files appear.

## 2026-12-22, run at 06:47 UTC (thread)

Network: YouTube refused again; no transcripts folder. deadlock-api and statlocker.gg answer, deadlocklabs.gg
403. Playwright via `/tmp/pw` (playwright-core + @sparticuz/chromium, reinstalled: new container).

Done:
- Main: lost fights split by where they came (Next 1 of the last run). Each death carries `defending` (the
  enemy took one of the team's objectives from 30 s before the fight to 60 s after) and `depth` (0 own base,
  1 enemy base, from the death map). Both sets: behind and defending 11.18 / 11.67, behind out on the map
  1.72 / 3.97, out on the map 0.86 / 1.44, not behind and out 0.57 / 0.64 (winners marked more). The signal is
  the trailing team losing at its own structures, i.e. the result; the advice part (chosen fights) failed its
  control. "Died in a lost fight" retired: `P.fightsLost` keeps the deaths for study.mjs ("unmarked"); facts
  case, player-page REPEAT entry, popup line gone; popup and smoke updated. Losing team's costed mistakes now
  the larger in 179 of 240 (was 205). Table in knowledge/match-data.md, row in lessons.md.
- Design: "Where heroes died" counts are a two-sided ledger: each row's label over a brass spine, team 0's
  count growing left and team 1's right on one scale, cut ends; new row "As an objective fell" (deathMapOf
  `fell`, a fact, no judgement). Popup `deathmap` says what the rows count. Smoke checks counts and depth.

Next:
1. Away (2.66) rests on the same lost fights: split it by defending vs out and by behind before trusting it.
2. With lost fights gone, the Mistakes tab is thinner on most players. Look for a rule about choices that
   holds on both sets (e.g. farm while the team fights out on the map, Mid Boss contests), rather than
   re-adding a death count.
3. Lanes card: fraction instead of the average gap, if the Overview can afford the lookups.
4. Research statlocker.gg; transcripts only if YouTube opens or files appear.

## 2026-12-22, run at 05:47 UTC (thread)

Network: YouTube and deadlock.wiki refused again; no transcripts folder. deadlock-api and statlocker.gg
answer, deadlocklabs.gg 403. Playwright via `/tmp/pw`.

Done:
- Main: a held-out set. `fetch-study.mjs --skip <folder>` fetched 120 new ranked matches into
  `/mnt/project-files/deadlock-auto/study-2026-12-22b` (none shared with the first set). `study.mjs` takes
  several folders (pooled), prints "+state" odds (deaths x the team's souls gap at 15:00) and crossed
  sub-cases. Table in knowledge/match-data.md "A held-out set of 120 matches". Lane settled (1.19 / 1.38, kept).
  Dead-objective now counts only the Mid Boss and the base: Guardian deaths 0.75 / 0.93, Walker 0.72 / 1.93
  (1.10 pooled). `fellAll` kept on each death for the study. Unspent rises to 1.57 / 1.20 after that (kept).
  Popup `mistakes` updated (both sets, 205 of 240). Smoke: Walker deaths no longer count; the same fall as a
  Shrine runs the old checks (heroes up, trades, titles). lessons.md row added.
- Design: the match header has a split souls-share bar across the board (team colours, cut ends, a brass
  diamond at the even split, the shares at each end), so the two soul totals read against each other.

Next:
1. Lost-fights: its whole signal is "behind" (not behind 0.87 pooled). Split by where the deaths came (at the
   team's own structures, forced, vs out on the map, chosen) using positions, before rewording or narrowing it.
2. Lanes card: fraction instead of the average gap, if the Overview can afford the lookups.
3. Research statlocker.gg; transcripts only if YouTube opens or files appear.

## 2026-12-22, run at 04:46 UTC (thread)

Network: YouTube and deadlock.wiki refused again; no transcripts folder. deadlock-api and statlocker.gg answer,
deadlocklabs.gg 403. Playwright via `/tmp/pw`.

Done:
- Main: "Picked off" retired (Next 1 of the last run). `study.mjs --split` counts each rule's sub-cases;
  picked split 10 ways (knowledge/match-data.md "Picked off, split into its sub-cases"). Nothing about how
  the pick happened beats the death count (alone 0.89, teammate idle 0.90, teammate fighting 1.12, before
  20:00 0.77, from 20:00 1.14). The old "on their half while behind" (1.81) failed its control: a pick on the
  team's own half while behind marked losers more (3.26; halves 2.43/4.99 vs 1.55/2.50), so the sign was the
  team being behind, not the half. analysis.js keeps the sorting in `P.picks` (with `behind`, `theirHalf` on
  each death) for study.mjs ("picked, unmarked") and real.mjs; the mistake, its titles, advice and facts are
  gone from matchreport.js, playerviews.js and the popups (mistakes popup says why; the death map's popup no
  longer says deaths on their half while behind are the overextension). Losing team's costed mistakes now the
  larger in 105 of 120 (104 before). Smoke reworked (picks still sorted right, never shown); recurring test
  now uses a lost lane. lessons.md row + Match analysis paragraph updated.
- Design: Costliest mistakes card as a ledger. Each team heading has its costed total on the right over a
  brass hairline (red on the side with more: the other team is its baseline); under each costed player's total
  a thin gauge runs leftward to the lobby's largest total and ends in a cut red tip; the advice line has a
  double rule; the opened player's row no longer has its name touching the brass marker. Mock: the second
  hero's lane goes badly, so the browser check sees a costed row (with picks gone the mock had none).

Next:
1. Lane (1.19, halves 1.49/0.93): fetch another 120 matches (`fetch-study.mjs`) into a second folder and settle it.
2. Dead-objective: split done this run (knowledge/match-data.md, last section): Guardian and Walker deaths
   say nothing beyond the death count (0.72 to 0.75, both halves); base falls and the Mid Boss carry it, and
   "behind" is close to the result. First add a deaths x souls-lead stratification to study.mjs, then decide
   whether dead-objective shrinks to the Mid Boss and lost-fights counts only when not already behind.
   Unspent (1.42) not split yet.
3. Lanes card: fraction instead of the average gap, if the Overview can afford the lookups.
4. Research statlocker.gg (answers 200); transcripts only if YouTube opens.

## 2026-12-22, run at 03:46 UTC (thread)

Network: YouTube and deadlock.wiki refused by this session's network settings; no transcripts folder.
deadlock-api and statlocker.gg answer, deadlocklabs.gg 403. Playwright via `/tmp/pw`.

Done:
- Main: the resist and crowd control mistakes are retired. Both need 3+ deaths after 9:00, so lift partly
  measured the deaths. `study.mjs` now prints "odds vs deaths" (Mantel-Haenszel odds ratio of being marked,
  losers vs winners, within the same count of deaths after 9:00). On the 120-match folder: resist 0.59, cc
  0.74 (both halves of the set agree: 0.51/0.68, 0.73/0.77): marked players lost less often than unmarked
  ones with as many deaths. Removed from analysis.js (and the `answers` plumbing in matches.js, study.mjs,
  real.mjs), matchreport.js, the mistakes popup (one line says why), smoke (checks they never fire) and
  browser.mjs. Lost-fights 3.77 and away 2.48 get stronger once deaths are held equal; picked 0.96. Table in
  knowledge/match-data.md "Rules against the death count"; lessons.md row added.
- Design: "What killed them" (Deaths tab). Each row now gives the death count beside the hero (kept whole
  when the hero name has to be cut on a phone); the seconds held sit over a thin gauge running to the lobby's
  most-held hero with a brass tick at the lobby's median (the baseline that number lacked; key in the legend,
  popup updated); the damage bar is cut segments in a thin brass frame. First try coloured the won team's
  seconds in the team colour (the `.t0.won b` rule again): now a three-class rule.

Next:
1. Picked off (0.96 vs deaths): check its sub-cases the same way (enemy half while behind, teammate near,
   20:00+) and keep the cost only where it beats the death count, or reword it as the death's cost.
2. Lane: noisy (1.49 / 0.93 between halves); fetch another 120 matches to settle it.
3. Lanes card: fraction instead of the average gap, if the Overview can afford the lookups.
4. Research statlocker.gg (answers 200); transcripts only if YouTube opens.

## 2026-12-22, run at 02:46 UTC (thread)

Network: YouTube refused again; no transcripts folder. deadlock-api answers. Playwright via `/tmp/pw`.

Done:
- Main: the player page no longer uses the mixed average for item timing (Next 3 of the last run).
  - Builds tab: items of 3,200+ that half the player's games on the hero buy form their build order
    (`playerstats.js buildOrder`, rank group = the one most games were in); each gets the same-order
    average ("Same build" column) and "N% bought later" at the player's median buy, coloured only in the
    soonest or latest quarter (analysis.js `timing`). Cheaper items, pickups in under half the games and
    thin builds show a dash. Street brawl games are left out of a hero's build when 3 others exist.
  - Analysis tab: "Item timing" now says "Core items sooner than N% of players with the same build",
    averaged over the core items of the 3 most played heroes (green at 60%+, red at 40% or less);
    `deathsAndSwings` lost `itemDiff`. Both tabs share the lookups through `ctx.live`.
- Found on a real Eternus player (DMB, Warden): one rare pickup in the order (Berserker, typical 14%)
  left every big item after it with no time, because each later lookup also asks for buyers of it.
  `core.js orderTimesKept` asks again without the first thin item (up to 2 rounds, only the missing items),
  and `matches.js sameOrder` uses it, so the Souls tab gains too: Warden's Mercurial Magnum, Spirit
  Resilience and Toxic Bullets now have times (597, 242, 153 games); 3 sample matches x 4 players had 53
  big rows with a share and 12 without.
- Design: the Builds table has a timeline column: every item of the card on one time scale, a gem at the
  player's median (green or red when marked), a brass tick at the same build's average with the bar
  between, a hollow diamond at the pros' time, and a small key above. Cheaper items are dim rows. Phones
  (600 px and under) hide the timeline: the times stay in their columns. First try named the rows `core`,
  `up`, `down`: global classes (`.core` is a brass tag), so whole rows went brass; now `ptl-*`.
- Mock: the tested player always buys two big items fourth and sixth, and detail rows carry average_badge,
  so the smoke test sees the shares; smoke checks buildOrder and orderTimesKept.

Next:
1. Resist rule (1.0 lift) and lane (1.2): measure the damage just before each death; retire if still flat.
2. Lanes card: fraction instead of the average gap, if the Overview can afford the lookups.
3. Measure whether the player-page "Item timing" average separates players' wins from losses (it shouldn't
   be read as a mistake until it does).
4. Research statlocker.gg; deadlocklabs.gg still blocked. Transcripts only if YouTube opens.

## 2026-12-22, run at 01:47 UTC (thread)

Network: YouTube refused again; no transcripts folder. deadlock-api answers, and its player-stats metrics
endpoint answered this time. deadlocklabs.gg 403. Playwright via `/tmp/pw` again.

Done:
- The 120-match folder now outlives runs: `/mnt/project-files/deadlock-auto/study-2026-12-22` (40 per band,
  started in the 3 days before, with metrics-<group>.json and order-cache.json). New
  `dev/deadlock/fetch-study.mjs` fetches such a folder; `dev/deadlock/order-study.mjs` measures the
  same-order buy times (bands in turn, API answers cached in the folder).
- study.mjs with typical players on it: lost-fights 3.2, unspent 2.5, farm 2.5, away 2.0, dead-objective
  1.8, objdmg 1.5, picked 1.4, cc 1.4, lane 1.2, resist 1.0 (knowledge/match-data.md). Resist and lane are
  weak on this sample.
- Main: same-order buy times on 60 of those matches (718 players): the average of same-order players still
  sits about 1 min after winners' buys (median -54 s first item, -68 s second, -109 s third), because buy
  times run long to the right. Late marks: 17% / 26% of winners / losers on the first big item (lift 1.5),
  per player 25% / 34% (1.3). Too weak to call a mistake; kept as a display only.
- So the Souls tab's buy times now also ask how many same-order players had the item by the buy's own time
  (item-stats `max_bought_at_s`, checked to filter each player's buy of the item: hero 69's 7409189 went
  112k, 60.7k by 15:00, 77.3k by 20:00) and show "N% bought it later"; a buy is marked only in the soonest
  or latest quarter (`ITEM_SHARE`). Average stays the brass tick; popup `buytimes` says why. Lanes card
  still uses the average gap (12 more lookups there would double the Overview's wait).
- Fix: `mmss` printed 20:60 for 1259.7 s (the Items page's "usual buy" column with real fractional
  averages, and anywhere else); now rounds first and handles negatives. Smoke checks it.
- Popup `buytimes` no longer says the Mistakes tab flags late core items (that rule was retired).

Next:
1. Done this run: on 40 matches the fraction is fair (median 45% winners / 50% losers) and the latest
   quarter marks 18% / 25% (lift 1.4): display only. Items 2-3 not measured with --shares yet.
2. Resist: on this set 276 of 277 marks are ability damage, 138 winners / 139 losers; holding it against the
   lobby's share made it worse (winners marked more; knowledge/match-data.md). Try the damage in the seconds
   before each death only; if still near 1, retire it as late items was. Lane (1.2): same question.
3. Player page Builds and Analysis tabs still use the mixed average for item timing: move to the
   fraction, or drop the marks.
4. Lanes card: fraction instead of the average gap, if the Overview can afford the lookups.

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
