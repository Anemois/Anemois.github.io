# What a match's metadata holds (Valve's format)

Source: Valve's own message definitions, as tracked by SteamDatabase (GitHub
SteamDatabase/GameTracking-Deadlock, Protobufs/citadel_gcmessages_common.proto, read 2026-12-20).
deadlock-api's /v1/matches/{id}/metadata is expected to return these fields under the same names (not yet seen: the API is blocked here). The
sample matches (dev/deadlock/real.mjs) are where to confirm the JSON shape.

## Settled open questions

- team_objective_id is ECitadelTeamObjective: 0 Core (the Weakened Patron, the Patron's second
  phase: its fall ends the game), 1-4 Tier1 (Guardians), 5-8 Tier2 (Walkers), 9 Titan (Patron,
  first phase: either team's can fall in one game, and it falls before 0), 10-11 TitanShieldGenerator (Shrines), 12-15 BarrackBoss (Base
  Guardians). The site's OBJ_NUM matches. An objective's `team` is the team that owned it.
- mid_boss has both team_killed and team_claimed: the team that lands the kill and the team that
  picks up the Rejuvenator can differ (a steal). The site credits team_claimed and now names
  steals; a stolen Mid Boss is never "let go".
- death_details: game_time_s, time_to_kill_s, killer_player_slot, death_pos {x,y,z},
  killer_pos {x,y,z}, death_duration_s.
- items: game_time_s, item_id, upgrade_id, sold_time_s, flags, imbued_ability_id. What `flags`
  means is not documented; check whether consumed components carry a flag or a sold time.
- match_paths: interval_s, x_resolution, y_resolution, paths[] with player_slot, x_min, y_min,
  x_max, y_max, x_pos[], y_pos[], health[], combat_type[] (0 out of combat, 1 player, 2 enemy
  NPC, 3 neutral), move_type[] (0 normal, 1 ability, ... 6 ziplining, 7 in air, 8 air dash).
  Read here as min + pos / resolution x (max - min), one entry every interval_s from 0:00.
- damage_matrix: per dealer, per damage source, damage to each target over time. Could answer
  "what killed you" (gun vs spirit) for the defensive-item idea in top-players.md.
- stats also carry gold_sources (players, lane creeps, neutrals, bosses, treasure, assists,
  denies, team bonus, ...), level, damage taken and mitigated, bullet/ability/melee kills.
- Not settled: whether gold_death_loss is only the dropped Soul Bag; the exact stats spacing.

## Ideas this opens, not built yet

1. combat_type over time: time spent in hero combat vs farming neutrals vs out of combat per
   player: a farm-efficiency view ("out of combat and not farming for N minutes").
2. killer_pos: deaths to a killer far away (sniped) vs close (dived).
3. damage_matrix by source: deaths mostly to spirit damage without a spirit defence item, etc.
4. A deaths map on the match page (needs the minimap image and its coordinate frame).

## Used since hour 8

- combat_type (ECombatType: 0 Out, 1 Player, 2 EnemyNPC, 3 Neutral) drives the match page's
  "Time from 10:00" card and the farm rule's cause (time vs pace). Read as a number or its enum
  name. Not yet seen on a real match: real.mjs prints the value counts and checks that each
  path's combat_type is as long as its x_pos.

## Accolade ids (hour 13)

Valve's game file scripts/accolades.vdata (SteamDatabase GameTracking-Deadlock, read 2026-12-21) names
each PlayerAccolade.accolade_id by the stat it tracks. All but first_blood (a fixed threshold of 1) have
automatic thresholds; what accolade_threshold_achieved counts is not documented. Ids:
1 kills; 2 assists; 3 healing; 4 player_damage; 5 net_worth (normal mode only); 6 trooper_last_hits; 7 neutral_last_hits (normal mode only); 8 last_hits; 9 secures (normal mode only); 10 denies (normal mode only); 11 breakables_destroyed (normal mode only); 12 pickups_collected_powerup (normal mode only); 13 returned_idol (normal mode only); 14 sinners_sacrifice_jackpot (normal mode only); 15 first_blood; 16 killstreak_kills; 17 closeup_kills; 18 long_distance_kills; 19 gun_kills; 20 melee_kills; 21 ability_kills; 22 bullet_damage; 23 melee_damage; 24 ability_damage; 25 weapon_damage; 26 damage_absorbed; 27 damage_mitigated; 28 headshots; 29 headshot_damage; 30 closeup_damage; 31 long_distance_damage.
Read on the first real sample (match 158145996, hour 22): every player has 21 to 27 accolades (seemingly
those with a stat above 0), each {accolade_id, accolade_stat_value, accolade_threshold_achieved}, the
last ranging -1 to 2. First blood (one fixed threshold of 1) reads 0 for the one player who drew it, so
-1 is not earned and 0, 1, 2 are tiers 1 to 3. Lists come with the best tiers first. Thresholds are not
the same for everyone: breakables 111 reached tier 1 for one hero while 119 did not for another, and
"Damage mitigated 89" was a tier 3 for Shiv. They look relative (per hero or per lobby), not absolute
lines, so the page says only "Valve's own accolades" and never reads a tier as good play.
mvp_rank: 1, 2, 3 for three players across both teams (pick 3 was on the losing side), null for the
rest. Shown on the match page since hour 22 (`awardsOf`, `mvpOf` in analysis.js).

## deadlock-api's own notes on the JSON (hour 14, 2026-12-21)

Source: the description of `GET /v1/matches/{match_id}/metadata` in deadlock-api's OpenAPI spec
(github.com/deadlock-api/openapi-clients, openapi.json on master, read through
raw.githubusercontent.com on 2026-12-21; the API itself is blocked here). Authoritative for the JSON
the site reads. What it settles:

- **Paths are not always timed from 0:00.** Samples carry no timestamps and are only nominally
  interval_s apart: a path can start late, stop early or run at a different pace. Each death lines
  up with `health` dropping to 0, usually one sample after it. Some drops have no death (Rejuvenator
  revives) and some deaths have no drop, so they say to line deaths up with drops by the best shift.
  The site now does this per path (analysis.js `tracksOf`, shift and pace), and a path whose deaths
  don't line up gives no positions.
- **Positions at 0 health are 0, 0** (x_pos and y_pos), i.e. the corner of the path's box. Before
  hour 14 these would have been read as real spots. Now no position at 0 health.
- **39.37 world units make a metre.** UNITS_PER_M was right (it was a guess from other Source games).
- **Rejuvenator revives are not deaths**: a hero of the team holding the Rejuvenator whose health
  reaches 0 comes back a few seconds later; death_details doesn't list it, only the path's health
  shows it. Settles the hour 9 question. The buff lasts `rejuv_params.rejuvinator_buff_duration` of
  /v1/assets/generic-data.
