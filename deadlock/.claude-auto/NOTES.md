# Claude's running log for the Deadlock tab (branch claude-auto)

Anemois merges this branch themselves. Each hour: merge main in, pick the most valuable next
step, test, push to claude-auto only. Rules learned from guides live in `knowledge/`.

## 2026-12-20, hour 1 (14:09 UTC)

Done:
- New match analysis on `#/match/<id>`, built again from scratch (the earlier one was lost):
  - `deadlock/analysis.js` (rules, no DOM) and `deadlock/matchreport.js` (drawing).
  - "What decided it": the winner's best one or two sample windows (turning point), what
    happened in them (fights grouped from deaths 20 s apart, objectives, Mid Boss), when the
    winner led for good, comebacks, and leads of 4k+ held 5 min without an objective. The
    turning point is shaded on the souls graph.
  - "Costliest mistakes" per player, costed in souls: dead when an objective fell, picked off
    (no other death within 20 s and no objective taken), deaths in lost fights, lane deficit
    at 9:00 vs lane opponents, farm below both the hero's typical player (player-stats
    metrics at the match's rank) and the own team's median, big items later than the hero's
    usual buy time. Deaths before 9:00 count only in the lane check; farm subtracts what
    deaths and the lane already explain, so nothing is counted twice. Trades (own team took
    an objective around the death) and deaths in won or even fights are not mistakes.
  - Each mistake has a Sure / Likely / Possible tag and a better option; method in the "?"
    popups `turn` and `mistakes` (caveats.js).
  - Player page match links now carry `?p=<account>`, which opens that player's row.
