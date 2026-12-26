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

Run 12 (2026-12-25, cut off twice by the usage limit and continued on 12-26), order 3.

- **Order 3, where on the river decides: mostly met by hand, narrowly missed by the bots.** Its rule was in since run 10 (`mood.gd`);
  a player just didn't find out. New: after a wave every tower says what became of its shots, in the words of the drag ("27 popped,
  packed close"; "0 popped, 28 glanced off, armour shut"), above 7 towers on a badge. A loss names the tower, in a big harbour how
  many stood right. A move made in a lost wave counts for the retry when it helps, or says why it waits.
- **Thrown out: the balloons parked on the best stretch.** They show only the first time a kind leads (waves 3, 4, 6) and after a
  loss. Otherwise the river is read: its dots drift like the next balloons will and pile up in the lull, streaks rush down the rapids.
- **By hand**, two agents that had not seen the code. The first still had the parked balloons: "That is following a marker." The
  second, without them, picked a place from the river itself in waves 5, 7, 8 and 9. In 7 and 8 the words agreed ("the one real small
  pleasure"); in 5 and 9 the wave began under its drag and the words changed to the next one (fixed since). At a wrong place on
  purpose in wave 8: 83 hits glanced off, lost, then "I moved that one tower and won. This is the best thing in the game." But in
  wave 7 three of four stood wrong and nothing was lost. Scores: why you lost 3 (4 with four towers, 2 with eleven), placing 3, looks 4.
- **Fixed after that test, seen in pictures and tests only:** a drag changed its wave in the middle; a good place was scolded for
  stray shots; rapids were hard to see; report words lay on the marked stretch.
- **By script**, six seeds not tuned with (1411 to 1416, 99 lost winds): one chosen move wins 71 (72%, wanted over 75), the lazy
  line 41 (41%, wanted under 40). No balance number was touched.
- **Doubt, and I think the next step:** one right tower is often enough, and lives come back every wave without a word. Sweeping
  until the words turn green beats thinking. Two decent places that suit different towers would make it a choice.
- **Left, from the testers:** at wave 20 the fight is a white mess, and seven red badges at once are no advice; -1, -2, -3 lie on
  top of each other at the lamp; the pause panel covers hints; "lightning wakes the smoke" and the "?" badges are riddles.
- 10 s after a loss is short for reading, but 16 fails `second_run` in `sky.gd` (4.4 of 9.7 minutes, limit 0.45): your call.
- Order 2, left over: at wave 20 no wind has the Thunderhead alone as its best. Not tried by anyone: ears, touch, phones, Safari,
  Firefox, a real graphics card.

## The game now

Endless waves, 20 lives each, and a river whose course the wind decides; waves 1 and 2 are calm. Four towers with two paths
of three levels; plain, swift and plated balloons, and an airship every 10th wave. Wind and leading kind follow from the wave
number. Towers move for free: in a fight that is a plan for the next wave. A ship sets the winds of 5 waves, gives and takes
something, and brings a cargo; in a storm no tower sails. A wave holds its gold once: a retry pays only what it has not paid
yet, and its loans shrink to nothing (`battle.ledger`). Every rise brings a pennant that gives and takes, a brighter lamp (all
hits harder) and another sky. Hold the mouse on the river (or G) for the gust, Enter calls.

`main.gd` joins rules, view, sound and input. `rules/` has no nodes: `battle.gd` runs in fixed steps and lists events, which the
view and the sound read; each file says at its top what it is. The heart: `carry.gd` the one law for all shots, `route.gd` the
river, `mood.gd` how hard a hit is on whom and where, `outlook.gd` what a place and a move are worth, and its words (`meets`),
`tally.gd` what each tower did in a wave and whom a loss blames (`view/tally_view.gd`; texts in `ui/words.gd`), `standing.gd` what
pennants, course and cargo make of a tower at a place. Sounds are balanced in `sound.gd` (`MIX`, `TRIM`), numbers in `tuning.gd`.

## Traps

- **The judge** is `test/judge.gd` (usage at its top), and `the_wind_decides` in `run.gd` its short form. One seed says little.
  `judge.gd -- places`: a right and a wrong place in waves 3 to 8. Others: `hands.gd`, `choices.gd`, `harbours.gd`. The bot knows
  neither the moods (for a new tower) nor the pairs. Seeds up to 1334 and 1401 to 1416 are used up.
- After an early call balloons fly in `BREAK` too: ask `battle.behind` and `b.wave`, not `battle.wave`, for the old wave.
- A save brings its own winds: set `battle.forecast` after `Save.unpack`, or all 8 winds are secretly the same one.
- On localhost, without touching the save: `--query "wave=14&gold=2000&demo=1&speed=2"` starts a later wave, `show=fence`
  a scene for one upgrade (`SCENES` in `demo.gd`), `ships=1` (or `ships=storm`), `away=60`, `rise=1`, `pennants=headwind,lone` the rest.
- `play.mjs` can't hold: import `launch, openGame`, use `page.mouse`. The gust hint: `wave=21&gold=1300&demo=1&speed=1`, 35 s.
- New damage sets `battle.striker` before `battle.hurt`, or the hit counts for the wrong tower. `Tally.report` runs before `enter_wave`.
- `Battle.shows_weak` alone decides whether a weak place is pointed out. A drag's wave: `towers_view.turn()`, not `moves_for()`.
- An unknown name after `run.gd -- only` hangs for ever: use the function's name (`tallies`), with a `timeout`.
- For a loss in the browser: `wave=6&gold=200&demo=1&speed=1&skip=43` (2 towers), `wave=21&gold=1300&demo=1&speed=1&skip=28.5` (8).
- Ask `battle.wind_of(wave)`, not `Wind.vector(wave)`. Whatever changes towers or winds raises `battle.changes`.
- Text and lines drawn with `Bake.premult()` turn into boxes: give them a child of their own, as in `ui/finds.gd`.
- For a quick look, `godot --headless --path <project> --export-pack Web <file>` takes 4 s: copy it to `web/index.pck`. A build takes 6 min.

## Learned from the web

- Cut what players can't read off the screen; show an effect, don't describe it (Into the Breach): the report at the tower.
  https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-
- Without threads Godot's web build plays sounds as samples: bus volume works, bus effects such as a limiter don't.
  https://godotengine.org/article/progress-report-web-export-in-4-3/