- **A path stops when its player disconnects.** `abandon_match_time_s` is set when the ~300 s
  reconnect window runs out, so a leaver's path ends about 300 s before it (or at it for one who left
  on purpose). A player flagged idle (~180 s) keeps a path. The site now treats leavers (analysis.js
  `goneAt`): their side plays short from then, they are left out of medians and aren't judged on farm,
  items or being away.
- **objectives: destroyed_time_s 0 means not destroyed** (the site already skipped those).
  `team_objective_id` names look like `Tier1Lane3`; the lane number matches `team<T>_tier1_<n>` keys
  of `objective_positions` in /v1/assets/map.
- **items also list ability steps** (type ability in /v1/assets/items; `upgrade_info >> 16` is 1, 3,
  7, 15 for unlock and upgrades). The site's item cost table has shop items only, so they cost nothing.
- **damage_matrix**: per dealer, per source, cumulative and right-aligned to `sample_time_s`. Damage
  (stat_type 0) is listed twice, under a group (Bullet, Ability, Melee, Misc, UnknownAbility) and
  under the specific source: use one. Slot 0 is every non-hero unit. Crowd control is stat_type 6
  (milliseconds, `Citadel_Graph_CrowdControl_Stun/_Slow/_Root/_Tether/_Sleep/_Silence`). Lethal damage
  (stat_type 4) is what a target took before each moment its health hit 0 (revives included), about
  40 s back.

Assets that could replace guesses later (all on deadlock-api, reachable from the browser and the
data job, not from this sandbox):
- /v1/assets/map: `objective_positions` (real map positions from build 6711, as fractions of the
  minimap), `neutral_camps`, `radius`, minimap images (`mid` is a street mask). Could put the deaths map
  on the real map and tell which structure a fight was at.
- /v1/assets/generic-data: `objective_params` (tier1/tier2/base guardian/shrine/patron gold for the
  kill and orbs, `near_player_split_pct`) and `rejuv_params`: the live values for what OBJ_SOULS and
  REJUV_FOR now take from the wiki.

Ideas this opens:
1. Lethal damage by group: "died mostly to spirit damage" for the defensive-item idea.
2. Crowd control taken before deaths: deaths to a long stun chain vs walking into a fight.
3. Structure souls and Rejuvenator duration from generic-data instead of wiki numbers.
4. Deaths map drawn on the minimap mask with structure markers.

## Used since hour 15

- damage_matrix lethal damage (stat_type 4, as a number or an enum name containing "Lethal") drives the
  match page's "What killed them" card and the resist check (analysis.js `lethalOf`, `killedOf`).
  Shape from Valve's CMsgMatchPlayerDamageMatrix (SteamDatabase Protobufs, read 2026-12-21):
  damage_dealers[] {dealer_player_slot, damage_sources[] {source_details_index, damage_to_players[]
  {target_player_slot, damage[]}}}, sample_time_s[], source_details {stat_type[], source_name[]}. A
  slot left out of the JSON is slot 0. Not settled: whether lethal damage is listed under the group
  names as plain damage is; if not, kinds come from class names (marked guess). real.mjs prints the
  lethal sources and warns.

## The first real sample (match 158145996, Eternus, 26:07, read 2026-12-21 hour 20)

What real metadata from deadlock-api actually holds, where it differs from what the page assumed.
Source: `samples/158145996.json.gz` on the deadlock-data branch, read with `dev/deadlock/real.mjs`.

- No `average_badge`; `average_badge_team0` and `average_badge_team1` are 0. The pro database has
  this match at 113 (Eternus 3). Each player has `player_rank_data.initial_display_rank` (105 to 116
  here). Averaging those on the flat scale (tier * 6 + subrank) gives 113, Valve's own value; a plain
  mean of the badge numbers gave 112. Fixed: `matchBadge` in analysis.js.
- `abandon_match_time_s` is 0 for every player who stayed (not missing). The Souls tab read 0 as "left
  at 0:00" and showed no rates for anyone. Fixed; the fake API now sends 0 too.
- Stats samples: 180, 360, 540, 720, 900, 1200, 1500, then the match's end (1567). So 180 s apart to
  15:00, 300 s after, and the last sample is at the end (net worth there equals the final net_worth).
  Stretches after 15:00 are read across 5-minute gaps: the turning point is only that fine.
- `death_details` has game_time_s, time_to_kill_s, killer_player_slot, death_pos, killer_pos,
  death_duration_s. 65 deaths, all placed.
- `match_paths`: interval 1 s, 12 paths; 9 of 12 line up with their deaths, some with a small
  shift or pace, one (slot 3) can't be lined up and gives no positions. combat_type values 0 to 3.
- `damage_matrix`: 9 samples, 180 s apart. Lethal damage comes only under exact source names
  (citadel_weapon_*, citadel_ability_*, upgrade_*, ability_familiar_*), never under the group names,
  so "What killed them" always reads kinds from class names (marked as a guess).
- Crowd control held (stun, root, sleep, tether) over the whole game: 0 to 15 s a player. The
  CC check's 20 s floor was never reached; one match is too little to retune it.
- Per player also: `accolades` (id, stat value, threshold), `mvp_rank` (1 to 3 for three players),
  `player_match_outcome`, `ability_stats`, `pings`, `power_up_buffs`. Not used yet.

## Lanes on the first real match (hour 21)

- Every player has a stats sample at exactly 540 s (9:00). Lanes 1 / 4 / 6 (Yellow / Blue / Green), two
  heroes a side.
