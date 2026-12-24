# AneTD (Godot remake)

It must stay a tower defence game.

## Anemois's wishes (from the first AneTD)

- Balloon-style enemies on a path, and towers placed anywhere, not on fixed pads.
- Click a tower to upgrade it along a choice of paths.
- It runs on its own: every wave is a level, clearing one moves on, dying restarts that wave. Gold comes from kills.
- An ascension (prestige) layer.
- A clean, minimal style.

## For the director

Run 9 (2026-12-24) built order 4: **lines A, B and D are met, C (the rise) clearly for only 4 of 8 pennants.** Runs 6 to 8
did 1 to 3, not judged by you yet. No other order is open. All below on seeds not tuned with, unless it says otherwise.

- **Ships** (1301 to 1310, 20 offers; best = most gold a minute until the course ends, mean of three bots). Before, on
  951 to 960: Storm front best 16 of 17 times offered. Now: Turning wind 7 of 11, Trade 4, Storm, Swinging and Calm 3 each.
- **Lazy line:** always the best paid ship brings 92% of the best one's gold, as much as any ship at random (before 99.6%).
  Chosen by your own towers it is 98%. But that chooser (`fits`) reckons more than a newcomer would, a simpler one is untried.
- **An hour of losing** (1321, waves 6, 12, 19): 287, 468, 673 gold at most; five good minutes 801, 1403, 1676. Before (951):
  11,600 to 88,900 an hour. Whole games lose about as often as before (951 to 955: 23 times with one move a wave, was 26).
- **The rise:** how much tougher balloons a layout built for the pennant stands than one that doesn't know it; in brackets the
  same without the pennant, where 1 or less means it is really another layout. Two seeds each, so very noisy.
  On 1311 and 1312: Old anchors 2.64 (1.32), Close ranks 1.87 (1.41), Fresh sails 1.77 (1.00), Last light 1.47 (1.31),
  Lone watch 1.19 (1.14), Loose anchors 1.02 (0.96), Tail shot 0.95 (1.27).
- **What fails:** Headwind (0.98 on 951), Loose anchors, Tail shot, nearly Lone watch. Old layouts already stand in the slow air Headwind
  rewards; hits of 0.6 and 1.4 (1.03), or strong hits only outside the slow air (0.86), were no better on 951 to 953.
- **Doubts:** both layouts have the same kinds, by the way it is measured. A kit is worth little in gold. In Calm air a bot
  once lost 8 times in 5 waves. The ship cards are full: seven small lines, about 11 px in the homepage card.
- Not tried by anyone: all sounds, touch, phones, Safari, Firefox, a real graphics card, a really hidden tab.

## The game now

Endless waves, 20 lives each, and a river whose course the wind decides; waves 1 and 2 are calm. Four towers with two paths
of three levels; plain, swift and plated balloons, and an airship every 10th wave. Wind and leading kind follow from the wave
number. Towers move for free: in a fight that is a plan for the next wave. A ship sets the winds of 5 waves, gives and takes
something, and brings a cargo; in a storm no tower sails. A wave holds its gold once: a retry pays only what it has not paid
yet, and its loans shrink to nothing (`battle.ledger`). Every rise brings a pennant that gives and takes, a brighter lamp (all
hits harder) and another sky. Hold the mouse on the river (or G) for the gust, Enter calls.

`main.gd` joins rules, view, sound and input. `rules/` has no nodes: `battle.gd` runs in fixed steps and lists events,
which the view and the sound read. `arms.gd` is what each tower does, `bonds.gd` what towers do together, `route.gd` the
river with lull, rapids and a pace per kind, `waves.gd` who comes, `outlook.gd` what a place and a move are worth,
`gust.gd` the gust (`hand.gd` its input), `courses.gd` the ships, `away.gd` the pay for time away, `ascent.gd` the rise,
`pennants.gd` the standing rules, `standing.gd` what they, the course and the cargo make of a tower at a place (battle, bot
and advice all ask there), `plain.gd` the dock's numbers (`ui/tower_panel.gd`), `view/deeds.gd` and `view/advice.gd` what is
shown before it happens. Numbers are in `tuning.gd` or atop their own file.
A new tower: `tuning.gd` (and `TOWER_ORDER`), `arms.gd`, `view/atlas.gd`, `view/towers_view.gd`, `OPENS` in `outlook.gd`.
A new level: `count`, `unit`, `words` in `tuning.gd`, `plain.gd` if its number is no plain stat, `_measured` in the test.

## Traps

- **The judge** is `test/judge.gd` (usage at its top), and `the_wind_decides` in `run.gd` its short form. One seed says little.
- **The judge of the gust** is `test/hands.gd -- <seeds>`, a minute a seed. `COSTS=1` prints by how many lives a wave is lost.
- **The judge of ships, rise and losses** is `test/choices.gd -- ships|rise|losing <seeds>`: 25 s, 20 s a pennant, 60 s a seed.
- After an early call balloons fly in `BREAK` too: ask `battle.behind` and `b.wave`, not `battle.wave`, for the old wave.
- A save brings its own winds: set `battle.forecast` after `Save.unpack`, or all 8 winds are secretly the same one.
- On localhost, without touching the save: `--query "wave=14&gold=2000&demo=1&speed=2"` starts a later wave, `show=fence`
  a scene for one upgrade (`SCENES` in `demo.gd`), `ships=1` (or `ships=storm`), `away=60`, `rise=1`, `pennants=headwind,lone` the rest.
- `play.mjs` can't hold: import `launch, openGame`, use `page.mouse`. The gust: `wave=21&gold=1300&demo=1&speed=1`, 35 s.
- A balloon's way is not pace times time: use `route.ahead(d, pace * seconds, b.ride)` and `Ascent.hurry`.
- Ask `battle.wind_of(wave)`, not `Wind.vector(wave)`; `battle.moves_for()` tells which wave a move is for.
- A break can last for ever: test `break_time`, not `tries`. Whatever changes towers or winds raises `battle.changes`.
- The bot (`demo.gd`) swings by several losses: compare several. Used up: seeds to 105, 601 to 605,
  811 to 825, 901 to 931, 951 to 960, 1001 to 1005, 1101 to 1110, 1201 to 1205, 1301 to 1312, 1321.
- A cell's words must fit two lines of about 17 letters: `test/dock_tests.gd` names those that don't (`-- only dock`).
- Headwind at 0.42 made a judge run for ever, not understood. "Back in half the time" with it passes only just (4.5 of 4.9 min).
- For a quick look, `godot --headless --path <project> --export-pack Web <file>` takes 4 s: copy it to `web/index.pck`.
- `kit.py` only shows errors: for the reports run Godot with `test/run.gd` in a terminal (`script -qc`), with
  `-- thorough` for four winds or `-- sky` for ships and rises alone. A build takes 2 minutes: run it in the background.

## Learned from the web

- An enemy that one tower alone can beat is a tax, not a decision, and range outweighs damage (Defender's Quest): hence
  several answers to every kind, and rivers further apart than any reach.
  https://gamedeveloper.com/design/optimizing-tower-defense-for-focus-and-thinking---defender-s-quest
- Slay the Spire's boss relics: a big gift, and a price that hurts one deck and not the next. Hence what ships and pennants take.
  https://steamcommunity.com/app/646570/discussions/0/1742232339939829970
