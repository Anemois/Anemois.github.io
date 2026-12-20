# What a match's metadata holds (Valve's format)

Source: Valve's own message definitions, as tracked by SteamDatabase (GitHub
SteamDatabase/GameTracking-Deadlock, Protobufs/citadel_gcmessages_common.proto, read 2026-12-20).
deadlock-api's /v1/matches/{id}/metadata is expected to return these fields under the same names (not yet seen: the API is blocked here). The
sample matches (dev/deadlock/real.mjs) are where to confirm the JSON shape.

## Settled open questions

- team_objective_id is ECitadelTeamObjective: 0 Core, 1-4 Tier1 (Guardians), 5-8 Tier2
  (Walkers), 9 Titan (Patron), 10-11 TitanShieldGenerator (Shrines), 12-15 BarrackBoss (Base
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
