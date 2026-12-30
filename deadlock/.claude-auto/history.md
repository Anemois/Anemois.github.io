# Deadlock tab: history

The full record behind `deadlock/lessons.md`: the owner's requests in their own
words, what was compared and left out, and every past mistake with its cause.
Moved here word for word on Dec 22, 2026. Search it when a rule in lessons.md
needs its reason. Add new requests and full write-ups here, and put the one-line
rule in lessons.md.

## What was asked, in their words (newest last)

1. "create a deadlock match database analysis/compiler, kinda like what
   https://deadlocklabs.gg/ does ... make a PRO section above it, where it filters out
   data for eternus 6/DLNS players, the meta/builds/characters analysis."
2. "pull the data everyhour" / "add another topbar called deadlock and make style fit my
   website and do github actions from there"
3. "you will NEVER commit on your own, and will always go through me" (also in the
   repo's CLAUDE.md).
4. "make a player viewer, so you can search a player and display detailed and sorted
   stats of them (like in deadlocklabs there are lane stats/performance/etc..)",
   "list out possible data fallacies that might occur for items" (Metal Skin is bought
   by a team that is already losing), "i dont want the builds to show what percent are
   early/mid/late ... rather show the builds and have explanations for the build timings
   (when is spike? with ability?)".
5. "include everything https://deadlocklabs.gg/ has, and i like their way of UI/UX ...
   decide what information is worth showing", the "Before you trust an item's win rate"
   section "is entirely redundant ... it should be a small popup", "matches cant be
   clicked into to see finer statistics".
6. "there are still useless comments that should be built in with UI/UX designs, not
   spelt out ... no need to say any 'ohh click here to see what...' remove all of those,
   if it is not intuitive enough then its built wrong", "some ui elements go off
   screen", "the data still doesn't auto pull, only manual pulls".
7. (Dec 20, with 9 deadlocklabs player-page screenshots) "pulls match data from way way
   before", "pull the item images from deadlock wiki", "the stats you show still do not
   contain everything from deadlocklabs.gg and not as clean as it, i dont want you to
   copy one by one, but you still gotta have the functionality, we can make it BETTER ...
   a score, a trend for your performance, what stats you square up against average
   players of your hero, you can see individual stats per hero, for each hero it shows
   your KDA, and it also compiles your soul income and many more... All made with clear
   and nice looking UI/UX", "recurringly go back to this prompt and pictures and question
   if what you made was correct".
8. (Dec 20) "switch the icons to the ones on this page? https://deadlock.wiki/Items".
9. (Dec 20) "no need for ranked ranked+standerd. Just make a dropdown of ranked,
   standard, streetbrawl, and all".
10. (Dec 20) "now the data is just in a humongus json file right? can you make it so that you
   will store it in an efficient way (database?) with some efficient algorithm for store and
   keep?"
11. (Dec 20) "for every hour, try to think as much as you can, research deadlock, check other
   deadlock stat sites (such as deadlocklabs.gg or statlocker) and continuously improve my
   deadlock tab ... Learn macro, team positioning and economics, farm efficiency. Then create a
   model that for each match, the website can analyze crucial macro decisions and errors for
   people to improve on ... I want the results to be premium, correct, helpful, no mistakes."
12. (Dec 20) "make it so that you may only commit to your own branch, which you can tell me the
   changes when i ask and ill to the merge" (branch `claude-auto`; main stays theirs).
13. (Dec 21) "i do think that the style is a bit "too much" like deadlock labs, i like how it looks,
   but its bordering on copy, I want you to take the style and stuff as insperation, and go crazy, i
   give you full creative freedom, i will only touch up on broken things". Since hour 20: an Art Deco
   look of its own (brass, ivory, serif titles with a double rule and diamond). Since Dec 22 (18:46 Taipei): the
   noir look (black, smoke greys, silver, one stamp red, typewriter titles, blind-slat light, film grain).
14. (Dec 22) "change the websites style and color scheme and feel entirely new as the next major update, kinda
   like Noir theme, cool detectivey feel", "a strategy board tab, where you can move charactes around a map",
   on the match page "a timeline when clicked will show each players position and map state, and you can also
   do the strategy board things there on the spot", "i dont want AI summeries of the build, rather i want you to
   grab the build id and builds from pro or eternus players that have high win rate". Plan in NOTES.md (top).
   Strategy board built Dec 22 (19:46 Taipei run): see "Strategy board" below.
15. (Dec 23, 00:37 Taipei) "can you make the main screen like a jooted down detective board with lines leading
   and pinned the different tabs, so the whole thing is you moving around in a 2d space to see info". Built as the
   case wall (`casewall.js`, home.js): every tab a sheet pinned to a dark board, red string from the case file to
   each and between related ones; drag, wheel or pinch to move and zoom, + / − / whole-wall buttons, arrows and
   + / - / 0 on the keyboard, tabbing to a link brings its sheet into view. Under 760 px the same sheets stack in
   one column on a red thread, so a phone scrolls as usual.
16. (Dec 27) the detective's office in 3D; their words are in `PLAN.md`.
17. (Dec 28, 23:20 Taipei) "ok, i want you to redesign it in godot and go for efficiency as a TOP PRIORITY
   escpecially database design, i want data pulling to be very efficient its really slow now."
18. (Dec 29, 15:28 Taipei) "to be honest your desgins look kinda bad. can you redesign completely now with resources from godot?
    esccpecially the heroes part, the herpoes over their face is bad, it should just be the heroes at that point"; 15:32: "so redesign and for every
    job, make it consider visual design principles, clarity for information and smoothness and efficiency". The cause: no run had ever seen a
    hero's real picture (the host was refused), so faces were drawn to stand in for them, and the drawn figures were designed round those.


## The deadlocklabs player page, from the Dec 20 screenshots

What each screen shows, so the player page can be checked against it:

- Filters on every tab: mode (all, ranked, unranked), range (last 20, last 50, all),
  result (all, wins, losses), hero. Count of games scored.
- Overview card ("Labs score" 64/100, Strong): a 0 to 100 score against the average
  player of your heroes, a marker on a red to green bar, "last 10 games +13 compared to
  before". Avg place in lobby (4.0 of 12), lobby MVP count, results against expectation.
  Three callouts: Strength (best percentile stat), Weak spot (worst), Best hero.
- Ranked: current rank, record, rank movement, streak, a rank-over-games chart.
- Performance: a bar per game (green win, red loss) of that game's score, with a rolling
  average line, best game marked, dates under it. Patch by patch: score per patch.
- Player profile: per stat (damage/min, kills+assists, deaths, souls/min, last hits,
  objective damage/min, healing/min, accuracy, headshots) a bar against the typical
  player, "Top 37%", your value, a dot for your wins and one for your losses.
- Place in the lobby: how often you rank 1st to 12th of the 12 players, top 3 / bottom 3.
- When it works: score in short, normal and long games; score in wins and losses against
  a typical player with the same result.
- Hero form: per hero score, games, W-L, best and worst stat tags, last N game scores,
  avg place.
- Heroes tab: per hero K/D/A, KDA, souls/min, damage, win rate, ranked games; opening a
  hero shows "hero vs your average" (win rate, KDA, souls/min, deaths, damage, accuracy,
  headshots, last hits) and the last 10 games. Hero pool shares, core pool, variety,
  strong picks.
- Laning: lane score, lanes won/even/lost, avg lead at 9:00, lane to win rate, strength
  and weak spot, best lane, each lane (yellow, blue, green) with games, win rate, lead.
- Analysis: your biggest lever (deaths in wins vs losses), deaths per game vs typical,
  died alone, thrown/turned games (lost with a 10k lead / won from 10k down), souls lost
  to death, nightmare hero (killed you most), item timing vs typical, where you die.
- Economy: souls per game and per minute, farm/min and lost/min vs typical, souls by
  source (lane troopers, jungle, secured orbs, kills, objectives, crates, denies, other),
  souls lost to deaths.

## Mistakes so far, and what fixed them

| What went wrong | Why | Fix / rule now |
| --- | --- | --- |
| First version was a plain list of tables. | Built the data first and the reading experience last. | Design each view from the question a player asks, then fetch for it. |
| A big "Before you trust an item's win rate" section. | Explained caveats in prose. | Item tags, each opening a small popup (`caveats.js` `HELP`). |
| Builds showed early/mid/late percentages. | Copied a stat that misleads. | Builds show order and timing with short notes on spikes. |
| Matches could not be opened. | Feed rows were not links. | `#/match/<id>` scoreboard, souls graph, lanes, objectives. |
| Ledes and "click a hero to..." lines on every page. | Treated text as a fix for unclear layout. | Removed all; smoke test fails on "click/hover/tap" in page text. |
| Scoreboard widened the whole page on narrow screens. | Grid column `1fr` has a min-content minimum. | `minmax(0, 1fr)`; wide tables scroll inside `.dl-scroll`. |
| Hourly data stopped. | GitHub never ran the cron (only manual runs in 9 h), even after re-registering. | Outside timer calls the dispatch API (`dev/deadlock/dispatch.mjs` or a web cron). |
| Player page was thin next to deadlocklabs. | Showed totals without a baseline. | Score and percentiles against typical players of the same hero (`/v1/analytics/player-stats/metrics`). |
| Pro data kept only one week. | Database pruned to 7 days. | Keeps 90 days (backfilled a slice per run, stored gzipped); pro page has range tabs. |
| Item icons were plain glyphs. | Used the API's small icons. | Wiki card art, looked up by the hourly job, with the API icon as fallback. |
| Some wiki icons were the wrong picture. | Guessed `<Item>.png`; a few items share that name with a stat page, and the Items page uses `<Item> (item).png`. | Take the file names from the Items page's own image list (`itemsPageFiles`). |
| The pro database was one file, rewritten and re-uploaded whole every run (about 9 MB zipped at 90 days). | One JSON object per match, and the publish step started a fresh repo each time. | `store.js`: one columnar file per week (about half the zipped size), only changed weeks rewritten, old weeks dropped as whole files; publish builds the commit in the checkout so unchanged files aren't uploaded again. The page's snapshot was left as is: it reaches the browser gzipped (about 230 KB). |
| Mode tabs said All / Ranked / Unranked and left out street brawl. | Mirrored the API's match_mode, not the modes players pick. | One dropdown: All, Ranked, Standard, Street Brawl (`modeOf` in player.js); brawl games are scored against brawl players, all ranks. |
| Scoreboard rows piled up into a grid; the match header and a card ran off a phone screen; the open player tab and some tags were unreadable. | Two components shared a class (`prow`, `repeat`), and colours set with `!important` won over local ones. Nothing looked at the pages in a browser. | `node dev/deadlock/browser.mjs` opens every view at 390 to 1440 px and fails on sideways scroll, broken table rows and text under 2:1 contrast. Run it after any CSS change; give new components their own class names. |
| The Analysis tab's "Item timing" judged everyone against all-rank buy times. | It predates the rank-group item times. | Big items are judged against the game's own rank group, as the match analysis and the Builds tab do. |
| The player page's tab row wrapped onto a second line at 1024 px and below ("Builds" alone on a row), and the match page's would have with a fifth tab. | Tabs sized for 1440 px; nothing checked that a row of tabs stays one row. | Tighter tabs under 1100 px, a sideways-scrolling row on phones; `browser.mjs` fails when a tab row wraps. |
| An opened scoreboard row on a phone was as wide as the table, so the "souls from" shares and the right half of the stat bars sat off screen. | The row's content took the table's width inside the scroll box. | The scoreboard's scroll box is a size container and the opened row's content is sticky at its left edge, one container wide. The browser check now opens a row (`match-row`). |
| A Mid Boss one team killed and the other stole would have been called "let go without a fight". | The analysis credited the team that claimed the Rejuvenator and never looked at who killed it. | Valve's format has `team_killed` and `team_claimed`: a steal is named on the match page and never counted as let go. Check new rules against the real field list in `.claude-auto/knowledge/match-data.md`. |
| The souls graph and the Objectives card read the Mid Boss's team from `team_claimed` alone, while the analysis falls back to `team_killed`. | Each file had its own small helper. | `claimer()` in matches.js uses the same fallback as analysis.js; `teamOf` there also reads Valve's enum name. |
| The analysis read every path as starting at 0:00 and took 0, 0 positions at 0 health as real spots. | The JSON's shape was guessed from Valve's message definitions; deadlock-api's own notes say paths can start late or drift, and dead samples are 0, 0. | `tracksOf` lines each path up with its deaths and refuses a path it can't line up; no position at 0 health. Read the API's notes (`knowledge/match-data.md`) before trusting a field. |
| A player who left counted as on the map: their team's lost fights read as grouping mistakes and they were judged on farm. | Leavers weren't handled. | `goneAt` (path end, else abandon time minus 300 s): noted on "What decided it", left out of medians and away/farm/item checks, fights lost short after they left not counted. |
| Numbers in a new card took the winning team's colour on one side only. | The old rule `.t1.won b` / `.t0.won b` colours every `b` inside a won team block. | Inside `.team` blocks give numbers a rule with three classes (`.tu-teams .team .tu-farm`), and look at both teams in the screenshots. |
| The match page grew to nine cards and about 4,300 px at desktop width, with the scoreboard last. | Each hour added a card under the others and nobody looked at the whole page. | Tabs (`?tab=`): Overview (what decided it, souls lead, scoreboard, lanes, objectives), Mistakes, Time, Deaths. A new match card goes into the tab it belongs to, never onto Overview by default; look at the whole page before handing over. |
| The player page's Heroes tab drew every hero as a 92 px strip, with the portrait and the "vs your average" numbers piled on each other. | Its cards used `hcard`, the class of the 92 px portrait cards on the Heroes page, so both sets of rules applied. `browser.mjs` opened the tab but only looked for things sticking out, not squeezed in. | The tab's cards are `phcard`; `browser.mjs` now fails when a card in a stacked column is under 40% of the column's width. Search the CSS for a class name before using it. |
| The souls lead graph's labels were about 4 px tall on a phone and the chart about 70 px tall. | SVG text inside a 1000-wide viewBox shrinks with the chart; it was only checked at desktop width. | Stretched charts keep their text, dots and markers in HTML placed in percent over the SVG (`sg-*`, `ec-*`); look at every chart at 390 px. New classes never reuse short global names such as `.s0/.s1` (those carry swatch backgrounds). |
| The Souls tab showed no rates on the first real match, the match rank came out wrong, and "Dead while 5 objectives fell" counted deaths. | The fake API sent what we expected (no abandon field, a rank average), not what deadlock-api sends (abandon 0 for everyone, no average_badge, team averages 0). | Run `dev/deadlock/real.mjs` on the data branch's samples after every analysis change; the fake API copies the real format (`knowledge/match-data.md`, "The first real sample"). Ranks are averaged on the flat scale (`matchBadge`). |
| The home page's item tile was centred with its picture over its name. | Its class `item` is also the inline item chip's class. | `tile-item`. Search the CSS for a class name before using it (again). |
| "Big items N min later than usual" marked 12% of winners and 13% of losers in 120 real ranked matches; with farm on par it marked winners more often. | The usual time is the API's average over every buyer of the item, so a rush and a sixth-item pickup share one number: everyone's first big item came about 3 minutes "early". | Rule retired (Dec 22). A baseline must compare like with like; check any new timing rule's lift with `study.mjs` before it ships. The Souls tab's buy times and the Lanes card's first tier 3 item now use a same-order baseline (`core.js` orderTimes: players of the hero at that rank who bought the item after the same big items and before the hero's other usual ones), and show a dash where fewer than 40 games match, never the mixed average. |
| Times like 20:60 on the Items page's usual buy column. | `mmss` split minutes and seconds before rounding; the API's averages have fractions. | Round to the second first (`ui.js mmss`); smoke checks 1259.7 s reads 21:00. |
| Even the same-order average left winners' buys about a minute "early" (60 real matches). | Buy times have a long right tail, so an average sits late; the API gives no median. | The Souls tab counts how many same-order players had the item by the buy's own time (`max_bought_at_s`) and marks only the soonest or latest quarter. |
| The player page's Builds and Analysis tabs judged item timing against the mixed average (every rank's buyers, every build order), the bias the match page dropped. | The player page was built before the same-order baseline. | Both use the same build order (Dec 22): core big items, "N% bought later", dashes where thin. A rare pickup left out of the order (`orderTimesKept`), since it blanked every item after it on a real player. |
| The resist and crowd control mistakes marked losers 1.0 to 1.6 times as often as winners on three sets, and looked weak but real. | Both need three or more deaths after 9:00, and losers die more: lift measured the deaths, not the missing item. Held at the same death count, the players they marked lost less often (odds 0.59 and 0.74, both halves agree). | Retired (Dec 22). `study.mjs` prints "odds vs deaths" (Mantel-Haenszel by deaths after 9:00) next to lift: a rule that needs deaths must beat the death count, not just the other team. |
| "Picked off" (a Sure mistake with the death's soul cost) and its "on their half while behind" advice said nothing beyond the death count (odds 0.96), and the half-of-the-map sign was really the team being behind: picks on the team's own half while behind marked losers more (3.26 vs 1.81). | A sub-case was judged by its lift alone; "behind" is close to the result itself, so any rule that needs it looks strong. | Retired (Dec 22); picks stay in `P.picks` for the study. Test a sub-case against its control (`study.mjs --split`): the same condition without the part the advice is about. |
| "Dead when an objective fell" counted Guardians and Walkers, and every rule's numbers came from the one set of 120 matches they were tuned on. | Rules were kept or dropped on a single set; one rule (unspent) swung from 1.42 to 0.99 on fresh matches. | A second, held-out set of 120 (Dec 22, `fetch-study.mjs --skip`): a rule is kept only when it beats the death count on both sets. Guardian and Walker deaths failed (0.75/0.93, 0.72/1.93) and no longer count; the Mid Boss and the base do. |
| "Died in a lost fight" was the most common costed mistake (odds 3.06 against the death count) and advised taking fights only with the numbers. | Kept because it beat the death count, without asking which fights carried it. Split by where they came, all of it was fights lost while behind at the team's own structures as they fell (11.6); fights lost out on the map, the ones a player chooses, said nothing (1.09; not behind 0.59). | Retired (Dec 22); the deaths stay in `P.fightsLost` for the study. A death rule must also hold where the player had a choice, not only where the game was already being lost. The death map counts deaths as an objective fell per team, as a fact. |
| "Away from a fight your team lost" (2.66 against the death count, the second strongest rule) said each hero should have been there. | The death count was the wrong control: away needs the team to lose fights, and losing teams lose more. Each lost fight is a chance to be away. | Retired (Dec 22). `study.mjs` adds a "+fights" column (deaths x the team's fights lost after the lane): away 0.55 / 0.82 on the two sets, and away from fights out on the map while not behind 0.49 / 0.64 (winners marked more). A rule about a team event is held at the number of such events, not only the player's deaths. |
| A late farm-time rule looked solid in a side script (1.49 / 1.73 against the death count) and failed on one set once built into the analysis (0.95 / 1.36). | The script counted deaths, respawns and leavers its own way; odds moved by 0.5 with that alone. | Judge a candidate only inside analysis.js through `study.mjs`, on both sets; a side script is for finding candidates, never for keeping one. Not shipped (Dec 22). |
| The winning builds' "?" opened the item-times text. | caveats.js had two popups under the key `builds`; in an object the second silently replaces the first. | The winning builds' popup is `wbuilds`; smoke fails on any popup key written twice. |
| "Little damage on objectives" passed against the death count on every set (1.13 / 1.37 / 1.19) and its narrowest form looked strong (bottom 10% with souls on par: 4.99 / 3.06 / 1.96). | Objective damage is close to the result: the winners' team median was the higher in 353 of 360 real matches, so a bar against typical players is mostly a bar the losing team falls under. Where the player's team out-pushed the other, only winners were marked; where it didn't, only losers. | Retired (Dec 22); found cases stay in `P.objLow`. Before trusting a rule, ask whether its condition is close to the result at the team level, and split by it: a rule that marks only one side within each split says nothing about the player. A third held-out set (C) now exists; lane and unspent fail on it. |

## Dec 20 round: checked against the screenshots

Done: filters (mode, range, result, hero, games scored); score card with gauge and last-10
change; avg place, lobby MVP, win rate, KDA; strength, weak spot and best hero callouts; rank,
record, movement, streak and rank chart; score per game with average line and best game;
patch by patch; "where you're strong" bars with top/bottom %, wins and losses dots; place in
the lobby; short/normal/long games; hero form; heroes with K/D/A, souls/min, damage, hero vs
your average and last games; hero pool and play style; lane score, lanes won/even/lost, lead at
9:00, lane to win, best lane, each lane, lane opponents; biggest lever, deaths vs typical,
thrown/turned, souls lost, nightmare hero, item timing, deaths by game time, who kills you;
souls score, per game/min, farm/min, lost/min, souls by source, souls by hero.

Left out, and why:
- "Died alone" and "where you die" on a map across 100 games: needs every game's positions (the
  match metadata), too much to load for a player page. Shown instead: deaths by game time and who
  kills you. On one match's page both are there now (hour 12 of the hourly work): "Where heroes
  died" draws every death on the ground heroes walked in that match, rings for deaths alone, the
  picked player's deaths with their time and the killer's spot, per stretch of the game.
- Lane "expected" souls: deadlocklabs has a model per matchup; we compare with the actual lane
  opponents instead.
- Match page score (hour 7 of the hourly work): each player's game score against typical players
  of the hero at the match's rank, their place in the lobby (★ 1st), and under an opened row each
  stat as a bar with the typical value, the same stats and weights as the player page.
- Awards tab, demotion protection: not built yet. Builds tab built (hour 6 of the hourly work, on
  `claude-auto`): per hero, the items in a quarter of the games or more, in buy order, with the
  share of games against the typical share, the buy time against players of each game's rank
  (big items) and against pros, the 4.8k category spikes against pros, and pro core items the
  player rarely buys. Shown as order and timing, no early/mid/late percentages and no win rates
  (who is ahead decides those).
- The score is ours: a weighted average of percentiles against typical players of the same
  hero and rank, not deadlocklabs' formula. A rough 0 to 100 scale, 50 = typical.

## Match analysis (Dec 20)

The match page is in tabs: Overview (what decided it, souls lead, scoreboard, lanes, objectives), Mistakes, Time and Deaths; `?p=` opens that player's scoreboard row and mistakes. It reads each match for macro (`analysis.js`, drawn by `matchreport.js`): the turning
point and leads nobody used, then each player's costliest mistakes in souls, each with a better
option and a Sure / Likely / Possible tag. Rules and their sources are in
`deadlock/.claude-auto/knowledge/`. Every claim on the page must follow from the match data:
a lone death (no other hero within 20 s, nothing taken) is no longer a mistake of its own (Dec 22: no signal once deaths are held equal); farm
is judged against both the hero's typical player and the player's own team, so a lost game doesn't
flag a whole team; nothing is costed twice. The player page's Analysis tab shows the same mistakes
across recent games ("Mistakes that repeat"), each linking to the game where it cost the most. The
Objectives card lists each objective with the heroes up on each side when it fell, and "What decided
it" notes a Mid Boss the other team let go without a fight while not outnumbered. Only the Mid Boss and the base count for dying while an objective fell (Dec 22: Guardian and Walker deaths said nothing beyond the death count on two sets). A death where the player
already held the souls for their next item is flagged as "Died with an item's souls unspent" (no soul cost;
the estimate only errs low). Late big items are no longer a mistake (Dec 22: the baseline mixes build orders), nor missing resist or stun answers (Dec 22: no signal once the death count is held equal). A lead "not used" must be 4k and
5% of the trailing team's souls, since the game's comeback bonus works in percent. Little damage on objectives is no longer marked (Dec 22: a
team's objective damage is close to the result, so the rule read which team won). Where the match's paths carry Valve's combat_type, a "Time from 10:00" card (with a "From 20:00, alive" stretch, Dec 22) shows
each player's time on troopers and structures, camps, hero fights, out of combat and dead, with the
lobby's median farm share as a tick, and a "Farmed less than your team" mistake says whether the time
was short or the time was there and the pace was low. A Rejuvenator after which the claiming team took no structure in its 3 minutes is noted under "What decided it" (never Sure: the Urn and Rift aren't in the data), and each Rejuvenator shows as a band on the souls graph on its team's side. Being away from a fight the team lost is no longer marked (Dec 22: held at the number of fights the team lost, 0.67 pooled; away from fights out on the map while not behind marked winners more); "What decided it" still counts the heroes away from fights lost short. "Where heroes died" puts every death where the data says it happened, over the ground the heroes walked in that match (no map picture or guessed coordinates: the shape comes from the paths), turned so each team's base is at its own end; it counts deaths, deaths alone and deaths on the enemy's half per team for the whole game or one stretch (to 9:00, 9:00 to 20:00, 20:00 on), and makes no judgement on them, because a team that is ahead is meant to play on the enemy's side. Picks on the enemy's half while behind are no longer marked (Dec 22: picks on the team's own half while behind marked losers more, so the sign was being behind). Deaths in lost fights are no longer marked either (Dec 22: their signal was all fights lost at the team's own structures while behind; fights out on the map said nothing); the death map counts, per team, deaths as an objective fell.

The Overview's "Lanes at 9:00" card (hour 21) lists each lane's heroes with souls, last hits out of
Valve's possible count, denies and deaths at 9:00, so the lane opponents are each number's baseline,
and each hero's first tier 3 item against its usual time at the match's rank; the side that reached
tier 3 30 s or more sooner is named. No verdict there: the Mistakes tab judges lanes.

## Strategy board (Dec 22)

`#/board` (Board in the sidebar) and the match page's Board tab, both from `board.js`. The map is no picture and
no hand-placed points: `mapdata.js` is built by `dev/deadlock/mapbuild.mjs` from 360 real ranked matches' paths
(the walked ground; each team's spawn; each structure where the heroes hitting it stood as it fell, 22 to 95
matches each; the Mid Boss the same way from 451 kills). Team 0 is at the bottom, as on the death map. Tools:
move, pen, arrow, pin, erase (by distance, so thin lines are easy to hit), undo, clear, four inks (silver, stamp
red, the two teams); the free board keeps heroes, places and ink in localStorage. The match board: a scrubber
(`?t=` opens a moment) with kills and structures marked under it, play at 12x, jump to the previous or next kill
or structure; each hero at their path position that second, the dead greyed at the spot they fell with their
respawn seconds and drawn under the living, fallen structures crossed out, kills and heroes alive per team, Mid
Boss kills so far. A hero whose path can't be lined up with their deaths gets "No position", never a guessed spot.
"To strategy board" carries the moment and its ink to `#/board`. Rebuild the map after a map change. Ink drawn on a match board is kept for that match (the newest 20 matches).

## Builds (Dec 22)

No written build summaries. The hero page, the player page's Builds tab and the Pro page show real in-game builds by
build id (`/v1/analytics/hero-build-stats` for the games, `/v1/builds` for the build), from Eternus players and the
pros this site follows, only those that won more than they lost, ranked by the low end of the win rate's 95% range.
Each shows its categories of items and its own skill order (`details.ability_order`). The Pro page lists its group's
builds over every hero, or one hero's with `?hero=`. Each build names its author: the pros by the name this site knows them by, everyone else by their Steam name with their current rank badge. The builds' own descriptions stay out (the real ones are stream links and jokes).

## Tables on phones (Dec 22, 22:47 UTC run)

Found on the whole-site pass at 390 px: the match scoreboard's nine columns scrolled inside the card, and the score,
the number a visitor opens the match for, sat past the right edge with only its first digit showing. Under 560 px
it is now a card per player (stats with their own labels). The other wide tables (heroes, items, pro matches, a
player's games) still scroll, but their name column stays pinned, so a row can be read at any scroll position.

## Long pages and the first load (Dec 23, 23:46 UTC run)

Whole-site pass, second half. The home's phone column was about 4,200 px (fake data), most of it the line-up and
the meta tiles two by two: phones now show the best and worst four heroes with a button for every hero, and the
meta tiles one line each. The hero page's left column ran about 2,900 px past the right one at 1440, mostly a
30-row items table: it shows the 12 most bought, with a shared `button[data-more]` / `.clip12` pattern for the rest.
First load, measured on a throttled line with the real Dec 22 snapshot: the snapshot fetch waited for every module,
the live site fetched `./data/snapshot.json` (a 404) after it in sequence, rates were 16-digit floats, and the e6 and
DLNS cohorts carried build paths no page reads (about 40% of the file). Fixed all four; 1.68 MB / 265 KB gzipped to
0.92 MB / 175 KB, home first load 3.2 s to 2.5 s on slow 3G and 0.91 s to 0.70 s on 4G.


## Tabs as a file folder, and the tab row at 870 px (Dec 23, 01:46 UTC run)

Roadmap 0 (f), from Anemois's case-wall idea (Dec 23 00:37 Taipei). The match and player pages' tab rows are now a
file folder's tabs on desktop: `folder(nav, inner)` in ui.js wraps what a tab opens, the closed tabs tuck behind the
folder (folder z-index 1, open tab 2, the nav itself none) and the open tab's strip hides the folder's top line.
The tabs are moved only with transforms, because browser.mjs's one-row check compares each tab's offsetTop and a
`top:` or a taller open tab would read as a wrap. Testing at 870 px (browser.mjs now takes `WIDTHS=`) found the
player page's seven tabs wrapped onto a second line there before this change, and overflowed by 70 px once the
folder row stopped wrapping; from 861 to 1000 px the tabs use 12 px type. Also measured: packing the snapshot's
counters as arrays saves only 3 KB gzipped (keys compress well), so `general` stays as it is.


## The 3D office (Dec 27, 09:35 Taipei)

Anemois: "ok, i want you to use the existing made structure as a basis, and rewrite the entire code, what i was
thinking of the noir look is we are in a black and white 3d space in an detectve office, and from the main board we
can access every big part of the website by moving to the mataerial asccotiated in the office. One example is for
player search, there is a blacked out  person on the board, i click and and the camera pans in 3d space to a folder
cabinet, where when you enter the name on the cabinet, it pulls out and there are folders of the  names yyou query,
then if you click one it takes it out and lays it on the table, which is the player info part...  so restart the
schedule and first create a plan for what should be made and how, then every hours run from you will provide one
singular clear goal from the plan to exectue(like the animation and process above) to not bloats its running. make
sure prompts for runs are clear and consise from what you learnt, gl"

This replaces the 2D case wall as the tab's main idea. The plan is `PLAN.md`.
