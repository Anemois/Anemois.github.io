# AneCrawler (Godot remake)

## Anemois's wishes

- Every hour, keep writing and improving it, remade from scratch in Godot, with full creative freedom (2026-12-22). It stays a multiplayer dungeon
  crawler: up to four together over the site's relay, and playable alone.

## For the director

- **Order 1, a flame is only safe in somebody's hands: worked on a second time. The main line is met, just; the second is not; the third is likely.**
  What a room costs is now carried on: the flame has a wick, and one left lying burns it down.
- *Lazy line, set it down in every room, a third fewer rooms*: **met, with nothing to spare.** Seeds 9000 to 9007, never used for tuning: set down 12.8 rooms
  (0 of 8 won), choosing 19.2 (2 of 8), 33% fewer. The old build on the same seeds: 19.9 and 22.1, 10% fewer. Seeds 7000 to 7011: 12.8 and 19.0.
- **Choosing may have become harder too**: 19.2 against 22.1 is only 8 runs, but look at it when you play.
- *Each way the worst by a hit somewhere, none nearly best everywhere*: **not met.** Seeds 7000 up, 15 rooms each. Costs of hold, throw, set: huddle 1.3, -0.1, 7.7.
  Guard 11.3, 2.5, 14.5. Ring 1.4, 1.7, 8.3. Thieves 1.3, 1.4, 3.7. Swarm -0.3, -0.4, 2.3. Eclipse 11.6, 3.6, 15.8. Bargain 12.0, 3.7, 13.9.
  Setting down is the worst in all seven, and throwing is within about 0.3 of the best in all. **I disagree with asking for both**: if the lazy set-down
  has to lose everywhere, nothing else can be the worst anywhere. I would drop this line, or ask only that hold and throw each win somewhere by a hit.
- *Pairs who pass get deeper*: **likely, not proven.** 8 pairs a side, seeds 6020 to 6027, before the last small changes: 23.6 rooms (5 of 8 won, about 10
  passes a run) against 20.1 (1 of 8) for pairs who never pass. The bots changed too, so don't compare with older pairs.
- Judge by playing: all of the wick goes in 7.5 s of lying in a fight. New players may find that harsh (order 3).
- Not checked: two real people, how it sounds, 60 fps, the real relay. Two tabs over a relay on this machine agree (`friends.mjs same`).

## The game now

- Title (alone, host, join), three floors of 7, 8 and 8 rooms, 1 or 2 more behind sealed doors that show their prize and drink 20 fuel, end screen with the road.
- **The flame**: held = light and quick weak swings; thrown (right click) = a burst that wounds and stuns, both hands free; set down (E) = no burst, a
  taller light, shades fall short in it, moths burn in it. It shrinks, kills feed it (more in a hand, little when it gutters), braziers fill it.
- **The wick** (`sim/wick.gd`): the most the flame can burn with, 100 down to 35, carried from room to room and down the stairs. Left lying in a fight it
  chars after 2.6 s, a piece of 10 every 0.8 s, and one for each stamp. Fetched before it gutters it loses nothing. It grows back by a ripe pass (30),
  the stairs (20) and kills with the flame in the hand or by its throw (2.5). On the bar: black, cracked, smoking; ten pieces round a lying flame.
- **On the floor it is prey** (`sim/loose.gd`): after 0.7 s husks run to stamp on it (11 fuel, and it skids away), after 2 s it gutters faster and faster
  and two-handed blows grow cold, except on stone. Taken from under a foot, a moth or a diving daw it flares and throws them back. Safe: bowls, lit rooms, bosses' rooms.
- **Groups** (`sim/packs.gd`): huddle (husks), guard (stones and husks), ring (shades), thieves (daws), swarm (moths), eclipse (stone and shades),
  bargain (stone and daws). `Packs.deal` gives them to rooms, never the same twice in a row, `Packs.stand` places them, more friends make them bigger.
  A bowl stays cold while a warden of its room stands, and catches slowly while husks or shades are awake.
- **For each other** (`sim/bond.gd`, only with two or more here): a throw aimed near a friend locks on, burns what stands between, and is caught. After 9 s of
  fighting in the same hands the flame wants others (gold ring, chime): then a catch bursts, mends the wick, gives 14 fuel and both of them a life. Kept on
  while a friend is up and in reach (never at bosses), it burns its wick at 14 s and every 3 s after. Foes hunt the bearer. The fallen crawl,
  18 s in the dark cost them a life for good; 35 of the flame lifts them, by hand (1.4 s) or thrown. Right click without it calls for it. Mercy: once a run.
- **Places** (`sim/place.gd`): Old Halls (no law, first runs start here), Cistern (water drowns the flame), Bellows (gusts roll it), Tinder Halls (brush
  burns). **Rooms** (`sim/tasks.gd`): fight, vigil (flame in the bowl 12 s, waves come), candles (all alight at once), ambush.