- `possible_creeps` is in every sample (Valve doesn't publish its rule). Last hits at 9:00 were 13 to 38,
  always at or under it (13 of 13, 38 of 47). Denies 0 to 10.
- Shop prices are 800 / 1,600 / 3,200 / 6,400: "tier 3" is 3,200. First tier 3 items came 7:49 to 16:11.
  The losing lane (Yellow, 4.2k behind) was also 3:08 slower to tier 3; Blue's side 241 souls behind
  still reached tier 3 4:58 sooner (items bought before it: 5,600 vs 10,400 to 12,800 souls, components
  counted at full price).

## 36 real ranked matches from deadlock-api (hour 23, 2026-12-21)

Source: /v1/matches/metadata (ranked, normal mode, 25-50 min, ended 3 h to 2 days before
2026-12-21 12:45 UTC) for match ids in three badge bands (10-46, 50-76, 80-116), then each match's
/v1/matches/{id}/metadata. Patch of that time. The API answers curl but refuses Python's default
user agent (403 from the API itself).

- Objectives: 9 (Patron) falls before 0 in every match; in 3 of 36 both teams lost their Patron's
  first phase. 0 falls at the match's last second. Wiki (deadlocked.wiki, Patron): phase 2 is the
  "Weakened Patron"; the first phase releases 500 souls in orbs, the Weakened Patron drops 250 that
  can't be spent. The site's OBJ_NUM now names 0 "Weakened Patron".
- Base Guardians seen: 12, 14, 15 (no 13); Guardians 1, 3, 4; Walkers 5, 7, 8: three lanes.
- Stats samples every 180 or 300 s (both seen), not a fixed 3 min.
- How often each mistake fired, before this hour's change (432 players, 216 winners):
  dead when an objective fell 69% of winners and 100% of losers; lost fights 32% / 47%; picked off
  24% / 34%; lane 23% / 34%; away 23% / 38%; crowd control 8% / 16%; resist 13% / 25%; farm 0% / 1%
  (needs the typical-player figures the page fetches, which the offline run leaves out).
- Heroes up when each structure fell, taken against each death that saw it: counting only falls
  that left the dead player's team exactly one short brings "dead when an objective fell" to 19% of
  winners and 44% of losers. Also leaving out falls during a structure trade: same. Leaving out
  only falls two or more short still flagged 99% of losers (losers end games dead in their base).
- Seconds held by enemy crowd control per player-game: median 16, 75th 25, 90th 31, 95th 37;
  winners' median 15, losers' 18. CC_MIN 20 with CC_RATIO 1.5 flags 8% of winners, 16% of losers:
  kept.
- Gaps between consecutive deaths in a match fall off smoothly (5 s bins: 567, 480, 350, 228, 162,
  142, 116 ...): no natural break near FIGHT_GAP 20 s; kept.
- The turning point came out "fight-objective, Sure" in 34 of 36.
- Still open: "Died in a lost fight" now marks 51% of winners and 93% of losers, mostly the losing
  side's last fights. Next: count only lost fights the player's team entered outnumbered, or
  exclude the game's final fight.

## 90 real ranked matches (hour 24, 2026-12-21)

30 each in badges 10-46, 50-76, 80-116; 25-50 min; ended 12-18 to 12-21 (current patch). Fetched as in
hour 23, plus typical players per rank group (`/v1/analytics/player-stats/metrics`, bucket=hero, saved as
metrics-<group>.json). `node dev/deadlock/study.mjs <folder>` prints the table. Lift = share of losers
marked / share of winners marked; a rule near 1 says little about what lost the game.

| rule | winners | losers | lift | notes |
| --- | --- | --- | --- | --- |
| lost-fights (outnumbered) | 18% | 58% | 3.3 | best single rule |
| farm (after fix) | 2% | 5% | 2.9 | was 1% / 0%: all of a player's time dead came off the gap, though the team's median and typical players already include theirs. Now only time dead beyond the teammates' median. |
| unspent | 2% | 4% | 2.4 | rare |
| dead-objective (one short) | 20% | 48% | 2.4 | 2+ such deaths: 3% / 15% (lift 5) |
| items late | 6% | 11% | 2.0 | high ranks 10% / 11%: says nothing there |
| objective damage | 4% | 8% | 2.0 | with typical players only. Teammates alone: low 18% / 8%, mid 14% / 10%, high 16% / 9%, inverted (winners' teammates push a lot). Now needs typical players. |
| lane (after fix) | 14% | 29% | 2.0 | 800+ alone was 21% / 34%. Lanes lost by 800+ with no death before 9:00: 2% / 2% (lift 1.0). The lane deficits that matter come with deaths. Median souls at 9:00 6,387. |
| away | 19% | 38% | 1.9 | "Likely" (would have evened the fight) 12% / 20% predicts less than "Possible" 8% / 17%. Low ranks 29% / 36%, high 13% / 40%. Per event: away in 20-30 min fights 76% from losers, before 20 min 62%. |
| picked | 24% | 43% | 1.8 | with a teammate within 40 m who didn't trade: 9% / 21% (2.2); all alone: 15% / 21% (1.4); deep on the enemy half while behind: 1% / 9% (8.5); picks at 20:00+: 11% / 24% (2.3) vs before 20:00 16% / 24% (1.5). |
| crowd control | 8% | 12% | 1.6 | Possible |
| resist | 15% | 23% | 1.6 | Possible |

The losing team's costed mistakes were larger in 80 of 90 matches.

What this says for macro (from the data, not a guide): the deaths that lose games are the ones taken
outnumbered and the ones that leave the team a hero short as a structure falls; a lane lost without
dying is rare and barely matters; and being caught on the enemy's half while behind is the clearest
single sign of a losing player. Late picks (20:00+) matter more than mid-game ones, matching Deathy's
"don't die before an objective timer" and Metro's "late deaths cost a structure".

Checked: of picks with a teammate within 40 m, that teammate spent a quarter or more of the 10 s before
the death fighting heroes (combat_type) in 69 of 184 (37%): small fights that got no kill back, not a
teammate standing by. Both kinds came from losers about as often (P(loss) 0.71 and 0.70), so being near
a teammate doesn't make a pick less costly; the advice names which it was.


## 120 real ranked matches (2026-12-22)

40 each in badges 10-66, 71-96, 101-116; 25-50 min; started in the 3 days before Dec 22 (current patch).
Fetched with the same recipe as hour 23 (metadata list, then `/v1/matches/{id}/metadata`); the typical-player
metrics endpoint answered 504 three times, so farm and objective damage could not fire this run.

| rule | winners | losers | lift |
| --- | --- | --- | --- |
| unspent | 1% | 4% | 5.2 |
| lost-fights | 21% | 56% | 2.6 |
| away | 16% | 38% | 2.4 |
| dead-objective | 20% | 49% | 2.4 |
| cc | 6% | 13% | 2.1 |
| lane | 14% | 23% | 1.7 |
| picked | 26% | 41% | 1.6 |
| resist | 15% | 23% | 1.5 |
| items late (retired) | 12% | 13% | 1.1 |

Losing team's costed mistakes larger in 110 of 120.

Why items late was retired. Each big item's buy time minus its usual time (snapshot `item_times`, the API's
average buy time per hero, item and rank group): the player's 1st big item came a median 191 s before that
"usual" time for winners and 172 s for losers; 2nd 178 s / 148 s; 3rd 101 s / 63 s. The average mixes
players who rush the item with players who buy it late in long games, so an item's "usual" time is late for
anyone who builds it early, and a big item counts as "late" mostly when it is a late pickup. Split by the
rule's own advice: after a souls mistake 9.2% / 11.8% (only repeats that mistake), farm on par and souls
elsewhere 2.1% / 1.3%, souls already held 0.8% / 0.3% (winners more often than losers). A fair item-timing
check needs a baseline per build position (the API's item-stats has `item_order` and `min/max_bought_at_s`
filters, not tried yet).

Checked on the way: `unspentAt` (net worth minus owned items) averages about 3k souls after 10:00 for
everyone, winners more (2.7k-4.1k middle half) than losers (2.2k-3.4k). That is not a bug: items come in
3,200 and 6,400 chunks, so a player holds about half an item between buys, and winners earn faster.

## Same-order buy times (2026-12-22, run at 00:46 UTC)

`/v1/analytics/item-stats` takes `item_order` (repeat the parameter; each value `a,b` drops matches where
the player bought both and b first; builds missing either item stay) and `include_item_ids`. The API
refuses "Too many item_order constraints" somewhere between 10 pairs (answered) and 20 (refused); each
call took 1 to 4 s.

Checked on hero 1 at Emissary to Phantom (30 days, ranked): the item's average over all buyers against
its average when bought before the hero's other usual big items: Toxic Bullets 18:00 vs 16:15, Rapid
Recharge 15:55 vs 13:11, Dispel Magic 19:35 vs 15:49. On the real Eternus sample 158145996 the first big
item's usual time moved a median of about 70 s earlier (up to 7.5 min for an early Spirit Resilience).
So the "usual" average was minutes late for a rushed item, as study.mjs found.

Now (`core.js` orderQuery/orderTimes): each big item is held against players of the hero at the match's
rank, since the balance patch (30 days at most), who bought it after the player's earlier big items
(`include_item_ids` + `prior,item` pairs) and before the hero's other usual big items (`item,rival` pairs,
soonest rivals first, up to 10 pairs in all). Fewer than 40 matches like it: no usual time, never the
mixed average. On the Eternus sample most 4th-6th items found fewer than 40 matches; mid ranks have more.
Not yet tested for lift with study.mjs (needs the 120-match folder again).


