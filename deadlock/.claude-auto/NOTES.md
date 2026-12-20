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
