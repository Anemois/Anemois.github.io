# AneCrawler (Godot remake)

## Anemois's wishes
- Every hour, keep writing and improving it, remade from scratch in Godot, with full creative freedom (2026-12-22). It stays a multiplayer dungeon crawler: up to four together over the
  site's relay, and playable alone.

## For the director
- **Order 3, the first death teaches: done, the newcomer's line with little to spare.** Seeds named were not used for tuning. "Before" is the build of order 2.
- *Where the enemies are before the first blow*: **met.** Every foe is shown half a second or more before its own first blow (525 of 525; before 84%, counted more loosely), and the first
  blow falls 7.6 s after stepping in, soonest 2.6 (before 3.2 and 1.5).
- *The tip is about what is in view*: **met.** 1 of 1163 s spoke of a foe outside the picture, before 20 of 68.
- *A fallen player always has something to try*: **met by test**, whatever is near. In two tabs a fallen guest crawled over, caught ankles five times and felled a husk.
- *The end screen says what would have saved you*: **met** for the typical deaths (`test/firsts.gd`) and in the browser. Fifteen lessons in `sim/lesson.gd`.
- *A newcomer reaches room five in 7 of 10*: **met: 47 of 60** (seeds 9000 up: 13, 18 and 16 of 20; before 0 of 20, so 20 runs alone say little). The bot (`test/newcomer.gd`) was set to die on the old build where your tester did (room 3, about 60 s, so a little weaker) and then
  frozen, but for one thing: it now crawls to a burning bowl when the tip says so. Room five is the fifth after the start room.
- **Lazy ways** (8 runs): never dodging wins 0 as before, falling on purpose gets 2 rooms far. **It got kinder for those who know it**: alone, seeds 9700 to 9713, 26 rooms in the median as before, but 8 of 14 won instead of 5. Pairs who pass, seeds 9100 to 9107, are where they were: 27.0 rooms (26.2), 6 of 8 won.
- **Doubts.** A newcomer falls about 8 times in a run: lively, or too cheap? Only bots have read a tip or a lesson yet. Not checked: how the eyes sound, 60 fps, the real relay.

## The game now
- Title (alone, host, join), three floors of 7, 8 and 8 rooms, 1 or 2 more behind sealed doors that show their prize and drink 20 fuel.
- **The dark looks back** (`Foe.peer`, `view/eyes.gd`): a room opens its eyes together, 1 to 1.75 s before anybody moves, those by the door last. Each kind has eyes of its own, those off the
  screen glint at its edge, and nothing wakes through a wall. The same for vigils, ambushes and the rift, not for bosses.
- **Husks take turns** (`foes/husk.gd`): 1, 2 or 3 swing at once by floor, one more per friend; the rest wait at arm's length. The arm is back for 0.75, 0.5 or 0.38 s.
- **Tips** (`ui/tips.gd`) speak of a foe only while it is on the screen; learnt after 3 s of reading or a kill. Two blows of one kind bring the line that avoids it.
- **The last screen** (`sim/lesson.gd`): who took each life, the danger and its answer. The next run says it again when that danger is back. R goes down again (host or alone).
- **The flame**: held = light and quick weak swings; thrown (right click) = a burst that wounds and stuns, both hands free; set down (E) = no burst, a taller light, shades fall short in it,
  moths burn in it. It shrinks, kills feed it (more in a hand, little when it gutters), braziers fill it.
- **The wick** (`sim/wick.gd`): the most the flame can burn with, 100 down to 35, carried from room to room and down the stairs. Left lying in a fight it chars after 2.6 s, a piece of 10
  every 0.8 s, and one for each stamp.  It grows back by a ripe pass (30), the stairs (20) and kills with the flame in the hand or by its throw (2.5).
- **On the floor it is prey** (`sim/loose.gd`): after 0.7 s husks run to stamp on it (11 fuel, and it skids away), after 2 s it gutters faster and faster and two-handed blows grow cold,
  except on stone. Taken from under a foot, a moth or a diving daw it flares and throws them back. Safe: bowls, lit rooms, bosses' rooms.
- **Groups** (`sim/packs.gd`): huddle (husks), guard (stones and husks), ring (shades), thieves (daws), swarm (moths), eclipse (stone and shades), bargain (stone and daws). Never the same
  twice in a row, bigger with more friends. A bowl stays cold while a warden of its room stands, and catches slowly while husks or shades are awake.
- **For each other** (`sim/bond.gd`, only with two or more here): a throw aimed near a friend locks on, burns what stands between, and is caught. After 9 s of fighting in the same hands the
  flame wants others (gold ring, chime): then a catch bursts, mends the wick, gives 14 fuel and both of them a life. Kept on while a friend is up and in reach (never at bosses), it burns its
  wick at 14 s and every 3 s after. Foes hunt the bearer. The fallen crawl, 18 s in the dark cost them a life for good; 35 of the flame lifts them, by hand (1.4 s) or thrown. Right click without it calls for it. Mercy: once a run.
- **The fallen fight on** (`sim/fallen.gd`): left click catches an ankle. That foe stands still for 1.5 s, friends hit it half again as hard, and a kill from the floor feeds or lights the
  flame. With friends each grip costs 5% of the ring; alone the ring is 9 s, 1 less with every fall (at least 5), to reach the flame or a burning bowl. All down: 5 s left, a kill renews the mercy.
- **Places** (`sim/place.gd`): Old Halls (no law, first runs start here), Cistern (water drowns the flame), Bellows (gusts roll it), Tinder Halls (brush burns). **Rooms** (`sim/tasks.gd`):
  fight, vigil (flame in the bowl 12 s, waves come), candles (all alight at once), ambush, rift. Floor 1 has the rift and all but one of the others.