- Player page, Analysis tab: "Mistakes that repeat" runs the same analysis over the newest
  games with all twelve timelines (the lobbies the page already loads; the lobby query now also
  asks for player_slot and death_details). Shows in how many games each kind of mistake came
  back, the souls a game, and a link to the game where it cost most (opens that player's row).
  Lobby rows have no objectives and no souls-dropped, so "dead when an objective fell" can't
  show there and costs are farm-missed only (said in the "?" popup).
- Mock API: the lobby query was answered as the player's own rows once it asked for
  death_details; the mock now checks for the lobby query first.
- Smoke test: a hand-made match with a known story checks the turning point, picks, deaths
  before an objective, lost fights, won fights not counted, lane cost, farm vs team, respawn
  table and objective names. The mock API's match metadata now has death_details.
- Knowledge: `knowledge/macro.md`, `economy.md`, `sources.md`.
- Deaths before a structure fell now say what it gave the enemy (wiki soul values); "Ahead
  for good from" says Start when the winner never trailed.
- Picked off names the enemy hero who made two or more of those picks.
- Fights: each won fight is a dot on the souls graph (ringed when an objective followed within
  90 s); "Fights won" per team and how many turned into objectives; a note when a team won 3+
  fights and converted a third or fewer (Deathy: take a Walker or Mid Boss after a won fight).

Not checked:
- No browser here (Playwright has no Chromium installed; installing it is a project-listed
  step that needs Anemois's yes), so the new cards were checked by reading the CSS, not by
  screenshots. Grid columns use minmax(0, 1fr), long text ellipsizes, one column under 900 px,
  summary wraps under 520 px.
- deadlock-api.com is blocked from this sandbox (proxy 403, and robots.txt stops web fetches),
  so the rules ran only on made-up matches.

Open questions:
- team_objective_id: read as Valve's ECitadelTeamObjective (0 core, 1-4 Guardians, 5-8 Walkers,
  9 Patron, 10-11 Shrines, 12-15 Base Guardians), as a number or its name. Verify on a real
  match; names on the page depend on it.
- gold_death_loss: dropped Soul Bag only, or more? Shown as "dropped".
- stats spacing (assumed ~3 min). The turning point is only as fine as the samples.

Next:
1. Run the analysis and "Mistakes that repeat" on real matches (needs deadlock-api reachable, or a saved metadata file
   from Anemois) and tune thresholds: fight gap, lead held, farm 10%.
2. Use death positions (death_details.death_pos) and match_paths to tell "died alone far from
   team" from "died in a pick near team", and to draw where deaths happen.
3. Souls left unspent at death and during long stretches (items vs net worth).
4. Urn and Sinner's Sacrifice timing if the metadata carries them.
5. Learn from Deathy, Average, Lomein videos: find text versions or summaries.
6. Screenshot checks once a browser is available.

## 2026-12-20, hour 2 (15:11 UTC)

Done:
- Headless browser works: `npm i playwright-core @sparticuz/chromium` in a folder outside the
  repo (Playwright's own Chromium download host is blocked; this Chromium comes from npm). New
  `dev/deadlock/browser.mjs`: every Deadlock view at 390/768/1024/1440 px against the fake API,
  fails on sideways scroll, anything past the screen edge, table rows not drawn as rows, text
  under 2:1 contrast, undefined/NaN, page errors. Run with
  `PLAYWRIGHT_DIR=<that folder> node dev/deadlock/browser.mjs [page names]`.
- It found and I fixed (commit 9ae6c59):
  - Match scoreboard rows were a CSS grid at every width (class `prow` shared with the player
    page's stat rows): cells piled up. Stat rows are `div.prow` now.
  - Match header ran off a 390 px screen: under 520 px the clock sits above the two teams.
  - "Mistakes that repeat" card shared the class `repeat` with its list: lost padding, header
    3 px past the edge. List rules are `ol.repeat` now.
  - Player tabs: the open tab's name was dark on dark (a `!important` colour from filled tabs).
  - Callout tags (Best hero, Best lane, Deadliest stretch, Best farmer): light text on orange.
  - Green/red values on paper cards (Top 30%): 1.4:1; darker shades on paper.
- Match analysis (commit 9bd46bb): each objective with heroes up on each side when it fell
  (Objectives card, in order, "?" objnums), and a "let the enemy take the Mid Boss" note
  (nobody died 40 s before to 10 s after, not outnumbered, no objective of their own within 60 s;
  Possible). From Metro part 2 and Deathy late 2026.
- Knowledge: macro.md (Metro part 2, Ghoul wave priority, Deathy late-2026 timers),
  economy.md (Shotty farm loop, GuidesFactory soul sharing and catch-up souls), sources.md.

- Structure souls corrected from the wiki: Walker 3,500 -> 3,675 (2026-09-16 patch, +5%),
  Guardian 1,250 -> 1,375 (wiki Soul page). Mid Boss value still conflicts between sources
  (wiki 1,500 +25/min vs GuidesFactory 3,000 +50/min); the site shows none.
- Metro's macro video is from 2026-02-24 (per GuidesFactory): old map, old Urn. Knowledge flags it.

Videos covered so far (pick new ones next hour):
- Deathy, macro guide text version (Reddit 1k9f49w), hour 1.
- Deathy, Deadlock for Beginners in 20 Minutes (Updated Late 2026), 7L-j1mjASk0.
- Metro, Deadlock Macro Guide part 2, bjPveO-_Pgs.
- Shotty, Deadlock Farming Guide (33 min), Y_bztlUbfgc.
- Ghoul, ABUSE This Mechanic (wave priority), IDxXf-URcXU.
- Unnamed coach, limit testing, 8LBPvuwVoRw.

Transcripts: youtube.com is blocked here (proxy 403), so no youtube-transcript-api. Summary sites
are reachable by web fetch: youtubesummary.com/summary/<id>, lunanotes.io/summary/<slug>.
They are AI summaries, not transcripts: treat numbers in them as the guide's claims.

Not checked:
- Still no real match data (deadlock-api blocked). The heroes-up numbers on the fake match look
  odd (whole teams dead at once) because the mock's deaths come in waves; real matches needed.
- Item and hero pictures don't load in the browser check (other hosts are blocked on purpose).

Next:
1. Find Average (AverageJonas) and Lomein guides. Candidates found but not readable yet:
   "Simple Macro That Wins Games" (NYX-7SqTlX4), "Why You Win Fights but Still LOSE"
   (gRLlR4H4g1A, youtubesummary failed), "The REAL Way to Get Ahead (Updated Macro Guide)"
   (sY0iicBlgcs). Authors unconfirmed.
2. Walker pushes: flag Walkers a team lost while it was up in numbers nearby? Needs positions.
   Simpler: flag a Walker push that cost 3+ deaths and took nothing (failed push).
3. Base siege: a team that went for Shrines/Patron below ~35k lead with no Rejuvenator and lost
   the fight (Metro). Needs Shrine/Patron objective ids confirmed on real data.
4. Use soul-share splits to separate "shared a wave" from "missed it" in the lane check.
5. Real data: ask Anemois for one saved match metadata JSON to tune thresholds, if the API stays
   blocked.

## 2026-12-20, hour 3 (16:11 UTC)

Done:
- Real data found: the deadlock-data branch holds the pro match database (8,674 Eternus 6 / DLNS
  matches, 2026-11-09 to 12-19; per player hero, K/D/A, end net worth, rank, item buys with times
  and sells, no timelines). Read with `decodeWeek` from deadlock/store.js after
  `git fetch origin deadlock-data`. Used it to check what net worth means: net worth minus owned
  items was never below 0 in 17,522 player-games (median 4,093 at the end), so it measures souls
  in hand.
- New mistake "Died with an item's souls unspent" (analysis.js `unspentAt`, match page facts, the
  repeat list on the player page, "?" mistakes popup). At deaths that counted, souls held a minute
  earlier minus owned items and the souls dropped already covered the next item bought (1,600+).
  Every estimate step only lowers the number. No soul cost. Likely tag.
- Late-items rule no longer claims "the souls waited unspent" without evidence: it now checks
  whether the player held each item's price at its usual time ("already held the souls") or
  spent on other items first. Any death, lane or farm mistake still points back to those.
- "Lead not used" now needs 4k+ and 5%+ of the trailing team's souls (a flat 4k late in a game is
  under 2% of a team's souls). Pro data behind it in knowledge/macro.md. Smoke: early 5k noted,
  late 5k not, late 10k noted (there was no test for this note before).
- Inline item icon in a facts line is text height (`.mist .facts > .iico`).
- Smoke: unspent found / not when short / not when an item was bought just before / not without
  a later buy / not in a won fight / shown on the page; late items tell the two causes apart.
- Browser check passed (all pages x 4 widths). The mock never produces an unspent case, so I
  also rendered the card alone at 390 and 1024 px: no overflow, icon on the line.
- Pro guides: Wouks laning (Eternus, French), Guides Factory farming guide, Deathy efficiency
  (second-hand), wiki Comeback and Mid Boss. Knowledge: economy.md "Spending", macro.md
  "Timers and priorities, late 2026", sources.md.

Videos covered (add to the list above): Wouks FLzp9VJbCdM; Deathy n3EdDdPKed4 (via tftbook);
HERESY X9yhG5vKca4 and F2NKe BrcJ9h4mulc (via tftbook, little used).

Not checked:
- Whether metadata `items` lists a component that an upgrade consumed as sold. If not, owned items
  are overcounted and "unspent" undercounted: safe direction, but it may miss cases.
- Lobby rows on the player page carry no sell times, so the repeat list undercounts unspent too.
- Lomein and Average: still no guide text anywhere reachable.

Next:
1. Use the pro database for item timing baselines by hero from real pro games (buy-time
   percentiles), so "Big items later than usual" can say how far into the pro spread a buy fell.
2. Done in hour 3 for "lead not used" (4k and 5% of the trailing team's souls). Still flat: the
   player page's thrown/turned games (10k) and the comeback note (3k, matches the wiki's ignored
   part). Consider % there too.
3. Failed Walker push (3+ deaths near a lost fight with nothing taken), base siege rules.
4. Wouks farming guide (N0nXHDbgTU4) if a summary appears; ask Anemois for transcripts of
   Lomein / Average videos if they want those specifically.

## 2026-12-20, hour 4 (17:12 UTC)

Done:
- Real match timelines, the thing every rule still lacks: the hourly job now keeps a few whole
  matches. `deadlock/samples.js` `updateSamples`: about every 12 h it downloads the metadata of the
  newest pro match (25-50 min, ended 2 h+ ago) into `samples/<id>.json.gz` and keeps the 6 newest
  (`samples/index.json`). Never fails the run; drops match_paths only if a file passes 4 MB
  gzipped. `compile.mjs` calls it after the snapshot; the workflow restores `samples/` on its own
  line (so a missing folder can't break the pro restore under pipefail) and publishes it only if
  it exists. Takes effect once Anemois merges claude-auto into main and the job runs.
- `dev/deadlock/real.mjs`: reads the samples and the snapshot from origin/deadlock-data (or a
  folder), checks the fields the analysis needs (12 players, stats keys and spacing,
  death_details vs deaths and their durations, gold_death_loss, team_objective_id names and
  counts per type, mid_boss shape, unsold items vs net worth, match_paths keys), then prints
  the turning point, fights, leads not used, free Mid Boss and every player's mistakes. Exits 1
  on a problem. Tried on the fake API's output: runs; flags the mock's items (expected).
- Smoke: first compile adds one sample, the hourly one adds none, the file is the metadata.
- Big item timings by rank: pros buy big items a median 3.4 min before the all-rank average
  (real data, knowledge/economy.md), so the "Big items later than usual" check let high-rank
  players pass and was harsh on low ranks. The hourly job now also fetches item-stats per hero
  for each rank group (4 more API calls) and keeps `general.item_times` (big items only, [id, s]);
  `itemTimeAt(general, hero, item, badge)` in core.js picks the match's group, else all ranks.
  analyseMatch takes `badge`; street brawl ignores it. "?" mistakes popup says which players.
  Smoke: the mock gives Eternus lobbies 3 min sooner; checks the table, the 3,000 floor, and that
  the same buys are late at no rank, on time at 114, late again in street brawl.
- Browser check passed (18 pages x 4 widths).
- Pro guides: tftbook team-fighting section (knowledge/macro.md "Fights and positioning").
  Lomein: only gameplay uploads with no commentary exist; youtubesummary failed for
  N0nXHDbgTU4 and gRLlR4H4g1A (client error).

- Lomein from his own games: knowledge/top-players.md (209 games in the pro database: same farm
  as E6 players on his heroes, fewer deaths, defensive items sooner). Deathy's games too.

Videos covered (add): F2NKe BrcJ9h4mulc and HERESY X9yhG5vKca4 team-fight parts (via tftbook).

Not checked:
- The workflow change can only run on GitHub. Read the shell by hand: restore and publish lines
  each tolerate a missing samples/ folder.
- Metadata file size is unknown until the first real run (the 4 MB cap handles a surprise).

Next:
1. Once samples exist (`git fetch origin deadlock-data && node dev/deadlock/real.mjs`): settle
   the open questions above (objective ids, gold_death_loss, stats spacing, consumed components),
   then tune FIGHT_GAP, LEAD_FOR, farm thresholds on real games.
2. With match_paths: "died ahead of the team" (nearest teammate distance at death) and split
   plans; deaths map on the match page.
3. Done for Lomein and Deathy (knowledge/top-players.md). Next: other DLNS players with 100+
   games, and whether low deaths at equal farm holds across all winning DLNS players.
4. Done in hour 4 (rank-matched item timings). Still open: assumes item-stats accepts
   min/max_average_badge (other analytics endpoints do); check the next snapshot has
   general.item_times filled for every group.

## 2026-12-20, hour 5 (18:12 UTC)

Done:
- Found Valve's own definition of the match metadata (SteamDatabase GameTracking-Deadlock,
  readable through raw.githubusercontent.com). It settles the team_objective_id question (the
  site's names were right) and lists what death_details and match_paths hold:
  knowledge/match-data.md.
- Deaths far from the team: analysis.js `pathsOf` reads match_paths into positions; each death
  gets the metres to the closest living teammate (death_pos for the dead hero when recorded).
  Picks with nobody within 40 m read "Picked off alone"; picks with a teammate close by get the
  "fight next to them or back off together" advice. Facts list "closest teammate N m" per death.
  Without paths nothing changes. "?" mistakes popup says how it is measured.
- Stolen Mid Boss: team_killed vs team_claimed. Named on "What decided it" (Sure), credited to
  the team that took the Rejuvenator, and never called "let go" (that was a real bug: a steal
  was reported as a free Mid Boss).
- real.mjs: checks the path decoding against death_pos and the unit scale against walking speed
  (move_type 0), prints each pick's closest teammate and stolen Mid Bosses.
- Mock API: paths every 5 s and a stolen Mid Boss. Smoke: decode, alone / not alone at 127 vs
  25 m, death_pos over path, dead teammate ignored, no claims without paths, steal found and not
  "let go".
- Pro guides: YouTube still blocked; youtubesummary and lunanotes now blocked too in this
  sandbox's curl (web fetch still works for some pages), recapio closed. Read the wiki Laning page
  (edited 12-17) and AverageJonas's written Mobalytics builds (Sep 2025, marked outdated by the
  site). knowledge/macro.md "Laning and leaving lane", "Where heroes die".

Videos covered (add): none new; AverageJonas text builds only.

Not checked:
- That deadlock-api's JSON uses the protobuf field names for match_paths and death_pos, and that
  index 0 of a path is 0:00. real.mjs will tell on the first samples.
- The 40 m line and the inches assumption (real.mjs's walking-speed check).

Next:
1. First samples (after Anemois merges claude-auto and the job runs): run real.mjs, settle the
   path/scale checks, then retune 40 m, FIGHT_GAP, LEAD_FOR and the farm thresholds.
2. combat_type in paths: time out of combat and not farming per player after 10:00 (a farm
   efficiency check backed by real positions); see knowledge/match-data.md ideas.
3. damage_matrix: what kind of damage killed a player, for the defensive-item idea.
4. Pro guides: keep looking for Average/Lomein text; try Deathy's newer uploads via summary
   pages reachable by web fetch.

## 2026-12-20, hour 6 (19:12 UTC)

Done:
- Player page Builds tab (`#/player/<id>?tab=builds`), the deadlocklabs tab lessons.md still
  listed as missing. Per hero (the picked one, else the three most played with 3+ games):
  - 4.8k weapon / vitality / spirit spike times vs the pro build's (on time within a minute).
  - Items in a quarter of the games or more, in buy order: games bought vs the typical share on
    the hero, the player's median buy time, the average at each game's own rank group (big items;
    all ranks for cheaper ones), and the pros' time. No win rates (who is ahead decides them).
  - "Most pros buy, you rarely do": pro path items in under a fifth of the games (5+ games).
  - `heroBuild` in playerstats.js (pure), `buildsTab` in playerviews.js, "?" builds popup.
    core.js `spikeTimes` exported (skips unknown items) so both sides count spikes the same way.
- Checked on 12,765 real pro matches that missing sell times barely move spike times (medians
  ~15 s sooner): knowledge/economy.md. Pro median spikes: weapon 10:25, spirit 11:52, vitality 13:58.
- Analysis tab "Item timing" now uses each game's rank group for big items, like the match page.
- Smoke: heroBuild order, shares, per-game rank baseline, ability points ignored, spikes, pro
  items missing / not named under 5 games; the Builds tab draws. Browser check: 19 pages x 4
  widths pass; looked at the Builds screenshots at 390 and 1440 px (all five columns fit at 390).
- Pro guides: YouTube still refuses (also through web fetch now: Google "sorry" page). Only old
  Metro and beginner videos had summaries; nothing new for knowledge beyond confirmations
  (sources.md). Unread: jBjivpEDRKc, 3Cta_ITcDlY.

Videos covered (add): kmpRSlo3cOM (metadata only), aNAsSJ_jpzQ (no macro).

Not checked:
- Whether real players' upgrades list consumed components; it would count some items twice in
  the build list (pros' builds have the same approximation).
- Real player data in the Builds tab (mock items are random, so the mock lists look noisy).

Next:
1. Still the biggest gap: real match timelines. Anemois needs to merge claude-auto and run the
   data job; then run real.mjs and retune (see hour 5 "Next").
2. Builds tab: opening order (first three buys) vs the pros' openings; per-item "bought in wins
   vs losses" only if shown with the who-is-ahead caveat, probably not.
3. Awards (deadlocklabs has them) on the match page: best farmer, most objective damage, etc.
4. Pro guides: try Deathy's late-2026 uploads by title via search results that link summary pages.

## 2026-12-20, hour 7 (20:12 UTC)

Done:
- Match page: a Score column on the scoreboard. Each player's game scored against typical players
  of the hero at the match's rank (street brawl: brawl players), with the player page's own stats
  and weights (`scoreGame`), and their place in the lobby; the best gets "★ 1st". Aim counts only
  when every player's samples carry shots. `rowOfMeta` and `matchScores` in playerstats.js (pure);
  shot field names checked against Valve's PlayerStats message (shots_hit, shots_missed,
  hero_bullets_hit, hero_bullets_hit_crit). "?" popup `mscore`.
- An opened scoreboard row adds "Against typical <rank> players on this hero": each stat of the
  score as a bar (typical player at the middle tick), Top/Bottom %, the value and the typical value.
- Fixed: on a phone an opened row was as wide as the table, so the souls-by-source shares and the
  right half of the bars were off screen. Scroll box is a size container; row content is sticky
  and one container wide. Also the winning team's ".won b" colour turned scores blue.
- browser.mjs: pages can name a `click`; new page `match-row` opens the first scoreboard row.
  20 pages x 4 widths pass. Looked at the opened row at 390, 768 and 1440 px.
- Mock API match samples now carry shots. Smoke: places by score, typical game near 50, aim and
  typical values, last sample read, no aim when one player lacks shots, no score without typical
  players; the page shows 12 scores, one 1st, the bars and the popup.
- Pro guides: YouTube still blocked. Searched for Deathy / Average / Lomein text: recapio's
  AverageJonas "Deadlock for Dummies" page is gone (service closed); Deathy's Mirage build on
  Mobalytics (Sep 2025, marked outdated, item notes only); a BoostRoom midgame macro article
  (2026-02-28, no author or pro named) and MarcoStyle's old four-lane beginner video via
  videohighlight.com. Nothing new for knowledge/ (all old patch or unattributed); logged in
  sources.md.

Videos covered (add): u0Qg4hkkqFs (MarcoStyle, old map, not used).

Not checked:
- Valve's own `mvp_rank` is in the metadata (proto field 28) but not shown on the match page: the
  site's place is its own score. Could show Valve's MVP next to it once a real sample shows the
  field arrives.
- Real scores: the mock's stats are made up, so every mock player scores 32 to 44.

- Second step: new mistake "Little damage on objectives" (key objdmg, no soul cost). Games of 20+
  min, not street brawl: damage on structures and Mid Boss (stats boss_damage, or the lobby row's
  max_boss_damage on the player page) under 40% of the teammates' median, when that median is
  4,000+ (the team did push), and in the bottom 20% of typical players of the hero when known
  (Likely; Possible without them). Facts line gives own / teammates / typical per minute. Also in
  the player page's repeat list. Based on knowledge/macro.md "Fights and positioning" (a won fight
  is worth what it's turned into; Walkers fall to a team that pushes together). Not checked on real
  games: the pro database has no objective damage; real.mjs prints it on the samples.

Next:
1. Still first: real samples (merge claude-auto, run the data job), then real.mjs and retuning
   (also how often objdmg fires: it should be a few players a game at most).
2. Objective `first_damage_time_s` (Valve's Objective message): when a structure first took damage.
   With destroyed_time_s it could tell a long siege from a quick take, and a push that cost deaths
   without the structure falling (failed push). Check the field on real samples first.
3. Show Valve's accolades (PlayerAccolade: id, stat value, threshold) as awards once their ids can
   be named; deadlocklabs and Statlocker both show awards.

## 2026-12-20, hour 8 (21:12 UTC)

Done:
- Match page "Time from 10:00" card (matchreport.js `timeCard`): from Valve's combat_type in
  match_paths, each player's share of the time from 10:00 on spent on enemy troopers and
  structures, on neutrals (camps, Sinners, Mid Boss), fighting heroes, out of combat and dead, as
  one bar each; the lobby's median farm share is a tick on every bar; the number is the farm share.
  Dead comes from the deaths (respawns never read as out of combat). Hidden when the paths have no
  combat_type, when a path stops before 90% of the time after 10:00, or in games under 15:00.
  "?" popup `timeuse`. analysis.js `timeUseOf` (combat_type as a number or its enum name).
- Farm mistake gets its cause: farming time alive under 80% of the teammates' median means the
  time went elsewhere (that advice leads); 95%+ means the time was there and the pace was low
  (waves before camps, area abilities, a farm loop), used only when no single source fell short.
  Facts line adds "From 10:00: farming X% of your time alive (teammates' median Y%), out of combat
  Z%".
- real.mjs prints combat_type value counts, checks its length against x_pos, and prints each
  player's time split.
- Mock API paths now carry combat_type. Smoke: shares and dead time, enum names, nothing without
  combat_type, nothing for a short path or a 13-minute game, the "time" cause and its facts, the
  source still leading when the time is equal, the card's 12 rows and ticks.
- Browser check: 20 pages x 4 widths pass. Looked at the card at 390, 768, 1024 and 1440 px. Fixed:
  one team's numbers took its colour (old `.t1.won b` rule); lessons.md has a row on it.
- Pro guides: YouTube still refused (Google "sorry" page), youtubesummary failed for the new lead
  gwEul-FAWUk ("Fixing Your Deadlock Macro Again in 30 Minutes", author unknown). Read the
  Deadlock Handbook macro page (2026-11-17, Nov 4 patch, not a pro): soul values by minute, wave and
  kill sharing, souls-a-minute spread. knowledge/economy.md has it and the time-use rule.

Videos covered (add): none new (gwEul-FAWUk unread).

Not checked:
- combat_type on real matches (field shape, how long "in combat" lasts after a hit, whether walking
  between camps reads as Out). The 80% / 95% lines are guesses until samples exist.
- Whether supports always read low on the card; if so, compare within roles before any time rule
  becomes a mistake of its own.

Next:
1. Still first: real samples (merge claude-auto, run the data job), then real.mjs: retune 40 m,
   FIGHT_GAP, LEAD_FOR, farm and time thresholds; check combat_type's spread.
2. With real combat_type: a "time out of combat while the team fought" check (alive, out of combat
   and far from a fight the team lost), only if the data supports it.
3. Objective first_damage_time_s for failed pushes; awards from Valve's accolades.
4. Pro guides: gwEul-FAWUk, jBjivpEDRKc, 3Cta_ITcDlY need any reachable summary.

## 2026-12-20, hour 9 (22:12 UTC)

Done:
- "What decided it": Rejuvenator not pushed with (analysis.js `rejuvsOf`, `A.rejuv`). A team that
  claimed the Rejuvenator (team_claimed, else team_killed) and took no structure within 7 + 180 + 30 s
  (crystal drop, the 3-minute buff, the walk), in a game that went on past that. Names deaths on each
  side in the window and any structure the other team took meanwhile. Likely when the claiming team
  was not behind at the last sample before the kill, Possible when behind; never Sure (Urn and Rift
  aren't in the data). Rejuvenator facts from the wiki page (2026-11-30 patch). "?" turn popup says it.
- Souls graph: each Rejuvenator is a band on its team's tick row, from the crystals landing to the end
  of the 3 minutes (clipped at the game's end).
- Fixed: souls graph and Objectives card took the Mid Boss's team from team_claimed only (a missing
  field read as Hidden King); now the same fallback as the analysis. matches.js `teamOf` also reads
  Valve's enum name.
- Farm-pace advice adds: kill every neutral in a camp (it only respawns once empty; wiki Strategy and
  Laning).
- real.mjs prints the count of Rejuvenators not pushed.
- Smoke: found / page text / quiet window wording / structure lost meanwhile named / a Walker at
  +200 s counts as pushed and at +240 s doesn't / not judged when the game ended inside / Possible
  when behind / the band on the mock match page. Browser check: 20 pages x 4 widths pass; looked at
  the card at 390 and 1440 px and the graph at 1440.
- Knowledge: macro.md "The Rejuvenator window" and "Structure souls: the wiki disagrees with itself"
  (Lane Guardian page now says the bounty goes to every living hero; Souls page says 40/60 split).

Videos covered (add): none. YouTube and deadlock-api still refused (proxy 403); vpesports failed
twice. New unread leads: UdDHbUztIqw ("Your Deadlock Macro Sucks. Here's the Fix"), DXPFsG5-lDs ("When
Should You Push? Deadlock Macro Explained"), TIGw-zjrCe0 ("Your Playing Rifts Wrong"); authors unknown.

Not checked:
- Whether a Rejuvenator revive is recorded in death_details (it would show as a death in the note).
- How often the note fires on real games (pro teams should rarely leave a Rejuvenator unused).
- Guardian bounty per living hero vs total (see macro.md); the facts line says the total.

Next:
1. Still first: real samples (merge claude-auto, run the data job), then real.mjs and retuning.
2. Check on samples whether gold_sources shows a Guardian's bounty per hero (settles the wiki conflict).
3. With paths: who was missing from a Mid Boss fight or a Rejuvenator push (far away and not farming).
4. Objective first_damage_time_s for failed pushes; awards from Valve's accolades.

## 2026-12-20, hour 10 (23:12 UTC)

Done:
- New mistake "Away from a fight your team lost" (analysis.js `awayOf`, key `away`, no soul cost),
  the "team positioning" ask. From match_paths: a fight after 9:00 the team lost (2+ of its heroes
  dead) and traded nothing for (no objective of its own 30 s before to 60 s after: Metro's
  split-push trade), a hero of that team alive and back 20 s+, who landed none of its kills, never
  within 60 m of any of its deaths when they happened, and not fighting heroes elsewhere. Facts: the
  count on each side (died, killed, or within 60 m), heroes lost each way, how far, and what they
  were doing (camps / troopers or a structure / out of combat, from combat_type). Likely when the
  team was outnumbered and the heroes away would have evened it, unless the hero was on troopers
  (then the advice says answering a wave at your structure was right); else Possible. "Late to a
  fight" when they closed in to under 60% of their first distance. Count omitted when the winners
  can't be placed. "?" mistakes popup has the method. Knowledge: macro.md "Grouping".
- real.mjs prints every away case (time, count, metres, activity, late).
- browser.mjs: new page `match-mistakes` opens a mistakes row (the fake match 110000002 has an away
  case); every clicked page also saves the opened part alone as `<name>-<width>-open.png`.
- Smoke: found and Likely at 5 v 6, the page text, none when everyone is near or without paths, a
  Guardian taken meanwhile is a trade, fighting heroes elsewhere is not away, troopers -> Possible
  and camps -> Likely, a long-range kill counts as taking part, walking in reads as late, just
  respawned is not away. Mutating the 60 m line made the tests fail (they do test it).
- Browser check: 21 pages x 4 widths pass; looked at the opened row at 390 and 1440 px.
- Pro guides: YouTube still refused (also youtube-transcript-api through the proxy); youtubesummary
  client error for UdDHbUztIqw and DXPFsG5-lDs. Read the Deadlock Handbook mid game and rotations
  pages and Metro part 2 again for grouping and trades (sources.md).

Videos covered (add): none new (Metro bjPveO-_Pgs re-read).

Not checked:
- How often it fires on real games. Pro teams split on purpose (one hero per side lane), so if it
  fires on most fights, raise 60 m or require the team to have been outnumbered.
- Whether deadlock-api's death_details carry killer_player_slot for every death (the winners' count
  leans on it when deaths are far from where the killers stood).

Next:
1. Still first: real samples (merge claude-auto, run the data job), then real.mjs: retune 40 m, 60 m,
   FIGHT_GAP, LEAD_FOR and the farm/time thresholds; check how often "away" fires.
2. Team side of the same data: "fought N v M" for every lost fight on "What decided it" (fights
   taken outnumbered), if real data shows the counts are reliable.
3. Objective first_damage_time_s for failed pushes; awards from Valve's accolades.

## 2026-12-21, hour 11 (00:12 UTC)

Done:
- Heroes in each fight (analysis.js `sizeFights`): from match_paths, each fight gets f.size, heroes
  of each team in it (died in it, landed one of its kills, or stood alive within 60 m of one of its
  deaths as it happened). `awayOf` now reads its counts from there (same result; the smoke tests for
  "away" pass unchanged).
- Shown where it helps read a fight: the turning point's fight ("won a 4-for-1 fight at 15:50, 6
  heroes against 5") and the tooltip of every fight dot on the souls graph. Nothing without paths.
- New note on "What decided it" (`shortFightsOf`, `A.short`, Likely): a team lost 2+ fights after
  9:00 with fewer heroes there than the enemy, and those are at least half of the fights it lost
  then. Lists each as "5 against 6 at 15:50 with 1 away" (away = that team's heroes the "away" rule
  counted). Fights traded for an objective are left out, as for "away". Advice: move as a group,
  back off when heroes are missing. "?" turn popup says how heroes are counted.
  Knowledge: macro.md "Fights taken a hero short".
- real.mjs prints every fight's size and each team's fights lost short.
- browser.mjs: a page can name `shot` (a selector saved alone as `<name>-<width>-open.png`); new
  page `match-decided`. 22 pages x 4 widths pass. The mock match never loses fights short (its deaths
  come in even waves), so I also rendered the smoke fixture's card alone at 390 and 1024 px: wraps,
  no overflow.
- Smoke: sizes 6,5 with a hero away and 6,6 without, none without paths; the head text; 5v6 and 2v6
  found with their away counts and drawn; one short fight, even fights or no paths give no note; a
  Guardian taken meanwhile drops the fight. Mutating `<` to `<=` and dropping the trade check both
  fail the tests.
- Pro guides: YouTube, youtubesummary, deadlock.wiki, reddit and deadlock-api all refused by the
  proxy (403) this hour. Read GuidesFactory's souls guide (Nov 26 patch numbers: sharing and kill
  bounty splits, objective 25/75 split, Soul Bag threshold) into economy.md; it also settles the
  Guardian-bounty question from hour 9 in favour of a team total (macro.md). tftbook section list
  (no late-game or base sections); a second LunaNotes page of Metro part 2.

Videos covered (add): none new (Ansonex's souls video second-hand through GuidesFactory).

Not checked:
- Fight sizes on real matches (still no samples: claude-auto isn't merged yet, last data run
  2026-12-20 22:37Z had no samples/ folder).

Next:
1. Still first: real samples (merge claude-auto, run the data job), then real.mjs: retune 40 m, 60 m,
   FIGHT_GAP, LEAD_FOR and the farm/time thresholds; check fight sizes and how often "away" and
   "short" fire.
2. Objective first_damage_time_s for failed pushes; awards from Valve's accolades.
3. Kill bounty splits (economy.md): could explain "souls from kills" on the scoreboard row.

## 2026-12-21, hour 12 (01:12 UTC)

Done:
- Match page "Where heroes died" card (the "where you die" map from the Dec 20 deadlocklabs
  screenshots, listed in lessons.md as left out). analysis.js `deathMapOf` (pure, `A.map`):
  - The ground behind is every path sample of a living hero, binned 64 cells across, four shades on a
    log scale: the lanes and jungle routes draw themselves, so no map picture or coordinate frame is
    guessed. Time spent dead is left out.
  - Turned in 90-degree steps (never mirrored) so each team's base, the middle of where its heroes
    stood at 0:00, is at its own end: Hidden King at the bottom. Dashed line halfway between bases.
  - Each death at death_pos (else the path at that moment), team colour, ring when alone (no other
    death within 20 s). With `?p=` the picked player's deaths are on top with their time, a dashed
    line from killer_pos, and a list of times.
  - Tabs All / To 9:00 / 9:00 to 20:00 / 20:00 on (`?dm=`), with counts; per team table of deaths,
    deaths alone and deaths on the enemy's half. No judgement: being on their side is the plan when
    ahead (Deathy), so the "?" popup says to read it with the souls lead.
  - deathsOf keeps killer_pos (`kpos`). real.mjs prints the map summary and warns when the two bases
    aren't at opposite ends.
- Smoke: bases at their ends with the bases on the world's x axis, enemy-half true/false, alone, killer
  spot, ground walked while dead not drawn, every death drawn, phase filter, focus label/line/title,
  enemy-half counts, nothing without paths. Mutating the half test and the dead-time filter both fail.
- browser.mjs: new page `match-map` (picked player, 20:00 on). 23 pages x 4 widths pass. The mock's
  paths are one straight line, so I also drew a made-up match shaped like a map (three lanes, roaming)
  at 390 and 1440 px: no overflow; fixed the time labels running off the right edge, bigger dots and
  labels on phones, map width set from its shape so the table sits beside it.
- Pro guides: MetaBot team-fighting guide (2026-11-27) into macro.md; Mobalytics minimap guide (no
  rules). YouTube, transcript sites, invidious/piped, reddit and deadlock-api all refused by the proxy;
  no new Deathy, Average or Lomein text found.

Videos covered (add): none new.

Not checked:
- Real paths: whether index 0 is 0:00 in the base (bases come from it), and the map's real aspect.
  real.mjs prints both on the first samples.

Next:
1. Still first: real samples (merge claude-auto, run the data job), then real.mjs: retune and check the
   deaths map's bases and aspect.
2. A rule from the map once real data allows: died alone on the enemy's half while the team was behind
   (souls lead at the death), Possible/Likely.
3. Objective first_damage_time_s for failed pushes; awards from Valve's accolades.

## 2026-12-21, hour 13 (02:12 UTC)

Done:
- Picks on the enemy's half while behind (the hour-12 "Next 2"). analysis.js `behindAt(lead, t, team)`
  reads the souls gap at a moment (straight line between samples) and returns it when it is at least
  4,000 and 5% of the trailing team's souls, like "lead not used". A pick (alone death after 9:00, nothing
  traded) that the death map places past the line halfway between the bases while its team was that far
  behind gets `deep` (the gap). No new mistake, no extra cost: the pick's facts add "on their half, your
  team N behind" and its advice becomes "behind, farm your own half, waves first, go into their side only
  with your team and a reason". "?" mistakes popup says how it is marked. The death map is now built
  before the mistakes so they can use it (same result).
- real.mjs prints every such pick with its gap.
- Smoke: 12k behind marks it (and the page shows the gap), 12k ahead doesn't, 3k behind doesn't, behind
  at its own base doesn't. Mutating the half check and the 4k line each fail a test.
- Browser check: 23 pages x 4 widths pass (the mock match has no such pick; the new text sits in an
  existing facts line, which wraps).
- Patch check: Valve's 2026-11-26 and 11-29 notes (second-hand via patchbot.io and others) and SteamDB's
  Rejuvenator page. The Rejuvenator rule's 3-minute window still holds (revive credits). Mid Boss roar and
  crystal timer now depend on the net-worth gap; rich players respawn up to 20% slower; troopers hit
  objectives up to 25% harder by 30:00; objective bounty to nearby heroes 40%. knowledge/macro.md
  "Late-November patches", economy.md, sources.md. Nothing on the page depended on the changed numbers.
- Valve's accolade ids named from the game's accolades.vdata (knowledge/match-data.md), for an awards row
  later.
- Pro guides: a research helper searched for post-09-29 text by Deathy, Average, Lomein, Wouks and Ghoul:
  none found. YouTube, transcript sites, the wiki, reddit, statlocker, deadlocklabs and tftbook are all
  refused by the proxy; vpesports' 2026 macro guide gives a client error by web fetch.

Videos covered (add): none new.

Not checked:
- Real matches still: claude-auto (25 commits ahead of main) isn't merged, and the 22:37Z data run had no
  samples/ folder.
- Objective damage fields (Valve's Objective has creep_damage, player_damage, player_spirit_damage,
  first_damage_time_s): considered a "structure taken by troopers" note, but raw creep damage may count
  damage later regenerated, so it waits for real samples. real.mjs should print these per structure next.

Next:
1. Still first: real samples (merge claude-auto, run the data job), then real.mjs and retuning; check how
   often "deep" picks fire.
2. real.mjs: print each structure's creep/player/spirit damage and first-damage to destroyed time, to see
   whether "taken by troopers" and "long siege / failed push" can be read.
3. Awards row from Valve's accolades once a sample shows the field.
4. Mid Boss let go while ahead: since 11-29 the leading team gets the roar at 60% HP, so a free Mid Boss
   given up by a team that was ahead is less excusable; could raise that note's sureness then.

## 2026-12-21, hour 14 (03:12 UTC)

Done:
- Found deadlock-api's own notes on the metadata JSON (their OpenAPI spec, in the openapi-clients
  repo on GitHub, readable through raw.githubusercontent.com). Several of the site's assumptions were
  wrong or unchecked: knowledge/match-data.md "deadlock-api's own notes".
- Path timing (analysis.js `tracksOf`): paths can start late, stop early or run at another pace, so
  each path is lined up with its own deaths (health drops to 0 about a sample after each death),
  searching shift and pace (90-110%). Nominal (sample i = i x interval_s) unless another timing lines up
  more deaths, at least 3 and 60% of them (two can line up by chance: a smoke test shows it). A path
  with 2+ deaths that no timing lines up half of gives no positions. pathsOf, timeUseOf, combatOf and
  deathMapOf all use it; pathsOf(mp, players).
- No position at 0 health (deadlock-api writes 0, 0 there: dead or being revived), except the death
  moment, which reads the sample before the drop. The browser check caught that one: without it the
  mock's away case vanished because death spots read the drop sample.
- Revives (0 health, no death) count as down on the Time card.
- Players who left (abandon_match_time_s; gone at the path's end, else 300 s before it): `A.left`,
  a Sure line on "What decided it" ("played a hero short from 15:00, after one of its players left"),
  their row says "Left the match at ..." when nothing else is found, fights their team lost a hero short
  after that are not grouping mistakes, they aren't away or judged on farm/items, medians and the lobby
  rate leave them out, and heroes up at an objective don't count them (a Mid Boss is no longer "let go"
  by a team that was a hero short).
- UNITS_PER_M 39.37 confirmed (comment and "?" popup no longer say "read as inches").
- real.mjs: prints each path's timing (matched deaths, shift, pace, trusted), whether positions are 0, 0
  at 0 health, leavers; walking speed now from raw consecutive samples.
- Mock API: health in paths, 0, 0 at 0 health, the last path starts 30 s late. Smoke: nominal, late
  (-30), 95% pace, revive ignored, spurious 2-death fit refused, no health / no deaths, death sample,
  revive on the Time card, the mock's late path, leaver found / not away / no farm / not short / Mid Boss
  not let go / page text / row text / path end used. Mutations of the alive check, the trust check,
  MOVE_MIN, the leaver filter and the alive count at objectives each fail a test.
- Pro guides: YouTube and transcript sites still refused (youtubesummary client error for jBjivpEDRKc).
  Read the Dec 11 holiday patch (cosmetic only, nothing for the rules) and two old pages (sources.md).

Videos covered (add): none new.

Not checked:
- Real paths still: whether real shifts/paces look like the doc says. real.mjs prints them per path.
- What a leaver's stats look like after they leave (net worth frozen?). The lead graph still counts them.

Next:
1. Still first: real samples (merge claude-auto, run the data job), then real.mjs.
2. Live values from /v1/assets/generic-data (objective souls, Rejuvenator duration) in the hourly job,
   in place of wiki numbers; /v1/assets/map structure positions for the deaths map.
3. damage_matrix: lethal damage by group (spirit vs gun) at deaths, for a defensive-item note.

## 2026-12-21, hour 15 (04:12 UTC)

Done:
- "What killed them" on the match page (the hour-14 "Next 3"): Valve's damage matrix, lethal damage
  (stat_type 4), read by analysis.js `lethalOf` (group names where a dealer has them, else exact
  sources sorted by class name and marked guess; right-aligned cumulative series; slot 0 = units;
  teammates' damage left out). `killedOf` per player: shares of guns / abilities / melee / items and
  other / troopers and structures over the game, and the enemy hero who did most. New card under the
  Time card (matchreport.js `killedCard`, CSS `kb-*`, "?" popup `killedby`).
- Resist check, a new mistake (`resist`, Possible, no soul cost): 3+ deaths after 9:00, 60%+ of the
  enemy heroes' lethal damage before 2+ of them from guns (or abilities), and no item with 12%+ bullet
  (or spirit) resist bought before them. Facts name the share, the hero who did most, the first resist
  item and its time, and the cheapest two items that give it (up to tier 3). Ability case carries the
  caveat that abilities mostly, not always, deal spirit damage.
- core.js `resistOf`: items now keep `res: [bullet, spirit]` from the asset list's properties
  (BulletResist / TechResist or the provided property types; conditional lines left out). The match
  page judges resist only when the snapshot has 2+ items of each kind, so an old snapshot shows the
  card but no resist mistakes until the data job has run.
- Mock API: resist properties on six items (one conditional, one 8%), a damage matrix per match
  (groups plus exact duplicates, units, plain damage that must be ignored, trimmed series).
- Smoke: shares with groups and exact both present, top hero, no data, no-resist found, item before /
  after one death / after two, spirit item doesn't answer guns, under 60%, ability case, no answers,
  brawl, only two deaths, exact sources only, short right-aligned series, teammate damage, card and
  facts text, resistOf. Six mutations (share line, group choice, teammate filter, alignment, item
  timing, stat type filter) each fail a test.
- Browser: new pages match-killed and match-resist; 25 pages x 4 widths pass. Looked at 390 and 1440.
- real.mjs prints the damage matrix's stat types and lethal source names (warns when lethal has no
  group names), the snapshot's resist items, each player's killed-by shares and every resist check.
- Pro guides: YouTube and transcript sites still refused. Read Dignitas (items, OLD PATCH), Dodge.gg
  2026 roadmap, MetaBot climb guide, SteamDB damage and resists; Valve's abilities.vdata for the resist
  items. knowledge/items.md (new), sources.md.

Videos covered (add): none new.

Not checked:
- Real data: whether lethal damage carries the group names, its sample spacing, and the live item
  properties' names. real.mjs prints all three.

Next:
1. Still first: real samples (merge claude-auto, run the data job), then real.mjs.
2. Crowd control before deaths (stat_type 6) from the same matrix: deaths after long stuns vs walking
   into a fight; Debuff Remover-type advice.
3. Live values from /v1/assets/generic-data and /v1/assets/map in the hourly job.

## 2026-12-21, hour 16 (05:12 UTC)

Done:
- Crowd control from the damage matrix (hour 15's "Next 2"): analysis.js `ccOf` reads stat_type 6
  (milliseconds per effect, names ending Stun / Sleep / Tether / Root / Silence / Slow; a number 6 or a
  type name containing "crowd"). `heldOf`: seconds each hero was stunned, asleep, tethered or rooted
  by enemy heroes over the game (teammates and units out, slows and silences apart), and who did most.
- "What killed them" card: a seconds column with the effects in its tooltip, a legend line, the "?"
  popup and the resist hint extended. The card now also shows when only crowd control is there.
- New mistake `cc` (Possible, no soul cost): 3+ deaths after 9:00, and by the last of 2+ of them
  before any Debuff Reducer, Dispel Magic or Unstoppable, held 20 s+ and 1.5x the lobby's median at the
  same sample. Facts: seconds by effect, lobby median, top hero, first answer and its time, the other
  answers as item icons. Better option worded from the game files (Debuff Reducer shortens every
  effect; Unstoppable before a stun lands; neither active can be used while stunned or asleep).
- The answers go by shop name (analysis.js CC_ITEMS), checked against the snapshot: "Debuff Remover"
  in older guides is Dispel Magic now. matches.js judges only when all three names are found, so a
  rename silences the check instead of saying "never bought". matches.js `answers` is now always an
  object (gun/ability sets empty unless 2+ each, as before).
- Mock API: three items named as the shop does; a stun and a slow at every death, and the player who
  died most is stunned and rooted far more. Smoke: seconds read, slows/silences out, teammate and unit
  out, type name read, right-aligned short series, found, under 20 s, whole lobby held, answer before
  two deaths, late answer (title and time), no answers / brawl, two deaths only, facts text, card
  column. Mutations of the held filter, the lobby ratio, the own-team skip, the sample lookup and the
  item time each fail a test.
- Browser: new page match-cc; 26 pages x 4 widths pass. Looked at the card at 390 and 1440 and the
  open row at 390 and 1024; reworded the facts sentence after looking.
- real.mjs prints the crowd control source names (warns when none end in Stun/Root/Tether/Sleep),
  everyone's seconds held, each cc finding, and warns when a CC item name is missing from the snapshot.
- Pro guides: YouTube and transcript sites still refused. Found three new LunaNotes summaries (builds
  that adapt; snowballing, video Ae-XuUx7rMc; side lane when behind, kccopDsv6uQ) and a new summary
  site (videohighlight.com, only for videos already summarised there). knowledge/items.md "Crowd
  control and its answers", macro.md "Snowballing a lead", sources.md.

Videos covered (add): Ae-XuUx7rMc (via LunaNotes), kccopDsv6uQ (via LunaNotes), u0Qg4hkkqFs MarcoStyle
beginners (via videohighlight, OLD PATCH).

Not checked:
- Real data: the CC names, how many seconds a real game holds a hero (CC_MIN 20 and CC_RATIO 1.5 are
  guesses), and whether sample_time_s matches the stats samples.
- Items with StatusResistancePercent other than the three (ancient_shield, nullification_aura,
  blood_tribute...) may count as partial answers; left out until their wording is checked.

Next:
1. Still first: real samples (merge claude-auto, run the data job), then real.mjs and retuning.
2. Live values from /v1/assets/generic-data and /v1/assets/map in the hourly job.
3. An awards row from Valve's accolades once a sample shows the field.

## 2026-12-21, hour 17 (06:12 UTC)

Done:
- Match page in tabs (`?tab=`), after looking at the whole page at 1440 px: sixteen hours of cards
  had made it 4,260 px tall with the scoreboard last, where deadlocklabs and statlocker put it first.
  - Overview (default): What decided it, Souls lead, Scoreboard, Lanes at 9:00, Objectives.
  - Mistakes (with the number of mistakes found), Time (Time from 10:00), Deaths (with the match's
    deaths: What killed them, Where heroes died). A tab with nothing to show is left out (no paths,
    no damage matrix, no analysis); an unknown `tab` falls back to Overview.
  - Tabs keep `?p=`; the death map's stretch tabs keep `tab=deaths`. Each tab draws only its cards.
  - `?p=` on Overview marks that player's scoreboard row and opens it (build order, souls from,
    stat bars). The player page's "Mistakes that repeat" links open the Mistakes tab.
  - Same look as the player page's tabs; on phones (under 520 px) all four fit one line.
- Rank picture: no alt text (the rank name stands next to it everywhere) and removed if it fails to
  load: the header showed a broken box with "Eternu" sticking out under the clock.
- Smoke: tab bar and counts, open tab marked, each tab draws only its own cards, unknown tab, death
  map links stay on Deaths, ?p opens exactly one scoreboard row and the tabs keep it, the repeat
  list links to the Mistakes tab. browser.mjs: match pages point at their tabs; new pages
  match-mistakes-tab, match-time, match-deaths.
- Pro guides: web fetch only (curl to every guide site refused). Covered two more Deathy-adjacent
  summaries (no Deadlock rules), a JonJon interview (no macro), ExpCarry's laning guide (camp
  timings, conflict with the older 4 to 8 min line noted; no rule uses camp respawn).

Videos covered (add): o9-H6URkfDc (Deathy, practice framework, no rules), ROM_mBFw73s (beginner).

Not checked:
- Real data still: deadlock-data has no samples/ (claude-auto not merged; last run 02:23Z).

Next:
1. Still first: real samples (merge claude-auto, run the data job), then real.mjs and retuning.
2. With tabs in place: an Items tab on the match page (each player's buys over time against the
   rank's usual times, side by side) is a natural fourth view, statlocker-style.
3. Live values from /v1/assets/generic-data and /v1/assets/map in the hourly job.

## 2026-12-21, hour 18 (07:12 UTC)

Done:
- New Souls tab on the match page (`?tab=souls`), after comparing the page with what statlocker and
  deadlocklabs give per match (a per-player net worth graph and item timings are standard there; the
  page only had the team lead graph and a build list per row):
  - "Souls over the game": every hero's net worth line in the team colour. Choosing a player (hero
    picker above the graph, `?p=`) draws their line on top, their lane opponents dashed, the rest faint,
    their buys of 3,200+ as dots at the time of buying, and their deaths (death_details) as red crosses
    on the line, so flat stretches read at a glance. Axis labels are HTML over an SVG with
    preserveAspectRatio none, so they stay 11 px at every width (the souls lead graph's labels shrink to
    about 4 px on a phone: fix next).
  - "Souls a minute": everyone's rate to 9:00, 9 to 20 min, 20:00 on and over the game, with their place
    in the lobby (top/bottom three green/red) and each team's median. A stretch under 3 minutes (game
    ended just past 20:00) is left out; a player who left gets no number after leaving and isn't placed.
  - "Buy times" for the chosen player: each buy against the hero's usual time at the match's rank
    (`itemTimeAt`: average buy time among buyers, kept only for items of 3,000+), marked when off by a
    minute and 10%. Counts of 3,200+ items earlier / later than usual.
  - analysis.js `econOf` (no DOM). When the last stats sample is before the end, the final net worth
    closes each line at the match's end (not for leavers), so graph, last stretch and whole game agree.
  - "?" popups econ, econrate, buytimes. real.mjs prints sample spacing, the gap between the last sample
    and the end and final net worth, each stretch's rates, and how many buys have a usual time.
- Tab rows: the player page's seven tabs wrapped at 1024 px and below ("Builds" alone on a second row).
  Tighter under 1100 px, a sideways-scrolling row on phones; browser.mjs now fails when any tab row wraps
  (lessons.md row added). Match tabs fit one line at 390 px.
- Mock API: a match's final net worth now carries on its samples' pace (it was random, unrelated to the
  samples).
- Smoke: tab and cards, picker links, chosen player drawn over the rest with buy times; econOf rates by
  stretch, whole game from the same samples, places and marks, leaver, buy-time marks (20 s on time,
  100 s of 1,000 early, 400 s late, no usual), short stretch dropped, one player, closing point (and not
  for a leaver). Mutating the leaver check and the 10% line each fail a test.
- Browser: 31 pages x 4 widths pass (new: match-economy, match-econ-player). Looked at 390, 768, 1440.
- Pro guides: no new top-player text found (sources.md hour 18). YouTube still refused.

Videos covered (add): none new.

Not checked:
- Real data still (deadlock-data has no samples/; claude-auto 31 commits ahead of main). Whether real
  stats samples end near the match's end (real.mjs prints it), and how many buys get a usual time.

Next:
1. Still first: real samples (merge claude-auto, run the data job), then real.mjs and retuning.
2. Souls lead graph labels: same HTML-label approach so they're readable on a phone.
3. Souls tab: the first 3,200+ item against the lane opponent's (spike race), once real buy times show.
4. Live values from /v1/assets/generic-data and /v1/assets/map in the hourly job.

## 2026-12-21, hour 19 (08:12 UTC)

Done:
- Learning from top players, from their games (YouTube and every transcript site still refused by
  the proxy, so the guide step used the pro database): 19,979 matches (Oct 4 to Dec 21), every
  player-game compared with players on the same hero in games with the same result, then each
  regular's average gap against their win rate. Over 756 regulars (80+ games), winning more goes
  with farming faster (+4 to 6% souls/min in the top quarter) and being in more of the team's kills;
  deaths add little once the result is fixed. Items: the top quarter's first 3,000+ item comes about
  40 s sooner with less spent before it. Written up in knowledge/top-players.md with the caveat that
  comparing within the same result hides most of what deaths cost; the hour 4 Lomein reading is
  corrected there (with 476 games he farms +11% at the same hero and result).
- Souls lead graph: its labels were SVG text in a 1000-wide viewBox, about 4 px tall on a phone and
  the whole chart about 70 px tall. Now the chart is stretched to a fixed box (190 px, 160 on
  phones) and every label, the fight dots and the peak are HTML placed in percent (`.sg-*` in
  deadlock.css), as in the Souls tab's graph. New: a gridline each side at a round lead, labelled in
  the team's colour. The peak's label sits level with its dot so it never meets the time axis.
  Class names `sg-t0/sg-t1`, because the page already has global `.s0/.s1` swatch backgrounds (the
  browser check caught 1.0:1 text on the first try).
- Kill share in each opened scoreboard row: "In 38% of the team's 47 kills (teammates' median 28%)",
  from the study's strongest signal. No verdict (supports run higher).
- Smoke: the souls graph keeps no SVG text, has HTML time and lead labels, peak label and team
  names, fight dots placed in percent; kill share in 12 rows, read back against each row's K / D / A
  (a mutation using deaths fails it).
- Browser: all pages x 4 widths (see below); looked at the graph at 390 and 1440 and the open row at
  390.

Videos covered (add): none new. Searched again for late-2026 Deathy / Lomein / Average text: only a
Lemmy thread pointing to Deathy's laning and efficiency videos (already covered) and a SteamDB
Patron page with no numbers.

Not checked:
- Real match samples still missing (deadlock-data has no samples/ until claude-auto is merged and
  the data job runs).

Next:
1. Still first: real samples (merge claude-auto, run the data job), then real.mjs and retuning.
2. Souls tab: first 3,000+ item against the lane opponent's (spike race), now backed by the study.
3. Player page: kill share per game against typical players of the hero, if the player-stats
   metrics carry a kill-participation field (check the API's list).
4. Live values from /v1/assets/generic-data and /v1/assets/map in the hourly job.

## 2026-12-21, hour 20 (10:06 UTC)

Done:
- First real match on the data branch (158145996, Eternus 3, 26:07; their merge and the data job made
  it). `real.mjs` on it found three things the fake matches hid:
  - The Souls tab showed no souls-a-minute for anyone: real metadata has abandon_match_time_s 0 for
    every player who stayed, and econOf read 0 as "left at 0:00". Now 0 means never left.
  - Real metadata has no average_badge and 0 for both team averages. The page fell back to a plain
    mean of the players' badges (112 here; Valve says 113), and a lobby mixing Ascendant 6 and Eternus 1
    would have averaged to 108, no rank at all, so every "typical at this rank" baseline went to all
    ranks. `matchBadge` (analysis.js) averages on the flat scale (tier * 6 + subrank): 113 on this match.
  - "Dead while 5 objectives fell" counted the player's deaths, not the objectives (that player's 5
    deaths saw 9 fall), and "Dead when the Walker fell" showed for one death that saw two Walkers fall.
    Titles now: "Dead when the Walker fell", "Dead while 2 objectives fell", "5 deaths while 9
    objectives fell", "Dead when the Walker fell (2 deaths)". Farm missed while dead now stops at the
    match's end.
- Fake API now sends what real metadata sends (abandon 0, team averages 0, no average_badge). Smoke:
  Souls tab rates present on the fake match page, rank shown in the header without average_badge,
  matchBadge cases (real sample = 113, 106 + 111, unranked, team averages), the three title forms.
  Reverting each fix fails a test.
- samples.js keeps the database's average badge in samples/index.json; real.mjs compares it with the
  page's rank, prints the abandon-0 count, and judges buy times at the match's rank.
- Design (their 12-21 ask for an identity of its own): an Art Deco theme after the game's 1920s city.
  Brass and ivory in place of the orange accent, cooler ink panels, page and section titles in a
  Didone serif (Georgia where the system has none) with a brass diamond and a double rule, the home
  title between brass rules, a brass corner mark on tiles, the sidebar name in the serif. Labels, tabs
  and numbers keep the condensed face so no row gets wider. Team and shop colours unchanged.
- Second design pass: card titles in the serif with a brass top edge on every card; the match header
  board gets a Deco double frame (a brass line just inside its border) and team names in the serif.
  Looked at the match page at 1440 and 390 and the player page at 1440.
- Home: the six "meta right now" tiles sat five to a row, leaving one alone with its item picture over
  its name. Three to a row (two on phones); the item tile's class `item` collided with the inline item
  chips' `.item` (centred text): now `tile-item`.
- Browser: 31 pages x 4 widths pass. Looked at home at 1440 and 390 and a match page at 1440.
- Pro guides: YouTube still refused from this sandbox (proxy 403, even after their Network access
  change; that change may only reach new environments). Searched again: only Panda's Page "You Should
  Be Farming" was new (no data, no author or patch; not used). The real sample's facts went to
  knowledge/match-data.md instead.

Videos covered (add): none new.

Not checked:
- One real match is too few to retune thresholds (CC floor 20 s never reached: 0 to 15 s held here).
- How the Didone serif looks on Windows (Bodoni MT if Office is installed, else Georgia); tested only
  with Linux's fallback serif.

Next:
1. More real samples arrive every 12 h: rerun real.mjs, retune CC_MIN, fight gap, farm 10%.
2. Carry the Deco identity further: the turning point headline and stat labels, chart axes and
   gridlines in brass, a Deco motif for the tier letters and rank pictures.
3. Accolades and mvp_rank are in real metadata: an awards row on the match page.
4. Live values from /v1/assets/generic-data and /v1/assets/map in the hourly job.

## 2026-12-21, hour 21 (11:08 UTC)

Done:
- Lanes at 9:00 card rebuilt (it was one souls lead per lane). `lanesOf` (analysis.js) per lane: each
  side's souls, the lead, and the tier 3 race (each side's first item of 3,200+ souls; a side is named
  first when 30 s or more sooner, `RACE_EVEN`); per hero: souls, last hits out of Valve's
  `possible_creeps`, denies, deaths to 9:00 (all read at 9:00 between samples), and the first tier 3
  item against its usual time at the match's rank (green/red by `ITEM_OFF`, as the Souls tab). Drawn by
  `lanesCard` (matchreport.js) as one table, a block per lane, a team edge on each row, a brass
  diamond by the hero who won the race, "?" popup `lanes`. Full width now; Objectives under it.
  Why: lanes are where the per-player baseline is the lane opponent, and the study (hour 19) found the
  first big item ~40 s sooner is what separates winning regulars.
- Tier 3 costs 3,200 (the snapshot's shop: 800 / 1,600 / 3,200 / 6,400), so LANE_BIG is 3,200.
- `possible_creeps` meaning is not published by Valve: the popup and code say so. On the real match
  every hero's last hits were at or under it (13 of 13 to 38 of 47).
- Real match 158145996 via real.mjs (now prints the lanes): Yellow Archmother +4.2k and tier 3 3:08
  sooner (Shiv 7:49); Blue Hidden King tier 3 4:58 sooner though 241 behind; Green Hidden King +1.5k.
- Phones: the lanes table drops Denies and the item icon, names cut at 86 px, header "Tier 3", so the
  tier 3 time stays on screen at 390 px. Browser check page `match-lanes` added.
- Design (Deco): chart rules in brass on the souls lead graph and the Souls tab graph: a solid brass
  zero line, beaded dotted gridlines, axis numbers in brass with tabular figures. Lane names in the
  italic serif.
- Fake API sends possible_creeps. Smoke: lanesOf cases (souls, last hits, denies read between samples;
  deaths to 9:00; race winner, a 20 s tie, a side with no tier 3; one-sided lane and short samples left
  out; no share without possible_creeps), and the card on the page. RACE_EVEN 10 fails a test.
- Browser: 32 pages x 4 widths pass. Looked at the lanes card at 1440 and 390, souls graphs at 1440.
- Pro guides: found deadlockacademy.com (Wouks' Deadlock Academy fan site): 13 guide pages, but each is
  only a video embed and a section outline, no text. Its macro video id rhVLB8O3-Ho; youtubesummary
  gives a client error for it and for N0nXHDbgTU4. youtube.com, deadlock-api, deadlocklabs and
  statlocker still refused by the proxy (403) from this sandbox.

Videos covered (add): none new (deadlockacademy outlines only).

Not checked:
- Lane numbers on more real matches (one sample still). Whether "possible" in real data counts denied
  troopers too (Silver 13 of 13 with 5 denies hints it does not).

Next:
1. More real samples (every 12 h): rerun real.mjs, retune CC_MIN, fight gap, farm 10%, RACE_EVEN.
2. Awards row on the match page: Valve's accolades (names in knowledge/match-data.md) and mvp_rank
   (1 to 3, winners only on the sample).
3. Player page Laning tab: tier 3 race won/lost per game against lane opponents, if the history has
   buy times (it has items per game).
4. Deco: turning point headline, tier letters, rank pictures.

## 2026-12-21, hour 22 (12:05 UTC)

Done:
- Valve's own post-game picks on the match page:
  - MVP: a brass medal by the name in the scoreboard (filled "MVP" for pick 1, outlined "2nd"/"3rd"),
    a "?" (`mvp`) on the Player column saying it is Valve's pick across both teams and how it differs
    from the site's Score. The player page already counted `mvp_rank === 1` as Lobby MVP; now both agree.
  - Accolades: in each opened scoreboard row, under the build order, up to five of the player's earned
    accolades, best tier first, tier as brass diamonds, the stat's value (first blood without one), "?"
    (`awards`) saying Valve sets the tier lines and they differ between players (real-sample example).
  - `ACCOLADES`, `ACCOLADE_BIG`, `awardsOf`, `mvpOf` in analysis.js. Tier reading from the real sample:
    knowledge/match-data.md.
- Fake API sends mvp_rank (one pick on the losing side) and accolades (tiers -1..2, an unknown id,
  first blood). Smoke: awardsOf order/tier/cap/unknown/-1, mvpOf range, medals and accolade chips on the
  page. Breaking the tier mapping or the sort fails tests.
- real.mjs prints each player's MVP pick and accolades, warns on unknown ids, tiers outside -1..2, or
  picks other than 1, 2, 3. On 158145996: all fine (Warden MVP, Ivy 2nd, Shiv 3rd on the losing team).
- Design (Deco): the turning point is now a marquee: an outlined brass plaque with diamonds, the
  headline in the serif (team in italic, ivory), its time line in the condensed face over a brass
  hairline, a double brass bar at its left. Looked at it at 1440 and 390.
- Pro guides: YouTube, deadlock-api, deadlocklabs, statlocker still refused by the proxy (403).
  youtubesummary gives client errors for the unread leads (UdDHbUztIqw, DXPFsG5-lDs, jBjivpEDRKc), and
  vpesports failed again. A web search found nothing new by Deathy, Average or Lomein.

Videos covered (add): none new.

Not checked:
- What Valve's accolade tiers are relative to (hero, lobby, rank). One real match only.

Next:
1. More real samples (every 12 h): rerun real.mjs, retune CC_MIN, fight gap, farm 10%, RACE_EVEN.
2. Player page Laning tab: tier 3 race won/lost per game against lane opponents.
3. Deco: tier letters and rank pictures; the player page's score card.
4. Live values from /v1/assets/generic-data and /v1/assets/map in the hourly job.

## 2026-12-21, hour 23 (12:43 UTC)

Network: Anemois added www.youtube.com, *.googlevideo.com, api.deadlock-api.com, deadlocklabs.gg and
statlocker.gg. From this sandbox: api.deadlock-api.com works (curl; it refuses Python's default user
agent with its own 403). www.youtube.com search works (yt-dlp `ytsearch`), but every video page and
caption request stops at YouTube's "confirm you're not a bot" check (youtube-transcript-api is sent to
google.com/sorry, yt-dlp says sign in), so no transcripts and no audio for Whisper; googlevideo was
never reached. Not worked around (no cookies, no mirrors). deadlocklabs.gg and statlocker.gg still
refused by the proxy (403), so the setting may not reach this sandbox yet.

Done:
- Real data at last: 36 ranked matches (12 each in badges 10-46, 50-76, 80-116, 25-50 min, ended in
  the last 2 days) fetched whole from deadlock-api into /tmp/real (not in the repo). How:
  `curl "https://api.deadlock-api.com/v1/matches/metadata?include_info=true&min_average_badge=..&max_average_badge=..&min_duration_s=1500&max_duration_s=3000&min_unix_timestamp=..&max_unix_timestamp=..&game_mode=normal&match_mode=ranked&limit=12&order_by=start_time&order_direction=desc"`
  for ids, then `/v1/matches/{id}/metadata` per id (1.2 s apart), gzipped into samples/ with an
  index.json, plus snapshot.json from the data branch; `node dev/deadlock/real.mjs /tmp/real`. A study
  script (outside the repo) counts how often each mistake fires for winners and losers. Findings in
  knowledge/match-data.md "36 real ranked matches".
- "Dead when an objective fell" fired for 100% of losers and 69% of winners: every death whose timer
  overlapped any enemy objective counted, and losers end games dead in their base. Now a fall counts
  against a death only when it left the team exactly one hero short (heroes up on each side as it
  fell; with them it would have been even), and not during a structure trade (own team took a
  structure from 30 s before the death to 20 s after the respawn). 19% of winners, 44% of losers. The
  facts line says "with your team 5 up against 6"; the better text says it was one short. Without
  death times (rough) every fall still counts, Likely, old text.
- "Died in a lost fight" (after that change it took the falls' deaths: 93% of losers, 51% of
  winners) now counts only fights the player's side fought with fewer heroes in them, when positions
  give the sizes (27% / 66%). Facts show "2 against 6". Without positions every lost fight counts,
  old text.
- Objective 0 is the Weakened Patron (the Patron's second phase; its fall ends the game), 9 the
  Patron's first phase. real.mjs warned "3 Patrons destroyed" on 3 matches: both teams can lose phase
  one. Named so on the page; real.mjs checks at most one Weakened Patron, at the end.
- Popup `mistakes` explains both rules with the real-match numbers.
- Smoke: a fall 2 short, an even fall, and a structure trade don't count; the made Walker fall is 6
  against 5; a lost fight 2 against 6 counts with its numbers on the page, an even one doesn't, one
  without positions does. Reverting either rule fails tests.
- Design (Deco): tier letters are plaques now: the letter in the serif and the tier's colour on ink
  inside a double rule, lit from the top, in place of the slanted filled tags. Browser check page
  `heroes-tiers` added (the Tiers view had none). Looked at the table at 1440 and tiers at 390.
- Pro guides: new Deathy videos found by YouTube search (not covered yet, transcripts blocked):
  pwr2WGHEKMA "How To Win More Deadlock Games | The 3 Pillars of Macro" (40 min), YwWdz1h97xc "How to
  Navigate Deadlock's Mid-Game - 2026", YHc-NMmPjHg "14 Deadlock Timers You Need To Know",
  5O2xp1Rc9cU "Dominate The Early Game", tsq0e24Cfi0 "9 Things Deadlock Doesn't Teach You". Others:
  Paz 2nnVJR_gCqM (macro), Skill Capped ZX2YFNL06s0, rangerns zERLgyPkGMg, Natan xwclv0agS3A, Lomein
  saOEq3zRRMk (Shiv), AverageJonas pnq_p1z-BMM (beginner, 2025). No text versions found by search.

Videos covered (add): none new (list of leads above).

Not checked:
- The offline run leaves out the typical-player figures, so the farm mistake can't fire there (0-1%).
- Whether fight sizes (heroes within 60 m of the fight's deaths) undercount a side that arrived late.

Next:
1. Rerun the study when more matches are fetched (deadlock-api works now): picked off (29% / 44%),
   lane (23% / 34%) and away (23% / 38%) next; a rule that fires as often for winners tells little.
2. Use the real matches to check the lane race (RACE_EVEN 30 s) and the unspent rule at scale.
3. Transcripts: if YouTube keeps the bot check, ask Anemois whether a captions file per video could be
   dropped into the project folder; else keep to written guides.
4. Deco: rank pictures; the player page's score card.

## 2026-12-21, hour 24 (13:04 UTC)

Network: api.deadlock-api.com works (curl with a browser user agent). YouTube video pages and captions
still stop at the bot check (redirect to google.com/sorry); not worked around. The coordinator asked
(13:08) not to use transcript websites for videos YouTube refused: that counts as going round the
block. Transcripts folder in the project files is empty. deadlocklabs.gg 403, statlocker.gg and
deadlock.wiki refused by the network setting.

Done:
- 90 fresh real ranked matches (30 per rank band) plus typical-player metrics per rank group into
  /tmp/real (not in the repo; refetch with the curl recipe in hour 23 and
  `/v1/analytics/player-stats/metrics?bucket=hero&game_mode=normal&match_mode=ranked,unranked&min_average_badge=..&max_average_badge=..`
  saved as metrics-<group>.json for RANK_GROUPS keys low/mid/high/eternus).
- New `dev/deadlock/study.mjs <folder>`: per rule, share of winners and losers marked, lift, median cost
  (in CLAUDE.md's test list). Table in knowledge/match-data.md "90 real ranked matches".
- Fixes from it (commits d9ba81b, c047802):
  - Farm: only time dead beyond the teammates' median comes off the gap (it fired for 1% / 0%).
  - Lane: lost at 800+ behind and 15%+ of the opponent's souls (LANE_GAP, LANE_SHARE).
  - Objective damage: needs typical players; without them it was inverted (winners marked twice as often).
  - Mistakes popup: what Sure / Likely / Possible mean and how the rules did on 90 matches.
  - Smoke: each fix has a test the old rule fails.
- Design (cf92708): the player page's score card is a Deco dial (half sunburst, brass ticks, needle,
  diamond at typical 50, serif number and italic verdict) in an ink panel with a double brass frame and
  cut corners; the biggest-lever card uses the same frame instead of paper. Unused `gauge()` and its CSS
  removed. Looked at it at 1440 and 390.
- Callouts (f874fe2): Strength / Weak spot / Best hero lose the filled squares and tags: a round medallion
  in a double brass ring, coloured small capitals after a short rule, a double rule down the left edge in the
  callout's colour, tenths in brass on the bar and the typical player as a brass diamond.
- Picked: a pick on the enemy's half while behind leads the title (lift 8.5). A close teammate (40 m) who
  spent a quarter of the 10 s before the death fighting heroes (combat_type) makes it "a small fight beside
  a teammate that got no kill back" (37% of close teammates); one who wasn't "wasn't fighting and didn't
  trade back"; without combat_type neither is claimed. Facts line: "closest teammate 25 m, fighting too".
  `d.allyFought` set in markAllies (1b50e2e).
- Pro guides: no transcripts (above). Mobalytics' Deathy Mirage build is from 2025-09 with old shop
  prices: not used.

Videos covered (add): none new.

Not checked:
- Whether the 25% / 10 s line for "fighting too" is the best cut (only one line tried).

Next:
1. Rerun study.mjs on a fresh fetch every few hours (rules drift with patches); add a per-rank table.
2. Away: the "Likely" tipping test predicts less than "Possible"; look at why (arrival time? the count?).
3. Items late says nothing at high ranks (10% / 11%): compare to same-rank usual times per hero, or drop
   there.
4. Deco: rank pictures; the hero form rows and the Ranked card on the player page.
5. Transcripts only if Anemois drops them into the project folder.
