# AneCrawler (Godot remake)

## Anemois's wishes

- Every hour, keep writing and improving it, remade from scratch in Godot, with full creative freedom (2026-12-22). It stays a multiplayer dungeon crawler: up to four together over the
  site's relay, and playable alone.

## For the director

- **Order 2, rooms that take two: done, with the Rift** (`sim/rift.gd`). In order 1, I would drop "each way the worst somewhere": if setting down loses everywhere, nothing else can. Measured
  by bots on seeds 8800 to 8811, not used for tuning, unless said:
- *Every floor has one, the first within three rooms*: **met.** 240 seeds, all floors: room 3 on floor 1, room 2 or 3 deeper (the start room not counted).
- *Both have something to do at once*: **met.** Floor 1: 28 s a room, both plates held 61% of it, a hero without work 3%, the flame thrown across once each time. Floors 2 and 3: 39 s, 60%,
  2%, two throws. In two tabs over a local relay both stood on their plates, the flame crossed and the room burned (`friends.mjs`, `at=rift&seed=7703`).
- *One doing it all takes twice as long*: **met, barely.** Without foes 38.1 s against 18.5 (2.06 times). With foes one of two needs 160 s or more (seeds 7700 up).
- *Alone it can be solved another way*: **met.** Flame on one plate, run round, stand on the other, fetch the flame and throw it over: 39 s, deeper 52 s.
- Whole runs alone are about as hard: seeds 9700 to 9713 give 20.3 rooms and 4 of 14 won (old build 19.6 and 4), but 9500 to 9507 gave 15.2 against 20.5. All 22: 18.4 against 19.9. Pairs who
  pass, seeds 9100 to 9107: 26.2 rooms, 6 of 8 won (old build, 9100 to 9111: 24.9 and 9 of 12).
- **Doubts.** Alone it is too safe: the bot is never hit in it, on any floor, while a pair takes 5 to 6 hits on floors 2 and 3. Husks can be knocked into the chasm, but bots do it once in
  two to ten rooms: do people? In the Cistern the chasm looks a little like water. Not checked: two real people, how it sounds, 60 fps, the real relay.

## The game now

- Title (alone, host, join), three floors of 7, 8 and 8 rooms, 1 or 2 more behind sealed doors that show their prize and drink 20 fuel, end screen with the road.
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
- **Places** (`sim/place.gd`): Old Halls (no law, first runs start here), Cistern (water drowns the flame), Bellows (gusts roll it), Tinder Halls (brush burns). **Rooms** (`sim/tasks.gd`):
  fight, vigil (flame in the bowl 12 s, waves come), candles (all alight at once), ambush, rift. Floor 1 has the rift and all but one of the others.
- **The Rift**: a chasm, a causeway with the bowl at one end, a plate on each bank 450 px apart. The sun plate wants the flame (lying it counts 0.45), the moon plate somebody with empty
  hands. Only with both does the fire grow; after each part (2 of 6 s, deeper 3 of 5 s) the plates change places, so the flame has to cross. Foes come to both banks, alone only to yours. A
  flame lying on a plate never gutters, but husks stamp on it. Husks shoved over the lip fall, a flame thrown into the gap hops back for 4 fuel.
- **Enemies**: husk, shade (only hurt in light), warden (only in the dark), snuffer (drinks the flame), daw (hurts nobody; plucks a flame thrown near it out of the air and flies off with one
  that lies loose; any blow frees it). **Bosses**: Dusk and Glare, the Cold Bell (four candles crack it open), last the Drinker.
- `sim/` rules without nodes, `view/` draws from the world and `world.events` only. **`net/`**: the host's World is the real one, a guest's a *mirror* 100 ms behind. Each screen decides what its hero does and is hit by, the host the rest.
- Address, on localhost: `play=1`, `seed=`, `floor=1..3`, `place=halls|cistern|bellows|tinder`, `boss=pair|bell|drinker`,
  `at=rift|fallen|pass|longing|mend|char|stamp|vigil|candles|ambush|side|gift|pair|bell|drinker|boss|stairs|won|end|<room>|<enemy>|<group>`, `time=`, `players=2`, `relics=` (ids in
  `sim/relics.gd`), `fuel=`, `wick=`, `hp=`, `god=1`, `bot=1`, `host=1`, `join=CODE`, `lag=`, `server=`.

