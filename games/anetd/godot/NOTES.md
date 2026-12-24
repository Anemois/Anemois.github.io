# AneTD (Godot remake)

It must stay a tower defence game.

## Anemois's wishes (from the first AneTD)

- Balloon-style enemies on a path, and towers placed anywhere, not on fixed pads.
- Click a tower to upgrade it along a choice of paths.
- It runs on its own: every wave is a level, clearing one moves on, dying restarts that wave. Gold comes from kills.
- An ascension (prestige) layer.
- A clean, minimal style.

## For the director

Run 8 (2026-12-24) built order 3. Runs 6 and 7 did 1 and 2, not judged by you yet. **Only 4 is open.**

- **Order 3, the dock:** while a tower is chosen, its two paths lie along the bottom edge in place of the four cards, all
  three levels side by side, each with one number, a few words and its price. Pointing at any level, also one not paid yet,
  shows on the field the tower it makes, its reach and what it would do from there. Dragging leaves the dock open.
- **Its lines, before and now:** levels explained before paying 8 of 24, now 24. Other towers under the panel (60 spots)
  17 of 59 on average, now none, in 7 window shapes; no river's middle runs behind it. The numbers are worked out from the
  rules, and all 24 are measured in a battle (within 3%, the "lost" seconds 25%).
- **Newcomers' eyes:** two fresh readers (Claude, not people) saw only four screenshots. Both told right what all 24 levels
  do, but called 12, then 11 of them a guess or unclear. Four phrases changed after the second one; nobody fresh read those.
- **Doubts:** small words are about 11 px in the homepage card. A tap buys at once, without a preview. "Lost" seconds shrink
  in later waves, as the balloons fly faster. No line on the dock says that one path closes the other, only a hint does.
- **Order 1** (seeds 901 to 909): one move a wave loses 40 times in 9 games, two 35. No wave beats the moving bot more than
  twice in a row in 12 games, because the third try is half as strong: mercy, not balance.
- **Order 2, the gust:** at the right moment it wins 67% of 96 lost waves (1101 to 1110), 55% on a second look; when ready
  7%, by a cleverer lazy line 23%. Maybe too strong in good hands: lower `STILL` or `BARE` in `gust.gd` first.
- Not tried by anyone: all sounds, touch, phones, Safari, Firefox, a real graphics card, a really hidden tab.

## The game now

Endless waves, 20 lives each, and a river whose course the wind decides; waves 1 and 2 are calm. Four towers (Needler,
Bellows, Storm lantern, Mortar) with two paths of three levels; plain, swift and plated balloons, and an airship every
10th wave. Wind and leading kind follow from the wave number; a ship's course replaces only the wind. Towers move for free:
in a fight that is a plan for the next wave. A lost wave restarts with your gold plus a loan that grows. Every rise brings
a pennant, a brighter lamp (all hits harder) and another sky. Hold the mouse on the river (or G) for the gust, Enter calls.

`main.gd` joins rules, view, sound and input. `rules/` has no nodes: `battle.gd` runs in fixed steps and lists events,
which the view and the sound read. `arms.gd` is what each tower does, `bonds.gd` what towers do together, `route.gd` the
river with lull, rapids and a pace per kind, `waves.gd` who comes, `outlook.gd` what a place and a move are worth,
`gust.gd` the gust (`hand.gd` its input), `courses.gd` the ships, `away.gd` the pay for time away, `ascent.gd` the rise,
`pennants.gd` the standing rules, `plain.gd` each level's one number for the dock (`ui/tower_panel.gd`), `view/deeds.gd`
and `view/advice.gd` what is shown before it happens. Numbers are in `tuning.gd` or atop their own file.
A new tower: `tuning.gd` (and `TOWER_ORDER`), `arms.gd`, `view/atlas.gd`, `view/towers_view.gd`, `OPENS` in `outlook.gd`.
A new level: `count`, `unit`, `words` in `tuning.gd`, `plain.gd` if its number is no plain stat, `_measured` in the test.

## Traps

- **The judge** is `test/judge.gd` (whole games, layouts in 8 winds with the lazy line, margins; usage at its top), and
  `the_wind_decides` in `run.gd` its short form. One seed says little: lazy won 35% to 60% with the same rules.
- **The judge of the gust** is `test/hands.gd -- <seeds>`, a minute a seed. `COSTS=1` prints by how many lives a wave is lost.
- After an early call balloons fly in `BREAK` too: ask `battle.behind` and `b.wave`, not `battle.wave`, for the old wave.
- A save brings its own winds: set `battle.forecast` after `Save.unpack`, or all 8 winds are secretly the same one.
- On localhost, without touching the save: `--query "wave=14&gold=2000&demo=1&speed=2"` starts a later wave, `show=fence`
  a scene for one upgrade (`SCENES` in `demo.gd`), `ships=1`, `away=60`, `rise=1`, `pennants=headwind,lone` the rest.
- `play.mjs` can't hold: import `launch, openGame`, use `page.mouse`. The gust: `wave=21&gold=1300&demo=1&speed=1`, 35 s.
- A balloon's way is not pace times time: use `route.ahead(d, pace * seconds, b.ride)` and `Ascent.hurry`.
- Ask `battle.wind_of(wave)`, not `Wind.vector(wave)`; `battle.moves_for()` tells which wave a move is for.
- A break can last for ever: test `break_time`, not `tries`. Whatever changes towers or winds raises `battle.changes`.
- The bot (`demo.gd`) swings by several losses: compare several. Used up: seeds to 105, 601 to 605,
  811 to 825, 901 to 931, 1001 to 1005, 1101 to 1110, 1201 to 1205.
- A cell's words must fit two lines of about 17 letters: `test/dock_tests.gd` names those that don't (`-- only dock`).
- For a quick look, `godot --headless --path <project> --export-pack Web <file>` takes 4 s: copy it to `web/index.pck`.
- `kit.py` only shows errors: for the reports run Godot with `test/run.gd` in a terminal (`script -qc`), with
  `-- thorough` for four winds or `-- sky` for ships and rises alone. A build takes 2 minutes: run it in the background.

## Learned from the web

- Into the Breach shows every consequence on the board before it happens: hence the previews, also for ships.
  https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-
- An enemy that one tower alone can beat is a tax, not a decision, and range outweighs damage (Defender's Quest): hence
  several answers to every kind, and rivers further apart than any reach.
  https://gamedeveloper.com/design/optimizing-tower-defense-for-focus-and-thinking---defender-s-quest
- Four of five players click past a block of text: say it at the thing it is about. Hence a number in every level's cell.
  https://ehe.gamedev.net/articles/game-design/ux-for-games/7-ux-lessons-from-the-trenches-r4969
- YouTD2 moved the menu of the chosen tower to the bottom, so that it can stay open beside all else: hence the dock.
  https://praytic.itch.io/youtd2/devlog/729826/june-2024-update-ui-revamp-towers-and-much-more
