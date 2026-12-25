# AneTD (Godot remake)

It must stay a tower defence game.

## Anemois's wishes (from the first AneTD)

- Balloon-style enemies on a path, and towers placed anywhere, not on fixed pads.
- Click a tower to upgrade it along a choice of paths.
- It runs on its own: every wave is a level, clearing one moves on, dying restarts that wave. Gold comes from kills.
- An ascension (prestige) layer.
- A clean, minimal style.
- A volume slider that starts low: the sound was far too loud (2026-12-25).
- More depth. Work from the top down: the design goals first, bug fixes last (2026-12-25).

## For the director

Run 11 (2026-12-25), orders 1 and 2.

- **Order 1, volume: done.** A slider takes the place of the sound button: 0 to 100, starts at 25, wheel and mute too. Measured on
  the page's own output: the old game peaked at +0.6 dB (wave 21, gusts), now it is -24 at 25 and -4 at 100; the new storm scene
  at 25 peaks at -23. A reload keeps it, unless it comes within a second of the change. Nobody has *heard* it yet.
- **Order 2, towers together: built and playable, first half met, second half not quite.** One law (`rules/carry.gd`): whatever flies
  through something takes it along. Live dart (through a lantern's light), River dart (into a Bellows' breath, up the river
  around the bends), Thunderhead (lightning wakes a Mortar's smoke, the wind carries it), and the triples come by themselves.
- **By hand**, an agent that had not seen the code found the Thunderhead in wave 5 and the Live dart in wave 6, led by the riddles
  on the three medallions, and wanted the third: "I bought a mortar because of a riddle, and got a thundercloud." The ride is
  "the most beautiful"; all three at once are "spectacular but unreadable".
- **By script** (`harbours.gd`, 6 of 8 winds, before the last trims): live wins 4, ride 4, thunder 5. Best: ride in 4, live in 2
  (one a tie), **thunder never alone**. River darts were trimmed afterwards (at most 7 balloons each): measure again before tuning.
- **Harder:** layers harden by 17% a wave (was 14.5): wave 20 is 40% tougher. Order 3's lazy line is not measured since. "Losing on
  purpose" now runs on seed 954, not 951, and Chain 2 and 3 are judged amid Needlers and Mortars, as the dock says.
- **Left, from the tester:** wave 3 is a wall (lost twice): a tower dragged late in the wave waits for wave 4, and *after the loss it
  still waits*, so the retry has it in the old place. "Strung out they sway aside ..." is a riddle to a newcomer. "Every tower
  reaches" runs into the balloon icon at the top.
- Doubt: after an early call darts may hit nothing until the next wave begins (`Arms.move_darts`; read, not tried).
- Not tried by anyone: ears, touch, phones, Safari, Firefox, a real graphics card (22 ms of script a frame at wave 20, busy machine).

## The game now

Endless waves, 20 lives each, and a river whose course the wind decides; waves 1 and 2 are calm. Four towers with two paths
of three levels; plain, swift and plated balloons, and an airship every 10th wave. Wind and leading kind follow from the wave
number. Towers move for free: in a fight that is a plan for the next wave. A ship sets the winds of 5 waves, gives and takes
something, and brings a cargo; in a storm no tower sails. A wave holds its gold once: a retry pays only what it has not paid
yet, and its loans shrink to nothing (`battle.ledger`). Every rise brings a pennant that gives and takes, a brighter lamp (all
hits harder) and another sky. Hold the mouse on the river (or G) for the gust, Enter calls.

`main.gd` joins rules, view, sound and input. `rules/` has no nodes: `battle.gd` runs in fixed steps and lists events,
which the view and the sound read. `arms.gd` is what each tower does, `bonds.gd` arcs and a Beacon's gifts, `carry.gd` the one
law for all shots (drawn by `view/carry_view.gd`, kept on the shelf `ui/finds.gd`), `route.gd` the river with lull, rapids and
a pace per kind, `mood.gd` how hard a hit is on whom and where, `waves.gd` who comes, `outlook.gd` what a place and a move are
worth, and its words (`meets`), `gust.gd` the gust (`hand.gd` its input), `courses.gd` the ships, `away.gd` the pay for time
away, `ascent.gd` the rise, `pennants.gd` the standing rules, `standing.gd` what they, the course and the cargo make of a tower
at a place, `plain.gd` the dock's numbers (`ui/tower_panel.gd`), `view/deeds.gd` what is shown before it happens. Sounds are
balanced in `sound.gd` (`MIX`, `TRIM`), not at the calls. Numbers are in `tuning.gd` or atop their own file.

## Traps

- **The judge** is `test/judge.gd` (usage at its top), and `the_wind_decides` in `run.gd` its short form. One seed says little.
  `judge.gd -- places` finds a right and a wrong place in waves 3 to 8. `run.gd -- only moods judgement` runs just those tests.
- The bot (`demo.gd`) knows neither the moods (for a new tower) nor the pairs. Compare several seeds; up to 1334, 1401 to 1410 are used up.
- Other judges: `test/hands.gd -- <seeds>` (gust, a minute each), `test/choices.gd -- ships|rise|losing <seeds>` (up to a minute),
  `test/harbours.gd` (three harbours at wave 20, 10 to 20 s a wind).
- After an early call balloons fly in `BREAK` too: ask `battle.behind` and `b.wave`, not `battle.wave`, for the old wave.
- A save brings its own winds: set `battle.forecast` after `Save.unpack`, or all 8 winds are secretly the same one.
- On localhost, without touching the save: `--query "wave=14&gold=2000&demo=1&speed=2"` starts a later wave, `show=fence`
  a scene for one upgrade (`SCENES` in `demo.gd`), `ships=1` (or `ships=storm`), `away=60`, `rise=1`, `pennants=headwind,lone` the rest.
- `play.mjs` can't hold: import `launch, openGame`, use `page.mouse`. The gust: `wave=21&gold=1300&demo=1&speed=1`, 35 s.
- Ask `battle.wind_of(wave)`, not `Wind.vector(wave)`; `battle.moves_for()` tells which wave a move is for.
- A break can last for ever: test `break_time`, not `tries`. Whatever changes towers or winds raises `battle.changes`.
- To look at the pairs: `wave=15&speed=1&show=live&skip=11` (`ride` 13.5, `thunder` 11.2, `storm`, all at once, 13.6).
- Text and lines drawn with `Bake.premult()` turn into boxes: give them a child of their own, as in `ui/finds.gd`.
- For a quick look, `godot --headless --path <project> --export-pack Web <file>` takes 4 s: copy it to `web/index.pck`.
- `kit.py` only shows errors: for reports run `test/run.gd` with Godot in a terminal (`script -qc`). A build takes 3 minutes.

## Learned from the web

- Breath of the Wild's "chemistry": a few laws without exceptions, not recipes, and the world shows them. Hence one law for all shots.
  https://saschb2b.github.io/game-mechanics/games/zelda-botw/chemistry-engine
- Without threads Godot's web build plays sounds as samples: bus volume works, bus effects such as a limiter don't.
  https://godotengine.org/article/progress-report-web-export-in-4-3/