## 120 real ranked matches, second set, and the same-order check (2026-12-22, run at 01:47 UTC)

Folder kept at /mnt/project-files/deadlock-auto/study-2026-12-22 (40 per band 10-66, 71-96, 101-116; 25-50
min; started 3 h to 3 days before). Typical-player metrics answered this time.

| rule | winners | losers | lift |
| --- | --- | --- | --- |
| lost-fights | 18% | 57% | 3.2 |
| unspent | 2% | 5% | 2.5 |
| farm | 2% | 4% | 2.5 |
| away | 16% | 32% | 2.0 |
| dead-objective | 26% | 47% | 1.8 |
| objective damage | 4% | 6% | 1.5 |
| picked | 27% | 38% | 1.4 |
| cc | 8% | 11% | 1.4 |
| lane | 17% | 21% | 1.2 |
| resist | 19% | 19% | 1.0 |

Losing team's costed mistakes larger in 104 of 120. Resist was 1.5-1.6 on the two earlier sets; three sets
together it is weak, so it stays Possible with no soul cost until looked at.

Same-order buy times (order-study.mjs, 60 of the matches, bands in turn, first three big items): a usual
time was found for 702 of 718 first items, 644 of 716 second, 553 of 711 third. Buy minus the same-order
average, median: first item winners -54 s, losers -19 s; second -68 / -61; third -109 / -100. So the
same-order average still sits late (it is an average of a distribution with a long right tail; the API gives
no median). Marked late by the page's old rule: 17% / 26% (1.5), 13% / 18% (1.3), 7% / 11% (1.6); per player
any 25% / 34% (1.3); 2+ min late on the first item by band: low 6% / 25%, mid 14% / 12%, high 7% / 20%,
Eternus 19% / 27% (about 240, 240, 170, 50 items: noisy). Not a mistake rule.

`max_bought_at_s` on item-stats filters each player's buy of the item (hero 69, item 7409189, ranked low
ranks: 112,518 buyers, 60,730 by 15:00, 77,262 by 20:00, 89,946 by 25:00, average moving 16:27 -> 9:36 ->
11:16 -> 12:50). So "had it by time t" / "all" is the fraction of players who were as quick, a fair
baseline where the average is not. The Souls tab uses it.

Why resist says nothing on this set (same run): 276 of its 277 marks are the ability kind, split 138 winners /
139 losers. The rule reads all lethal damage between 9:00 and the last death before the resist item, and in
this patch ability damage is most of everyone's lethal damage, so it mostly marks heroes with 3+ later deaths
who don't build spirit resist early. Tried holding the share against the lobby's share of that kind over the
same stretch (both teams, own teammates left out): over by 0.10 gives 12% / 8%, by 0.15 7% / 4%, by 0.20 2% /
2%. Being killed by abilities more than the lobby marks winners more, so that change was not kept. Next:
count only the damage in the few seconds before each death (the death details), or retire the rule if three
sets agree.

The fraction checked (order-study.mjs --shares, 40 matches, first big item, 466 players): the share of
same-order players who had the item by the player's buy time has a median of 45% for winners and 50% for
losers, where the average gave winners -53 s. Soonest quarter 28% / 24%, latest quarter 18% / 25% (lift 1.4),
latest tenth 9% / 10%. So the fraction is a fair baseline (about a quarter land in each end quarter), and a
slow first big item is only a weak sign of a loss: kept as a display, never a mistake.

## Rules against the death count (2026-12-22, run at 03:46 UTC)

Lift (losers marked / winners marked) rewards any rule that needs several deaths, because losers die
more. `study.mjs` now also prints a Mantel-Haenszel odds ratio of being marked for losers against
winners, taken among players with the same number of deaths after 9:00 (0 to 7+). Same 120 matches:

| rule | lift | odds vs deaths | odds, half A / half B |
| --- | --- | --- | --- |
| lost-fights | 3.16 | 3.77 | |
| away | 1.97 | 2.48 | |
| farm | 2.45 | 1.55 | |
| dead-objective | 1.81 | 1.44 | |
| unspent | 2.54 | 1.42 | |
| lane | 1.22 | 1.19 | 1.49 / 0.93 |
| objdmg | 1.54 | 1.13 | |
| picked | 1.43 | 0.96 | 1.09 / 0.84 |
| cc | 1.40 | 0.74 | 0.73 / 0.77 |
| resist | 1.01 | 0.59 | 0.51 / 0.68 |

