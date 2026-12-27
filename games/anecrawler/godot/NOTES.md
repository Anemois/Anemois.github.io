# AneCrawler (Godot remake)

## Anemois's wishes
- Every hour, keep writing and improving it, remade from scratch in Godot, with full creative freedom (2026-12-22). It stays a multiplayer dungeon crawler: up to four together over the site's relay, and playable alone.
- A volume slider that starts low: the sound was far too loud (2026-12-25). Built that day, first value 25.
- More depth. Work from the top down: the design goals first, bug fixes last (2026-12-25).

## For the director
- **Order 3, a throw costs the light: built through. By hand mostly met, the lazy line is not.** Your "What goes" is gone, and the wick and the tired hands with it, because they only punished.
- A stranger, a second agent that had not seen the code, played it for 20 minutes alone and in two tabs, *before* the mending below. Only I and the builder have played it since.
- *Decide three times whether to throw, once not*: **depends on the group.** Eclipse, kept: "Yes, the best one. Wraiths need light and the giant needs dark." Guard, thrown: "Yes, good. I wanted the dark." Huddle: no question "once you know the trick: wait for gold, then throw", one throw killed five. Since then the fire shares itself out: a full throw fells one and leaves the next at 4, 7 and 9 of 14.
- *A bad throw is trouble within two seconds*: **met.** After 2 s "all five are on me", after 4 "I lose a heart". But what got it out was "the lit room behind me, not the flame": five kills in the doorway. Now husks don't follow into a lit room.
- *The way out is to fetch it*: failed for the stranger ("nearly every fetch I made started with 'too far'"). Now one tap holds the hand out. I played it: husks all round, a dash and one tap, the flame came and threw them back, all five lives left. No stranger has tried the new fetch yet.
- *A friend*: best moment "the guest's last stand with a dying flame and a fallen friend". Passing in calm: "nothing to get good at", and the fallen one "lay about 10 s looking at a wall". That is order 4.
- *Lazy line, a quarter fewer rooms*: **not met.** Seeds 9200 to 9207: choosing 19.9 rooms, always throwing 20.6, always holding not finished. Nearly every bot reaches the bosses and dies there, where all styles play alike. In single rooms the choice shows: ring and thieves cost a
  thrower two to three times as much, a huddle costs a holder most. The lever would be the life every lit brazier gives back, but that hits newcomers first.
- **Order 2:** the missing part, a Thunder one can see, is built: the chain is drawn before the throw, one beat on each foe, distance decides how many. The stranger saw it "in thin lines", and it ended where shown. Pitch "changed
  my play the most"; Rime "wants a short throw, and nothing says so": a word for its dish. Still not known: whether two friends argue about what to feed, and whether three flames get equally deep.

## The game now
- Title (alone, host, join), three floors of 7, 8 and 8 rooms, two forks on each, 1 or 2 rooms more behind sealed doors that show their prize (a relic, a heart, oil) and drink 20 fuel.
- **Light makes blades bite.** In any light a blow is strong (both hands), with the flame in the hand quick and weak. In the dark the blade stays warm for 2 s, then it only shoves. Stone does not mind. Husks shuffle in the light and run in the dark, and one more swings at once.
- **The further it flies, the harder it lands** (`sim/cast.gd`): from a push at 95 px to 14 wounds at 320, 0.7 of that for each next foe. The marker shows the true reach, and water. On the last third of its way it catches on the first body.
- **Then it is an ember** that lights 70 px. Nothing eats it there but water, moths, daws and time.
- **Fetching it opens the light:** one tap within 420 px holds the hand out, within 80 px the flame jumps into it and throws back whoever is close, the wider the further it was thrown. E is for braziers, plates, dishes and gifts.
- **A lit room is a refuge** (`Husk`): they wait outside in the dark, 170 px off, unless a friend of yours is out there.
- **Feeds** (`sim/feeds.gd`): the flame burns in the way of the last two things it ate, a third drives out the older. They lie on dishes by a bowl that was lit (`Room.feeds`); E or a throw feeds them, of two one is taken. *Rime*: its light slows; thrown it
  wounds nobody and freezes for 2.2 s, a blow with empty hands shatters; a pass freezes round the catcher. *Pitch*: drips a burning trail; a pool for 5 s; a pass draws a fence. *Thunder*: quick blows leap on; a throw leaps to one up to four, by distance, and lies by the last; a pass
  ties a rope of lightning. Twice: Deep Winter (ice spreads), The Black Tide (pools creep), The Storm (eight leaps). Pairs have no rules of their own, they meet in `touch`, `lands`, `caught`: Black Ice, Hail, Wildfire. Stone does not freeze, bosses slow down.