- **Enemies**: husk, shade (only hurt in light), warden (only in the dark), snuffer (drinks the flame), daw (hurts nobody; plucks a
  flame thrown near it out of the air, claw marks show where, and flies off with one that lies loose; any blow frees it). **Bosses**: Dusk and Glare, the Cold Bell (four candles crack it open), last the Drinker.
- `sim/` rules without nodes, `view/` draws from the world and `world.events` only. **`net/`**: the host's World is the real one, a guest's a *mirror* 100 ms behind. Each screen decides what its hero does and is hit by, the host the rest.
- Address, on localhost: `play=1`, `seed=`, `floor=1..3`, `place=halls|cistern|bellows|tinder`, `boss=pair|bell|drinker`,
  `at=fallen|pass|longing|mend|char|stamp|vigil|candles|ambush|side|gift|pair|bell|drinker|boss|stairs|won|end|<room>|<enemy>|<group>`, `time=`, `players=2`,
  `relics=` (ids in `sim/relics.gd`), `fuel=`, `wick=`, `hp=`, `god=1`, `bot=1`, `host=1`, `join=CODE`, `lag=`, `server=`.

## Known problems

- Never tried: a host who leaves in the middle of a vigil or candle room, the sleeping relay, a real hidden tab.
- Friends have no names. More of them bring bigger waves, but not more candles.
- "Fresh hands. The wick grows back" lies over the floor's name when the pass comes in the first seconds of a floor.
- Bots used to get stuck at stone guards. It did not happen today, and nobody knows why it did.

## Ideas for next

1. Order 2. The wick helps it: a flame that lies in a bowl is safe, so one friend can stay with the light while the other works in the dark.
2. If a newcomer's wick burns away too fast (all of it in 7.5 s of lying in a fight): raise `Wick.EVERY`, or let the first piece of a room be free.
3. Line 2 of order 1 only if playing shows that holding is dull. Tried and taken back: moths that drink 5 to 8 a second from the hand, a thief's bite of 22.

## Traps

- `world.boss` is the one still standing, `world.bosses` are all. Loop over `world.here`: `world.heroes` keeps those who left.
- A foe's damage belongs in `blow()`, or guests can't be hurt by it; whether a blow lands in `hurt()`, what it does in `wound()`. Fire sets `world.by_fire`.
- A new foe, state or relic goes into the lists in `net/wire.gd`, an event that every screen works out alone into
  `Wire.LOCAL`; raise `Wire.VERSION` when messages change. Wind and brush fire follow from `world.time` and the seed.
- After a new `class_name`, run `kit.py check` (it imports first). `test/run.gd` takes `-- rules`, `-- friends` or `-- show` for one part.
- A throw aimed within 90 px of a friend is a pass, in tests too: move the other hero away first.
- Headless Chromium draws 6 to 12 fps: use `at=` with `bot=1`, test net code with a `stride`. A throw needs `page.mouse` with the right button.
- One bot run takes 10 to 25 s: `test/packs.gd -- runs=16 from=700 style=hold` does one way, `players=2 help=1 pass=1` pairs. Measure on a copy of the
  project (it needs `--import` once), or an edit breaks a running measurement.
- The event `mend` belongs to the Bell; the wick's is `regrow`. In the start room nothing gutters, so test loose flames elsewhere.
- `kit.py build` takes 2 to 5 minutes: start it by 40 past, in the background.
- A flame that a daw carries still counts as `LYING`, with `flame.thief` set: ask for both.

## Learned from the web

- Flat boosts bore, upgrades that change a move don't ([on Absolum](https://urflow.bearblog.dev/roguelites-absolum/)): so no relic is a number.
- A rescue where you stand still fails among fast enemies ([Son of a Witch](https://bigosaur.com/blog/165-soaw-death)): so it can be thrown, costs fuel, and leaves the thrower in the dark.
- Players hate a dodge that the host overrules ([Darktide forum](https://forums.fatsharkgames.com/t/server-authoritative-gameplay-is-terrible-and-needs-to-go/105184)): so whoever is hit decides.
- Make enemies that punish the one safe habit, and pair those that ask for opposite things ([Death of a Wish](https://www.gamedeveloper.com/design/enemy-design-in-death-of-a-wish)): so shade with warden, daw with warden.
- Players themselves ask that a dropped torch dies soon, or it is free light ([Klei forum](https://forums.kleientertainment.com/forums/topic/1255-suggestion-dropping-torches-leaves-light-there/)): so it gutters.
- Attrition punishes beginners most and feels like a spiral ([a designer who took it out](https://cloakedgames.itch.io/daughter-of-dreams/devlog/546491/why-the-player-heals-after-every-battle)): so the wick has a floor, and a quick throw costs none.
- Help pays when both sides gain and see it ([The Trust Spectrum](https://www.gamedeveloper.com/design/the-trust-spectrum)): so a pass gives both a life, and both see the wick grow.
- A thief is fun when it warns, can be caught and gives all back, and hated when the loss is final ([list of thieves](https://tvtropes.org/pmwiki/pmwiki.php/Main/BanditMook)).
