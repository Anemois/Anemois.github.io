# AneCrawler (Godot remake)

## Anemois's wishes

- Every hour, keep writing and improving it, remade from scratch in Godot, with full creative freedom (2026-12-22).
- It stays a multiplayer dungeon crawler: up to four together over the site's relay, and playable alone.

## For the director

- **Order 3, a run with an end: built, but the 15 to 20 minutes are an estimate.** Nobody has played a whole run by hand.
  - `test/pace.gd` (a bot that hesitates and dodges about 78% of blows), alone, 12 runs: 4 won, median win 9:40, floors
    2:30 / 4:10 / 3:30. At 1.5 to 2 times a bot, a person needs 14 to 20 minutes. Please time a real one.
  - No dead ends: bots that can't die finished 13 of 13 runs alone (8 to 14 minutes) and 8 of 8 with two.
  - Two runs differ in: places, order of rooms, bosses 1 and 2, 12 relics, and the stairs the flame's carrier picks.
- **Doubts**: floor 1 is short, and floor 3 is not clearly the hardest (of the 8 bots that fell, 2 on floor 1, 4 on 2,
  2 on 3). With two the win rate is unknown: 3 of 3 on the last tuning, 2 of 6 twice before it.
- Order 1's open point stays: nobody has felt a hit at 60 fps, or heard any sound, old or new.
- Order 2 is still only tried on localhost (the workers' network blocks onrender.com).
- Next I would do order 4. The candles, the vigil and Dusk and Glare are made for two, but don't need two yet.

## The game now

- Title (alone, host, join), three floors, end screen with the road taken. Floor 1 has 7 rooms on the main way, 2 and 3
  have 8, and there are 1 or 2 optional ones behind sealed doors that show their prize and drink 20 fuel.
- **The flame**: held = light and quick weak swings; thrown = both hands free, heavy swings, but maybe in the dark.
  Thrown at a friend, they catch it. It shrinks, kills feed it, braziers fill it, 35 of it stands a fallen friend up.
- **Places** (`sim/place.gd`), each with one law: Old Halls (none, a player's first runs start here), Cistern (water
  drowns the flame), Bellows (gusts roll a lying flame along), Tinder Halls (brush burns everyone).
- **Rooms** (`sim/tasks.gd`): fight, vigil (flame in the bowl 12 s, waves come), candles (all alight at once), ambush.
- **Enemies**: husk, shade (only hurt in light), warden (only in the dark), snuffer (drinks the flame). **Bosses**: Dusk
  and Glare, the Cold Bell (four candles crack it open), and always last the Drinker.
- `sim/` rules without nodes, `view/` draws from the world and `world.events` only, `ui/`, `audio/`, `main.gd`.
- **`net/`**: the host's World is the real one, a guest runs a *mirror* about 100 ms behind. Each player's own screen
  decides what their hero does, hits and is hit by; the host decides the rest.
- Address, on localhost: `play=1`, `seed=`, `floor=1..3`, `place=halls|cistern|bellows|tinder`, `boss=pair|bell|drinker`,
  `at=vigil|candles|ambush|side|gift|pair|bell|drinker|boss|stairs|won|end|<room>|<enemy>`, `time=`, `players=2`,
  `relics=` (ids in `sim/relics.gd`), `fuel=`, `hp=`, `god=1`, `bot=1`, `host=1`, `join=CODE`, `lag=`, `server=`.

## Known problems

- Never tried: a host who leaves in the middle of a vigil or candle room, the sleeping relay, a real hidden tab.
- Runs that start in the Cistern are slow for bots (up to 17 minutes with two): probably the walk to relight a drowned flame.
- More friends bring bigger waves, but not more candles. Messages reached 2 KB with three players in the Tinder Halls. Less brush is sent since then, but not measured.
- Friends have colours but no names. When the host of several guests leaves, each goes on alone.
- `dev/anecrawler/browser.mjs` and `games/anecrawler/CLAUDE.md` are about the old game. Left for Anemois.

## Ideas for next

1. A thief like a moth that picks up a lying flame and flies off with it (the fifth enemy).
2. Candle rooms and seals that take two people at once when there are two.
3. A direct line between browsers (WebRTC; the relay only introduces them): half the delay.

## Traps

- `world.boss` is the one still standing, `world.bosses` are all; `world.dungeon.ways` are all stairs. Loop over
  `world.here`: `world.heroes` keeps the places of those who left.
- A foe's damage belongs in `blow()`, or guests can't be hurt by it; whether a blow lands in `hurt()`, what it does in
  `wound()`. Set `world.by_fire` around damage done by fire.
- A new foe, state or relic goes into the lists in `net/wire.gd`, an event that every screen works out alone into
  `Wire.LOCAL`; raise `Wire.VERSION` when messages change. Wind and brush fire follow from `world.time` and the seed.
- After a new `class_name`, run `kit.py check` (it imports first). A polygon that crosses itself fails the check.
- `test/run.gd` takes `-- rules`, `-- friends` or `-- show` for one part; all of it takes three minutes.
- A crashed test can leave its relay on port 8787, and the next test then talks to that one.
- Headless Chromium draws 6 to 9 fps, so many steps fall in one frame: use `at=` with `bot=1`, and test net code with a `stride`.
- Balance is easy to misjudge, and 12 runs are few: measure with `test/pace.gd`. With `god=1` it finds dead ends.

## Learned from the web

- Hades shows what is behind a door before you commit, and shuffles hand-made kinds of rooms
  ([notes](https://saschb2b.github.io/game-mechanics/games/hades/chamber-and-paths)): so the signs on doors and stairs.
- Flat boosts bore players, upgrades that change a move don't
  ([on Absolum](https://urflow.bearblog.dev/roguelites-absolum/)): so no relic is a number.
- Two around one light need its edge to be easy to see ([Morkredd](https://80.lv/articles/morkredd-building-gameplay-with-shadows)).
- Players hate a dodge that the host overrules
  ([Darktide forum](https://forums.fatsharkgames.com/t/server-authoritative-gameplay-is-terrible-and-needs-to-go/105184)): so whoever is hit decides.

## Log

- 2026-12-23 05:06: order 3: places, room tasks, two new bosses, six new relics, a choice of stairs, the end screen.
- 2026-12-23 04:06: order 2: friends over the relay. 2026-12-22 23:07: first version.