Halves = alternate matches of the index. Resist and crowd control: at the same death count, the players
they marked lost *less* often, in both halves, so both were retired (as late items was). The damage
matrix can't do better: lethal damage is already the ~40 s before each death, but its samples are 180 s
apart, so single deaths can't be told apart. What killed each hero and seconds held stay on the Deaths tab.

Lane is noisy between halves. Lost-fights and away gain once deaths are held equal: they are the macro
rules that say most.

## Picked off, split into its sub-cases (2026-12-22, run at 04:46 UTC)

`study.mjs --split` counts a player for a sub-case when one of their picks fits it (same 120 matches;
a pick = no other hero died within 20 s and the team took nothing; deaths before 9:00 go to the lane):

| sub-case | winners | losers | lift | odds vs deaths | half A / half B |
| --- | --- | --- | --- | --- | --- |
| any pick | 27% | 38% | 1.43 | 0.96 | 1.09 / 0.84 |
| alone (no teammate within 40 m) | 19% | 25% | 1.37 | 0.89 | 0.92 / 0.84 |
| teammate within 40 m, not fighting | 7% | 11% | 1.45 | 0.90 | 1.08 / 0.71 |
| teammate within 40 m, fighting | 5% | 8% | 1.73 | 1.12 | 1.13 / 1.12 |
| before 20:00 | 16% | 19% | 1.19 | 0.77 | 0.84 / 0.70 |
| from 20:00 | 13% | 24% | 1.78 | 1.14 | 1.16 / 1.08 |
| enemy half, team behind (the old `deep`) | 2% | 7% | 2.88 | 1.81 | 1.55 / 2.50 |
| own half, team behind | 4% | 19% | 4.79 | 3.26 | 2.43 / 4.99 |
| own half, not behind | 11% | 12% | 1.09 | 0.66 | 0.75 / 0.59 |
| enemy half, not behind | 13% | 8% | 0.64 | 0.42 | 0.53 / 0.32 |

Reading: no sub-case about *how* the pick happened beats the death count. The only strong ones are the
"team behind" ones, and the own half beats the enemy half there in both halves of the set: the sign was
the team being behind (which is close to the result itself), not where the player died. So the site's
"Picked off" mistake and its "on their half while behind" title and advice were retired. Picks stay in
`P.picks` (analysis.js) for the study script and `real.mjs`, still feed the unspent check, and show as
rings on the Deaths map. Deaths on the enemy's half while *ahead* mark winners (0.42): pressure, not a
mistake. With picks gone the losing team's costed mistakes are the larger in 105 of 120 matches (104
before).

## Dead-objective and lost-fights, split the same way (2026-12-22, run at 04:46 UTC; not acted on yet)

Same 120 matches, `study.mjs --split` (odds vs deaths; halves A / B in brackets). Every death now carries
`behind` and `theirHalf` in analysis.js, so any death rule can be split by them.

- dead-objective: Guardian 0.75 (0.99 / 0.55), Walker 0.72 (0.71 / 0.74), not behind 0.91 (0.83 / 0.99),
  before 20:00 0.72. Strong only for base structures (Shrine, Base Guardian, Patron) 6.32 (3.41 / 13.59),
  the Mid Boss 3.58 (7.62 / 2.07), behind 2.65 and from 20:00 3.10. Losing the base is close to losing the
  game itself, so that part is mostly the result, not a mistake. Dying as a Guardian or Walker falls says
  nothing beyond the death count.
- lost-fights: behind 9.02, from 20:00 6.20; not behind 1.21 (0.97 / 1.57), before 20:00 1.17. It keeps
  some signal when the team isn't behind, unlike the others, but most of its strength is the trailing team.