- **Forks** (`sim/forks.gd`, `view/signs.gd`): two doors, two feeds, two groups, their signs seen over the dark; on floor 1 the first is right behind the start. The first of the two rooms the flame burns in is the way, the other door falls for good, but waits for whoever is still in there. The Rift is never beside one.
- **The dark looks back** (`Foe.peer`, `view/eyes.gd`): a room opens its eyes together, 1 to 1.75 s before anybody moves. Not for bosses.
- **Husks take turns** (`foes/husk.gd`): 1, 2 or 3 swing at once by floor, one more per friend; the rest wait at arm's length. Only who strikes next has a bright wedge.
- **Tips** (`ui/tips.gd`) speak of a foe only while it is on the screen; two blows of one kind bring the line that avoids it. Messages stand at the top edge, one at a time (`ui/herald.gd`). **The last screen** (`sim/lesson.gd`): who took each life, the danger and its answer, and the flame's name.
- **Groups** (`sim/packs.gd`): huddle, guard, ring, thieves, swarm, eclipse, bargain, never the same twice in a row. A brazier stays cold while a warden of its room stands, and catches slowly while husks or shades are awake.
- **For each other** (`sim/bond.gd`): a throw aimed near a friend locks on, burns what stands between, and is caught. After 9 s of fighting in the same hands the flame longs for others: then a catch bursts, feeds it and gives both a life. The fallen crawl, 35 of the flame lifts them, by hand or thrown. **They fight on** (`sim/fallen.gd`): left click catches an ankle, a kill from the floor feeds the flame.
- **Places** (`sim/place.gd`): Old Halls (no law), Cistern (water drowns), Bellows (gusts roll it), Tinder Halls (brush burns). **Rooms** (`sim/tasks.gd`): fight, vigil (12 s in the bowl), candles (all alight at once), ambush, rift.
- **The Rift** (`sim/rift.gd`): the sun plate wants the flame, the moon plate somebody with empty hands. Only with both does the fire grow, halfway they change places. Until its first foes nothing burns, bites or hunts (`Rift.quiet`).
- **Enemies**: husk, shade (only hurt in light), warden (only in the dark), snuffer (drinks the flame), daw (steals it; any blow frees it). **Bosses**: Dusk and Glare, the Cold Bell (four candles crack it open), last the Drinker.
- `sim/` rules without nodes, `view/` draws from the world and `world.events` only. **`net/`**: the host's World is the real one, a guest's a *mirror* 100 ms behind. Each screen decides what its hero does and is hit by, the host the rest.
- Address, on localhost: `play=1`, `seed=`, `floor=1..3`, `place=halls|cistern|bellows|tinder`, `boss=pair|bell|drinker`, `feeds=rime,thunder`, `at=fork|feed|rift|dark|<room>|<enemy>|<group>|...` (all of them at the top of `debug.gd`), `players=2`, `relics=`, `fuel=`, `hp=`, `god=1`, `bot=1`, `host=1`, `join=CODE`, `lag=`, `server=`.

