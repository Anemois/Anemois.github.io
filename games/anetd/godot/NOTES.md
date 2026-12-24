# AneTD (Godot remake)

It must stay a tower defence game.

## Anemois's wishes (from the first AneTD)

- Balloon-style enemies on a path, and towers placed anywhere, not on fixed pads.
- Click a tower to upgrade it along a choice of paths.
- It runs on its own: every wave is a level, clearing one moves on, dying restarts that wave. Gold comes from kills.
- An ascension (prestige) layer.
- A clean, minimal style.

## For the director

Run 7 (2026-12-24) closed order 1 and built order 2. **3 and 4 are open.**

- **Order 1, its last two lines, on seeds never used:** a bot with one move a wave loses 40 times in 9 games, with two 35
  (901 to 909, 1.25 and 1.6 moves), so one is usually enough. No wave beats the moving bot more than twice in a row in 12
  games (903, 906, 922 to 931), because the third try is now half as strong: mercy, not balance. Its first line was met by
  run 6 (lazy drag 45%, chosen moves 84%).
- **Order 2, the gust:** once a wave, hold on the river and let go: all balloons below that place are gathered back there.
  The air stands still there for 20 s, they tumble, take 4 times as much from towers, and plates open. A plain push won
  0 of 9 lost waves: those are lost by 40 to 150 lives.
- **Its lines, on layouts of the bot frozen before each lost wave:** seeds 1101 to 1110, judged once: blown when what has
  slipped past the last tower would cost all lives, at the spot most towers reach, it wins 64 of 96 lost waves (67%); blown
  the moment it is ready 7 (7%). Met on average, not on every seed. A second look at 1201 to 1204: right moment 17 of 31
  (55%), and a cleverer lazy line, at that same spot as soon as the first balloon passes it, 7 of 31 (23%): a little too
  good. Won waves need no hand, but of 68 a gust at the river's mouth lost 14 (no tower there, as the aim says in red).
- **Calling early:** in a fight, once all have entered: the next wave in its own wind while the rest still flies, paid when
  those are down; if the harbour falls first, their wave comes again. In a break: gold for the seconds skipped.
- **Doubts:** the gust may be too strong in good hands (18 of 25 lost waves of the moving bot): lower `STILL` or `BARE` in
  `gust.gd` first. Whether the pay for calling tempts anyone (a break's worth and half the gold still flying) is not judged.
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
`pennants.gd` the standing rules, `view/deeds.gd` and `view/advice.gd` what is shown before it happens. Numbers are in
`tuning.gd` or atop their own file.
A new tower: `tuning.gd` (and `TOWER_ORDER`), `arms.gd`, `view/atlas.gd`, `view/towers_view.gd`, `OPENS` in `outlook.gd`.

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
- To try numbers while a build runs: copy the project, `godot --headless --path X --import` once, and judge the copy.
- Ask `battle.wind_of(wave)`, not `Wind.vector(wave)`; `battle.moves_for()` tells which wave a move is for.
- A break can last 25 s or for ever: test `break_time`, not `tries`. Whatever changes towers or winds raises `battle.changes`.
- The bot (`demo.gd`) swings by several losses: compare several. Used up: seeds to 105, 601 to 605,
  811 to 825, 901 to 931, 1001 to 1005, 1101 to 1110, 1201 to 1205.
- `kit.py` only shows errors: for the reports run Godot with `test/run.gd` in a terminal (`script -qc`), with
  `-- thorough` for four winds or `-- sky` for ships and rises alone. A build takes 2 minutes: run it in the background.

## Learned from the web

- Into the Breach shows every consequence on the board before it happens: hence the previews, also for ships.
  https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-
- An enemy that one tower alone can beat is a tax, not a decision, and range outweighs damage (Defender's Quest): hence
  several answers to every kind, and rivers further apart than any reach.
  https://gamedeveloper.com/design/optimizing-tower-defense-for-focus-and-thinking---defender-s-quest
- An ability that is soon back gets spammed; one a fight, strong and easily wasted, is a decision: hence one gust a wave.
  https://gamedeveloper.com/design/ability-management-and-the-human-revolution
- Kingdom Rush pays for early waves because they are a risk one takes when all is in hand: hence pay for what still flies.
  https://www.pocketgamer.com/kingdom-rush-frontiers/how-to-survive-in-kingdom-rush-frontiers-hints-tips-and-tricks/
