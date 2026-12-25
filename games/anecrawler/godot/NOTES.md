# AneCrawler (Godot remake)

## Anemois's wishes
- Every hour, keep writing and improving it, remade from scratch in Godot, with full creative freedom (2026-12-22). It stays a multiplayer dungeon crawler: up to four together over the
  site's relay, and playable alone.
- A volume slider that starts low: the sound was far too loud (2026-12-25). Built that day, first value 25.
- More depth. Work from the top down: the design goals first, bug fixes last (2026-12-25).

## For the director
- **Order 1, the volume slider: done.** On the title and in the pause, M still silences. All sounds are levelled to one loudness, then turned down by the slider squared on the master bus. At 25 the loudest moment of a bot's whole floor peaks at -25.5 dB, before -18 was
  asked for (`-- loud`: all sounds summed, not a browser). Clicked and dragged in the running game, a restart keeps it. Nobody has *heard* it: if 25 is now too quiet, change the exponent in `audio/volume.gd` to 1.5 (+6 dB).
- **Order 2, the flame becomes yours: built through, its balance is not shown.** Three feeds, six flames, two forks on every floor.
- *Two runs are fought differently by the third room*: **met for Pitch and for Rime + Thunder, not for Thunder alone.** The stranger, a second agent that had not seen the code: Pitch "clearly different, you want to draw lines through foes"; Hail "the clearest
  idea, I freeze, you smash"; but "Thunder didn't change how I played", "I never clearly saw it leap". I played Hail on seed 8300: four frozen in a line, one blow broke two, the flame lay far off in the dark and I had to go and get it.
