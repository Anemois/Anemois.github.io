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

## Accolade ids (hour 13)

Valve's game file scripts/accolades.vdata (SteamDatabase GameTracking-Deadlock, read 2026-12-21) names
each PlayerAccolade.accolade_id by the stat it tracks. All but first_blood (a fixed threshold of 1) have
automatic thresholds; what accolade_threshold_achieved counts is not documented. Ids:
1 kills; 2 assists; 3 healing; 4 player_damage; 5 net_worth (normal mode only); 6 trooper_last_hits; 7 neutral_last_hits (normal mode only); 8 last_hits; 9 secures (normal mode only); 10 denies (normal mode only); 11 breakables_destroyed (normal mode only); 12 pickups_collected_powerup (normal mode only); 13 returned_idol (normal mode only); 14 sinners_sacrifice_jackpot (normal mode only); 15 first_blood; 16 killstreak_kills; 17 closeup_kills; 18 long_distance_kills; 19 gun_kills; 20 melee_kills; 21 ability_kills; 22 bullet_damage; 23 melee_damage; 24 ability_damage; 25 weapon_damage; 26 damage_absorbed; 27 damage_mitigated; 28 headshots; 29 headshot_damage; 30 closeup_damage; 31 long_distance_damage.
Not used yet: an awards row on the match page could show Valve's own accolades with these names once a
real sample shows the field arrives (and what the threshold number means).