## Known problems
- From inside a lit room the first throw at the husks that wait outside is free; fetching it is not. The edge of a lit room is hard to see from its corridor.
- A flame thrown beside a brazier lights it by itself after 4.5 s: a choice or a loophole. With Thunder and foes close by, it lands at your feet and costs nothing.
- A dead end: the flame goes out, you win the fight on one life, and the cold takes it before you reach a brazier. Nothing points to a burning one. A room of candles that was won looks unlit again.
- Never tried: a host who leaves in the middle of a vigil, candle or rift room, the sleeping relay. Friends have no names. On the title a door's sign can lie behind the buttons.
- Never seen by hand: The Storm, slowed bosses, feeds in wind and brush, a whole Rift or a boss under the new rules. Nobody has heard any sound.

## Ideas for next
1. Order 4, with what the stranger said: a catch worth getting good at (a moment to press, or a place to stand), and something for the fallen when no ankle is near.
2. Bosses that ask the question of the throw: there all ways of playing are alike, and there bots and people die.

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
- `world.quiet` is set at the start of a step, and `flame.hurt` does nothing meanwhile. `room.wave = 99` in a test ends the quiet too.
- Pictures without a build take 5 s: `xvfb-run` and Godot with `--rendering-driver opengl3` and a small script that steps a World and shows it in a `Stage`.
- `room.id` is not how deep a room lies: `room.step` is. A room can have two doors in: `room.from_entry(p)`, not the distance to `entry`. Every change of the floor plan moves the seeds of the tests.
- Ice, pools, leaps and the rope are judged by the host only; a guest hears of them by the state `frozen`, `flame_row`, `rope` and the events in `Feeds.echo`. Fire does not break ice younger than 0.35 s.
- The flame's `PointLight2D` is pure red, so that the floor shader can tell it from the bowls; `view/hues.gd` gives the colour.
- A new sound needs no levelling: 0 in `FOR` is the common loudness, above 3 fails the test. Bus effects do nothing in the web build, only volume and mute.
- A flame on the floor lights 70 px: a test that needs light keeps it in a hand or in a `nest`. A taken flame is `JUMPING` for up to 0.12 s, one just thrown can't be taken for 0.35 s, and presses within 0.16 s of a catch are ignored.
- A flame catches on bodies in its path: test foes stand 30 px beside the line, or are rooted with `go("reel")`. A foe in `chase` walks even with `t = -99`. `cooled` and `heated` fire on every screen for every hero: look at `id`. Places at the edge of the screen need `get_canvas_transform()`.
- `run.gd -- rules` leaves out the flame, relic and tip tests, only the whole check has them. `test/newcomer.gd` is stuck at the first dish. `hand.mjs left` is so short that older builds missed it.

## Learned from the web
- Players hate a dodge that the host overrules ([Darktide forum](https://forums.fatsharkgames.com/t/server-authoritative-gameplay-is-terrible-and-needs-to-go/105184)): so whoever is hit decides.
- Anybody can do any job, but nobody all at once, and people must trade places or it becomes two silos ([four atoms of co-op](https://gamedeveloper.com/design/the-four-atoms-of-cooperative-video-games)): so the plates turn.
- At most eight words, and only for whoever makes that mistake ([Plants vs. Zombies](https://gamedeveloper.com/design/gdc-2012-10-tutorial-tips-from-i-plants-vs-zombies-i-creator-george-fan)): so a second blow of one kind brings its tip.
- Help pays when both sides gain and see it ([The Trust Spectrum](https://www.gamedeveloper.com/design/the-trust-spectrum)): so a pass gives both a life.
- A door that shows its reward turns a blind choice into one about what you need now, and every option must be right in some state ([Hades' chambers](https://saschb2b.github.io/game-mechanics/games/hades/chamber-and-paths)): so doors wear signs, and a third feed drives one out.
- Getting the weapon back is the best part of a throw, needs its own sign for call, flight and catch, and no delay the player can feel ([the axe in God of War](https://gamedeveloper.com/design/recalling-the-leviathan-axe)): so the hand stays out, and the light opens at the catch.
