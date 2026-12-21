# Defensive items: resist and what kills you

In my own words, with source, date and patch. OLD PATCH marks advice from before late 2026.

## What the guides say

- Match the resist to the damage that is killing you: bullet resist against guns, spirit resist
  against abilities. Defensive (vitality) spending is for when you are losing fights; when ahead,
  keep buying damage. Counter items for one ability (Debuff Remover against a sticky bomb, Metal
  Skin against one hero's burst) answer a single threat. Source: Dignitas, "Understanding items in
  Deadlock" (Zach), 2024-10-13. OLD PATCH: item names and numbers have changed; the principle is the
  same in later guides.
- Adapt the build to the enemy: early armour instead of the usual rush item, an early Debuff
  Remover against a crowd-control lane, anti-heal against sustain heroes. Copying one build every
  game is a stated weakness. Source: Dodge.gg team, "How to Get Better at Deadlock Fast (2026)",
  2026-03-22, no patch named. Not a pro guide (Deathy is named only as a coach reviewer).
- Review deaths, not highlights: what you would change five seconds before each of your three worst
  deaths; deaths near a spawning objective or a power spike cost double. Source: MetaBot (Dakota
  Chinnick), "How to climb ranked", 2026-07-28, upd. 2026-11-27. Not a pro.
- Top players buy defensive items early: in the pro database Lomein's Counterspell, Dispel Magic and
  Plated Armor come about 4 minutes before other Eternus 6 players' on the same hero (top-players.md,
  8,674 pro matches, Nov 9 to Dec 19 2026). Correlation, not proof: he is often ahead.

## How the site reads it (hour 15)

- "What killed them" card: for each hero, the lethal damage (damage_matrix stat_type 4) over the
  game by source group: Bullet = guns, Ability and UnknownAbility = abilities, Melee, Misc = items and
  other, slot 0 = troopers, structures, neutrals, summons. Top enemy hero and share.
- Resist check (mistake key `resist`, Possible, no soul cost): 3+ deaths after 9:00, 60%+ of the
  enemy heroes' lethal damage before 2+ of them of one kind, and no item with 12%+ of that resist
  bought before them.
- Ability damage is mostly spirit damage but not all (some abilities deal weapon damage), and the
  group names say where damage came from, not its damage type. So the ability case is worded with
  that caveat.

## The resist items in the game files (build of 2026-12, scripts/abilities.vdata, SteamDatabase)

- Properties `BulletResist` (provided type MODIFIER_VALUE_BULLET_ARMOR_DAMAGE_RESIST) and `TechResist`
  (MODIFIER_VALUE_TECH_RESIST). `m_eStatsUsageFlags` ConditionallyApplied marks a value that needs a
  condition (a shield up); IntrinsicallyProvidedInAbility a passive one; some have no flag.
- Shop items with 12%+ bullet resist include upgrade_improved_bullet_armor 35, warp_stone 30,
  weapon_shielding 18 (conditional), regenerating_bullet_shield 18, dps_aura 17, cheat_death 15,
  ability_refresher 15, metal_skin 12. Spirit: discord 40, fury_trance 40, tech_purge 30,
  self_bubble 30, absorbing_armor 22, magic_shield 18, spellbreaker 18, escalating_exposure 17,
  spirit_bubble 15 (conditional), ability_refresher 14. upgrade_bullet_armor and upgrade_tech_armor
  are disabled. Conditional ones are not counted by resistOf. Small values (8 to 10) on items such as magic_vulnerability or
  bullet_resist_shredder are under the 12% line and stay out.
- deadlock-api's /v1/assets/items exposes the same `properties` with `provided_property_type` and
  `usage_flags` (its OpenAPI schema ItemProperty); the hourly job now keeps `res: [bullet, spirit]`
  per item (core.js resistOf). Not yet seen on the live asset list from here.