Method note: "behind" (4k and 5% of the team's souls) is nearly the result, so a rule or sub-case that needs
it will always look strong. The fair test is the death count *and* the souls lead at the death held equal
(stratify by deaths after 9:00 x behind / even / ahead). Do that in study.mjs before changing these two
rules: dead-objective may need to shrink to the Mid Boss (and say plainly that base falls are the game
ending), and lost-fights may need its cost shown only when the team wasn't already behind.

## A held-out set of 120 matches, and the game's state held equal (2026-12-22, run at 05:47 UTC)

Set B: `/mnt/project-files/deadlock-auto/study-2026-12-22b`, 120 more ranked matches (40 per band, started
01:43 to 02:48 UTC Dec 22, none shared with set A; `fetch-study.mjs --skip`). Same snapshot and typical-player
metrics as set A. `study.mjs` now takes several folders (pooled) and prints a second odds ratio, "+state":
Mantel-Haenszel within deaths after 9:00 x the team's souls gap at 15:00 (behind by 3k+, within, ahead by 3k+).
Holding the 15:00 state changed every rule by under 0.1: what carries "behind" is the gap at the death itself,
which is close to the result. `--split` gained crossed sub-cases (from-20-not-behind, before-20-behind,
boss-not-behind, base-not-behind) so "late" and "behind" can be told apart.

Odds vs deaths, A / B / pooled (before this run's change):

| rule | A | B | pooled |
| --- | --- | --- | --- |
| lost-fights | 3.77 | 2.59 | 3.16 |
| away | 2.48 | 2.86 | 2.66 |
| farm | 1.55 | 1.69 | 1.65 |
| dead-objective | 1.44 | 2.91 | 1.98 |
| unspent | 1.42 | 0.99 | 1.18 |
| lane | 1.19 | 1.38 | 1.28 |
| objdmg | 1.13 | 1.37 | 1.22 |
| dead-objective: Guardian | 0.75 | 0.93 | 0.83 |
| dead-objective: Walker | 0.72 | 1.93 | 1.10 |
| dead-objective: Mid Boss | 3.58 | 2.86 | 3.21 |
| dead-objective: base | 6.32 | 15.66 | 8.43 |
| dead-objective: base, not behind | 2.84 | 3.53 | 3.08 |
| lost-fights: not behind | 1.21 | 0.61 | 0.87 |
| lost-fights: before 20:00 | 1.17 | 0.89 | 1.04 |
| lost-fights: before 20:00, behind | 2.25 | 3.47 | 2.87 |
| lost-fights: from 20:00, not behind | 1.73 | 0.93 | 1.26 |

Acted on:
- Dead-objective counts only the Mid Boss and the base (Base Guardians, Shrines, Patron): Guardian deaths had
  no signal on both sets, Walker none pooled. Those deaths now fall through to the lost-fight check like any
  other. After: dead-objective 5.32 / 6.59 (pooled 5.79), unspent 1.57 / 1.20 (pooled 1.37: kept, it now
  stays above 1 on both sets, since its deaths are the counted ones), lost-fights 3.06 pooled. Losing team's
  costed mistakes the larger in 205 of 240 (101 + 104).
- Lane settled: 1.19 and 1.38, kept. Its "+state" figure (1.10 / 1.15) undercounts, since a lost lane is one
  cause of the 15:00 gap.

Open: lost-fights' whole signal is "behind" (not behind: 0.87 pooled). That fits the pro advice (behind, don't
take even or short fights; defend under your own structures), but the data can't tell a chosen fight from a
forced one. Next: check whether the deaths at the team's own structures (forced) carry it, using positions.

## Lost fights, split by where they came (2026-12-22, run at 06:47 UTC)

Both sets (A / B / pooled), `study.mjs --split`, odds vs deaths. Each counted death now carries `defending` (the
enemy took one of the team's objectives, Mid Boss included, from 30 s before the fight to 60 s after it) and
`depth` (0 at the team's own base, 1 at the enemy's, along the line between the bases from the death map).

| lost-fights sub-case | A | B | pooled |
| --- | --- | --- | --- |
| all | 3.46 | 2.64 | 3.06 |
| behind | 7.64 | 10.27 | 8.97 |
| behind, defending (forced) | 11.18 | 11.67 | 11.64 |
| behind, out on the map (chosen) | 1.72 | 3.97 | 2.67 |
| behind, out, enemy's half | 1.48 | 2.50 | 1.97 |
| defending | 6.37 | 2.98 | 4.31 |
| out on the map | 0.86 | 1.44 | 1.09 |
| not behind, out | 0.57 | 0.64 | 0.59 |
| not behind, defending | 1.89 | 0.67 | 1.08 |
| own third of the map | 6.99 | 7.38 | 7.22 |
| middle third | 2.26 | 1.77 | 2.03 |
| enemy's third | 0.93 | 1.29 | 1.18 |

Reading: the rule's whole signal is the trailing team losing fights at its own structures as they fall, which is
the game being lost, not a choice a player can be told to avoid. Fights the team chose, out on the map, say
nothing beyond the death count, and while not behind they mark winners more (0.59). The pro advice "behind,
don't take fights out on the map" (behind, out: 2.67) fails its control (behind, defending: 11.64), the same
test that retired picks. Acted on: lost-fights retired as a costed mistake; the deaths stay in `P.fightsLost`
(study.mjs counts it as "lost-fights (unmarked)"). After: losing team's costed mistakes the larger in 179 of
240 (88 + 91; was 205), because lost fights were the most common cost. Marked rules left, pooled odds vs
deaths: dead-objective 5.79, away 2.66, farm 1.65, unspent 1.37, lane 1.28, objdmg 1.22.

Open: away (2.66) is built on the same lost fights. Split it the same way (defending vs out) before trusting it.


## Away from a fight, held at the team's lost fights (2026-12-22, run at 07:46 UTC)

Away needs the team to lose a fight (two or more heroes down after 9:00, nothing traded), so its count of chances
is the number of such fights the player's team lost, and losing teams lose more of them. The death count is the
wrong control for it. `study.mjs` now prints a third odds column, "+fights": Mantel-Haenszel within strata of the
player's deaths after 9:00 (0 to 7+) crossed with the team's lost fights (`A.short[team].lost`, 0 to 6+). Each away
entry now carries `defending` (the winners took one of the team's objectives from 30 s before the fight to 60 s
after) and `behind` (the team's souls gap at the fight's start, `behindAt`). A / B / pooled:

| rule or sub-case | vs deaths A | B | +fights A | B | pooled +fights |
| --- | --- | --- | --- | --- | --- |
| away (all) | 2.48 | 2.86 | 0.55 | 0.82 | 0.67 |
| behind, defending | 5.43 | 4.85 | 1.47 | 1.01 | |
| behind, out on the map | 3.84 | 3.74 | 0.56 | 1.04 | |
| not behind, out on the map | 1.25 | 1.11 | 0.49 | 0.64 | |
| outnumbered (the old "Likely") | 2.66 | 2.87 | 0.60 | 0.85 | |
| idle (out of combat) | 2.46 | 3.13 | 0.53 | 1.04 | |
| on camps | 1.89 | 1.68 | 0.73 | 0.34 | |
| on the way (late) | 1.71 | 3.45 | 0.35 | 0.76 | |
| dead-objective | 5.32 | 6.59 | 3.54 | 3.57 | 3.28 |
| farm | 1.55 | 1.69 | 2.53 | 1.54 | 2.11 |
| unspent | 1.57 | 1.20 | 1.35 | 1.14 | 1.17 |
| lane | 1.19 | 1.38 | 1.35 | 1.23 | 1.31 |
| objdmg | 1.13 | 1.37 | 1.01 | 1.14 | 1.16 |

Reading: once the team's lost fights are held equal, a player being away from them says nothing about the result
(below 1 on both sets, no sub-case above 1.5 on both), and away from fights out on the map while the team was not
behind, the case the advice ("farm within reach, arrive 30 s early") is about, marks winners more. The 2.66 was
the team losing more fights. Acted on: "away" retired as a mistake; found entries stay in `P.awayFrom` (study.mjs:
"away (unmarked)"); "What decided it" still counts heroes away from fights a team lost short (a fact). Every marked
rule left stays above 1 on both sets in all three odds columns (objdmg only just: 1.01 on A).

Caveat on the new column: fights lost is close to the result itself, so it is a hard control. It suits rules that
need a lost fight to fire; for others (farm, lane) it is shown but is not the test they must pass.

## Late farm time, measured and not shipped (2026-12-22, run at 08:46 UTC)

Candidate (Next 1 of the last run, a rule about a choice): from 20:00 on, a hero spent half the teammates' median
share of their time alive on troopers, structures and camps or less, with time out of combat at least 1.1 times
theirs (so the time went idle, not into fights). Teammates share the game's state, so being behind or defending
can't mark one of them alone. Built in analysis.js (`timeUseOf` now also counts the alive time from 20:00,
`late` on each player's time) and measured with study.mjs on both sets, odds vs deaths / +state / +fights:

| variant | A | B |
| --- | --- | --- |
| not with the farm mistake (as it would ship) | 0.95 / 0.88 / 0.79 | 1.36 / 1.39 / 1.38 |
| on its own | one set 1.57 / 1.58 / 1.60, the other 1.05 / 0.98 / 0.91 (the two runs printed out of order) | |

Reading: it holds on one set only, and next to the farm mistake it adds nothing on set A. Not shipped. A side
script with its own death and respawn handling had shown 1.49 / 1.73: odds move by 0.5 with how deaths and leavers
are counted, so a candidate is only judged inside analysis.js through study.mjs. Not tried: against typical players
of the hero (no API baseline for time shares; a table from these 240 matches would be tuned on the test sets).
Out of combat is 80% or more of the time alive for most heroes after 10:00 (walking, ziplines, waiting), so "idle"
on its own separates nothing (out share 0.6+: 1.06 / 1.07 vs deaths).

Used for display: the Time tab can show the time alive from 20:00 (`?tu=late`), a fact with the lobby's median
farming share as its baseline, no verdict.

## Little objective damage, split, and a third set (2026-12-22, run at 09:46 UTC)

Set C: `/mnt/project-files/deadlock-auto/study-2026-12-22c`, 120 more ranked matches (40 per band, the 3 days
before, none shared with A or B; `fetch-study.mjs --skip A --skip B`), typical-player metrics copied from A.

objdmg sub-cases, odds vs deaths, A / B / C (from `study.mjs --split`; fields on the found case: `soulsShare`
net worth against the teammates' median, `pct` against typical players, `matesVsEnemy` the teammates' median
objective damage against the other team's, `heroPush` the hero's typical against every hero's):

| sub-case | A | B | C |
| --- | --- | --- | --- |
| all | 1.13 | 1.37 | 1.19 |
| bottom 10% of typical players | 2.59 | 1.81 | 1.63 |
| 10 to 20% | 0.56 | 1.06 | 0.90 |
| souls on par with teammates (0.9+) | 1.50 | 2.28 | 1.74 |
| souls below teammates | 0.32 | 0.61 | 0.38 |
| bottom 10% and souls on par | 4.99 | 3.06 | 1.96 |
| a pushing kind of hero (`heroPush` 1+) | 1.06 | 1.23 | 0.89 |
| the team out-pushed the other | only winners marked (27 / 29 / 26, no losers) | | |
| the team was out-pushed | only losers marked (39 / 41 / 40, no winners) | | |

Why it was retired rather than narrowed: at the team level objective damage is the result. In 353 of 360
matches the winners' median objective damage was the higher; per minute the winners' team median ran 211 to
394 (10th to 90th percentile) and the losers' 58 to 179, so the two barely overlap. Any bar against typical
players of the hero ("bottom 20%") is mostly a bar the losing team falls under. A "+push" odds column (deaths x
whether the team out-pushed the other) was added to study.mjs, but its strata are almost pure (7 of 360 teams
lost while out-pushing), so its numbers swing wildly (farm 6.59 / 1.04 / 23.66) and it can't serve as a test.
Even the narrowest sub-case (bottom 10%, souls on par) can't be told apart from the losing team pushing less.
Acted on: objdmg no longer a mistake; found cases stay in `P.objLow` for study.mjs. Popup `mistakes` says why.

Third-set check of the rules still marked (odds vs deaths / +state / +fights on C; pooled over A+B+C vs deaths):

| rule | C | pooled |
| --- | --- | --- |
| dead-objective | 4.42 / 4.29 / 3.24 | 5.27 |
| farm | 1.54 / 1.43 / 1.80 | 1.62 |
| lane | 0.99 / 0.94 / 0.86 | 1.17 |
| unspent | 0.80 / 0.80 / 0.44 | 1.16 |

Lane and unspent fail on C. Not acted on this run (the popup now says they are the softer signs); next: split
them the same way before deciding. Lane carries real souls (a fact at 9:00), so it may move to a fact rather
than a mistake; unspent has no soul cost.

## Lane and unspent, split (2026-12-22, run at 14:46 UTC)

`study.mjs --split` now has sub-cases for both. Odds vs deaths (after 9:00) on A / B / C, and pooled over all 360
matches with the "+state" column (the game's state at 15:00 held equal too):

| sub-case | A | B | C | pooled | pooled +state | found |
| --- | --- | --- | --- | --- | --- | --- |
| lane (all) | 1.19 | 1.38 | 0.99 | 1.17 | 1.05 | 843 |
| lane, with a lane death | 1.10 | 1.32 | 0.88 | 1.08 | 0.97 | 795 |
| lane, no lane death | 2.50 | 2.85 | 4.60 | 3.11 | 2.84 | 48 |
| lane, no lane death, last hits behind | 5.05 | 1.88 | 4.25 | 3.58 | 3.14 | 37 |
| lane, gap 1.5k to 3k | 1.04 | 1.41 | 0.98 | 1.12 | 1.02 | 462 |
| unspent (all) | 1.57 | 1.20 | 0.80 | 1.16 | 1.13 | 112 |
| unspent, death before 20:00 | 1.03 | 0.34 | 0.09 | 0.47 | 0.42 | 36 |
| unspent, death from 20:00 | 1.91 | 2.04 | 1.35 | 1.70 | 1.68 | 76 |

Reading: nearly every lane mark (795 of 843) comes with lane deaths, and those say nothing beyond the deaths and the
game's state. A lane lost with no death (the wave and last hits lost, not a death) beats both controls on all
three sets, but it is rare (about 1 player in 90). Unspent souls before 20:00 mark winners more; from 20:00 they
beat the death count on all three sets (C only just). Not acted on yet (found at the end of a run): next, narrow
lane to lanes lost without a lane death (the deaths keep their souls on the Lanes card as facts) and unspent to
deaths from 20:00, then run real.mjs and smoke, and say so in the `mistakes` popup.

Acted on (Dec 22, 15:58 UTC run): `analysis.js` now marks lane only with no lane death and unspent only at
deaths from 20:00 (`UNSPENT_FROM`), and the `mistakes` popup says so. Rerun on A / B / C: lane 2.50 / 2.85 /
4.60 (found 18 / 14 / 16), unspent 1.91 / 2.04 / 1.35 (26 / 28 / 22). Unspent's "+fights" on C is 0.59 and
"+push" 0.35, so it is tagged Possible, not Likely. The losing team's costed total is now the larger in
82 / 79 / 74 matches (235 of 360, was 261): the lane marks that went were mostly counting deaths. Farm still leaves out a lane lost by the margin whether or not it is marked (`laneLost`), so farm is unchanged.

## Away from a falling objective: not a mistake (2026-12-22, run at 19:47 UTC; candidate search only)

Question for roadmap 1: when a team's own objective falls after 10:00, is a living defender who stood
far from the attackers (median attacker position, over 100 m) making a mistake? Side script over the
three 120-match sets (`study-2026-12-22`, `-22b`, `-22c`), one row per living defender per fallen
objective, split by the defending team's souls at that moment (behind or ahead by 3000+, else even).
`team` on an objective is its owner: 765 destroyed objectives belonged to losers, 393 to winners.

| state | set | winners away | losers away |
| --- | --- | --- | --- |
| behind | 22 / 22b / 22c | 58% / 57% / 51% | 34% / 38% / 35% |
| even | 22 / 22b / 22c | 69% / 66% / 68% | 61% / 62% / 60% |
| ahead | 22 / 22b / 22c | 58% / 61% / 60% | 58% / 60% / 62% |

Read: being away is never more common among losers. Behind, the eventual winners were away far more
often (they took something elsewhere or saved their lives); the losers who gathered to defend were
mostly being sieged. So "you weren't there to defend" would mark winners, and must not ship. 90 s
before the fall the gap shrinks (behind: 68% vs 62% on set 22), so it is the fall itself that pulls
losing teams together. A rule worth testing next instead: a team trading (taking an enemy objective
within ~60 s of losing one) against one that collapsed onto a lost defence, judged inside `analysis.js`.

## Trading for a falling structure: not a mistake either (2026-12-22, run at 20:46 UTC; judged in analysis.js)

Question for roadmap 1: when a team's own structure falls after 10:00 (lane towers to the base, not the Mid
Boss), is a living hero who neither defended it nor helped take something back making a mistake? Built in
`analysis.js` (`fallsOf`, P.falls, not shown on the page) and judged with `study.mjs --split` on the three
120-match sets. Each fall per living hero: away (over 100 m from the structure's spot in mapdata.js; checked:
the closest attacker stands a median 10 m from that spot), whether the team took an enemy structure within
60 s, and whether the hero was within 40 m of it as it fell. Odds vs deaths (+state, +fights) per set 22 / 22b / 22c:

| sub-case | vs deaths | +state | +fights |
| --- | --- | --- | --- |
| away, team took nothing | 1.84 / 1.36 / 1.92 | 1.84 / 1.41 / 1.88 | 1.46 / 1.03 / 1.27 |
| same, not behind | 1.00 / 0.58 / 1.03 | 1.12 / 0.68 / 1.00 | 1.39 / 0.77 / 1.31 |
| same, behind | 3.37 / 4.80 / 3.72 | 3.17 / 4.29 / 4.01 | 1.28 / 1.64 / 1.33 |
| near it, team took nothing | 5.24 / 5.37 / 5.55 | 5.02 / 5.30 / 5.23 | 2.82 / 2.61 / 3.79 |
| same, not behind | 1.06 / 0.80 / 1.09 | 1.11 / 0.86 / 1.08 | 1.19 / 0.65 / 1.45 |
| away and at the trade | 0.78 / 0.60 / 0.90 | 0.81 / 0.60 / 0.92 | 1.19 / 0.83 / 1.02 |
| same, not behind | 0.68 / 0.36 / 0.65 | 0.75 / 0.41 / 0.66 | 1.32 / 0.60 / 1.01 |

Read: every "took nothing back" signal lives in the behind case and is gone when the team is not behind
(rules 5 and 6 of "judging a mistake rule"): losing a structure without one back is the scoreboard, not a
choice. Being at the trade leans to winners, most when not behind, but not once the team's lost fights are
held equal, so it isn't shown as praise either. Nothing ships; `fallsOf` stays for the study script, so a later
rule about where a hero was can start from it.

## Late to a fight the own team opened: winners do it more (2026-12-23, run at 00:46 UTC; judged in analysis.js)

Question for roadmap 1, the "moment the player chose" idea: after 9:00, the team lands the first kill of a
fight with two or more deaths, and one of its heroes who is up, not leaving and has no part in the deaths
stands 90 to 180 m from that first death (close enough to have been there, outside FIGHT_NEAR). Built in
`analysis.js` (`lateOf`, P.late, not shown on the page), judged with `study.mjs --split` on the three
120-match sets. Odds vs deaths (+state, +fights) per set 22 / 22b / 22c:

| sub-case | vs deaths | +state | +fights |
| --- | --- | --- | --- |
| any late | 0.62 / 0.59 / 0.58 | 0.64 / 0.59 / 0.59 | 0.51 / 0.59 / 0.57 |
| never got there, not behind | 0.63 / 0.44 / 0.62 | 0.69 / 0.48 / 0.64 | 0.61 / 0.57 / 0.72 |
| the fight was not won | 1.06 / 0.99 / 0.97 | 1.06 / 0.92 / 1.03 | 0.80 / 0.74 / 0.89 |
| behind | 1.85 / 1.92 / 1.86 | 1.58 / 1.56 / 1.92 | 0.90 / 0.68 / 0.55 |

Read: winners open more fights, so they have more chances to have someone a walk away, and it marks them
more on every set. Only the behind case leans to losers, and it fails "+fights" on all three sets and is
the scoreboard again (rule 5). Nothing ships. `lateOf` stays for the study script. A fair next try would
need a rate per chance (late in what share of the fights the team opened), not a flag per player.

## Late or absent as a share of the team's opened fights: still not a mistake (2026-12-23, run at 02:47 UTC; judged in analysis.js)

The rate per chance the last section asked for. `lateOf` now also counts, per hero, every fight the team
opened while that hero was free (up, not leaving, not in the deaths): `n` chances, `absent` of them with
the hero never within FIGHT_NEAR, `late` of them 90 to 180 m off and never there (P.lateRate, study only).
`study.mjs` marks a hero with 3+ chances when a share is met. Odds vs deaths (+fights) per set 22 / 22b / 22c:

| rule | marked, winners / losers (22) | vs deaths | +fights |
| --- | --- | --- | --- |
| late in a third or more | 8% / 8% | 1.06 / 0.72 / 0.57 | 0.70 / 0.50 / 0.50 |
| late in half or more | 1% / 2% (22 players) | 2.01 / 0.98 / 0.59 | 0.98 / 0.38 / 0.47 |
| absent from half or more | 28% / 21% | 0.76 / 0.57 / 0.79 | 0.72 / 0.58 / 0.67 |
| absent from two thirds or more | 19% / 16% | 0.93 / 0.94 / 0.83 | 0.70 / 0.79 / 0.66 |

Read: as a rate it still marks winners as much or more on every set (the one 2.01 is 22 players on one
set). Being away from a fight your own team started is how winning teams play (someone keeps a lane or
the jungle while four take the fight), not a loser's habit. Four position rules have now failed the same
way: presence at fights and objectives, read from paths, does not tell the losing player apart. Don't
try another presence rule without a new kind of evidence (what the hero was doing instead, and whether
it paid off).