- **The Rift**: a chasm, a causeway with the bowl, a plate on each bank. The sun plate wants the flame (lying it counts 0.45), the moon plate somebody with empty hands. Only with both does the
  fire grow; halfway the plates change places. A flame lying on a plate never gutters. Husks shoved over the lip fall, a flame thrown into the gap hops back for 4 fuel.
- **Enemies**: husk, shade (only hurt in light), warden (only in the dark), snuffer (drinks the flame), daw (hurts nobody; plucks a flame thrown near it out of the air and flies off with one
  that lies loose; any blow frees it). **Bosses**: Dusk and Glare, the Cold Bell (four candles crack it open), last the Drinker.
- `sim/` rules without nodes, `view/` draws from the world and `world.events` only. **`net/`**: the host's World is the real one, a guest's a *mirror* 100 ms behind. Each screen decides what its hero does and is hit by, the host the rest.
- Address, on localhost: `play=1`, `seed=`, `floor=1..3`, `place=halls|cistern|bellows|tinder`, `boss=pair|bell|drinker`,
  `at=rift|down|fallen|pass|longing|mend|char|stamp|vigil|candles|ambush|side|gift|pair|bell|drinker|boss|stairs|won|end|<room>|<enemy>|<group>`, `time=`, `players=2`, `relics=` (ids in
  `sim/relics.gd`), `fuel=`, `wick=`, `hp=`, `god=1`, `bot=1`, `host=1`, `join=CODE`, `lag=`, `server=`.

## Known problems
- Never tried: a host who leaves in the middle of a vigil, candle or rift room, the sleeping relay. Friends have no names.
- A dead end: the flame goes out, you win the fight on one life, and the cold takes it before you reach a bowl. A first bite after 8 s instead of 4 made these deaths 3 instead of 7 in 20
  newcomers, but no more of them got to room five, so it was left out.

## Ideas for next
1. Order 4. Every rule here is the same for all players, so today's dungeon can be fair; the lesson on the last screen leaves room for the line about your best.
2. More foes in the rift for whoever is alone (`Rift.SHARE_ALONE`), fewer for pairs on floors 2 and 3 (`SHARE_DEEP`).

## Traps
- `world.boss` is the one still standing, `world.bosses` are all. Loop over `world.here`: `world.heroes` keeps those who left.
- A foe's damage belongs in `blow()`, or guests can't be hurt by it; whether a blow lands in `hurt()`, what it does in `wound()`. Fire sets `world.by_fire`.
- A new foe, state or relic goes into the lists in `net/wire.gd`, an event that every screen works out alone into `Wire.LOCAL`; raise `Wire.VERSION` when messages change.
- Foes that come out of the dark need `foe.peer(world, Vector2.INF)`, not `awake = true`, or nobody sees their eyes. Lost lives are noted in `hero.wounds`, on the screen of that hero.
- A script error in `test/run.gd` does not end it, it hangs: use `timeout`. More than two Godots at once make each other time out.
- After a new `class_name`, run `kit.py check` (it and `build` take 5 to 6 minutes: background, by 40 past). `test/run.gd` takes `-- rules`, `-- friends` or `-- show` for one part.
- A throw aimed within 90 px of a friend is a pass, in tests too: move the other hero away first. A flame a daw carries counts as `LYING`, `flame.thief` is set.
- Headless Chromium draws 6 to 12 fps: use `at=` with `bot=1`, test net code with a `stride`. A throw needs `page.mouse` with the right button.
- A bot run takes 5 to 25 s, a pair up to 40: `test/packs.gd -- runs=16 from=700 style=hold`, `players=2 help=1 pass=1`. Measure on a copy (`--import` once).
- Over a chasm `is_solid` is true: things in the air ask `is_wall`, feet ask `clear_way` instead of `clear_line`. `test/rift_pace.gd` measures the rift.
- Pictures without a build take 5 s: `xvfb-run` and Godot with `--rendering-driver opengl3` and a small script that steps a World and shows it in a `Stage`.
- The event `mend` belongs to the Bell; the wick's is `regrow`. In the start room nothing gutters.

## Learned from the web
- Players hate a dodge that the host overrules ([Darktide forum](https://forums.fatsharkgames.com/t/server-authoritative-gameplay-is-terrible-and-needs-to-go/105184)): so whoever is hit decides.
- Anybody can do any job, but nobody all at once, and people must trade places or it becomes two silos ([four atoms of co-op](https://gamedeveloper.com/design/the-four-atoms-of-cooperative-video-games)): so the plates turn.
- Throwing over the counter beats walking round it, and a layout that changes midway makes people talk ([on Overcooked](https://amara.org/subtitles/1kyGmzeQjsv6/en/3/download/How%20Overcookeds%20Kitchens%20Force%20You%20to%20Communicate%20%20Game%20Makers%20Toolkit.en.vtt)): so there is a chasm.
- A recap has to answer "what must I change", or players blame the wrong thing ([Path of Exile 2](https://pcgamer.com/games/rpg/path-of-exile-2s-game-director-thinks-a-death-recap-will-finally-allow-us-players-to-complain-about-the-right-things)): so the last screen names one thing.
- At most eight words, and only for whoever makes that mistake ([Plants vs. Zombies](https://gamedeveloper.com/design/gdc-2012-10-tutorial-tips-from-i-plants-vs-zombies-i-creator-george-fan)): so a second blow of one kind brings its tip.
- Whoever is down gets up by felling something, and a restart is one button ([second chances](https://code.tutsplus.com/how-to-incorporate-satisfying-death-mechanics-into-your-game--cms-24147t)): so ankles, and R.
- Help pays when both sides gain and see it ([The Trust Spectrum](https://www.gamedeveloper.com/design/the-trust-spectrum)): so a pass gives both a life, and both see the wick grow.
