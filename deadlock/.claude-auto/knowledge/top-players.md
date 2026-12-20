# What top players do, from their own games (pro database)

Lomein posts no guides with text (only third-party uploads of his games), so this learns from
his games instead. Source: the pro database on the deadlock-data branch, 8,674 matches from
2026-11-09 to 2026-12-19 (patch of that time). Compared with Eternus 6 players on the same hero
(not counting the player himself). Medians per game. Script: kept outside the repo; rerun the
same comparison when the database grows. Read every number with its game count: per hero these
are small samples, and a player who wins more also dies less and buys sooner because he is
ahead, so none of this is cause and effect.

## Lomein (account 1871021649, NA, Cloud9) - 209 games, 63% won

- Deaths: 1.51 per 10 minutes over all games. On Holliday 0.92 vs 1.46 for E6 players (23 games),
  on Abrams 1.12 vs 2.10 (15 games), on Venator 1.44 vs 1.56 (40).
- Souls per minute: about the same as E6 players on the hero (Venator 1,278 vs 1,288; Holliday
  1,340 vs 1,188; Abrams 1,283 vs 1,144). His edge is staying alive more than farming more.
- Items: defensive items come early. Counterspell 15 vs 20 min on Abrams, 18 vs 22 on Venator;
  Dispel Magic 12 vs 16 on Holliday; Plated Armor 25 vs 29 on Venator. Damage items close to
  the E6 time.
- A second account (1164034146) has only 2 games: too few to read.

## Deathy (account 87624911) - 169 games, 48% won

- Mostly Calico (57), Lash (23), Paige (20), Kelvin (16). Deaths about as often as E6 players on
  Calico (2.02 vs 2.03), more on Lash (2.20 vs 1.41). Souls per minute a little under E6 on his
  main heroes. His games here are not a model of winning play; his guides stay the better source
  for him.

## What the site takes from it

- Supports weighting deaths heavily in the mistakes list: the winning top player's clearest
  difference is fewer deaths at the same farm. (The match page already costs deaths in souls.)
- An idea for later, not built: a "defensive item before it is needed" note when a player died
  repeatedly to the same kind of damage without the answering item; needs damage types per
  death, which the metadata may carry (check on the sample matches).
