# What top players do, from their own games (pro database)

Lomein posts no guides with text (only third-party uploads of his games), so this learns from
his games instead. Source: the pro database on the deadlock-data branch, 8,674 matches from
2026-11-09 to 2026-12-19 (patch of that time). Compared with Eternus 6 players on the same hero
(not counting the player himself). Medians per game. Script: kept outside the repo; rerun the
same comparison when the database grows. Read every number with its game count: per hero these
are small samples, and a player who wins more also dies less and buys sooner because he is
ahead, so none of this is cause and effect.

## What the winning regulars do differently (hour 19, 2026-12-21)

Source: the pro database on deadlock-data, 19,979 matches of 15 min+ with 12 players, 2026-10-04
to 2026-12-21 (patches of that time). Every player-game is compared with all players on the same
hero **in games with the same result** (wins against wins, losses against losses), so being on
the winning team doesn't make a player look good. Then each regular's average gap is set against
their win rate. Scripts kept outside the repo (study.mjs, study2.mjs); rerun as the database grows.

| | 756 players, 80+ games | 363 players, 150+ games |
| --- | --- | --- |
| corr(win rate, souls per minute vs hero+result) | +0.45 | +0.49 |
| corr(win rate, kills + assists per 10 min vs hero+result) | +0.46 | +0.55 |
| corr(win rate, deaths per 10 min vs hero+result) | -0.19 | -0.26 |
| standardised weights when all three predict win rate (souls, K+A, deaths) | 0.36, 0.38, -0.02 | 0.37, 0.45, -0.03 |

- Top quarter by win rate (59-60% won) against the bottom quarter (44-46%): souls per minute +4 to
  +6% vs +0 to -1% at the same hero and result; kills + assists per 10 min +0.6 to +0.8 vs +0.1.
  Deaths per 10 min differ by about 0.15 only.
- Items (only 18% of player-games keep items: 169 players with 40+ such games): the top quarter
  buys its first 3,000+ item about 40 s sooner than the bottom quarter at the same hero and result,
  having spent about 400 fewer souls on items before it, and holds about 800 more souls of items by
  20:00. corr(win rate, item souls by 10:00) +0.37.
- Read it as: once the result is fixed, what still separates the players who win more is farming
  faster and being in more of the team's kills. Deaths matter mostly through the result itself
  (they lose games), so comparing within the same result hides much of their effect: this does
  **not** say deaths don't matter. It does correct the hour 4 note below, which compared Lomein with
  E6 players across results and read his low deaths as the main edge.
- Named examples (150+ games, same comparison): 1Worst 305 games 82% won, +16% souls/min, +1.5 K+A;
  adofan11 75%, +11%; Bacas 74%, +1.5 K+A; Parzelion 73%; Saiah 68%; Hydration 67%. "AVG" in the
  DLNS list (330 games, 68%, +15% souls/min) may or may not be AverageJonas: not confirmed.
- Lomein, same comparison now with 476 games: 66% won, +11% souls/min, +1.2 K+A per 10 min, deaths
  -0.15 per 10 min. Deathy, 346 games: 49% won, +3%, +0.4, +0.06.

What the site takes from it:
- Each match's opened scoreboard row shows the player's share of the team's kills against the
  teammates' median (matches.js). No verdict on it: a support's share runs higher, and the score's
  Kills + assists bar already judges it against the hero.
- The farm checks (farm below team and typical, time spent farming) and "Away from a fight your
  team lost" stay the core of the mistakes list: they measure the two gaps that separate winners.
- No change to the score's weights: the study is about players across games, not one game.

## Lomein (account 1871021649, NA, Cloud9) - 209 games, 63% won (hour 4; see above for the update)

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

- (Hour 4, superseded by hour 19 above:) read Lomein's low deaths as his main edge. Within games of
  the same result, his farm (+11%) and kill share stand out more than his deaths.
- An idea for later, not built: a "defensive item before it is needed" note when a player died
  repeatedly to the same kind of damage without the answering item; needs damage types per
  death, which the metadata may carry (check on the sample matches).