- *Two friends argue what to feed*: **not known.** It chose the first door "by name and colour, because what the food does is only explained after the room". Since then each door also says it in three words; nobody new has read those.
- *Three flames equally deep, random less deep*: **not measured** but for a few bots alone (fed nothing 1 of 5 won, anything 3 of 5, Rime twice 2 of 3), which says little. An unfed bot already gets nearly everywhere.
- Best, says the stranger: "the double rescue: friend down, throw, CAUGHT, I fall, the throw comes back". Worst: the dark after the flame has gone out, "unseen hits, no idea where to go". Another run: "yes with a friend, alone maybe".
- **Mended after it played, seen by me only**: a flame that has leapt away has 2.5 s before foes turn to it (the stranger's went out before it got there, by my guess stamped on), no feeding card over a fight, two messages no longer lie on each other, "both hands" is gone from the words.
- **Not done:** your "What goes" (setting down, charring, stamping). It belongs to order 3, and Thunder shows how that could feel: the throw itself carries the light away.

## The game now
- Title (alone, host, join), three floors of 7, 8 and 8 rooms, two forks on each, 1 or 2 rooms more behind sealed doors that show their prize (a relic, a heart, oil) and drink 20 fuel.
- **Feeds** (`sim/feeds.gd`): the flame burns in the way of the last two things it ate, a third drives out the older. They lie on dishes by a bowl that was lit (`Room.feeds`); E or a throw feeds them, of two one is taken. *Rime*: its light slows; thrown it
  wounds nobody and freezes for 2.2 s, a blow with empty hands shatters; a pass freezes round the catcher. *Pitch*: drips a burning trail; a pool for 5 s; a pass draws a fence. *Thunder*: quick blows leap on; a throw leaps to four and lies by the last; a pass
  ties a rope of lightning. Twice: Deep Winter (ice spreads), The Black Tide (pools creep), The Storm (eight leaps). Pairs have no rules of their own, they meet in `touch`, `lands`, `caught`: Black Ice, Hail, Wildfire. Stone does not freeze, bosses slow down.
- **Forks** (`sim/forks.gd`, `view/signs.gd`): two doors, two feeds, two groups, their signs seen over the dark; on floor 1 the first is right behind the start. The first of the two rooms the flame burns in is the way, the other door falls for good, but waits for
  whoever is still in there. The Rift is never beside one.
- **The dark looks back** (`Foe.peer`, `view/eyes.gd`): a room opens its eyes together, 1 to 1.75 s before anybody moves. Not for bosses.
- **Husks take turns** (`foes/husk.gd`): 1, 2 or 3 swing at once by floor, one more per friend; the rest wait at arm's length.
- **Tips** (`ui/tips.gd`) speak of a foe only while it is on the screen; two blows of one kind bring the line that avoids it. **The last screen** (`sim/lesson.gd`): who took each life, the danger and its answer, and the flame's name.
- **The flame**: held = light and quick weak swings; thrown (right click) = a burst, both hands free; set down (E) = a taller light. It shrinks, kills feed it, braziers fill it. **The wick** (`sim/wick.gd`): the most it can burn with, 100 down to 35. Left lying in a
  fight it chars after 2.6 s; a ripe pass (30), the stairs (20) and kills (2.5) mend it. **On the floor it is prey** (`sim/loose.gd`): husks run to stamp on it after 0.7 s (after a leap 3.2 s), it gutters after 2 s. Snatched away at the last moment it flares.
- **Groups** (`sim/packs.gd`): huddle, guard, ring, thieves, swarm, eclipse, bargain, never the same twice in a row. A bowl stays cold while a warden of its room stands, and catches slowly while husks or shades are awake.
- **For each other** (`sim/bond.gd`): a throw aimed near a friend locks on, burns what stands between, and is caught. After 9 s of fighting in the same hands the flame wants others: then a catch bursts, mends the wick and gives both a life; kept on, it burns its wick.
  The fallen crawl, 35 of the flame lifts them, by hand or thrown. **They fight on** (`sim/fallen.gd`): left click catches an ankle, a kill from the floor feeds the flame.
- **Places** (`sim/place.gd`): Old Halls (no law), Cistern (water drowns), Bellows (gusts roll it), Tinder Halls (brush burns). **Rooms** (`sim/tasks.gd`): fight, vigil (12 s in the bowl), candles (all alight at once), ambush, rift.
- **The Rift** (`sim/rift.gd`): the sun plate wants the flame, the moon plate somebody with empty hands. Only with both does the fire grow, halfway they change places. Until its first foes nothing burns, bites or hunts (`Rift.quiet`).
- **Enemies**: husk, shade (only hurt in light), warden (only in the dark), snuffer (drinks the flame), daw (steals it; any blow frees it). **Bosses**: Dusk and Glare, the Cold Bell (four candles crack it open), last the Drinker.
- `sim/` rules without nodes, `view/` draws from the world and `world.events` only. **`net/`**: the host's World is the real one, a guest's a *mirror* 100 ms behind. Each screen decides what its hero does and is hit by, the host the rest.
- Address, on localhost: `play=1`, `seed=`, `floor=1..3`, `place=halls|cistern|bellows|tinder`, `boss=pair|bell|drinker`, `feeds=rime,thunder`, `at=fork|feed|rift|<room>|<enemy>|<group>|...` (all of them at the top of `debug.gd`), `players=2`, `relics=`, `fuel=`,
  `wick=`, `hp=`, `god=1`, `bot=1`, `host=1`, `join=CODE`, `lag=`, `server=`.

## Known problems
- Never tried: a host who leaves in the middle of a vigil, candle or rift room, the sleeping relay. Friends have no names.
- A dead end: the flame goes out, you win the fight on one life, and the cold takes it before you reach a bowl. A first bite after 8 s instead of 4 made these deaths 3 instead of 7 in 20
  newcomers, but no more of them got to room five, so it was left out.
- A door's sign fades when one stands close to it. With the flame out the screen is nearly black and nothing points to a burning bowl. A room of candles that was won looks unlit again. E a step too far from a dish sets the flame down.
- Never seen by hand: The Storm, slowed bosses, feeds in wind and brush, a whole Rift with each feed, the sounds.

## Ideas for next
1. Order 3 with the feeds in mind: `Loose` and `Wick` can go for everything but plates and bowls, the leap already takes the light away.
2. Thunder alone needs a throw one can see: slower leaps, or a line drawn before it is thrown to all it would strike.

## Traps
- `world.boss` is the one still standing, `world.bosses` are all. Loop over `world.here`: `world.heroes` keeps those who left.
- A foe's damage belongs in `blow()`, or guests can't be hurt by it; whether a blow lands in `hurt()`, what it does in `wound()`. Fire sets `world.by_fire`.
- A new foe, state or relic goes into the lists in `net/wire.gd`, an event that every screen works out alone into `Wire.LOCAL`; raise `Wire.VERSION` when messages change.
- Foes that come out of the dark need `foe.peer(world, Vector2.INF)`, not `awake = true`, or nobody sees their eyes. Lost lives are noted in `hero.wounds`, on the screen of that hero.
- A script error in `test/run.gd` does not end it, it hangs: use `timeout`. More than two Godots at once make each other time out.
- After a new `class_name`, run `kit.py check` (it and `build` take 5 to 6 minutes: background, by 40 past). `test/run.gd` takes `-- rules`, `-- friends` or `-- show` for one part.
- A throw aimed within 90 px of a friend is a pass, in tests too: move the other hero away first. A flame a daw carries counts as `LYING`, `flame.thief` is set.
- A bot run takes 5 to 25 s, a pair up to 40: `test/packs.gd -- runs=16 from=700 style=hold`, `players=2 help=1 pass=1`. Measure on a copy (`--import` once).
- Over a chasm `is_solid` is true: things in the air ask `is_wall`, feet ask `clear_way` instead of `clear_line`. `test/rift_pace.gd` measures the rift.
- **To play by hand, use `test/hand.mjs`**: the game stands still between two moves, with one or two tabs. In `play.mjs` the game runs on, at 6 to 12 fps: use `at=` with `bot=1`, and test net code with a `stride`. A web build without the tests takes 9 s: Godot with `--export-release Web <folder>/index.html`, then copy `index.pck` to `web/`.
- `world.quiet` is set at the start of a step, and `flame.hurt` does nothing meanwhile. `room.wave = 99` in a test ends the quiet too. The event `mend` is the Bell's, the wick's is `regrow`.
- Pictures without a build take 5 s: `xvfb-run` and Godot with `--rendering-driver opengl3` and a small script that steps a World and shows it in a `Stage`.
- `room.id` is not how deep a room lies: `room.step` is. A room can have two doors in: `room.from_entry(p)`, not the distance to `entry`. Every change of the floor plan moves the seeds of the tests.
- Ice, pools, leaps and the rope are judged by the host only; a guest hears of them by the state `frozen`, `flame_row`, `rope` and the events in `Feeds.echo`. Fire does not break ice younger than 0.35 s.
- The flame's `PointLight2D` is pure red, so that the floor shader can tell it from the bowls; `view/hues.gd` gives the colour.
- A new sound needs no levelling: 0 in `FOR` is the common loudness, above 3 fails the test. Bus effects do nothing in the web build, only volume and mute.

## Learned from the web
- Players hate a dodge that the host overrules ([Darktide forum](https://forums.fatsharkgames.com/t/server-authoritative-gameplay-is-terrible-and-needs-to-go/105184)): so whoever is hit decides.
- Anybody can do any job, but nobody all at once, and people must trade places or it becomes two silos ([four atoms of co-op](https://gamedeveloper.com/design/the-four-atoms-of-cooperative-video-games)): so the plates turn.
- At most eight words, and only for whoever makes that mistake ([Plants vs. Zombies](https://gamedeveloper.com/design/gdc-2012-10-tutorial-tips-from-i-plants-vs-zombies-i-creator-george-fan)): so a second blow of one kind brings its tip.
- The first use has to be safe, danger comes after the first success, and a hint leaves when the right thing is done ([to teach](https://gamedeveloper.com/design/disorder-dev-diary-2-to-teach)): so the Rift sleeps until its fire grows.
- Each right step gets its own answer, a wrong one a "not quite" ([escape rooms](https://gamedeveloper.com/design/-quot-i-can-t-see-what-i-have-to-do-quot---guiding-player-interactions-in-escape-room-games)): so each plate has its light and sound.
- Help pays when both sides gain and see it ([The Trust Spectrum](https://www.gamedeveloper.com/design/the-trust-spectrum)): so a pass gives both a life, and both see the wick grow.
- A door that shows its reward turns a blind choice into one about what you need now, and every option must be right in some state ([Hades' chambers](https://saschb2b.github.io/game-mechanics/games/hades/chamber-and-paths)): so doors wear signs, and a third feed drives one out.