## Known problems

- Never tried: a host who leaves in the middle of a vigil, candle or rift room, the sleeping relay.
- Friends have no names. More of them bring bigger waves, but not more candles.

## Ideas for next

1. Order 3. The rift is room 3 of a first run: does a newcomer understand the plates in time?
2. More foes in the rift for whoever is alone (`Rift.SHARE_ALONE`), fewer for pairs on floors 2 and 3 (`SHARE_DEEP`).

## Traps

- `world.boss` is the one still standing, `world.bosses` are all. Loop over `world.here`: `world.heroes` keeps those who left.
- A foe's damage belongs in `blow()`, or guests can't be hurt by it; whether a blow lands in `hurt()`, what it does in `wound()`. Fire sets `world.by_fire`.
- A new foe, state or relic goes into the lists in `net/wire.gd`, an event that every screen works out alone into `Wire.LOCAL`; raise `Wire.VERSION` when messages change. Wind and brush fire
  follow from `world.time` and the seed.
- After a new `class_name`, run `kit.py check` (it and `build` take 5 minutes: background, by 40 past). `test/run.gd` takes `-- rules`, `-- friends` or `-- show` for one part.
- A throw aimed within 90 px of a friend is a pass, in tests too: move the other hero away first. A flame a daw carries counts as `LYING`, `flame.thief` is set.
- Headless Chromium draws 6 to 12 fps: use `at=` with `bot=1`, test net code with a `stride`. A throw needs `page.mouse` with the right button.
- A bot run takes 5 to 25 s, a pair up to 40: `test/packs.gd -- runs=16 from=700 style=hold`, `players=2 help=1 pass=1`. Measure on a copy (`--import` once).
- Over a chasm `is_solid` is true: things in the air ask `is_wall`, feet ask `clear_way` instead of `clear_line`. `test/rift_pace.gd -- rooms=12 from=8800 depth=1 god=0 way=two` (or alone,
  "one of two"; calm=1 without foes) measures the rift.
- Pictures without a build take 5 s: `xvfb-run` and Godot with `--rendering-driver opengl3` and a small script that steps a World and shows it in a `Stage`.
- The event `mend` belongs to the Bell; the wick's is `regrow`. In the start room nothing gutters, so test loose flames elsewhere.

## Learned from the web

- Players hate a dodge that the host overrules ([Darktide forum](https://forums.fatsharkgames.com/t/server-authoritative-gameplay-is-terrible-and-needs-to-go/105184)): so whoever is hit decides.
- Make enemies that punish the one safe habit, and pair those that ask for opposite things ([Death of a Wish](https://www.gamedeveloper.com/design/enemy-design-in-death-of-a-wish)): so shade with warden, daw with warden.
- Attrition punishes beginners most and feels like a spiral ([a designer who took it out](https://cloakedgames.itch.io/daughter-of-dreams/devlog/546491/why-the-player-heals-after-every-battle)): so the wick has a floor, and a quick throw costs none.
- Anybody can do any job, but nobody all at once, and people must trade places or it becomes two silos ([four atoms of co-op](https://gamedeveloper.com/design/the-four-atoms-of-cooperative-video-games)): so the plates turn.
- Throwing over the counter beats walking round it, and a layout that changes midway makes people talk ([on Overcooked](https://amara.org/subtitles/1kyGmzeQjsv6/en/3/download/How%20Overcookeds%20Kitchens%20Force%20You%20to%20Communicate%20%20Game%20Makers%20Toolkit.en.vtt)): so there is a chasm.
- Help pays when both sides gain and see it ([The Trust Spectrum](https://www.gamedeveloper.com/design/the-trust-spectrum)): so a pass gives both a life, and both see the wick grow.
